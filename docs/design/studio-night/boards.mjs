// Local review boards. Run after proof.mjs.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { choices, scene } from './scene.mjs'

const file = (name) => new URL(name, import.meta.url)
const origin = 'https://night.test/'
async function loadGallery(page) {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.origin + '/' !== origin || !/^\/(review\.html|[a-zA-Z]+-(1440|375)\.jpg)$/.test(url.pathname))
      return route.abort()
    return route.fulfill({ path: fileURLToPath(file(url.pathname.slice(1))) })
  })
  await page.goto(origin + 'review.html')
}
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
try {
  const page = await browser.newPage({ offline: true, locale: 'zh-CN' })
  await loadGallery(page)
  for (const w of [1440, 375, 320]) {
    await page.setViewportSize({ width: w, height: 850 })
    const size = w === 1440 ? 1440 : 375
    await page.locator('[data-size="' + size + '"]').click()
    const check = async (id) => {
      const img = page.locator('img')
      await expect(img).toHaveAttribute('src', id + '-' + size + '.jpg')
      await img.evaluate((el) => el.decode())
      expect(await img.evaluate((el) => el.naturalWidth)).toBe(size)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    for (const id of Object.keys(choices)) {
      await page.locator('[data-id="' + id + '"]').click()
      await check(id)
    }
    for (const id of ['appearance', 'about', 'arcade', 'title', 'pond', 'tools']) {
      await page.locator('select').selectOption(id)
      await check(id)
    }
    await page.locator('h1').click()
    await page.keyboard.press('a')
    await check('A')
  }
  console.log('Review controls OK')
  for (const [name, cols, w, h] of [
    ['art', 2, 575, 294],
    ['phone', 4, 360, 530],
    ['desktop', 2, 720, 365],
  ]) {
    const width = 16 + cols * (w + 16)
    const height = 16 + (4 / cols) * (h + 60)
    const board = await browser.newPage({ offline: true, viewport: { width, height } })
    await loadGallery(board)
    const src = (id) =>
      name === 'art' ? scene(id) : origin + id + '-' + (name === 'phone' ? 375 : 1440) + '.jpg'
    await board.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
      body {margin:16px;display:grid;grid-template-columns:repeat(${cols},1fr);gap:16px;background:#10192b;color:#fff6e5;font:500 20px/44px "Noto Sans CJK SC",sans-serif}
      b {display:inline-block;color:#ffda70;font:700 21px/1 sans-serif;padding:0 13px 0 4px}
      img {display:block;object-fit:cover;object-position:top;width:${w}px;height:${h}px;border-radius:14px;background:linear-gradient(168deg,#202d51,#304c7a 68%,#48628e)}
    </style><body>${Object.entries(choices)
      .map(([k, v]) => `<article><b>${k}</b>${v}<img src="${src(k)}"></article>`)
      .join('')}</body></html>`)
    await board.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    await board.screenshot({ path: fileURLToPath(file(name + '.jpg')), quality: 94 })
    await board.close()
  }
} finally {
  await browser.close()
}
