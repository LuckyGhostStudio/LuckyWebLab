// Exercise the actual exported bundle without network access or a development server.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { chromium, expect } from '@playwright/test'
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
const base = 'https://art.localhost/switchyard-art/'
const output = process.env.SWITCHYARD_SHOTS
const errors = []
async function shot(page, name) {
  if (output) await page.screenshot({ path: join(output, name + '.png'), fullPage: true })
}
try {
  for (const [width, height] of [
    [1366, 840],
    [390, 844],
    [320, 568],
    [844, 390],
    [1024, 768],
  ]) {
    const mobile = width < 1000
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      offline: true,
    })
    page.setDefaultTimeout(4500)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.route('**/*', (route) => {
      const uri = route.request().url()
      if (!uri.startsWith(base)) {
        errors.push(uri)
        return route.abort()
      }
      const rel = uri.slice(base.length).split('#')[0] || 'index.html'
      return route.fulfill({ path: join('offline/switchyard-art', rel) })
    })
    await page.goto(base + '#B')
    const mode = page.locator('#scenes')
    await expect(page.locator('h1')).toHaveText('逆风邮差')
    const check = async () => {
      await expect(page.locator('#load')).toBeHidden()
      await page.locator('#portrait').evaluate((img) => img.decode())
      const wide = await page.evaluate(() => document.documentElement.scrollWidth)
      expect(wide).toBeLessThanOrEqual(width + 1)
      const ratio = await page.locator('figure.active canvas').evaluate((c) => c.clientWidth / c.clientHeight)
      expect(ratio).toBeCloseTo(16 / 9, 1)
      const controls = await page.locator('.controls').evaluate((el) => el.scrollWidth - el.clientWidth)
      expect(controls).toBeLessThanOrEqual(1)
    }
    for (const [index, key] of ['A', 'B', 'C'].entries()) {
      await page.locator('.switcher button').nth(index).click()
      await expect(page.locator('#mark')).toHaveText(key)
      await expect(page.locator('li')).toHaveCount(8)
      expect(page.url()).toBe(base + '#' + key)
      await check()
      await expect(page.locator('#seek')).toHaveValue('113')
      if (width === 1366 || width === 390) await shot(page, key + '-' + width)
      if (width === 1366 && output) await mode.screenshot({ path: join(output, key + '-scene.png') })
    }
    await page.locator('#multi').click()
    await expect(page.locator('figure:visible')).toHaveCount(3)
    await check()
    if (width === 1366 || width === 390) await shot(page, 'multi-' + width)
    await page.locator('#zoom').click()
    await check()
    await page.locator('#zoom').click()
    await page.locator('canvas').nth(1).click()
    await expect(page.locator('figure:visible')).toHaveCount(1)
    await expect(page.locator('h1')).toHaveText('逆风邮差')
    await page.locator('#zoom').click()
    await expect(page.locator('body')).toHaveClass(/zoom/)
    await check()
    await page.keyboard.press('Escape')
    await expect(page.locator('body')).not.toHaveClass(/zoom/)
    for (const frame of [28, 113, 196, 473]) {
      await page.locator('[data-frame="' + frame + '"]').click()
      await expect(page.locator('#seek')).toHaveValue(String(frame))
      if (width === 1366 && output) await mode.screenshot({ path: join(output, 'preset-' + frame + '.png') })
    }
    await page.keyboard.press('ArrowLeft')
    await expect(page.locator('#seek')).toHaveValue('472')
    await page.locator('#restart').click()
    await expect(page.locator('output')).not.toHaveText('0.0s')
    await page.locator('#play').click()
    await expect(page.locator('#play')).toHaveAttribute('aria-label', '播放')
    const pause = await page.locator('#seek').inputValue()
    await page.keyboard.press('a')
    await expect(page.locator('#seek')).toHaveValue(pause)
    await page.locator('#speed').click()
    await expect(page.locator('#speed')).toHaveText('1×')
    await expect(page.locator('#trial')).toHaveAttribute('href', '../switchyard/')
    await page.close()
    console.log(width, height, 'OK')
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
