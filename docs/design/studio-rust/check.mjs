// Offline build checks following scripts/check-studio.mjs. Pass --review only when testing the archived review build.
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'

const host = 'https://studio.test'
const root = host + (process.argv.includes('--review') ? '/arcade-review/' : '/')
const game = host + '/rust-sea-bridge/?route=stage'
const bridge = process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'offline/rust-sea-bridge/'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const [width, height, mobile, theme] of [
    [1440, 900, false, 'light'], [375, 812, true, 'dark'], [390, 844, true, 'light'],
    [844, 390, true, 'light'], [1024, 768, false, 'dark'], [320, 568, true, 'dark'],
  ]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile,
      offline: true, locale: 'zh-CN', colorScheme: theme })
    page.setDefaultTimeout(4500)
    const errors = []
    let loads = 0
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', async r => {
      const url = new URL(r.request().url())
      const match = url.pathname.match(/^\/(?:(arcade-review|rust-sea-bridge)\/)?(assets\/[\w.-]+)?$/)
      if (url.origin !== host || !match) { errors.push(url.href); return r.abort() }
      const rust = match[1] === 'rust-sea-bridge'
      if (rust && !match[2]) loads++
      return r.fulfill({ path: (rust ? bridge : 'dist-studio/') + (match[2] || 'index.html') })
    })
    async function inspect(name) {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].filter(i => i.offsetWidth).map(i => i.decode()))
      })
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (process.env.PROOF) await page.screenshot({ path: process.env.PROOF + '/' + name + '-' + width + '.jpg',
        quality: 90, fullPage: name === 'home' || name === 'hall', animations: 'disabled' })
    }
    await page.goto(root)
    await expect(page.locator('.feature.arcade h2')).toHaveText('锈海快线')
    await inspect('home')
    await page.locator('.portal.arcade').click()
    await expect(page.locator('.spotlight h2')).toHaveText(['锈海快线','退潮以后'])
    await inspect('hall')
    assert.equal(loads, 0)
    await page.locator('.spotlight .action').first().click()
    await expect(page).toHaveURL(root + '#/arcade/rust-sea')
    const frame = page.frameLocator('.rust-play iframe')
    await expect(frame.locator('#primary')).toBeVisible()
    await expect(frame.locator('#station')).toContainText('拆船滩')
    await expect(frame.locator('#primary')).toContainText('开始游戏')
    await expect(frame.locator('#screen')).toBeHidden()
    await expect(page.locator('.ws-open')).toBeVisible()
    const records = frame.locator('#records')
    if (await records.count()) {
      await records.click()
      await expect(frame.locator('#recordBook')).toBeVisible()
      await inspect('records')
      await frame.locator('#recordBook button').click()
    }
    await inspect('title')
    await page.locator('.ws-open').click()
    await expect(page.locator('.ws-close')).toBeVisible()
    await inspect('full')
    if (width < height) {
      await page.locator('.ws-turn').click()
      await expect(page.locator('[data-turn="1"]')).toHaveCount(1)
      await inspect('turn')
      await page.locator('.ws-flip').click()
      await expect(page.locator('[data-turn="-1"]')).toHaveCount(1)
    }
    await frame.locator('#primary').click()
    await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode','playing')
    await page.locator('.ws-close').click()
    await expect(page.locator('.ws-open')).toBeVisible()
    await inspect('return')
    await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode','playing')
    if (!mobile) {
      await page.keyboard.press('p')
      await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode','paused')
      await page.keyboard.press('p')
    } else {
      await frame.locator('#jump').tap()
    }
    await page.locator('.ws-open').click()
    await expect(page.locator('.ws-close')).toBeVisible()
    await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode','playing')
    await page.locator('.ws-close').click()
    await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode','playing')
    console.log(width, 'fullscreen and focus OK')
    assert.equal(loads, 1)
    await page.locator('.arcade-trail a').click()
    await expect(page.locator('.spotlight')).toHaveCount(2)
    await expect(page.locator('iframe')).toHaveCount(0)
    await page.locator('.spotlight .action').last().click()
    await expect(page.locator('.tide-board')).toBeVisible()
    await page.goto(game)
    await expect(page.locator('#primary')).toBeVisible()
    await expect(page.locator('#screen')).toBeVisible()
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
