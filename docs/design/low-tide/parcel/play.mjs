// Run with Node 24 after npm run offline:works. Use the real standalone
// file without a server, a debug level picker or access to the game state.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'
import { routes } from '../../../../tests/tide-routes.ts'

const file = await readFile('offline/works/LowTide.html', 'utf8')
const cases = [
  // Aim times in milliseconds since the first animation frame in 落日湾.
  // The feather saves enough time for a ninth cast at the left nugget.
  { width: 375, draw: .2, name: '羽毛', times: [192, 4334, 8334, 10509, 13675, 17163, 21838, 24255, 27105],
    score: 3740, end: 13460 },
  // Miss just before the buzzer. The gull still brings in the last 65.
  { width: 1344, draw: .8, name: '小鱼干', times: [192, 6671, 10671, 12846, 16013, 19500, 24175, 26509],
    score: 3625, end: 13345 },
]
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const { width, draw, name, times, score, end } of cases) {
    const mobile = width === 375
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 812 : 1000 }, offline: true, hasTouch: mobile, isMobile: mobile,
    })
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (/^(https?|file):/.test(r.url())) errors.push(r.url()) })
    const button = name => page.getByRole('button', { name, exact: true })
    await page.clock.install({ time: new Date(2026, 6, 1, 12) })
    await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
    await page.setContent(file)
    await button('开始游戏').click()
    for (const [i, frames] of routes.entries()) {
      await expect(page.locator('canvas')).toBeVisible()
      await expect(page.locator('.tide-gift')).toHaveCount(i === 2 ? 1 : 0)
      await page.clock.fastForward(16)
      let previous = 0
      for (const now of i === 2 ? times : frames.map(f => f * 16)) {
        await page.clock.fastForward(now - previous)
        await page.keyboard.press('Space')
        previous = now
      }
      await page.clock.fastForward(40000)
      if (i === 7) {
        await expect(page.locator('.tide-sum')).toContainText(String(end))
        break
      }
      if (i === 2) await expect(page.getByRole('dialog')).toContainText('余额 ' + score + ' 元')
      await button('去小卖部').press('Enter')
      if (i === 1) {
        await page.locator('.tide-goods.parcel').click()
        const original = await page.evaluateHandle(() => Math.random)
        await page.evaluate(n => { Math.random = () => n }, draw)
        await button('结账').press('Enter')
        await page.evaluate(fn => { Math.random = fn }, original)
        await original.dispose()
        await page.clock.fastForward(1200)
        await expect(page.locator('.tide-detail')).toContainText(name)
      }
      await button('下一关').press('Enter')
      if (i !== 1) await page.clock.fastForward(630)
    }
    assert.deepEqual(errors, [])
    console.log(width, name, score, end, 'offline, all eight stages passed')
    await page.close()
  }
} finally {
  await browser.close()
}
