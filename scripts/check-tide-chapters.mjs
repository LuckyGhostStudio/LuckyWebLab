// Run after npm run build:rehearsal. Exercise the compiled game's normal
// entry and persistent seals, without touching live sites or real saves.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { routes, secondRoutes } from '../tests/tide-routes.ts'

const origin = 'https://tide.test/'
const game = origin + '#/arcade/low-tide'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({
    offline: true, serviceWorkers: 'block', locale: 'zh-CN',
    viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true,
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin + '/' !== origin || !/^\/(assets\/[\w.-]+)?$/.test(url.pathname)) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ path: 'dist-rehearsal/' + (url.pathname.slice(1) || 'index.html') })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const board = page.locator('.tide-board')
  const canvas = board.locator('.tide-stage canvas')
  const checkProgress = async (route, moon) => {
    await expect.poll(() => page.evaluate(() => ['low-tide.next-route.v1', 'low-tide.moon.v1']
      .map(key => localStorage.getItem(key)))).toEqual([route, moon])
  }
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.addInitScript(() => { Math.random = () => .5 })
  for (const trial of ['calendar', 'dusk', 'wharf', 'wreck']) {
    await page.goto(game + '?trial=' + trial)
    await button('开始游戏').tap()
    await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800/)
    await button('暂停').tap()
    await button('回标题').tap()
    await checkProgress(null, null)
  }
  await page.goto(game)
  await button('开始游戏').tap()
  for (const [day, levels] of [routes, secondRoutes].entries()) {
    for (const [i, frames] of levels.entries()) {
      await expect(canvas).toBeVisible()
      await expect(button('出钩')).toBeInViewport({ ratio: .99 })
      if (i === 0) await expect(canvas).toHaveAttribute('aria-label', day ? /余额 0，目标 1050/ : /余额 0，目标 800/)
      await expect(button('出钩')).toBeDisabled()
      await page.clock.fastForward(2150)
      await expect(board.locator('.tide-intro.leaving')).toHaveCount(1)
      await page.clock.fastForward(300)
      await expect(button('出钩')).toBeEnabled()
      await page.clock.fastForward(16)
      let last = 0
      for (const frame of frames) {
        await page.clock.fastForward((frame - last) * 16)
        await button('出钩').tap()
        last = frame
      }
      await page.clock.fastForward(42000)
      if (i < levels.length - 1) {
        await button('去小卖部').tap()
        await button('下一关').tap()
        await page.clock.fastForward(630)
      }
    }
    const ending = board.locator('.tide-ending')
    await expect(ending).toContainText(day ? '15042 元' : '13390 元')
    await checkProgress('alternate', day ? 'complete' : null)
    await page.keyboard.press('r')
    await expect(ending).toBeVisible()
    for (const b of await ending.getByRole('button').all()) await expect(b).toBeInViewport({ ratio: .99 })
    await button(day ? '回日历' : '第二天').tap()
    console.log('Day', day + 1, 'complete by touch')
  }
  await expect(board.locator('.day-2 .tide-seal')).toHaveText('八关全通')
  await page.setViewportSize({ width: 667, height: 375 })
  await page.reload()
  await button('开始游戏').tap()
  await expect(board.locator('.day-2 .tide-seal')).toHaveText('八关全通')
  await button('翻到第一天').tap()
  await button('重玩第一天').tap()
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800/)
  await board.locator('.tide-intro').tap()
  await page.clock.fastForward(300)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(16)
  await canvas.tap()
  await page.clock.fastForward(41000)
  await button('回标题').tap()
  await checkProgress('alternate', 'complete')
  await button('开始游戏').tap()
  await button('开始第二天').tap()
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 1050/)
  await page.getByRole('link', { name: '返回童年游戏厅' }).tap()
  await expect(page.getByRole('link', { name: '开始试玩' })).toBeVisible()
  assert.deepEqual(errors, [])
  console.log('Trial exclusion, rotation, reload, failed replay, unlock and navigation passed')
} finally { await browser.close() }
