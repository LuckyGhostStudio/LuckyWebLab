// Render the review UI offline from the unmodified source files.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ viewport: { width: 1020, height: 520 }, offline: true })
  const origin = 'https://identity.test'
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin || !/^\/(docs\/design\/identity\/avatar-window\.html|brand\/(avatars|web|masters)\/[\w-]+\.(png|svg))$/.test(url.pathname)) return route.abort()
    return route.fulfill({path: url.pathname.slice(1)})
  })
  await page.goto(origin + '/docs/design/identity/avatar-window.html')
  await page.evaluate(() => Promise.all([...document.images].map(img => img.decode())))
  for (const shape of ['圆形','方形']) {
    const toggle = page.getByRole('button',{name:shape})
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed','true')
    await expect(page.locator('.face')).toHaveCount(35)
    if (shape === '圆形') await page.locator('main').screenshot({path:fileURLToPath(new URL('home-avatars.png',import.meta.url))})
  }
} finally { await browser.close() }
