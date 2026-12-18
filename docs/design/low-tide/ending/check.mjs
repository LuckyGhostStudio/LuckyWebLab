// Regenerate 4:3 review images with --proofs. The default checks do not touch source files.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const path = file => fileURLToPath(new URL(file, import.meta.url))
const html = await readFile(path('../../../../offline/LowTide-Endings.html'), 'utf8')
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const width of [375, 1280]) {
    const phone = width === 375
    const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: phone, hasTouch: phone, offline: true })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (/^(https?|file):/.test(r.url())) errors.push(r.url().slice(0, 80)) })
    page.setDefaultTimeout(5000)
    await page.setContent(html)
    const press = selector => phone ? page.locator(selector).tap() : page.locator(selector).click()
    for (const id of 'ABC') {
      await press('nav button:nth-child(' + ('ABC'.indexOf(id) + 1) + ')')
      await page.locator('.scene.' + id + ' img').evaluate(img => img.decode())
      await page.evaluate(() => document.fonts.ready)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      const box = await page.locator('.scene').boundingBox()
      for (const button of await page.locator('.choices button').all()) {
        const rect = await button.boundingBox()
        expect(rect.y + rect.height).toBeLessThanOrEqual(box.y + box.height)
        expect(rect.height).toBeGreaterThan(40)
      }
    }
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('.scene.A')).toBeVisible()
    await press('.listen')
    await expect(page.locator('.listen')).toHaveText('停止试听')
    await page.keyboard.press('Escape')
    await expect(page.locator('.listen')).toHaveText('试听尾声')
    const game = page.frameLocator('iframe')
    await press('.again')
    await game.locator('.tide-cast').click()
    await game.locator('.tide-pause').click()
    await expect(game.getByRole('button', { name: '继续' })).toBeVisible()
    await press('.back')
    await press('nav button:nth-child(2)')
    await press('.home')
    await expect(game.getByRole('button', { name: '开始游戏' })).toBeVisible()
    await press('.back')
    await expect(page.locator('.scene.B')).toBeVisible()
    expect(errors).toEqual([])
    console.log(width, 'offline review passed')
    await page.close()
  }
  if (process.argv.includes('--proofs')) {
    const page = await browser.newPage({ viewport: { width: 1448, height: 1400 }, offline: true })
    await page.setContent(html)
    await page.addStyleTag({ content: 'main{width:1448px}.frame{border:0;border-radius:0}' })
    for (const id of 'ABC') {
      await page.locator('nav button').nth('ABC'.indexOf(id)).click()
      await page.locator('.scene.' + id + ' img').evaluate(img => img.decode())
      await page.evaluate(() => document.fonts.ready)
      await page.locator('.scene').screenshot({ path: path('proof-' + id + '.jpg'), quality: 95 })
    }
    await page.close()
  }
} finally {
  await browser.close()
}
