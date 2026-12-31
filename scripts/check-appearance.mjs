// Run against dist-studio, without a server or an external connection.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'

const origin = 'https://studio.test/'
const output = 'docs/reviews/studio-night/'
const save = process.argv.includes('--proof')
if (save) await mkdir(output, { recursive: true })
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const width of [1440, 375]) {
    const errors = []
    const phone = width === 375
    const page = await browser.newPage({
      viewport: { width, height: phone ? 812 : 900 }, colorScheme: 'dark',
      hasTouch: phone, isMobile: phone, offline: true, locale: 'zh-CN',
    })
    page.setDefaultTimeout(10000)
    page.on('pageerror', error => errors.push(error.message))
    const skies = []
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin + '/' !== origin || !/^\/(assets\/[\w.-]+)?$/.test(url.pathname)) {
        errors.push(url.pathname)
        return route.abort()
      }
      if (/^\/assets\/(wind|breeze)-/.test(url.pathname)) skies.push(url.pathname)
      return route.fulfill({ path: 'dist-studio/' + (url.pathname.slice(1) || 'index.html') })
    })
    await page.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { value: false })
      document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') window.initialTheme = document.documentElement.dataset.theme
      })
    })
    const trigger = page.locator(phone ? '.burger' : '.look-toggle')
    const panel = page.getByRole('group', { name: '网站外观' })
    const theme = async value => {
      await expect(page.locator('html')).toHaveAttribute('data-theme', value)
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', value === 'dark' ? '#161f34' : '#fffcf3')
    }
    async function choose(title) {
      if (!await panel.isVisible()) await trigger.click()
      const button = panel.getByRole('button', { name: title })
      if (phone) await button.tap()
      else await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
    async function capture(name) {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].filter(el => el.offsetWidth).map(el => el.decode()))
      })
      if (save) await page.screenshot({ path: output + name + '-' + width + '.jpg', fullPage: true, quality: 90, animations: 'disabled' })
    }
    const sky = page.locator('.sky')
    const source = () => sky.evaluate(img => img.currentSrc)
    await page.goto(origin)
    await theme('dark')
    await expect(sky).toBeVisible()
    await capture('home')
    expect(await page.evaluate(() => window.initialTheme)).toBe('dark')
    expect(skies).toHaveLength(1)
    expect(skies[0]).toContain(phone ? 'breeze-night-' : 'wind-night-')
    await trigger.press('Enter')
    await expect(panel.getByText('跟随系统')).toHaveAttribute('aria-pressed', 'true')
    await choose('暗色')
    await page.emulateMedia({ colorScheme: 'light' })
    await page.reload()
    await theme('dark')
    expect(await page.evaluate(() => window.initialTheme)).toBe('dark')
    await trigger.click()
    await capture('menu')
    await choose('跟随系统')
    await theme('light')
    await expect.poll(source).not.toContain('-night-')
    await page.emulateMedia({ colorScheme: 'dark' })
    await theme('dark')
    await expect.poll(source).toContain('-night-')
    await choose('浅色')
    await theme('light')
    await page.reload()
    expect(await page.evaluate(() => window.initialTheme)).toBe('light')
    await choose('暗色')
    await theme('dark')
    await trigger.click()
    await page.locator('.hello h1').click({ position: { x: 1, y: 1 } })
    await expect(panel).toBeHidden()
    if (!phone) {
      for (const w of [320, 360, 390, 670, 671, 768, 940, 941, 1024, 1101, 1920, 1440]) {
        await page.setViewportSize({ width: w, height: 900 })
        const toggle = page.locator(w <= 940 ? '.burger' : '.look-toggle')
        await toggle.click()
        await expect(panel).toBeInViewport({ ratio: 1 })
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('.bar nav a')].every(a => a.offsetHeight < 64))).toBe(true)
        await toggle.click()
      }
    }
    // Keep a specific picked pixel, the same iframe and the same in-progress round.
    await page.locator('.portal.tools').click()
    const canvas = page.locator('.canvas-frame canvas')
    await expect(canvas).toHaveAttribute('width', '1800')
    await canvas.click({ position: { x: 17, y: 26 } })
    const readings = () => page.locator('.code input').evaluateAll(nodes => nodes.map(el => el.value))
    const before = await readings()
    expect(before).toHaveLength(2)
    await choose('浅色')
    expect(await readings()).toEqual(before)
    await page.goto(origin + '#/wallpapers')
    const pool = page.frameLocator('iframe').locator('canvas').first()
    await expect(pool).toBeVisible()
    await pool.evaluate(el => { el.dataset.probe = 'same' })
    const day = page.getByRole('button', { name: '晴昼' })
    await day.click()
    await choose('暗色')
    await expect(day).toHaveAttribute('aria-pressed', 'true')
    await expect(pool).toHaveAttribute('data-probe', 'same')
    await page.getByRole('button', { name: '使用与校验' }).click()
    await expect(page.locator('.garden-dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.goto(origin + '#/arcade/low-tide')
    await page.getByRole('button', { name: '开始游戏' }).click()
    const game = page.locator('.tide-board canvas')
    await game.click()
    await page.keyboard.press('p')
    const paused = page.getByRole('dialog', { name: '暂停' })
    await expect(paused).toBeVisible()
    const frame = await game.elementHandle()
    await choose('浅色')
    await expect(paused).toBeVisible()
    expect(await frame.evaluate(el => el.isConnected)).toBe(true)
    await choose('暗色')
    await page.locator('.ws-open').click()
    await expect(page.locator('header')).toHaveAttribute('inert', '')
    if (phone) {
      await page.locator('.ws-turn').click()
      await page.locator('.ws-flip').click()
      await expect(page.locator('.ws-surface')).toBeInViewport({ ratio: .99 })
    }
    await page.locator('.ws-close').click()
    await expect(paused).toBeVisible()
    await page.locator('.arcade-trail a').click()
    await expect(page.locator('.spotlight')).toHaveCount(2)
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Unavailable', 'SecurityError') },
    }))
    await page.goto(origin + '?blocked=1')
    await choose('浅色')
    await theme('light')
    await choose('暗色')
    await theme('dark')
    expect(errors).toEqual([])
    await page.close()
    console.log(width, 'theme, isolation, fullscreen and blocked storage OK')
  }
} finally {
  await browser.close()
}
