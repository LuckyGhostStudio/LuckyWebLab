// The shipping bundle is served to the test page from disk, with the network disabled.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
const host = 'https://trial.localhost/rust-sea/'
const errors = []
const output = process.env.RUST_SHOTS
async function pageFor(width, height, id, mobile = false) {
  const p = await browser.newPage({
    offline: true,
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  })
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.route('**/*', (route) => {
    const url = route.request().url()
    if (!url.startsWith(host)) {
      errors.push(url)
      return route.abort()
    }
    const file = url.slice(host.length).split('#')[0] || 'index.html'
    return route.fulfill({ path: join('offline/rust-sea', file) })
  })
  await p.addInitScript(() => {
    let now = 0,
      queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.advance = (n) => {
      while (n-- > 0) {
        now += 1000 / 60
        const work = queue
        queue = []
        for (const fn of work) fn(now)
      }
    }
    Object.defineProperty(performance, 'now', { value: () => now })
  })
  await p.goto(id ? host + '#' + id : host)
  await expect(p.locator('#loading')).toHaveCount(0)
  await look(p, id ?? 'A1')
  return p
}
async function look(p, id) {
  await expect(p.locator('main')).toHaveAttribute('data-look', id)
  await expect(p.locator('#looks [aria-pressed=true]')).toHaveAttribute('data-look', id)
  expect(p.url()).toBe(host + '#' + id)
}
const step = (p, n) => p.evaluate((n) => window.advance(n), n)
const state = (p, s) => expect(p.locator('main')).toHaveAttribute('data-mode', s)
const shot = async (p, id) => {
  if (output) await p.screenshot({ path: join(output, id + '.png') })
}
const progress = (p) => p.locator('#progress').getAttribute('style')
async function layout(p) {
  const rects = await p
    .locator(
      '#looks button,#tools>button:visible,#counter:not(:empty),#hud:not([hidden]) .status,#route:visible',
    )
    .evaluateAll((nodes) =>
      nodes.filter((n) => n.getBoundingClientRect().width > 0).map((n) => n.getBoundingClientRect().toJSON()),
    )
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i]
    expect(r.x >= 0 && r.right <= p.viewportSize().width + 1).toBeTruthy()
    for (const a of rects.slice(0, i))
      expect(
        a.right <= r.x + 0.1 || a.x >= r.right - 0.1 || a.bottom <= r.y + 0.1 || a.y >= r.bottom - 0.1,
        JSON.stringify([r, a]),
      ).toBeTruthy()
  }
}
try {
  const landing = await pageFor(1280, 720)
  await expect(landing.locator('canvas')).toHaveAttribute('width', '480')
  await shot(landing, 'default-A1')
  await landing.keyboard.press('q')
  await look(landing, 'A2')
  await landing.goto(host + '#unknown')
  await look(landing, 'A1')
  await landing.close()
  console.log('Default A1, archive toggle and unknown hash fallback OK')

  const p = await pageFor(1280, 720, 'A2')
  await shot(p, 'start')
  await p.locator('#primary').click()
  await p.keyboard.down('d')
  await step(p, 34)
  await p.keyboard.press('k')
  await step(p, 16)
  await p.keyboard.down('j')
  await step(p, 32)
  await p.keyboard.press('k')
  await step(p, 32)
  const before = await progress(p)
  await shot(p, 'A2')
  await layout(p)
  await p.keyboard.press('q')
  await look(p, 'A1')
  expect(await progress(p)).toBe(before)
  await shot(p, 'A1')
  await step(p, 16)
  await p.keyboard.press('k')
  await step(p, 66)
  await expect(p.locator('#weapon')).toHaveText('散射枪')
  await shot(p, 'fan-A1')
  await p.locator('#looks [data-look=A2]').click()
  await expect(p.locator('#weapon')).toHaveText('散射枪')
  await shot(p, 'fan-A2')
  await p.keyboard.press('Escape')
  await state(p, 'paused')
  const stopped = await progress(p)
  await p.keyboard.press('1')
  await look(p, 'A1')
  await step(p, 90)
  expect(await progress(p)).toBe(stopped)
  await shot(p, 'pause')
  await p.keyboard.up('d')
  await p.keyboard.up('j')
  await p.locator('#primary').click()
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await state(p, 'paused')
  await p.locator('#retry').click()
  await p.keyboard.down('d')
  await step(p, 510)
  await p.keyboard.up('d')
  await state(p, 'lost')
  await p.close()
  console.log('Switch in flight, upgrade, pause and retry OK')

  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [740, 360],
    [640, 320],
    [568, 320],
    [932, 430],
  ]) {
    const p = await pageFor(w, h, undefined, true)
    await shot(p, 'start-' + w)
    await p.locator('#primary').tap()
    const touch = await p.context().newCDPSession(p)
    const points = []
    for (const [id, name] of ['pad', 'fire', 'jump'].entries()) {
      const r = await p.locator('#' + name).boundingBox()
      expect(r.x >= 0 && r.x + r.width <= w + 1 && r.y + r.height <= h + 1).toBeTruthy()
      points.push({ x: r.x + r.width * (id === 0 ? 0.86 : 0.5), y: r.y + r.height * 0.5, id })
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points })
    }
    await step(p, 75)
    await expect(p.locator('#counter')).toContainText('FPS')
    await shot(p, 'A1-' + w)
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(p.locator('.round.held')).toHaveCount(0)
    await layout(p)
    const pos = await progress(p)
    await p.locator('#looks [data-look=A2]').tap()
    await look(p, 'A2')
    expect(await progress(p)).toBe(pos)
    await shot(p, 'A2-' + w)
    await p.locator('#pause').tap()
    await state(p, 'paused')
    await p.locator('#primary').tap()
    await state(p, 'playing')
    await p.close()
    console.log('Touch + layout', w, h, 'OK')
  }
  for (const id of ['A1', 'A2']) {
    const p = await pageFor(960, 540, id)
    await p.locator('#primary').click()
    await p.keyboard.down('d')
    await p.keyboard.down('j')
    let at = 0
    for (const t of [423, 1007, 1643]) {
      await step(p, t - at)
      await p.keyboard.up('d')
      await p.keyboard.down('s')
      await step(p, 50)
      if (t === 423) await shot(p, 'duck-' + id)
      await step(p, 30)
      await p.keyboard.up('s')
      await p.keyboard.down('d')
      at = t + 80
    }
    await step(p, 310)
    await shot(p, 'exit-' + id)
    await step(p, 200)
    await state(p, 'won')
    await p.keyboard.up('d')
    await p.keyboard.up('j')
    await p.locator('#primary').click()
    await state(p, 'playing')
    await p.close()
    console.log(id, 'lower path clear + restart OK')
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
