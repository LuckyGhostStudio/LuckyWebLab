// Exercise the exact studio files in Chromium, without a dev server or network.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'

const dir = 'dist-studio/'
const proofs = 'docs/reviews/studio-wind/'
const save = process.argv.includes('--proof')
const origin = 'https://studio.test/'
const assets = await readdir(dir + 'assets')
const forbidden = /画风对照镜|淘金时代|概念稿|课间十分钟|时光收藏馆|返回画册|鼹鼠失物所|发条金矿/
assert.deepEqual(assets.filter(path => /^[A-G]-.*\.webp$/.test(path)), [])
for (const file of assets.filter(path => path.endsWith('.js'))) {
  assert.doesNotMatch(await readFile(dir + 'assets/' + file, 'utf8'), forbidden)
}
if (save) await mkdir(proofs, { recursive: true })
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const width of [1440, 375]) {
    const page = await browser.newPage({ viewport: { width, height: width === 375 ? 812 : 900 },
      isMobile: width === 375, hasTouch: width === 375, locale: 'zh-CN', offline: true })
    page.setDefaultTimeout(8000)
    const errors = []
    const requests = new Set()
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin !== new URL(origin).origin || !/^\/(assets\/[\w.-]+)?$/.test(url.pathname)) {
        errors.push(url.href)
        return route.abort()
      }
      const path = url.pathname.slice(1) || 'index.html'
      requests.add(path)
      return route.fulfill({ path: dir + path })
    })
    async function inspect(name) {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].filter(i => i.offsetWidth).map(i => i.decode()))
      })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      assert.doesNotMatch(await page.locator('body').innerText(), forbidden)
      if (save) await page.screenshot({ path: proofs + width + '-' + name + '.jpg', fullPage: true, quality: 90, animations: 'disabled' })
    }
    await page.goto(origin + '#/lab/A')
    await expect(page.locator('.portal')).toHaveCount(3)
    await expect(page).toHaveURL(origin + '#/')
    await inspect('home')
    await expect(page.locator('.feature.arcade small')).toHaveText('单人八关')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('DOM.enable')
    await cdp.send('CSS.enable')
    const { root } = await cdp.send('DOM.getDocument')
    async function checkFonts(selector) {
      const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector })
      assert.ok(nodeIds.length, selector)
      for (const nodeId of nodeIds) {
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId })
        assert.ok(fonts.length && fonts.every(font => font.isCustomFont), selector + JSON.stringify(fonts))
      }
    }
    for (const selector of ['.hello h1', '#surprise', '.feature h2', '.feature.arcade small', '.portal h2']) {
      await checkFonts(selector)
    }
    const homeAssets = [...requests]
    assert.equal(homeAssets.some(path => /^assets\/(sky-wind|island|sky-p6|icons)-/.test(path)), false)
    assert.equal(homeAssets.filter(path => /^assets\/(wind|breeze)-/.test(path)).length, 1)
    assert.equal(await page.locator('.sky').evaluate(img => img.naturalWidth), width === 375 ? 900 : 1800)
    if (width === 1440) {
      for (const w of [320, 360, 375, 390, 670, 671, 768, 940, 941, 1024, 1920, 1440]) {
        await page.setViewportSize({ width: w, height: 900 })
        const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.portal h2, .portal p, .feature.arcade small')].every(el =>
            el.getBoundingClientRect().right <= el.closest('a').getBoundingClientRect().right &&
            el.offsetHeight <= parseFloat(getComputedStyle(el).fontSize) * 1.6))
        assert.ok(fits, 'Check section cards at ' + w)
      }
    }
    await expect(page.locator('.feature.arcade')).toHaveAttribute('href', '#/arcade/rust-sea')
    await page.locator('.portal.arcade').click()
    await page.locator('[data-game="low-tide"] .action').click()
    await page.getByRole('button', { name: '开始游戏' }).click()
    await page.locator('canvas').click()
    await expect(page.locator('canvas')).not.toHaveAttribute('data-phase', 'aim')
    await page.keyboard.press('p')
    await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
    await page.getByRole('link', { name: '返回童年游戏厅' }).click()
    await expect(page.locator('.spotlight')).toHaveCount(2)
    await expect(page.locator('.spotlight .label')).toHaveText(['单人 · 八关', '单人 · 两章十六关'])
    await inspect('arcade')
    await checkFonts('.spotlight .label')
    await cdp.detach()
    await page.goto(origin + '#/tools/G')
    await expect(page.getByRole('combobox')).toHaveValue('sky')
    await expect(page.locator('option:checked')).toHaveText('纸团与风')
    await expect(page.locator('canvas')).toHaveAttribute('width', '1800')
    await inspect('tools')
    await page.getByRole('combobox').selectOption('pond')
    await expect(page.locator('canvas')).toHaveAttribute('width', '840')
    await page.goto(origin + '?utm_source=x')
    await expect(page.frameLocator('iframe').locator('canvas').first()).toBeVisible()
    await page.getByRole('button', { name: '月夜' }).click()
    await expect(page.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
    for (const prefix of ['sunset', 'flyby-keys', 'pond', 'catch', 'sections', 'sky-wind', width === 375 ? 'breeze' : 'wind']) {
      assert.ok([...requests].some(path => path.startsWith('assets/' + prefix + '-')), prefix)
    }
    assert.deepEqual([...requests].filter(path => /^assets\/[A-G]-|\.(zip|exe)$/.test(path)), [])
    assert.deepEqual(errors, [])
    console.log(width, requests.size, 'local files, studio routes OK')
    await page.close()
  }
} finally {
  await browser.close()
}
