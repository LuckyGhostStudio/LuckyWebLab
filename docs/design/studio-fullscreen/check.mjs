import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
// Test the installed UI with the same scenarios as the archived comparison.
const target = process.argv.includes('--studio') ? 'dist-studio/'
  : process.argv.includes('--rehearsal') ? 'dist-rehearsal/'
  : process.argv.includes('--single') ? 'offline/LuckyWebLab-Studio.html' : null
const save = !target && process.argv.includes('--proof')
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
const url = target ? 'https://studio.test/' : 'https://studio.test/screen/'
const game = '#/arcade/low-tide'
const errors = []
async function device(width, height, mode, variant = 'A') {
  const mobile = width < 1024
  const page = await browser.newPage({
    viewport: { width, height }, offline: true, hasTouch: mobile, isMobile: mobile, locale: 'zh-CN',
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => {
    const request = new URL(route.request().url())
    const path = request.href.split('?')[0].slice(url.length)
    if (!request.href.startsWith(url) || !/^(assets\/[\w.-]+)?$/.test(path)) {
      errors.push(request.href)
      return route.abort()
    }
    if (target?.endsWith('.html')) return route.fulfill({ path: target })
    return route.fulfill({ path: (target ?? 'offline/screen/') + (path || 'index.html') })
  })
  if (mode === 'fallback') await page.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenEnabled', { value: false })
  })
  if (mode === 'refused') await page.addInitScript(() => {
    Element.prototype.requestFullscreen = async () => { throw new Error('Permission denied') }
  })
  const go = hash => page.goto(url + (target ? '' : '?mat=' + variant) + hash)
  const tap = sel => mobile ? page.locator(sel).tap() : page.locator(sel).click()
  const shot = async name => {
    if (save) {
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: 'docs/design/studio-fullscreen/' + name + '.jpg', quality: 90, animations: 'disabled' })
    }
  }
  return { page, go, tap, shot }
}

async function checkSize(p, width, height, turned = false) {
  await p.setViewportSize({ width, height })
  await expect.poll(() => p.evaluate(turned => {
    const board = document.querySelector('.ws-stage .tide-board').getBoundingClientRect()
    const inside = r => r.x >= -0.5 && r.y >= -0.5 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5
    const outside = r => r.right <= board.x + .5 || r.x >= board.right - .5 || r.bottom <= board.y + .5 || r.y >= board.bottom - .5
    const actions = Array.from(document.querySelectorAll('.ws-action')).filter(a => a.getClientRects().length)
    const count = turned ? 4 : innerWidth <= innerHeight ? 3 : 2
    const controls = actions.length === count && actions.every(a => {
      const r = a.getBoundingClientRect()
      return inside(r) && outside(r) && r.width >= 44 && r.height >= 44 &&
        a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
    })
    const max = turned ? Math.min(innerHeight, innerWidth * 4 / 3) : Math.min(innerWidth, innerHeight * 4 / 3)
    const [w,h] = turned ? [board.height, board.width] : [board.width, board.height]
    return { visible: inside(board), ratio: Math.abs(h * 4 / 3 - w) < 1,
      controls, large: w > max * .84, focused: !document.activeElement?.closest('[inert]') }
  }, turned)).toEqual({visible:true,ratio:true,controls:true,large:true,focused:true})
  const size = await p.locator('.ws-surface').boundingBox()
  return [Math.round(size.width), Math.round(size.height)]
}

try {
  for (const variant of target ? ['A'] : ['A', 'B']) {
    const {page:p, go, tap, shot} = await device(844,390,'fallback',variant)
    await go(game)
    await p.locator('.tide-start').waitFor()
    await expect(p.locator('.ws-open')).toHaveCount(1)
    if (variant === 'A') await shot('enter')
    await tap('.ws-open')
    await expect(p.locator('.ws-safe')).toBeVisible()
    if (target) await expect(p.locator('.ws-stage')).toHaveCSS('background-color', 'rgb(23, 35, 55)')
    assert.equal(await p.evaluate(() => document.fullscreenElement), null)
    for (const [width, height] of [[844,390],[390,844],[1440,900],[320,568],[568,320],[667,375],[812,375],
      [932,430],[1024,768],[768,1024],[1280,720],[740,360],[720,540],[375,667],[915,360],[844,320]]) {
      const size = await checkSize(p,width,height)
      if ([844,390,1440].includes(width) && height !== 320) {
        console.log(variant, width, height, size)
        await shot(variant + '-' + width)
      }
    }
    // Simulate a landscape phone with a camera cutout and gesture bar.
    await p.setViewportSize({width:812,height:375})
    await p.addStyleTag({content:'.ws-stage.ws-stage { --ws-side: 48px; --ws-bottom: 21px }'})
    await expect.poll(async () => Math.round((await p.locator('.ws-surface').boundingBox()).width)).toBe(472)
    assert.deepEqual(await checkSize(p,812,375),[472,354])
    const rail = await p.locator('.ws-back').boundingBox()
    assert.ok(rail.x >= 48)
    await tap('.ws-close')
    await expect(p.locator('.ws-stage')).toHaveCount(0)
    await p.close()
  }
  for (const mode of ['native','touch-native','fallback','refused']) {
    const mobile = mode !== 'native'
    const {page:p, tap, go, shot} = await device(...(mobile ? [390,844] : [1440,900]),mode)
    await go('#/')
    await tap('.feature.arcade')
    await p.locator('.tide-start').waitFor()
    const history = () => p.evaluate(() => [location.href, window.history.length])
    const original = await history()
    const native = () => p.evaluate(() => !!document.fullscreenElement)
    const expanded = async () => {
      await expect(p.locator('.ws-close')).toBeVisible()
      await expect.poll(native).toBe(mode.endsWith('native'))
      await expect(p.locator('header')).toHaveAttribute('inert','')
    }
    const normal = async () => {
      await expect(p.locator('.ws-stage, .ws-lock, header[inert], footer[inert]')).toHaveCount(0)
      await expect.poll(native).toBe(false)
    }
    await p.getByRole('button',{name:'声音设置'}).click()
    const music = p.getByRole('slider',{name:'音乐'})
    await music.press('Home')
    await tap('.ws-open')
    await expanded()
    await expect(music).toHaveValue('0')
    await p.keyboard.press('Escape')
    await normal()
    await expect(music).toBeFocused()
    await p.keyboard.press('Escape')
    await expect(music).toHaveCount(0)
    await tap('.tide-start')
    const canvas = p.locator('canvas')
    const paused = p.getByRole('dialog',{name:'暂停'})
    await canvas.waitFor()
    const node = await canvas.elementHandle()
    await tap('canvas')
    await expect(canvas).not.toHaveAttribute('data-phase','aim')
    await tap('.ws-open')
    await expanded()
    await expect(paused).toHaveCount(0)
    if (target && mobile) {
      await tap('.ws-turn')
      assert.deepEqual(await checkSize(p,390,844,true), [390,520])
      await expect.poll(() => canvas.evaluate(c => c.width === c.clientWidth && c.height === c.clientHeight)).toBe(true)
      await tap('.ws-flip')
      await expect(p.locator('.ws-stage')).toHaveAttribute('data-turn','-1')
      await tap('.tide-pause')
      await expect(paused).toBeVisible()
      if (mode === 'fallback') {
        for (const [w,h] of [[320,568],[360,592],[390,665],[414,590],[768,1024],[390,844]]) {
          await checkSize(p,w,h,true)
        }
      }
      await tap('.ws-turn')
      assert.deepEqual(await checkSize(p,390,844), [390,293])
      await tap('.ws-turn')
    }
    if (mobile) assert.deepEqual(await checkSize(p,844,390), [520,390])
    if (!target || !mobile) await tap('.tide-pause')
    await expect(p.locator('.ws-stage[data-turn]')).toHaveCount(0)
    await expect(paused).toBeVisible()
    const score = await canvas.getAttribute('aria-label')
    if (mode === 'fallback') await shot('pause')
    if (mobile) await tap('.ws-close')
    else await p.evaluate(() => document.exitFullscreen())
    await normal()
    await expect(paused).toBeVisible()
    await expect(canvas).toHaveAttribute('aria-label',score)
    assert.ok(await node.evaluate(n => n.isConnected))
    assert.deepEqual(await history(), original)
    await tap('.ws-open')
    await expanded()
    await tap('.ws-back')
    await normal()
    await expect(p.locator('.spotlight')).toBeVisible()
    await tap('.spotlight .action')
    await p.locator('.tide-start').waitFor()
    await tap('.ws-open')
    await expanded()
    await p.goBack()
    await normal()
    await expect(p.locator('.spotlight .action')).toBeFocused()
    console.log(mode, 'game, sound, pause, controls and navigation OK')

    await go('#/wallpapers')
    if (target && mobile) await p.setViewportSize({width:390,height:844})
    const fish = p.frameLocator('iframe').locator('canvas')
    await expect(fish).toBeVisible()
    await expect(p.locator('.ws-open')).toHaveCount(1)
    await expect(p.getByRole('button',{name:'全屏预览'})).toHaveCount(0)
    await p.getByRole('button',{name:'月夜'}).click()
    await p.getByRole('button',{name:'暂停预览'}).click()
    const pond = await fish.elementHandle()
    await p.locator('.ws-open').scrollIntoViewIfNeeded()
    const offset = await p.evaluate(() => scrollY)
    await tap('.ws-open')
    await expanded()
    await expect(p.locator('iframe')).toBeInViewport({ratio: .99})
    await expect(p.getByRole('button',{name:'月夜'})).toHaveAttribute('aria-pressed','true')
    await p.getByRole('button',{name:'继续播放'}).click()
    if (target && mobile) {
      await tap('.ws-turn')
      for (const clockwise of [true,false]) {
        if (!clockwise) await tap('.ws-flip')
        await expect.poll(() => fish.evaluate(() => innerWidth)).toBe(844)
        // Tap off-centre, so swapped or mirrored iframe coordinates fail.
        await fish.evaluate(() => window.addEventListener('pointerdown', e => {
          window.point = [e.clientX / innerWidth, e.clientY / innerHeight]
        }, {once:true, capture:true}))
        const box = await p.locator('iframe').boundingBox()
        await p.touchscreen.tap(box.x + box.width * .6, box.y + box.height * .25)
        const [x,y] = await fish.evaluate(() => window.point)
        assert.ok(Math.abs(x - (clockwise ? .25 : .75)) < .01 && Math.abs(y - (clockwise ? .4 : .6)) < .01)
      }
      await tap('.preview-controls button[aria-label="暂停预览"]')
      await expect(p.getByRole('button',{name:'月夜'})).toHaveAttribute('aria-pressed','true')
    } else await fish.click()
    if (mode === 'fallback') await shot('pond')
    await p.keyboard.press('Escape')
    await normal()
    await expect.poll(() => p.evaluate(() => scrollY)).toBe(offset)
    assert.ok(await pond.evaluate(n => n.isConnected))
    await tap('.ws-open')
    if (target && mobile) {
      await expect(p.locator('.ws-turn')).toHaveText('横屏')
      await tap('.ws-turn')
    }
    await tap('.ws-back')
    await normal()
    await expect(p.locator('.feature.arcade')).toBeVisible()
    console.log(mode,'live iframe, light and playback controls, scrolling and exit OK')
    await p.close()
  }
} finally { await browser.close() }
assert.deepEqual(errors, [])
