// Run after build:rehearsal. No storage seeds or live requests. Each new tab
// shares only the browser context, never the previous game's in-memory state.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { routes } from '../tests/tide-routes.ts'

const origin = 'https://tide.test'
const game = origin + '/#/arcade/low-tide'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const context = await browser.newContext({
    offline: true, serviceWorkers: 'block', locale: 'zh-CN',
    viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true,
  })
  const errors = []
  let gullRequests = 0
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin || !/^\/(low-tide\.html|assets\/[\w.-]+)?$/.test(url.pathname)) {
      errors.push(url.href)
      return route.abort()
    }
    if (url.pathname.startsWith('/assets/gull-') && ++gullRequests === 1) return route.abort()
    return route.fulfill({ path: 'dist-rehearsal/' + (url.pathname.slice(1) || 'index.html') })
  })
  const button = (page, name) => page.getByRole('button', { name, exact: true })
  const tap = (page, name) => button(page, name).tap()
  async function open(url = game) {
    const page = await context.newPage()
    page.on('pageerror', e => errors.push(e.message))
    await context.clock.fastForward(1000)
    await page.goto(url)
    await expect(page).toHaveURL(game)
    await tap(page, '开始游戏')
    return page
  }
  // Keep one monotonic clock across all tabs, including the two held open.
  await context.clock.install({ time: new Date(2026, 6, 1, 12) })
  await context.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  const first = await open(origin + '/low-tide.html?utm_source=x')
  for (const [i, shots] of routes.slice(0, 2).entries()) {
    await first.locator('.tide-intro').tap()
    await first.clock.fastForward(300)
    await expect(button(first, '出钩')).toBeEnabled()
    await first.clock.fastForward(16)
    let last = 0
    for (const frame of shots) {
      await first.clock.fastForward((frame - last) * 16)
      await tap(first, '出钩')
      last = frame
    }
    await first.clock.fastForward(40000)
    await expect(button(first, '去小卖部')).toBeVisible()
    if (i === 0) {
      await tap(first, '去小卖部')
      await tap(first, '下一关')
      await first.clock.fastForward(630)
    }
  }
  assert.equal(gullRequests, 0)
  await first.close()

  const shop = await open()
  await tap(shop, '加载失败，点此重试')
  await expect(shop.locator('.tide-memo')).toContainText('第三关前小卖部')
  assert.equal(gullRequests, 2)
  await tap(shop, '接着玩')
  await expect(shop.locator('.tide-wallet')).toContainText('2150')
  await shop.locator('.parcel').tap()
  await tap(shop, '结账')
  await expect(shop.locator('.tide-shop')).toHaveAttribute('data-sale', 'opening')
  await shop.close()

  const receipt = await open()
  await tap(receipt, '接着玩')
  await expect(receipt.locator('.tide-wallet')).toContainText('2105')
  const gift = await receipt.locator('.tide-detail b').innerText()
  assert.ok(['小鱼干', '羽毛'].includes(gift))
  await tap(receipt, '下一关')
  await expect(receipt.locator('.tide-gift')).toHaveAccessibleName(new RegExp(gift))
  await receipt.close()

  const older = await open()
  await expect(older.locator('.tide-memo')).toContainText('第三关落日湾')
  await tap(older, '从头开始')
  const newer = await open()
  await tap(newer, '接着玩')
  await expect(newer.locator('.tide-stage canvas')).toHaveAccessibleName(/落日湾.*余额 2105.*剩余 27 秒/)
  await expect(newer.locator('.tide-gift')).toHaveAccessibleName(new RegExp(gift))
  await newer.locator('.tide-intro').tap()
  await context.clock.fastForward(300)
  await context.clock.fastForward(16)
  await tap(newer, '出钩')
  await context.clock.fastForward(40000)
  await expect(button(newer, '重选道具')).toBeVisible()
  await tap(older, '从头开始')
  await expect(older.locator('.tide-notice')).toContainText('其他页面')
  await older.close()
  await newer.close()

  const final = await open()
  await expect(button(final, '重选道具')).toBeVisible()
  await tap(final, '接着玩')
  await expect(final.locator('.tide-gift')).toHaveAccessibleName(new RegExp(gift))
  await expect(final.locator('.tide-stage canvas')).toHaveAccessibleName(/落日湾.*余额 2105.*剩余 27 秒/)
  await final.getByRole('link', { name: '返回童年游戏厅' }).tap()
  await expect(final.getByRole('link', { name: '开始试玩' })).toBeVisible()
  assert.deepEqual(errors, [])
  console.log('Share entry, tab close, failed artwork, paid parcel, stale restart and return passed')
} finally { await browser.close() }
