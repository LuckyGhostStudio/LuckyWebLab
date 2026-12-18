import { expect, test, type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { castPath, pivot, Round, shopAfter, stages, type Piece } from '../src/arcade/low-tide/game'

import { checkout } from '../src/arcade/low-tide/supplies'

test.use({ baseURL: 'http://127.0.0.1:4174' })

function aim(r: Round, accept: (p: Piece) => boolean) {
  for (let i = 0; i < 300 && !r.done; i++) {
    const { piece } = castPath(r.pieces, r.angle)
    if (piece && accept(piece) && Math.abs(Math.atan2(piece.x - pivot.x, piece.y - pivot.y) - r.angle) < .035) {
      return piece
    }
    r.advance(.016)
  }
  throw new Error('No clear shot in ' + r.stage.name)
}

function reel(r: Round) {
  for (let i = 0; i < 500 && !r.done && r.phase !== 'aim'; i++) r.advance(.016)
  expect(r.done || r.phase === 'aim').toBe(true)
}

test('沿途先碰先抓，收线锁定方向，暂停冻结本局', () => {
  const r = new Round(1)
  const large = r.pieces.find(p => p.kind === 'large')!
  const angle = Math.atan2(large.x - pivot.x, large.y - pivot.y)
  const front = castPath(r.pieces, angle).piece!
  expect(front.kind).toBe('small')
  expect(castPath(r.pieces.filter(p => p !== front), angle).piece).toBe(large)
  aim(r, p => p === front)
  const fired = r.angle
  expect(r.elapsed).toBe(0)
  r.fire()
  r.advance(.28)
  r.fire()
  expect(r.throws).toBe(1)
  expect(r.angle).toBe(fired)
  expect(r.held).toBe(front)
  expect(r.score).toBe(0)
  const time = r.time
  r.paused = true
  r.advance(60)
  expect(r.time).toBe(time)
  r.paused = false
  reel(r)
  expect(r.score).toBe(front.points)
  expect(castPath(r.pieces, angle).piece).toBe(large)
  r.fire()
  reel(r)
  expect(r.score).toBe(front.points + large.points)
  expect(r.elapsed - time).toBeGreaterThan(3)
})

test('没出手不计时，零秒前的最后一钩仍可过关，超时可原样再来', () => {
  const r = new Round(0)
  r.advance(90)
  expect(r.remaining).toBe(30)
  for (const x of [1145, 207, 500, 779, 691]) {
    aim(r, p => p.x === x)
    r.fire()
    reel(r)
  }
  expect(r.score).toBeLessThan(r.stage.target)
  while (r.remaining > r.stage.period) r.advance(r.stage.period)
  const last = aim(r, p => p.kind === 'large')
  expect(last.points + r.score).toBeGreaterThanOrEqual(r.stage.target)
  r.fire()
  r.advance(r.remaining + .01)
  expect(r.done).toBe(false)
  reel(r)
  expect(r.phase).toBe('won')
  const retry = new Round(0)
  const layout = [...retry.pieces]
  retry.fire()
  retry.advance(40)
  expect(retry.phase).toBe('lost')
  expect(new Round(0).pieces).toEqual(layout)
  expect(new Round(0).score).toBe(0)
})

test('空钩收回时张开，不影响下一次抓取', () => {
  const r = new Round(0)
  while (castPath(r.pieces, r.angle).piece && r.time < r.stage.period) r.advance(.01)
  const count = r.pieces.length
  r.fire()
  reel(r)
  expect(r.score).toBe(0)
  expect(r.grip).toBe(0)
  expect(r.pieces).toHaveLength(count)
  const piece = aim(r, p => p.rock)
  r.fire()
  reel(r)
  expect(r.score).toBe(piece.points)
})

// Frame numbers at 16 ms per frame. Only elapsed time and the cast button
// are supplied, without changing the pieces, the aim or the clock limit.
const routes = [
  [35, 232, 340, 630],
  [75, 190, 292, 485, 645, 718, 817, 1092],
  [14, 362, 555, 666, 826, 965, 1072, 1345],
  [3, 127, 331, 453, 561, 679, 837, 903],
  [97, 203, 307, 433, 582, 855],
  [29, 227, 352, 490, 615, 831, 1105],
  [122, 231, 341, 490, 599, 731, 1081],
  [5, 99, 196, 398, 626, 722, 829, 986],
]

for (const [index, stage] of stages.entries()) {
  test(stage.name + '以上关目标余额开局能无道具过关，分帧不影响结果', () => {
    const cash = index ? stages[index - 1].target : 0
    const totals = [16, 32, 1000].map(step => {
      const r = new Round(index, undefined, { cash, powder: 0 })
      let now = 0
      for (const frame of routes[index]) {
        const until = frame * 16
        while (now < until) {
          const advance = Math.min(step, until - now)
          r.advance(advance / 1000)
          now += advance
        }
        expect(r.phase).toBe('aim')
        r.fire()
      }
      r.advance(40)
      expect(r.phase).toBe('won')
      expect(r.score).toBeGreaterThanOrEqual(stage.target)
      return r.score
    })
    expect(new Set(totals).size).toBe(1)
  })
}

test('达标后继续赚钱，计时结束前不弹结算', () => {
  const r = new Round(0)
  for (const x of [1145, 779, 564, 207]) {
    aim(r, p => p.x === x)
    r.fire()
    reel(r)
  }
  expect(r.score).toBe(895)
  expect(r.phase).toBe('aim')
  aim(r, p => p.kind === 'small')
  r.fire()
  reel(r)
  expect(r.score).toBe(1010)
  expect(r.done).toBe(false)
  r.advance(r.remaining)
  expect(r.phase).toBe('won')
  r.fire()
  expect(r.throws).toBe(5)
})

test('按实有余额结账，临时道具只用一关，剩余炸药可带走', () => {
  const first = shopAfter(0, 800, 1)
  expect(checkout(first, ['gear', 'powder'])?.cash).toBe(600)
  const order = ['gear', 'glass', 'ore'] as const
  expect(checkout(shopAfter(2, 3470, 0), [...order])?.cash).toBe(3145)
  expect(checkout(shopAfter(2, 380, 0), [...order, 'powder'])?.cash).toBe(0)
  expect(checkout(shopAfter(2, 379, 0), [...order, 'powder'])).toBeNull()
  expect(checkout(first, ['powder', 'powder'])).toBeNull()
  expect(checkout(first, ['glass'])).toBeNull()
  const shop = shopAfter(2, 3700, 1)
  const kit = checkout(shop, ['powder', 'gear', 'ore', 'glass'])!
  const plain = new Round(3), r = new Round(3, undefined, kit)
  expect(r.score).toBe(3320)
  expect(r.powder).toBe(2)
  expect(kit.cash).toBe(3320)
  r.pieces.forEach((p, i) => {
    expect(p.points - plain.pieces[i].points).toBe(p.rock ? 95 : p.kind === 'gem' ? 135 : 0)
    expect(p.speed).toBeCloseTo(plain.pieces[i].speed * 1.4)
  })
  r.detonate()
  expect(r.powder).toBe(2)
  aim(r, p => p.rock)
  r.fire()
  while (r.phase === 'out') r.advance(.016)
  expect(r.canBlast).toBe(true)
  r.paused = true
  r.detonate()
  expect(r.powder).toBe(2)
  r.paused = false
  r.detonate()
  r.detonate()
  reel(r)
  expect(r.powder).toBe(1)
  expect(r.score).toBe(3320)
  expect(r.landed).toBe(0)
  expect(kit.powder).toBe(2)
  const reopened = checkout(shopAfter(3, 4900, r.powder), [])!
  expect(reopened).toEqual({ cash: 4900, powder: 1, glass: false, gear: false, ore: false })
})

async function openRound(page: Page) {
  await page.getByRole('button', { name: '开始游戏' }).click()
  await expect(page.locator('.tide-stage canvas')).toBeVisible()
}

test('游戏厅能进入试玩，触摸或键盘均可暂停、重来和返回', async ({ page, isMobile }) => {
  expect(existsSync('dist/tide.html')).toBe(false)
  expect(readFileSync('dist/index.html', 'utf8')).not.toContain('退潮以后')
  await page.goto('/studio.html#/arcade')
  await page.getByRole('link', { name: '开始试玩' }).click()
  await expect(page).toHaveTitle(/退潮以后/)
  await expect(page.locator('.masthead')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByRole('button', { name: '静音' }).click()
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  await page.getByRole('button', { name: '怎么玩' }).click()
  await expect(page.getByRole('dialog', { name: '怎么玩' })).toBeVisible()
  await page.keyboard.press('Escape')
  await openRound(page)
  const canvas = page.locator('canvas')
  const button = page.locator('.tide-controls button')
  if (isMobile) await button.tap()
  else await page.keyboard.press('Space')
  await expect(button).toBeDisabled()
  await page.keyboard.press('p')
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await page.keyboard.press('r')
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
  if (isMobile) await canvas.tap()
  else await canvas.click()
  await expect(button).toBeDisabled()
  await page.keyboard.press('r')
  await expect(button).toBeEnabled()
  if (isMobile) await page.setViewportSize({ width: 844, height: 390 })
  await expect(button).toBeInViewport({ ratio: 1 })
  await expect(canvas).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: '暂停' }).click()
  await page.getByRole('button', { name: '回标题' }).click()
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.getByText('对比三张概念图')).toBeVisible()
})

test('独立页首钩计时，时间耗尽后可以一键重试', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  await openRound(page)
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await page.clock.runFor(100)
  await page.clock.fastForward(40000)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await page.keyboard.press('ArrowDown')
  await page.clock.fastForward(31000)
  await expect(page.getByRole('button', { name: '再来一次' })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
})

async function enterShop(page: Page, url: string) {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto(url)
  await openRound(page)
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await page.clock.fastForward(16)
  let last = 0
  for (const frame of routes[0]) {
    await page.clock.fastForward((frame - last) * 16)
    await page.keyboard.press('Space')
    last = frame
  }
  await page.clock.fastForward(5000)
  await expect(canvas).toHaveAttribute('aria-label', /余额 895/)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(25000)
  await expect(page.getByRole('dialog', { name: '过关啦' })).toContainText('余额 895 元')
  await page.keyboard.press('Space')
  await expect(page.getByRole('dialog', { name: '关间小卖部' })).toBeVisible()
  return canvas
}

test('小卖部只在游戏框内打开，站点返回链接可用', async ({ page }) => {
  await enterShop(page, '/studio.html#/arcade/low-tide')
  const shop = page.getByRole('dialog')
  await expect(shop.getByRole('button', { name: '下一关' })).toBeInViewport({ ratio: 1 })
  expect(await shop.evaluate(node => {
    const box = node.getBoundingClientRect()
    const board = node.closest('.tide-board')!.getBoundingClientRect()
    return board.left <= box.left && board.top <= box.top && board.right >= box.right && board.bottom >= box.bottom
  })).toBe(true)
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.getByText('对比三张概念图')).toBeVisible()
})

test('商店扣款一次，重试沿用本关开局，失败可重选道具', async ({ page }) => {
  const canvas = await enterShop(page, '/tide.html')
  const shop = page.getByRole('dialog')
  await expect(shop).toBeVisible()
  await expect(shop.getByRole('button', { name: /放大镜/ })).toHaveCount(0)
  await shop.getByRole('button', { name: /炸药/ }).press('Enter')
  await expect(shop).toContainText('余额 840 元')
  await expect(shop).not.toContainText(/预留|还需|目标|碎石滩/)
  await shop.getByRole('button', { name: /快卷轴/ }).click()
  await shop.getByRole('button', { name: /选矿册/ }).click()
  await expect(shop).toContainText('余额 620 元')
  await shop.getByRole('button', { name: /选矿册/ }).click()
  await shop.getByRole('button', { name: /快卷轴/ }).click()
  await shop.getByRole('button', { name: '下一关' }).press('Enter')
  await expect(canvas).toHaveAttribute('aria-label', /余额 840，目标 1900/)
  await page.keyboard.press('r')
  await expect(canvas).toHaveAttribute('aria-label', /余额 840，目标 1900/)
  await expect(page.locator('.tide-powder')).toHaveAccessibleName('炸药 ×1')
  await page.clock.fastForward(16)
  await page.keyboard.press('ArrowDown')
  await page.clock.fastForward(38000)
  await page.getByText('重选道具').press('Enter')
  await expect(shop).toContainText('余额 895 元')
  await shop.getByRole('button', { name: '下一关' }).press('Enter')
  await expect(canvas).toHaveAttribute('aria-label', /余额 895，目标 1900/)
  await expect(page.locator('.tide-powder')).toHaveCount(0)
})

test('站点弹窗独占按键，关闭后继续本局，不会误发一钩', async ({ page }) => {
  await page.goto('/studio.html#/arcade/low-tide')
  await openRound(page)
  await page.keyboard.press('Space')
  await page.getByRole('button', { name: '关于' }).click()
  const about = page.getByRole('dialog', { name: '关于 LuckyWebLab' })
  await expect(about).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(about).not.toBeVisible()
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await expect(page.locator('canvas')).toBeFocused()
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.getByText('对比三张概念图')).toBeVisible()
})

test('完整八关走同一入口，商店按货单陈列，末关直接重新开始', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  await openRound(page)
  for (const [i, route] of routes.entries()) {
    await page.clock.fastForward(16)
    let last = 0
    for (const frame of route) {
      await page.clock.fastForward((frame - last) * 16)
      await page.keyboard.press('Space')
      last = frame
    }
    await page.clock.fastForward(40000)
    await expect(page.getByRole('dialog', { name: '过关啦' })).toBeVisible()
    if (i === stages.length - 1) break
    await page.getByRole('button', { name: '去小卖部' }).press('Enter')
    const shop = page.getByRole('dialog', { name: '关间小卖部' })
    await expect(shop.getByRole('button', { name: /放大镜/ })).toHaveCount(i < 2 ? 0 : 1)
    await shop.getByRole('button', { name: '下一关' }).press('Enter')
  }
  await page.getByRole('button', { name: '从头再玩' }).press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
})
