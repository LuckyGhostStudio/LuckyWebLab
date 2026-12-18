import { expect, test } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { castPath, pivot, Round, stages, type Piece } from '../src/arcade/low-tide/game'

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

test('空钩收回时张开，提示轨迹不影响下一次判定', () => {
  const r = new Round(0)
  while (castPath(r.pieces, r.angle).piece && r.time < r.stage.period) r.advance(.01)
  const direction = r.angle
  const count = r.pieces.length
  r.fire()
  reel(r)
  expect(r.miss?.angle).toBe(direction)
  expect(r.score).toBe(0)
  expect(r.grip).toBe(0)
  expect(r.pieces).toHaveLength(count)
  const piece = aim(r, p => p.rock)
  r.fire()
  expect(r.miss).toBeUndefined()
  reel(r)
  expect(r.score).toBe(piece.points)
})

for (const [index, stage] of stages.entries()) {
  test(stage.name + '可以只用等候和出钩过关', () => {
    const r = new Round(index)
    while (!r.done) {
      aim(r, p => !p.rock)
      r.fire()
      reel(r)
      r.advance(.35)
    }
    expect(r.phase).toBe('won')
    expect(r.score).toBeGreaterThanOrEqual(stage.target)
  })
}

test('游戏厅能进入试玩，触摸或键盘均可暂停、重来和返回', async ({ page, isMobile }) => {
  expect(existsSync('dist/tide.html')).toBe(false)
  expect(readFileSync('dist/index.html', 'utf8')).not.toContain('退潮以后')
  await page.goto('/studio.html#/arcade')
  await page.getByRole('link', { name: '开始试玩' }).click()
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await expect(page).toHaveTitle(/退潮以后/)
  const button = page.locator('.tide-controls button')
  if (isMobile) await button.tap()
  else await page.keyboard.press('Space')
  await expect(button).toBeDisabled()
  await page.keyboard.press('p')
  await expect(page.getByText('歇一会儿')).toBeVisible()
  await page.getByRole('button', { name: '重试本关' }).click()
  await expect(canvas).toHaveAttribute('aria-label', /得分 0，目标 800，剩余 30 秒/)
  if (isMobile) await canvas.tap()
  else await canvas.click()
  await expect(button).toBeDisabled()
  await page.keyboard.press('r')
  await expect(button).toBeEnabled()
  await page.getByRole('button', { name: '静音' }).click()
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  if (isMobile) await page.setViewportSize({ width: 844, height: 390 })
  await expect(button).toBeInViewport({ ratio: 1 })
  await expect(canvas).toBeInViewport({ ratio: 1 })
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.getByText('对比三张概念图')).toBeVisible()
})

test('独立页首钩计时，时间耗尽后可以一键重试', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await page.clock.runFor(100)
  await page.clock.fastForward(40000)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await page.keyboard.press('ArrowDown')
  await page.clock.fastForward(31000)
  await expect(page.getByText('再来一次')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await expect(canvas).toHaveAttribute('aria-label', /得分 0，目标 800，剩余 30 秒/)
})
