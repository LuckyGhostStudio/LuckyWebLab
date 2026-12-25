// From the repository root after npm run build:studio. All changes stay in
// a disposable browser context. No studio entry point imports review code.
import { chromium, expect } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { openAppearance } from './appearance.mjs'
import { choices, logo, scene } from './scene.mjs'

const output = fileURLToPath(new URL('.', import.meta.url))
const build = resolve(process.env.STUDIO_BUILD || 'dist-studio')
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
const origin = 'https://night.test/'
const errors = []
try {
  for (const width of [1440, 375, 320, 390, 670, 671, 768, 940, 941, 1024, 1920]) {
    const phone = width <= 670
    const page = await browser.newPage({
      viewport: { width, height: phone ? 812 : 900 },
      isMobile: phone,
      hasTouch: phone,
      locale: 'zh-CN',
      offline: true,
    })
    page.setDefaultTimeout(12000)
    page.on('pageerror', (err) => errors.push(err.message))
    await page.route('**/*', (route) => {
      const { origin: host, pathname } = new URL(route.request().url())
      if (host + '/' !== origin || !/^\/(assets\/[\w.-]+)?$/.test(pathname)) {
        errors.push(pathname)
        return route.abort()
      }
      return route.fulfill({ path: resolve(build, pathname.slice(1) || 'index.html') })
    })
    const capture = width === 1440 || width === 375
    async function check(id) {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          Array.from(document.images)
            .filter((img) => img.offsetWidth)
            .map((img) => img.decode()),
        )
      })
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true)
      if (capture)
        await page.screenshot({
          path: output + id + '-' + width + '.jpg',
          quality: 92,
          fullPage: id !== 'about',
          animations: 'disabled',
        })
    }
    await page.goto(origin)
    await expect(page.locator('.feature')).toHaveCount(2)
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    const layout = () =>
      page.locator('.picks,.portal,.hello h1,#surprise').evaluateAll((nodes) =>
        nodes.map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect()
          return [x, y, width, height]
        }),
      )
    const base = await layout()
    const style = await page.addStyleTag({ path: output + 'night.css' })
    await page.evaluate((src) => {
      document.querySelector('picture source').remove()
      document.querySelectorAll('.paper-logo').forEach((el) => (el.src = src))
    }, logo)
    for (const id of capture ? Object.keys(choices) : ['D']) {
      await page.locator('.sky').evaluate(
        (img, src) => {
          img.src = src
        },
        scene(id, phone),
      )
      await check(id)
      expect(await layout()).toEqual(base)
    }
    await openAppearance(page, width <= 940)
    await expect(page.locator('.looks')).toBeInViewport({ratio:1})
    await check('appearance')
    if (width <= 940) await page.keyboard.press('Escape')
    if (capture) {
      // Reset the disposable header before checking actual studio navigation.
      await page.evaluate(() => {
        const group = document.querySelector('.look-control')
        if (group) group.replaceWith(group.querySelector('.about'))
        document.querySelector('.looks')?.remove()
      })
      await page.locator('.about').click()
      await check('about')
      await page.keyboard.press('Escape')
      await page.locator('.portal.arcade').click()
      await expect(page.locator('.spotlight')).toBeVisible()
      await check('arcade')
      await page.locator('.spotlight .action').click()
      await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
      await check('title')
      await page.locator('.arcade-trail a').click()
      await expect(page.locator('.spotlight')).toBeVisible()
      await page.goto(origin + '#/tools/sky')
      await expect(page.locator('.canvas-frame canvas')).toHaveAttribute('width', '1800')
      const color = page.getByLabel('HEX', { exact: true })
      const before = await color.inputValue()
      await check('tools')
      await style.evaluate((el) => (el.sheet.disabled = true))
      expect(await color.inputValue()).toBe(before)
      await style.evaluate((el) => (el.sheet.disabled = false))
      await page.goto(origin + '#/wallpapers')
      await expect(page.frameLocator('iframe').locator('canvas').first()).toBeVisible()
      await expect(page.getByRole('button', { name: '自动' })).toHaveAttribute('aria-pressed', 'true')
      await check('pond')
      await page.getByRole('button', { name: '月夜' }).click()
      await expect(page.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
    }
    console.log(width, capture ? 'A–D and sections' : 'D', 'OK')
    await page.close()
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
