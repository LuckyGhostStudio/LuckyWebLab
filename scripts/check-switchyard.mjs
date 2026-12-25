// Run on the standalone, offline export. Advance frames through DOM inputs only.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'

const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
const html = await readFile('offline/switchyard/index.html', 'utf8')
const errors = []
const output = process.env.SWITCHYARD_SHOTS
async function setup(width, height, touch = false) {
  const page = await browser.newPage({
    viewport: { width, height },
    offline: true,
    hasTouch: touch,
    isMobile: touch,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    errors.push(req.url())
  })
  await page.addInitScript(() => {
    let time = 0,
      queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.advance = (n) => {
      while (n > 0) {
        const span = Math.min(5, n)
        time += (span * 1000) / 60
        const batch = queue
        queue = []
        batch.forEach((fn) => fn(time))
        n -= span
      }
    }
    Object.defineProperty(performance, 'now', { value: () => time })
  })
  await page.goto('about:blank')
  await page.setContent(html)
  await expect(page.locator('#primary')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  return page
}
const tick = (p, n) => p.evaluate((n) => window.advance(n), n)
async function shot(p, label) {
  if (output) await p.screenshot({ path: output + '/' + label + '.png' })
}
function mode(page, state) {
  return expect(page.locator('main')).toHaveAttribute('data-mode', state)
}
try {
  const p = await setup(1280, 720)
  await shot(p, 'title')
  await p.locator('#audio').click()
  await expect(p.locator('#audio')).toHaveAttribute('aria-label', '开启音效')
  await p.locator('#primary').click()
  await p.keyboard.down('d')
  await p.keyboard.down('j')
  await tick(p, 80)
  await p.keyboard.press('Escape')
  await mode(p, 'paused')
  const frozen = await p.locator('#progress').getAttribute('style')
  await tick(p, 60)
  expect(await p.locator('#progress').getAttribute('style')).toBe(frozen)
  await p.keyboard.up('j')
  await p.keyboard.up('d')
  await p.locator('#primary').click()
  await mode(p, 'playing')
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await mode(p, 'paused')
  await p.locator('#retry').click()
  await p.keyboard.down('ArrowRight')
  await tick(p, 500)
  await mode(p, 'lost')
  await p.keyboard.up('ArrowRight')
  await p.keyboard.press('Enter')
  await p.keyboard.down('d')
  await p.keyboard.down('j')
  await tick(p, 190)
  await shot(p, 'run')
  let at = 190
  for (const t of [423, 1007, 1643]) {
    await tick(p, t - at)
    await p.keyboard.up('d')
    await p.keyboard.down('s')
    await tick(p, 80)
    await p.keyboard.up('s')
    await p.keyboard.down('d')
    at = t + 80
  }
  await tick(p, 310)
  await shot(p, 'lock')
  await tick(p, 200)
  await mode(p, 'won')
  await shot(p, 'clear')
  await p.keyboard.up('j')
  await p.keyboard.up('d')
  await p.locator('#primary').click()
  await mode(p, 'playing')
  await p.keyboard.down('d')
  await p.keyboard.down('j')
  await tick(p, 34)
  for (let i = 0; i < 3; i++) {
    await p.keyboard.press('k')
    await tick(p, 48)
  }
  await expect(p.locator('#weapon')).toHaveText('散射枪')
  await shot(p, 'fan')
  await p.close()
  console.log('Keyboard, pause/blur, audio toggle, retry, ordinary weapon finish, lift and spread OK')
  for (const [w, h] of [
    [375, 812],
    [844, 390],
    [320, 568],
    [740, 360],
  ]) {
    const m = await setup(w, h, true)
    await shot(m, 'start-' + w)
    await m.locator('#primary').tap()
    await mode(m, 'playing')
    const cdp = await m.context().newCDPSession(m)
    const touches = []
    for (const [id, name] of ['pad', 'fire', 'jump'].entries()) {
      const box = await m.locator('#' + name).boundingBox()
      expect(box).not.toBeNull()
      expect(box.x >= 0 && box.x + box.width <= w + 1 && box.y >= 0 && box.y + box.height <= h + 1).toBeTruthy()
      touches.push({ x: box.x + box.width * (id === 0 ? 0.87 : 0.5), y: box.y + box.height * 0.5, id })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touches })
    }
    await tick(m, 55)
    expect(await m.locator('#progress').evaluate((e) => parseFloat(e.style.width))).toBeGreaterThan(2)
    await shot(m, 'play-' + w)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(m.locator('.round.held')).toHaveCount(0)
    await m.locator('#pause').tap()
    await mode(m, 'paused')
    await m.locator('#primary').tap()
    await mode(m, 'playing')
    await m.close()
    console.log('Multitouch and pause OK', w, h)
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
