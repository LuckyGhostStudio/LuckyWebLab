import { expect, test, type Page } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'
import { castPath, height, pivot, reach, rest, Round, shopAfter, stages, dayTwo, dayTwoStart, dayTwoLast, wharfIndex, wreckIndex, type Piece } from '../src/arcade/low-tide/game'

import { routes, replayRoutes, secondRoutes } from './tide-routes'
import { levelMusic, sceneMusic } from '../src/arcade/low-tide/music'
import { checkout, quote } from '../src/arcade/low-tide/supplies'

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
  expect(r.settling).toBe(true)
  expect(r.reward?.piece).toBe(last)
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

test('寄居蟹只搬运原有碎金和宝石，整段路径不侵入其他物品', () => {
  for (const [index, stage] of stages.entries()) {
    const r = new Round(index)
    expect(r.pieces).toHaveLength(stage.pieces.length)
    if (index !== 1 && index !== 6) {
      expect(r.crabs).toHaveLength(0)
      continue
    }
    const cargo = r.pieces.find(p => p.carrier)!
    expect(cargo.kind).toBe(index === 1 ? 'chip' : 'gem')
    const crab = r.crabs[0].body
    const initial = cargo.x
    let clearance = Infinity
    for (let tick = 0; tick < 240; tick++) {
      for (const p of r.pieces) {
        if (p !== cargo) clearance = Math.min(clearance, Math.hypot(
          (cargo.x - p.x) / (p.radius + 55), (cargo.y + 28 - p.y) / (p.radius * .65 + 56)))
      }
      r.advance(crab.period / 240)
    }
    expect(clearance).toBeGreaterThan(1)
    expect(cargo.x).toBeCloseTo(initial)
    expect(r.remaining).toBe(stage.seconds)
  }
})

test('钩尖抵达时才碰到寄居蟹，暂停冻结，收线只入账一次，重试复位', () => {
  for (const [index, frame, amount] of [[1, 488, 65], [6, 580, 420]]) {
    const load = { glass: true, gear: true, powder: 1, cash: 100 }
    const r = new Round(index, undefined, load)
    const p = r.pieces.find(piece => piece.carrier)!
    const initial = p.x
    r.advance(frame / 240)
    const start = p.x
    r.fire()
    r.advance(.11)
    expect(r.phase).toBe('out')
    r.paused = true
    const paused = p.x
    r.advance(5)
    expect(p.x).toBe(paused)
    r.paused = false
    while (r.phase === 'out') r.advance(1 / 240)
    expect(r.held).toBe(p)
    expect(r.pieces).not.toContain(p)
    expect(p.x).not.toBeCloseTo(start)
    expect(p.x).toBeCloseTo(r.crabs[0].body.position(r.time))
    expect(r.crabs[0].body.caughtAt).toBe(r.time)
    const landedAt = p.x
    expect(r.score).toBe(100)
    reel(r)
    r.advance(2)
    expect(p.x).toBe(landedAt)
    expect(r.score).toBe(100 + amount)
    expect(r.landed).toBe(1)
    expect(r.reward!.piece).toBe(p)
    expect(new Round(index, undefined, load).crabs[0].body.x).toBe(initial)
  }
})

test('丢弃寄居蟹的货物不会得分，压哨钩可正常过关', () => {
  for (const discard of [true, false]) {
    const r = new Round(1, undefined, { cash: 1835, powder: 1 })
    r.advance(488 / 240)
    r.elapsed = r.stage.seconds - .04
    r.fire()
    r.advance(.36)
    expect(r.held?.carrier).toBe(r.crabs[0].body)
    expect(r.remaining).toBe(0)
    expect(r.done).toBe(false)
    if (discard) r.detonate()
    r.advance(4)
    expect(r.phase).toBe(discard ? 'lost' : 'won')
    expect(r.powder).toBe(discard ? 0 : 1)
    expect(r.landed).toBe(discard ? 0 : 1)
    expect(r.score).toBe(discard ? 1835 : 1900)
  }
})

test('八关所有物品离静止钩尖都留有至少 0.1 秒的伸绳空间', () => {
  for (const i of stages.keys()) {
    const r = new Round(i)
    // The ellipse support along its centre line bounds the first contact
    // from below, even for an off-centre shot or a previously hidden piece.
    for (const p of r.pieces) {
      const x = p.x - pivot.x, y = p.y - pivot.y
      const d = Math.hypot(x, y)
      const edge = Math.hypot(x * (p.radius + 12), y * (p.radius * .63 + 10)) / d
      expect(d - edge - rest - reach, r.stage.name + ' x=' + p.x).toBeGreaterThanOrEqual(114)
    }
  }
})

test('问号袋都有直达角度，后四关既有能直接抓的宝石也有先取金再取宝石的路线', () => {
  for (let i = 3; i < stages.length; i++) {
    const r = new Round(i)
    const direct = (p: Piece) => Math.atan2(p.x - pivot.x, p.y - pivot.y)
    const bag = r.pieces.find(p => p.bag)!
    expect(castPath(r.pieces, direct(bag)).piece).toBe(bag)
    const gems = r.pieces.filter(p => p.kind === 'gem')
    expect(gems.some(gem => castPath(r.pieces, direct(gem)).piece === gem)).toBe(true)
    if (i < 4) continue
    expect(gems.some(gem => {
      const a = direct(gem)
      const front = castPath(r.pieces, a).piece
      if (front?.kind !== 'small' && front?.kind !== 'chip') return false
      return castPath(r.pieces.filter(p => p !== front), a).piece === gem
    })).toBe(true)
  }
})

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
        const p = castPath(r.pieces, r.angle).piece
        expect(p && !p.rock && !p.bag).toBe(true)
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

test('重玩仅双子礁和金砂岬换图，物件、购物和初始金额规则不变', () => {
  for (const [i, original] of stages.entries()) {
    const cash = stages[i - 1]?.target ?? 0
    const r = new Round(i, undefined, { cash, powder: 0 }, undefined, 'alternate')
    const changed = i === 4 || i === 6
    expect(r.stage === original).toBe(!changed)
    if (!changed) continue
    expect({ ...r.stage, pieces: original.pieces }).toEqual(original)
    expect(r.stage.pieces.map(p => p[0])).toEqual(original.pieces.map(p => p[0]))
    const loadout = { cash, powder: 1, glass: true }
    const boosted = new Round(i, undefined, loadout, undefined, 'alternate')
    const first = [...r.pieces]
    let previous = 0
    for (const frame of replayRoutes[i]) {
      r.advance((frame - previous) * .016)
      previous = frame
      expect(r.phase).toBe('aim')
      const hit = castPath(r.pieces, r.angle).piece!
      if (r.throws === 0) expect(hit.kind).toBe(i === 4 ? 'large' : 'gold')
      if (r.throws === 1) {
        expect(hit.kind).toBe('gem')
        expect(Boolean(hit.carrier)).toBe(i === 6)
        expect(boosted.pieces[first.indexOf(hit)].points).toBe(hit.points + 135)
      }
      r.fire()
    }
    r.advance(40)
    expect(r.phase).toBe('won')
  }
})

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

test('每次勾住才抽轻重，落箱才独立抽奖励，各档边界和快卷轴均有效', () => {
  const weights = [[0, .5], [.2499, .5], [.25, 1], [.7499, 1], [.75, 1.5]] as const
  const prizes = [[0, 40], [.2999, 40], [.3, 80], [.6999, 80], [.7, 175], [.8999, 175], [.9, 'powder']] as const
  for (const [a, weight] of weights) for (const [b, reward] of prizes) {
    const draws = [a, b]
    const r = new Round(3, undefined, { cash: 0, gear: true, powder: 0 }, () => draws.shift()!)
    const bag = aim(r, p => !!p.bag)
    r.fire()
    expect(draws).toHaveLength(2)
    while (r.phase === 'out') r.advance(.01)
    expect(bag.bag).toEqual({ weight })
    expect(bag.speed).toBeCloseTo(395 * 1.4 / weight)
    reel(r)
    expect(draws).toHaveLength(1)
    expect(bag.points).toBe(0)
    r.advance(.5)
    expect(bag.bag).toEqual({ weight, reward })
    expect(draws).toHaveLength(0)
  }
})

test('袋子落箱才揭晓，暂停不拆袋，收钩复位后可立即再次出钩', () => {
  for (const [draw, reward] of [[0, 40], [.5, 80], [.8, 175], [.95, 'powder']] as const) {
    const cues: string[] = []
    const draws = [.8, draw]
    const r = new Round(3, cue => cues.push(cue), { cash: 200, powder: 1 }, () => draws.shift()!)
    aim(r, p => !!p.bag)
    r.fire()
    reel(r)
    expect(r.reward?.piece.kind).toBe('bag')
    expect(r.landed).toBe(0)
    r.paused = true
    r.advance(3)
    expect([r.score, r.powder]).toEqual([200, 1])
    expect(draws).toEqual([draw])
    r.paused = false
    r.fire()
    expect(r.throws).toBe(2)
    r.advance(.2)
    expect(r.landed).toBe(1)
    expect([r.score, r.powder]).toEqual(reward === 'powder' ? [200, 2] : [200 + reward, 1])
    r.advance(.25)
    expect(cues.filter(c => c === 'supply' || c === 'coins')).toEqual([reward === 'powder' ? 'supply' : 'coins'])
    expect(shopAfter(3, r.score, r.powder).wallet.powder).toBe(reward === 'powder' ? 2 : 1)
  }
})

test('炸掉问号袋不会给钱或补回炸药，压哨重袋结算后才判断过关', () => {
  for (const mass of [0, .9]) {
    let draws = 0
    const r = new Round(3, undefined, { cash: 20, powder: 1 }, () => { draws++; return mass })
    aim(r, p => !!p.bag)
    r.fire()
    while (!r.held) r.advance(.01)
    r.detonate()
    reel(r)
    r.advance(1)
    expect([r.powder, r.score, r.landed]).toEqual([0, 20, 0])
    expect(draws).toBe(1)
  }
  const draws = [.9, 0]
  const r = new Round(3, undefined, { cash: stages[3].target - 40, powder: 0 }, () => draws.shift()!)
  aim(r, p => !!p.bag)
  r.elapsed = r.stage.seconds - .1
  r.fire()
  while (!r.reward && !r.done) r.advance(.01)
  expect(r.remaining).toBe(0)
  expect(r.done).toBe(false)
  expect(r.qualified).toBe(false)
  r.advance(.5)
  expect(r.phase).toBe('won')
  expect(r.score).toBe(r.stage.target)
  expect(r.settling).toBe(true)
})

async function openRound(page: Page) {
  await page.getByRole('button', { name: '开始游戏' }).click()
  await expect(page.locator('.tide-stage canvas')).toBeVisible()
}

// Skip via a real input, then start each recorded route at the first live frame.
async function finishIntro(page: Page) {
  const canvas = page.locator('.tide-stage canvas')
  await expect(canvas).toHaveAttribute('data-phase', 'arrival')
  await page.keyboard.press('Space')
  await page.clock.fastForward(300)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(16)
}

test('开场冻结钩与双蟹，读完和重试都从静止画面开始瞄准', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html#?trial=wreck')
  await openRound(page)
  const canvas = page.locator('.tide-stage canvas')
  const picture = () => canvas.evaluate(c => (c as HTMLCanvasElement).toDataURL())
  const start = await picture()
  await expect(canvas).toHaveAccessibleName(/沉船滩，跳过开场/)
  await expect(page.locator('.tide-cast')).toBeDisabled()
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('.tide-powder')).toHaveAccessibleName('炸药 ×1')
  await page.clock.fastForward(500)
  await page.clock.fastForward(1650)
  await expect(page.locator('.tide-intro.leaving')).toHaveCount(1)
  await page.clock.fastForward(299)
  expect(await picture() === start).toBe(true)
  await expect(canvas).toHaveAttribute('data-phase', 'arrival')
  await page.clock.fastForward(1)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(16)
  expect(await picture() === start).toBe(true)
  await page.clock.fastForward(300)
  expect(await picture() === start).toBe(false)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 34 秒/)
  await page.keyboard.press('r')
  await page.clock.fastForward(950)
  await expect(page.locator('.tide-intro.leaving')).toHaveCount(1)
  await page.clock.fastForward(249)
  await expect(canvas).toHaveAttribute('data-phase', 'arrival')
  await page.clock.fastForward(1)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
})

test('纸签和木牌只跳过开场，长按、连点和松手不会提前出钩', async ({ page, isMobile }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/studio.html#/arcade/low-tide')
  await openRound(page)
  const canvas = page.locator('.tide-stage canvas')
  const cast = page.locator('.tide-cast')
  const point = async (selector: string) => {
    const box = (await page.locator(selector).boundingBox())!
    return [box.x + box.width / 2, box.y + box.height / 2] as const
  }
  const tap = isMobile ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse)
  await page.clock.fastForward(400)
  await tap(...await point('.tide-arrival'))
  await page.clock.fastForward(230)
  await tap(...await point('.tide-cast'))
  await page.clock.fastForward(70)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await tap(...await point('.tide-cast'))
  await page.clock.fastForward(2500)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await expect(cast).toBeEnabled()
  await tap(...await point('.tide-cast'))
  await expect(canvas).toHaveAttribute('data-phase', 'out')
  await page.keyboard.press('r')
  await page.keyboard.down('Space')
  await page.clock.fastForward(250)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.keyboard.press('ArrowDown')
  await expect(canvas).toHaveAttribute('data-phase', 'out')
  await page.keyboard.press('r')
  await page.mouse.move(...await point('.tide-cast'))
  await page.mouse.down()
  await page.clock.fastForward(250)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.mouse.up()
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
})

test('从首页进入，窄屏暂停不挡纸签，连点继续不会误发首钩', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/studio.html#/')
  const press = isMobile ? page.touchscreen.tap.bind(page.touchscreen) : page.mouse.click.bind(page.mouse)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const canvas = page.locator('.tide-stage canvas')
  await page.locator('a[href="#/arcade/low-tide"]').first().click()
  await openRound(page)
  await finishIntro(page)
  await button('暂停').click()
  for (const [width, height] of [[320, 568], [568, 290], [375, 812]]) {
    await page.setViewportSize({ width, height })
    const ticket = (await page.locator('.tide-ticket').boundingBox())!
    const settings = (await button('声音设置').boundingBox())!
    const mute = (await button('静音').boundingBox())!
    expect(settings.x).toBeGreaterThan(ticket.x + ticket.width)
    expect(mute.x >= settings.x + settings.width || settings.y >= mute.y + mute.height).toBe(true)
    await expect(button('继续')).toBeInViewport({ ratio: 1 })
  }
  const box = (await button('继续').boundingBox())!
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await press(x, y)
  await page.clock.fastForward(120)
  await press(x + 3, y - 2)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(1500)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await press(x, y)
  await expect(canvas).toHaveAttribute('data-phase', 'out')
  await page.keyboard.press('r')
  await finishIntro(page)
  await button('暂停').click()
  await press(x, y)
  await page.clock.fastForward(40)
  await press(x, y - 60)
  await expect(canvas).toHaveAttribute('data-phase', 'out')
})

test('钩爪等大绕轴，出钩张开，碰到大小金块后向内咬合，空钩闭合回程', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  // Measure the two metal fills in canvas space. A rigid jaw's basis vectors
  // stay orthogonal and keep the idle scale at every rotation and reflection.
  const read = await page.evaluateHandle(() => {
    const samples: DOMMatrix[] = []
    const fill = CanvasRenderingContext2D.prototype.fill
    CanvasRenderingContext2D.prototype.fill = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      if (this.fillStyle === '#b8bab9') samples.push(this.getTransform())
      Reflect.apply(fill, this, args)
    }
    return () => samples.splice(0).slice(-2).map(({ a, b, c, d, e, f }) =>
      ({ width: Math.hypot(a, b), height: Math.hypot(c, d), dot: a*c + b*d, x: e, y: f, a, b }))
  })
  await openRound(page)
  await finishIntro(page)
  const check = async () => {
    const jaws = await read.evaluate(sample => sample())
    expect(jaws).toHaveLength(2)
    const [left, right] = jaws
    expect(left.x).toBeCloseTo(right.x)
    expect(left.y).toBeCloseTo(right.y)
    for (const jaw of jaws) {
      expect(jaw.width).toBeCloseTo(scale)
      expect(jaw.height).toBeCloseTo(scale)
      expect(jaw.dot).toBeCloseTo(0)
    }
    // Signed rotation relative to idle, independent of the wrist angle.
    return Math.atan2(left.b * right.a - left.a * right.b, -left.a * right.a - left.b * right.b) / 2
  }
  const scale = await page.locator('canvas').evaluate(node => (node as HTMLCanvasElement).height) / height
  const canvas = page.locator('canvas')
  const sample = async (ms: number, phase: string) => {
    await page.clock.fastForward(ms)
    await expect(canvas).toHaveAttribute('data-phase', phase)
    return check()
  }
  expect(await check()).toBeCloseTo(0)
  let previous = 0
  const bites: number[] = []
  for (const [i, frame] of routes[0].slice(0, 3).entries()) {
    await page.clock.fastForward(frame * 16 - previous)
    await page.keyboard.press('Space')
    const flight = await sample(64, 'out')
    expect(flight).toBeCloseTo(-.37)
    // Midway through the 140 ms bite on the three recorded casts.
    const mid = [330, 275, 485][i]
    expect(await sample(mid - 155, 'out')).toBeCloseTo(flight)
    const closing = await sample(91, 'grip')
    const bite = await sample(900 - mid, 'reel')
    expect(closing).toBeGreaterThan(flight)
    expect(bite).toBeGreaterThan(closing)
    bites.push(bite)
    previous = frame * 16 + 900
  }
  expect(bites[2]).toBeLessThan(bites[1])
  await page.keyboard.press('r')
  await finishIntro(page)
  await page.clock.fastForward(48 * 16)
  await page.keyboard.press('Space')
  expect(await sample(500, 'out')).toBeCloseTo(-.37)
  expect(await sample(600, 'reel')).toBeCloseTo(.425)
  expect(await sample(200, 'aim')).toBeCloseTo(0)
})

test('游戏厅能进入试玩，触摸或键盘均可暂停、重来和返回', async ({ page, isMobile }) => {
  expect(existsSync('dist/tide.html')).toBe(false)
  expect(readFileSync('dist/index.html', 'utf8')).not.toContain('退潮以后')
  await page.goto('/studio.html#/arcade')
  await page.locator('[data-game="low-tide"]').getByRole('link', { name: '开始游戏' }).click()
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
  await expect(button).toBeDisabled()
  await page.keyboard.press('Space')
  await expect(button).toBeEnabled()
  if (isMobile) await button.tap()
  else await page.keyboard.press('Space')
  await expect(button).toBeDisabled()
  await page.keyboard.press('p')
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await page.keyboard.press('r')
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
  await page.keyboard.press('Enter')
  await expect(button).toBeEnabled()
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
  await expect(page.locator('[data-game="low-tide"]').getByRole('link', { name: '开始游戏' })).toBeVisible()
})

test('独立页首钩计时，时间耗尽后可以一键重试', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  await openRound(page)
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await page.clock.fastForward(2150)
  await expect(page.locator('.tide-intro.leaving')).toHaveCount(1)
  await page.clock.fastForward(300)
  await expect(canvas).toHaveAttribute('data-phase', 'aim')
  await page.clock.fastForward(16)
  await page.clock.fastForward(40000)
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await page.keyboard.press('ArrowDown')
  await expect(canvas).toHaveAttribute('data-phase', 'out')
  await page.clock.fastForward(31000)
  await expect(page.getByRole('button', { name: '再来一次' })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(canvas).toHaveAttribute('data-phase', 'arrival')
  await expect(canvas).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
})

async function enterShop(page: Page, url: string) {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto(url)
  await openRound(page)
  const canvas = page.locator('canvas')
  await expect(canvas).toBeVisible()
  await finishIntro(page)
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
  await expect(page.locator('[data-game="low-tide"]').getByRole('link', { name: '开始游戏' })).toBeVisible()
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
  await expect(shop).toHaveAttribute('data-mood', 'happy')
  await page.clock.fastForward(630)
  await expect(canvas).toHaveAttribute('aria-label', /余额 840，目标 1900/)
  await page.keyboard.press('r')
  await expect(canvas).toHaveAttribute('aria-label', /余额 840，目标 1900/)
  await expect(page.locator('.tide-powder')).toHaveAccessibleName('炸药 ×1')
  await finishIntro(page)
  await page.keyboard.press('ArrowDown')
  await page.clock.fastForward(38000)
  await page.getByText('重选道具').press('Enter')
  await expect(shop).toContainText('余额 895 元')
  await shop.getByRole('button', { name: '下一关' }).press('Enter')
  await expect(shop).toHaveAttribute('data-mood', 'sour')
  await page.clock.fastForward(630)
  await expect(canvas).toHaveAttribute('aria-label', /余额 895，目标 1900/)
  await expect(page.locator('.tide-powder')).toHaveCount(0)
})

test('站点弹窗独占按键，关闭后继续本局，不会误发一钩', async ({ page }) => {
  await page.goto('/studio.html#/arcade/low-tide')
  await openRound(page)
  await page.keyboard.press('Space')
  await expect(page.locator('.tide-cast')).toBeEnabled()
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
  await expect(page.locator('[data-game="low-tide"]').getByRole('link', { name: '开始游戏' })).toBeVisible()
})

async function castRoute(page: Page, route: number[]) {
  await finishIntro(page)
  let last = 0
  for (const frame of route) {
    await page.clock.fastForward((frame - last) * 16)
    await page.keyboard.press('Space')
    last = frame
  }
}

test('废弃码头单桶清石，钩上带回碎木，不在沙里重复留下', () => {
  const r = new Round(wharfIndex, undefined, { cash: 0, powder: 1 })
  expect(stages).toHaveLength(8)
  const gem = r.pieces.find(p => p.x === 420)!
  const angle = Math.atan2(gem.x - pivot.x, gem.y - pivot.y)
  expect(castPath(r.pieces, angle).piece?.kind).toBe('boulder')
  aim(r, p => p.x === 340)
  r.fire()
  r.advance(.25)
  expect(r.held?.kind).toBe('wood')
  const length = r.length
  r.advance(.7)
  expect(r.phase).toBe('grip')
  expect(r.length).toBe(length)
  expect(r.canBlast).toBe(false)
  r.advance(.2)
  expect(r.phase).toBe('reel')
  expect(r.length).toBeLessThan(length)
  expect(r.score).toBe(0)
  reel(r)
  expect(r.pieces.filter(p => p.rock)).toHaveLength(0)
  expect(castPath(r.pieces, angle).piece).toBe(gem)
  expect([r.score, r.powder, r.bursts.length]).toEqual([5, 1, 1])
  expect(r.pieces.some(p => p.kind === 'wood')).toBe(false)
})

test('码头连爆逐波传递，暂停冻结，压哨等最后一波，碎木不会互相炸掉', () => {
  const r = new Round(wharfIndex, undefined, { cash: 1695, powder: 0 })
  aim(r, p => p.x === 824)
  r.elapsed = r.stage.seconds - .01
  r.fire()
  r.advance(.23)
  expect(r.bursts).toHaveLength(1)
  r.paused = true
  r.advance(3)
  expect(r.bursts).toHaveLength(1)
  r.paused = false
  r.advance(.18)
  expect(r.bursts).toHaveLength(2)
  expect(r.done).toBe(false)
  r.advance(.25)
  expect(r.phase).toBe('grip')
  const length = r.length
  r.advance(.6)
  expect(r.length).toBe(length)
  r.advance(.2)
  expect(r.length).toBeLessThan(length)
  expect(r.held?.x).toBe(824)
  expect(r.bursts.map(b => b.piece.x)).toEqual([824, 983, 1150])
  expect(r.pieces.filter(p => p.kind === 'wood').map(p => p.x)).toEqual([983, 1150])
  expect(r.pieces.filter(p => p.kind === 'gem').map(p => p.x)).toEqual([420])
  expect(r.pieces.filter(p => p.kind === 'large').map(p => p.x)).toEqual([664])
  expect(r.score).toBe(1695)
  reel(r)
  expect(r.phase).toBe('won')
  expect(r.score).toBe(1700)
  expect(r.settling).toBe(true)
  r.time += 1 // The renderer advances the display clock after simulation stops.
  expect(r.settling).toBe(false)
})

test('连爆中间一桶，钩上只拿一块，连锁碎木可以再捞', () => {
  const r = new Round(wharfIndex)
  r.advance(11 * .016)
  r.fire()
  reel(r)
  expect(r.bursts.map(b => b.piece.x).sort((a, b) => a - b)).toEqual([824, 983, 1150])
  expect(r.reward?.piece.x).toBe(983)
  expect(r.score).toBe(5)
  for (const amount of [10, 15]) {
    aim(r, p => p.kind === 'wood')
    r.fire()
    reel(r)
    expect(r.score).toBe(amount)
  }
  expect(r.pieces.some(p => p.kind === 'wood')).toBe(false)
})

test('沉船滩两条蟹道都留出空间，交错时背货不重叠', () => {
  const r = new Round(wreckIndex)
  expect(r.crabs.map(c => c.cargo.kind)).toEqual(['gem', 'bag'])
  let min = Infinity
  let crossings = 0
  for (let i = 0; i < 1200; i++) {
    const [top, lower] = r.crabs
    const first = top.body.x < lower.body.x
    for (const { body, cargo } of r.crabs) {
      for (const p of r.pieces) {
        if (p !== cargo) min = Math.min(min, Math.hypot(
          (body.x - p.x) / (p.radius + 55), (body.y + 28 - p.y) / (p.radius * .65 + 56)))
      }
    }
    r.advance(1 / 30)
    if (first !== (top.body.x < lower.body.x)) crossings++
  }
  expect(min).toBeGreaterThan(1)
  expect(crossings).toBeGreaterThan(5)
  expect(r.remaining).toBe(34)
})

test('沉船滩两种先后顺序都能抓，暂停冻结双蟹，先取的货不会跟着另一只走', () => {
  for (const [first, second, slot] of [[111, 180, 0], [2, 240, 1]]) {
    const r = new Round(wreckIndex, undefined, undefined, () => .5)
    const caught = r.crabs[slot], free = r.crabs[1 - slot]
    r.advance(first * .016)
    r.fire()
    r.advance(.08)
    const positions = r.crabs.map(c => c.body.x)
    r.paused = true
    r.advance(4)
    expect(r.crabs.map(c => c.body.x)).toEqual(positions)
    r.paused = false
    r.advance(.42)
    expect(r.held).toBe(caught.cargo)
    expect(caught.body.caughtAt).toBeDefined()
    const still = caught.body.x, moving = free.body.x
    r.advance((second - first) * .016 - .5)
    expect(caught.body.x).toBe(still)
    expect(free.body.x).not.toBeCloseTo(moving)
    expect(free.body.caughtAt).toBeUndefined()
    r.fire()
    r.advance(4)
    expect(free.body.caughtAt).toBeDefined()
    expect(r.pieces.filter(p => p.carrier)).toHaveLength(0)
    expect([r.score, r.landed]).toEqual([370, 2])
    expect(new Round(wreckIndex).crabs.map(c => c.cargo.x)).toEqual([420, 940])
  }
})

test('蟹背重袋压哨落箱才开奖，炸掉袋子不会开奖或误伤另一只蟹', () => {
  for (const discard of [false, true]) {
    const draws = [.999, .89999]
    const r = new Round(wreckIndex, undefined, { cash: 1050, powder: 1 }, () => draws.shift()!)
    r.elapsed = r.stage.seconds - .01
    r.fire()
    r.advance(.5)
    expect(r.held).toBe(r.crabs[1].cargo)
    expect(r.held?.bag?.weight).toBe(2.5)
    expect(draws).toEqual([.89999])
    expect(r.done).toBe(false)
    if (discard) r.detonate()
    r.advance(6)
    expect(r.phase).toBe(discard ? 'lost' : 'won')
    expect(r.score).toBe(discard ? 1050 : 1550)
    expect(draws.length).toBe(discard ? 1 : 0)
    expect(r.pieces).toContain(r.crabs[0].cargo)
  }
})

test('码头重袋可以只得五元，轻重都能抽到五百或炸药', () => {
  for (const mass of [0, .999]) {
    for (const [draw, reward] of [[0, 5], [.6, 101], [.85, 301], [.89999, 500], [.9, 'powder']] as const) {
      const draws = [mass, draw]
      const r = new Round(wharfIndex, undefined, undefined, () => draws.shift()!)
      const bag = aim(r, p => p.x === 616)
      r.fire()
      r.advance(.25)
      expect(draws).toEqual([draw])
      expect(bag.speed).toBe(395 / (mass ? 2.5 : .4))
      r.advance(5)
      expect(bag.bag?.reward).toBe(reward)
      expect([r.score, r.powder]).toEqual(reward === 'powder' ? [0, 1] : [reward, 0])
    }
  }
})

for (const trial of [
  { id: 'wharf', name: '废弃码头', help: /红桶碰到就炸/, target: 1700, frames: [142, 335, 467, 561, 833, 914, 1103, 1339, 1591] },
  { id: 'wreck', name: '沉船滩', help: /看准寄居蟹/, target: 1550, frames: [111, 180, 307, 558, 842, 1029, 1253] },
]) test(trial.name + '单关可通关再玩，原八关和重玩记录独立', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.addInitScript(() => {
    Math.random = () => .5
    localStorage.setItem('low-tide.next-route.v1', 'alternate')
  })
  await page.goto('/studio.html#/arcade/low-tide?trial=' + trial.id)
  await expect(page.locator('.tide-trial-label')).toHaveText(trial.name)
  await page.getByRole('button', { name: '怎么玩' }).press('Enter')
  await expect(page.getByText(trial.help)).toBeVisible()
  await page.keyboard.press('Escape')
  await openRound(page)
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', new RegExp('余额 0，目标 ' + trial.target))
  await castRoute(page, trial.frames)
  await page.clock.fastForward(40000)
  await expect(page.getByRole('dialog', { name: '过关啦' })).toBeVisible()
  await page.getByRole('button', { name: '再来一次' }).press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', new RegExp('余额 0，目标 ' + trial.target))
  expect(await page.evaluate(() => localStorage.getItem('low-tide.next-route.v1'))).toBe('alternate')
  await page.evaluate(() => { location.hash = '/arcade/low-tide' })
  await page.getByRole('button', { name: '开始游戏' }).press('Enter')
  await page.getByRole('button', { name: '翻到第一天' }).press('Enter')
  await page.getByRole('button', { name: '重玩第一天' }).press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', new RegExp('目标 ' + stages[0].target))
})

test('第二天八关曲目、货架和寄居蟹路线匹配，月光礁有独立尾声', () => {
  expect(dayTwo).toHaveLength(8)
  expect(dayTwo.map((_, i) => levelMusic(i + dayTwoStart))).toEqual([
    'play', 'soda', 'afternoon', 'soda', 'play', 'afternoon', 'soda', 'afternoon',
  ])
  expect(sceneMusic('ending', dayTwoLast, 0)).toEqual({ part: 'moon', ratio: 1 })
  for (let i = 1; i < dayTwo.length; i++) {
    const r = new Round(dayTwoStart + i)
    const offer = shopAfter(r.index - 1, 1000, 1)
    expect(offer.items.includes('parcel')).toBe([3, 5, 7].includes(i))
    if (offer.items.includes('parcel')) {
      expect(offer.items).toContain('glass')
      expect(r.pieces.map(p => p.kind)).toEqual(expect.arrayContaining(['chip', 'large', 'gem']))
    }
    for (const { body, cargo } of r.crabs) {
      for (const p of r.pieces) {
        if (p === cargo) continue
        const x = Math.max(body.home - body.span, Math.min(body.home, p.x))
        if (p.kind === 'barrel') expect(Math.hypot(x - p.x, body.y - p.y)).toBeGreaterThan(204)
        const y = Math.max(body.y, Math.min(body.y + 60, p.y))
        expect(Math.hypot(x - p.x, y - p.y)).toBeGreaterThan(44 + p.radius * .64)
      }
    }
  }
})

test('日历试玩从零出发，八关间保留余额和炸药，晚安后回日历，不写通关', async ({ page }) => {
  test.setTimeout(110000)
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.addInitScript(() => { Math.random = () => .5 })
  await page.goto('/studio.html#/arcade/low-tide?trial=calendar')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const calendar = page.getByRole('dialog', { name: '赶海日历' })
  await expect(calendar).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(button('重玩第一天')).toBeVisible()
  await button('翻到第二天').press('Enter')
  await button('声音设置').press('Enter')
  await button('完成').press('Enter')
  await button('开始第二天').press('Enter')
  for (const [i, frames] of secondRoutes.entries()) {
    const shore = dayTwo[i]
    await expect(page.locator('.tide-arrival')).toContainText(shore.name)
    await expect(page.locator('canvas')).toHaveAttribute('aria-label',
      new RegExp('余额 ' + [0, 1095, 3007, 4622, 7142, 9367, 11382, 13302][i] + '，目标 ' + shore.target))
    if (i) await expect(button('炸药 ×1')).toBeVisible()
    await castRoute(page, frames)
    await page.clock.fastForward(40000)
    if (i === 7) break
    await expect(page.getByRole('dialog', { name: '过关啦' })).toBeVisible()
    await button('去小卖部').press('Enter')
    if (i === 0) await page.locator('.tide-goods.powder').press('Enter')
    if (i === 2) {
      await expect(page.locator('.tide-goods.parcel')).toBeVisible()
      await page.locator('.tide-goods.glass').press('Enter')
    }
    await button('下一关').press('Enter')
    await page.clock.fastForward(630)
  }
  const ending = page.getByRole('dialog', { name: '晚安啦，第二天八关全通' })
  await expect(ending).toBeFocused()
  // Once the chapter is closed, R must not relaunch its last shore.
  await page.keyboard.press('r')
  await expect(ending).toBeFocused()
  await expect(ending.locator('.tide-sum')).toContainText('15692 元')
  await expect(button('重玩第二天')).toBeInViewport({ ratio: 1 })
  await expect(page.locator('.tide-ticket,.tide-shop')).toHaveCount(0)
  await button('回日历').press('Enter')
  await expect(calendar).toBeFocused()
  await expect(page.locator('.day-2 .tide-seal')).toHaveText('八关全通')
  expect(await page.evaluate(() => localStorage.getItem('low-tide.moon.v1'))).toBeNull()
  await button('开始第二天').press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 1050/)
  await expect(page.locator('.tide-powder')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('low-tide.next-route.v1'))).toBeNull()
  await page.evaluate(() => { location.hash = '/arcade/low-tide' })
  await openRound(page)
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 800/)
})


test('后半段试玩从小卖部出发，月光礁失败能重选，收工可从贝壳湾重玩', async ({page}) => {
  test.setTimeout(90000)
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.addInitScript(() => { Math.random = () => .5 })
  await page.goto('/tide.html#?trial=dusk')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(page.locator('.tide-wallet')).toContainText('5650')
  for (let i = 4; i < 8; i++) {
    await button('下一关').press('Enter')
    await page.clock.fastForward(630)
    await expect(page.locator('.tide-arrival')).toContainText(dayTwo[i].name)
    if (i === 7) {
      await castRoute(page, [29])
      await page.clock.fastForward(42000)
      await expect(page.getByRole('dialog', { name: '时间到' })).toBeVisible()
      await button('重选道具').press('Enter')
      await expect(page.locator('.tide-wallet')).toContainText('11810')
      await page.locator('.tide-goods.glass').press('Enter')
      await button('下一关').press('Enter')
      await page.clock.fastForward(630)
    }
    await castRoute(page, secondRoutes[i])
    await page.clock.fastForward(42000)
    if (i < 7) await button('去小卖部').press('Enter')
  }
  await expect(page.locator('.tide-night')).toBeVisible()
  await button('重玩第二天').press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 1050/)
  expect(await page.evaluate(() => localStorage.getItem('low-tide.moon.v1'))).toBeNull()
})

test('老存档在标题就预备日历，慢图不重复取，浏览器组合键不翻页', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('low-tide.next-route.v1', 'alternate'))
  let count = 0
  let release!: () => void
  const delay = new Promise<void>(resolve => { release = resolve })
  await page.route('**/low-tide/art/ending.webp', async route => {
    count++
    await delay
    await route.continue()
  })
  await page.goto('/tide.html')
  const start = page.getByRole('button', { name: '开始游戏' })
  await expect(start).toBeVisible()
  await expect.poll(() => count).toBe(1)
  await start.click()
  await expect(page.getByRole('status')).toContainText('准备中')
  release()
  const calendar = page.getByRole('dialog', { name: '赶海日历' })
  await expect(calendar).toBeFocused()
  expect(count).toBe(1)
  const allowed = await calendar.evaluate(node => node.dispatchEvent(new KeyboardEvent('keydown',
    { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true })))
  expect(allowed).toBe(true)
  await expect(page.locator('.tide-book')).toHaveAttribute('data-day', '2')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.tide-book')).toHaveAttribute('data-day', '1')
})

test('旧版两次收工的 original 仍可翻日历，非法记录从第一天开始', async ({ page }) => {
  await page.goto('/tide.html')
  await page.evaluate(() => localStorage.setItem('low-tide.next-route.v1', 'original'))
  await page.reload()
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('开始游戏').click()
  await expect(button('开始第二天')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button('开始游戏')).toBeVisible()
  await page.evaluate(() => localStorage.setItem('low-tide.next-route.v1', 'invalid'))
  await page.reload()
  await openRound(page)
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 800/)
})

async function reachLastShore(page: Page, url: string) {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto(url)
  await openRound(page)
  for (const [i, route] of routes.slice(0, -1).entries()) {
    await castRoute(page, route)
    await page.clock.fastForward(40000)
    await expect(page.getByRole('dialog', { name: '过关啦' })).toBeVisible()
    await page.getByRole('button', { name: '去小卖部' }).press('Enter')
    const shop = page.getByRole('dialog', { name: '关间小卖部' })
    await expect(shop.getByRole('button', { name: /放大镜/ })).toHaveCount(i < 2 ? 0 : 1)
    await shop.getByRole('button', { name: '下一关' }).press('Enter')
    await page.clock.fastForward(630)
  }
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 11165，目标 12500/)
}

test('完整八关按货单进店，收工只播放一次尾声，可立即从头再玩', async ({ page }) => {
  await reachLastShore(page, '/tide.html')
  const monitor = await page.evaluateHandle(() => {
    // The ending has a single seven-second wave. Normal result cards loop theirs.
    const play = AudioBufferSourceNode.prototype.start
    const waves: boolean[] = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration === 7) waves.push(this.loop)
      return play.apply(this, args)
    }
    return () => waves
  })
  await castRoute(page, routes[7])
  await page.clock.fastForward(40000)
  const ending = page.getByRole('dialog', { name: '收工啦，八关全通' })
  await expect(ending).toBeFocused()
  // Once the chapter is closed, R must not relaunch its last shore.
  await page.keyboard.press('r')
  await expect(ending).toBeFocused()
  await expect(ending.locator('.tide-sum')).toContainText('13390 元')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('low-tide.resume.v1.1')!))).not.toHaveProperty('index')
  await expect(page.locator('.tide-ticket,canvas,.tide-shop')).toHaveCount(0)
  await expect.poll(() => monitor.evaluate(read => read())).toEqual([false])
  await page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
  expect(await monitor.evaluate(read => read())).toEqual([false])
  await page.getByRole('button', { name: '重玩第一天' }).press('Enter')
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 800，剩余 30 秒/)
})

test('通关后换路线，重试和重选留在新图，第二次收工换回原图', async ({ page, isMobile }) => {
  test.setTimeout(90000)
  const key = 'low-tide.next-route.v1'
  // Standalone previews can forbid storage. Immediate replay should still work.
  if (isMobile) await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked') } })
  })
  await reachLastShore(page, isMobile ? '/tide.html' : '/studio.html#/arcade/low-tide')
  const read = () => page.evaluate(k => localStorage.getItem(k), key)
  if (!isMobile) expect(await read()).toBeNull()
  await castRoute(page, routes[7])
  await page.clock.fastForward(40000)
  await expect(page.locator('.tide-sum')).toContainText('13390 元')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  if (isMobile) {
    await button('第二天').press('Enter')
    await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 0，目标 1050/)
    await button('暂停').press('Enter')
    await button('回标题').press('Enter')
  }
  else {
    expect(await read()).toBe('alternate')
    await button('回标题').press('Enter')
    await page.reload()
  }
  await button('开始游戏').press('Enter')
  await button('翻到第一天').press('Enter')
  await button('重玩第一天').press('Enter')
  for (const [i, frames] of replayRoutes.entries()) {
    await expect(page.locator('canvas')).toBeVisible()
    if (i === 4 || i === 6) {
      const expected = i === 4 ? /余额 5810，/ : /余额 9290，/
      await castRoute(page, frames.slice(0, 1))
      await page.clock.fastForward(4000)
      await expect(page.locator('canvas')).toHaveAttribute('aria-label', expected)
      await page.keyboard.press('r')
      await castRoute(page, frames.slice(0, 1))
      await page.clock.fastForward(4000)
      await expect(page.locator('canvas')).toHaveAttribute('aria-label', expected)
      await page.clock.fastForward(40000)
      await button('重选道具').press('Enter')
      await button('下一关').press('Enter')
      await page.clock.fastForward(630)
      if (!isMobile) expect(await read()).toBe('alternate')
    }
    await castRoute(page, frames)
    await page.clock.fastForward(40000)
    if (i === 7) break
    await button('去小卖部').press('Enter')
    await button('下一关').press('Enter')
    await page.clock.fastForward(630)
  }
  await expect(page.locator('.tide-sum')).toContainText('13380 元')
  if (!isMobile) expect(await read()).toBe('original')
})

test('末关失手仍能重试，压哨问号袋入账后才收工，回标题和网站返回均可用', async ({ page, isMobile }) => {
  await page.addInitScript(() => { Math.random = () => .85 })
  await reachLastShore(page, '/studio.html#/arcade/low-tide')
  await castRoute(page, [136])
  await page.clock.fastForward(40000)
  await expect(page.getByRole('dialog', { name: '时间到' })).toBeVisible()
  await expect(page.getByRole('button', { name: '重选道具' })).toBeVisible()
  await page.getByRole('button', { name: '再来一次' }).press('Enter')
  // Leave 70 to go, then launch a heavy 175 bag with < 0.5 s remaining.
  await castRoute(page, [...routes[7].slice(0, 5), 1857])
  await page.clock.fastForward(1900)
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 12430，目标 12500，剩余 0/)
  await page.clock.fastForward(600)
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /余额 12605/)
  await expect(page.locator('.tide-ending')).toHaveCount(0)
  await page.clock.fastForward(900)
  const ending = page.getByRole('dialog', { name: '收工啦，八关全通' })
  await expect(ending).toContainText('12605 元')
  await expect(ending.getByRole('button', { name: '重玩第一天' })).toBeInViewport({ ratio: 1 })
  const home = ending.getByRole('button', { name: '回标题' })
  if (isMobile) await home.tap()
  else await home.press('Space')
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.locator('.tide-board')).toHaveCount(0)
})

test('收工插画预载失败可原地重试，保留最终余额，导航不受阻', async ({ page }) => {
  let attempts = 0
  await page.route('**/low-tide/art/ending.webp', route =>
    ++attempts <= 2 ? route.abort() : route.continue())
  await reachLastShore(page, '/studio.html#/arcade/low-tide')
  await expect.poll(() => attempts).toBe(1)
  await castRoute(page, routes[7])
  await page.clock.fastForward(40000)
  const retry = page.getByRole('button', { name: '加载失败，点此重试' })
  await expect(retry).toBeVisible()
  await expect(page.locator('.tide-ending')).toHaveCount(0)
  await retry.click()
  await expect(page.locator('.tide-ending')).toContainText('13390 元')
  expect(attempts).toBe(3)
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.locator('.tide-board')).toHaveCount(0)
})

test('重试和重选道具后重新抓袋，奖励重抽且不继承上次的库存和金额', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  const canvas = page.locator('canvas')
  const powder = page.locator('.tide-powder')
  async function begin() {
    await openRound(page)
    await page.evaluate(() => { Math.random = () => .05 })
    for (const route of routes.slice(0, 3)) {
      await finishIntro(page)
      let last = 0
      for (const frame of route) {
        await page.clock.fastForward((frame - last) * 16)
        await page.keyboard.press('Space')
        last = frame
      }
      await page.clock.fastForward(40000)
      await page.getByRole('button', { name: '去小卖部' }).press('Enter')
      await page.getByRole('button', { name: '下一关' }).press('Enter')
      await page.clock.fastForward(630)
    }
  }
  async function pullBag(draw: number) {
    await page.evaluate(n => { Math.random = () => n }, draw)
    await expect(powder).toHaveCount(0)
    await finishIntro(page)
    await page.clock.fastForward(99 * 16)
    await page.keyboard.press('Space')
    await page.clock.fastForward(3000)
  }
  const balance = async () => Number((await canvas.getAttribute('aria-label'))!.match(/余额 (\d+)/)![1])
  await begin()
  const initial = await balance()
  await pullBag(.05)
  expect(await balance()).toBe(initial + 40)
  await page.keyboard.press('r')
  await pullBag(.95)
  await expect(powder).toHaveAccessibleName('炸药 ×1')
  expect(await balance()).toBe(initial)
  await page.clock.fastForward(30000)
  await page.getByText('重选道具').press('Enter')
  await page.getByRole('button', { name: '快卷轴', exact: false }).click()
  await page.getByRole('button', { name: '下一关' }).press('Enter')
  await page.clock.fastForward(630)
  const bought = await balance()
  await pullBag(.8)
  expect(await balance()).toBe(bought + 175)
  await expect(powder).toHaveCount(0)
  await page.keyboard.press('p')
  await page.getByRole('button', { name: '回标题' }).click()
  await page.getByRole('button', { name: '开始游戏' }).press('Enter')
  await page.getByRole('button', { name: '接着玩' }).press('Enter')
  expect(await balance()).toBe(bought)
  const before = await balance()
  await pullBag(.05)
  await expect(powder).toHaveCount(0)
  await expect(canvas).toHaveAttribute('aria-label', new RegExp('余额 ' + (before + 40) + '，'))
})

test('怎么玩只留海面，退出后吊牌和两条绳子一起恢复', async ({ page }) => {
  await page.goto('/studio.html#/arcade/low-tide')
  const sign = page.getByRole('button', { name: '开始游戏' })
  const bracket = page.locator('.tide-bracket')
  await expect(bracket).toBeVisible()
  await page.getByRole('button', { name: '怎么玩' }).click()
  const help = page.getByRole('dialog', { name: '怎么玩' })
  await expect(help).toBeVisible()
  await expect(sign).toHaveCount(0)
  await expect(bracket).toHaveCount(0)
  // Check the actual background pixels below the horizon. Hiding the button
  // alone used to leave the upper half of each cord in the sea.
  const ink = await help.evaluate(async element => {
    const image = new Image()
    image.src = getComputedStyle(element).backgroundImage.slice(5, -2)
    await image.decode()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(image, 850, 590, 580, 420, 0, 0, 300, 150)
    const { data } = ctx.getImageData(0, 0, 300, 150)
    return data.some((value, index) => index % 4 === 1 && value < 100)
  })
  expect(ink).toBe(false)
  await help.getByRole('button', { name: '回标题' }).click()
  await expect(bracket).toBeVisible()
  await sign.click()
  await expect(page.locator('.tide-stage')).toBeVisible()
})

test('图片慢到时不展示残缺开场、不放钩，纸签加载中保持冻结', async ({ page }) => {
  const pending = new Map<string, () => void>()
  const requests: string[] = []
  await page.route('**/low-tide/art/*.webp', async route => {
    const name = route.request().url().split('/').pop()!.split('.')[0]
    requests.push(name)
    if (['signs', 'girl', 'tickets'].includes(name)) {
      await new Promise<void>(resolve => pending.set(name, resolve))
    }
    await route.continue()
  })
  await page.goto('/studio.html#/arcade/low-tide')
  const board = page.locator('.tide-board')
  await expect(board.getByRole('status')).toContainText('准备中')
  await expect.poll(() => pending.has('signs')).toBe(true)
  await expect(board.locator('button')).toHaveCount(0)
  pending.get('signs')!()
  const textures = ['controls', 'girl', 'goods', 'shop', 'signs', 'tickets', 'title']
  await expect.poll(() => requests.slice().sort()).toEqual(textures)
  await page.getByRole('button', { name: '开始游戏' }).click()
  await expect(board.getByRole('status')).toBeVisible()
  await board.click()
  await page.keyboard.press('Space')
  await expect(board.locator('canvas,button')).toHaveCount(0)
  await expect(page.getByRole('link', { name: '返回童年游戏厅' })).toBeVisible()
  pending.get('girl')!()
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('aria-label', /剩余 30 秒/)
  await expect(board.locator('.tide-arrival')).toContainText('旧栈桥')
  await page.keyboard.press('Space')
  await expect(board.locator('.tide-arrival')).toHaveCount(0)
  await page.keyboard.press('p')
  await expect(board.locator('.tide-stage')).toHaveAttribute('inert', '')
  await expect(board.getByRole('status')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(board.locator('.tide-accept')).toHaveCount(0)
  pending.get('tickets')!()
  await expect(board.locator('.tide-timber path').first()).toBeVisible()
  const resume = page.getByRole('button', { name: '继续' })
  await resume.hover()
  await expect(resume).toHaveCSS('backdrop-filter', 'none')
  await resume.click()
  await expect(canvas).toBeFocused()
  await expect(board.locator('.tide-arrival')).toHaveCount(0)
  expect(requests.slice().sort()).toEqual(textures)
})

test('商品失败后只能重试，恢复后余额和音量选择不变', async ({ page }) => {
  let unavailable = true
  await page.route('**/low-tide/art/goods.webp', route =>
    unavailable ? route.fulfill({ status: 503, body: '' }) : route.continue())
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  await page.getByRole('button', { name: '静音' }).click()
  await openRound(page)
  await finishIntro(page)
  let last = 0
  for (const frame of routes[0]) {
    await page.clock.fastForward((frame - last) * 16)
    await page.keyboard.press('Space')
    last = frame
  }
  await page.clock.fastForward(40000)
  await page.getByRole('button', { name: '去小卖部' }).press('Enter')
  const retry = page.getByRole('button', { name: /加载失败/ })
  await expect(retry).toBeVisible()
  await expect(page.locator('.tide-goods, .tide-depart')).toHaveCount(0)
  unavailable = false
  await retry.click()
  await expect(page.locator('.tide-wallet')).toContainText('余额 895 元')
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  await page.locator('.tide-goods.ore').click()
  await expect(page.locator('.tide-wallet')).toContainText('余额 820 元')
  await expect(page.locator('.tide-detail')).toHaveCSS('font-family', /Tide Hand/)
})

test('手写字随游戏加载，说明和按钮完整留在框内', async ({ page }) => {
  await page.goto('/tide.html')
  await page.getByRole('button', { name: '怎么玩' }).click()
  const how = page.locator('.tide-instructions')
  await expect(how).toBeVisible()
  expect(await page.evaluate(async () => {
    const faces = await document.fonts.load('16px "Tide Hand"', '怎么玩')
    return faces.map(face => face.status)
  })).toEqual(['loaded'])
  for (const width of [320, 375, 600, 720, 1280]) {
    await page.setViewportSize({ width, height: 840 })
    expect(await how.evaluate(box => {
      const frame = box.getBoundingClientRect()
      const sheet = box.children[0].getBoundingClientRect()
      return frame.top <= sheet.top && sheet.bottom <= frame.bottom
    })).toBe(true)
  }
})

test('标题用海风还早，怎么玩延续原曲，回标题才重新建立标题声部', async ({ page }) => {
  await page.goto('/tide.html')
  const sounds = await page.evaluateHandle(() => {
    // The title has its own 1.8 s stereo room response. Other scenes use
    // short impulses or one-shot/looping waves. Observe real audio nodes.
    const create = BaseAudioContext.prototype.createBuffer
    let rooms = 0
    BaseAudioContext.prototype.createBuffer = function (channels, length, rate) {
      if (channels === 2 && Math.abs(length / rate - 1.8) < .001) rooms++
      return create.call(this, channels, length, rate)
    }
    return () => rooms
  })
  const count = () => sounds.evaluate(read => read())
  await page.getByRole('button', { name: '怎么玩' }).click()
  await expect.poll(count).toBe(1)
  await page.keyboard.press('Escape')
  await openRound(page)
  await page.keyboard.press('p')
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  expect(await count()).toBe(1)
  await page.getByRole('button', { name: '回标题' }).click()
  await expect.poll(count).toBe(2)
})

test('关卡曲目跟随海岸光线，八关都能取得对应乐谱', () => {
  expect(stages.map((_, i) => levelMusic(i))).toEqual([
    'play', 'soda', 'afternoon', 'play', 'soda', 'afternoon', 'play', 'afternoon',
  ])
})

test('说明与暂停延续当前曲目，暂停恢复正常音量，结算各有短曲', () => {
  expect(sceneMusic('title', 0, 30)).toEqual({ part: 'title', ratio: 1 })
  expect(sceneMusic('help', 0, 30)).toEqual({ part: 'title', ratio: .7 })
  for (const i of stages.keys()) {
    const part = levelMusic(i)
    expect(sceneMusic('play', i, 6)).toEqual({ part, ratio: 1 })
    expect(sceneMusic('pause', i, 6)).toEqual({ part, ratio: 1 })
    expect(sceneMusic('play', i, 5)).toEqual({ part, ratio: .2 })
    expect(sceneMusic('pause', i, 5)).toEqual({ part, ratio: 1 })
  }
  for (const part of ['won', 'lost', 'shop', 'ending'] as const) {
    expect(sceneMusic(part, 0, 0)).toEqual({ part, ratio: 1 })
  }
})

test('卷轴有间歇，收入只结算一次，物品入箱时已经可以再出钩', () => {
  const cranks: number[] = []
  const r: Round = new Round(0, cue => { if (cue === 'crank') cranks.push(r.time) },
    { gear: true, cash: 0, powder: 0 })
  const chip = aim(r, p => p.kind === 'chip')
  r.fire()
  reel(r)
  expect(cranks.length).toBeGreaterThan(0)
  cranks.slice(1).forEach((t, i) => expect(t - cranks[i]).toBeGreaterThanOrEqual(.22))
  expect(r.reward?.piece).toBe(chip)
  expect(r.reward!.at - cranks.at(-1)!).toBeGreaterThan(.16)
  expect(r.time - r.reward!.at).toBeLessThan(.25)
  r.fire()
  expect(r.phase).toBe('out')
  expect(r.landed).toBe(1)
  expect(r.score).toBe(chip.points)
})

test('抓合时炸药指向原物，暂停冻结引线，近岸引爆不重复扣款或入账', () => {
  for (const near of [false, true]) {
    const sounds: string[] = []
    const r = new Round(0, cue => sounds.push(cue), { cash: 53, powder: 2 })
    const piece = aim(r, p => p.rock && p.y > 600)
    r.fire()
    while (r.phase === 'out') r.advance(.005)
    if (near) while (r.length > 140) r.advance(.01)
    r.detonate()
    r.detonate()
    const blast = r.blast!
    if (!near) {
      expect(blast.pose.x).toBeCloseTo(piece.x, -1)
      expect(blast.pose.y).toBeCloseTo(piece.y, -1)
      expect(blast.delay).toBeGreaterThan(.08)
      expect(sounds).toContain('fuse')
      r.paused = true
      r.advance(5)
      expect(sounds).not.toContain('blast')
      r.paused = false
      r.advance(blast.delay + .02)
      expect(r.phase).toBe('reel')
      expect(r.grip).toBe(0)
    } else expect(blast.delay).toBe(0)
    reel(r)
    expect(sounds.filter(c => c === 'blast')).toHaveLength(1)
    expect(r.powder).toBe(1)
    expect(r.score).toBe(53)
    expect(r.reward).toBeUndefined()
  }
})

test('暂停、试听、继续共用同一路音乐，单独开关设置不改变音量', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.goto('/tide.html')
  // Observe Web Audio automation without muting the browser or changing playback.
  const monitor = await page.evaluateHandle(() => {
    const params = new Set<AudioParam>()
    const targets: number[] = []
    const original = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function (value, time, ramp) {
      if (ramp > .01) { // excludes the separate effects gain
        params.add(this)
        targets.push(value)
      }
      return original.call(this, value, time, ramp)
    }
    return () => ({ buses: params.size, count: targets.length, gain: targets.at(-1)! })
  })
  const sample = () => monitor.evaluate(read => read())
  await openRound(page)
  const normal = await sample()
  expect(normal.gain).toBeGreaterThan(0)
  await page.keyboard.press('p')
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  const paused = await sample()
  expect(paused.buses).toBe(normal.buses)
  expect(paused.gain).toBeCloseTo(normal.gain)
  const settings = page.getByRole('button', { name: '声音设置' })
  await settings.click()
  await page.keyboard.press('Escape')
  expect(await sample()).toEqual(paused)
  await settings.click()
  const slider = page.getByRole('slider', { name: '音乐' })
  await slider.press('ArrowRight')
  expect((await sample()).gain).toBeCloseTo(normal.gain * 66 / 65)
  await page.clock.fastForward(900)
  expect((await sample()).gain).toBeCloseTo(paused.gain * 66 / 65)
  await slider.press('ArrowLeft')
  await page.getByRole('button', { name: '完成' }).click()
  expect((await sample()).gain).toBeCloseTo(paused.gain)
  await page.getByRole('button', { name: '继续' }).click()
  await expect.poll(async () => (await sample()).gain).toBeCloseTo(normal.gain)
  expect((await sample()).buses).toBe(normal.buses)
  await page.clock.fastForward(16)
  await page.keyboard.press('Space')
  await page.clock.fastForward(26000)
  expect((await sample()).gain).toBeCloseTo(normal.gain * .2)
  await page.keyboard.press('p')
  expect((await sample()).gain).toBeCloseTo(normal.gain)
  await page.keyboard.press('p')
  expect((await sample()).gain).toBeCloseTo(normal.gain * .2)
  expect((await sample()).buses).toBe(normal.buses)
})

test('静音时调节音乐和音效只保存数值，须主动打开声音', async ({ page }) => {
  await page.goto('/tide.html')
  await page.getByRole('button', { name: '静音' }).click()
  const settings = page.getByRole('button', { name: '声音设置' })
  const dialog = page.getByRole('dialog', { name: '声音设置' })
  const music = dialog.getByRole('slider', { name: '音乐' })
  const effects = dialog.getByRole('slider', { name: '音效' })
  await settings.click()
  await music.press('ArrowRight')
  await effects.press('ArrowLeft')
  await expect(dialog.getByRole('button', { name: '打开声音' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: '打开声音' })).toBeVisible()
  await settings.click()
  await expect(music).toHaveValue('66')
  await expect(effects).toHaveValue('79')
  await dialog.getByRole('button', { name: '打开声音' }).click()
  await expect(dialog.getByRole('button', { name: '静音' })).toBeVisible()
})

test('设置保存两路音量，静音不抹掉数值，暂停中调节不误触游戏', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/studio.html#/arcade/low-tide')
  const settings = page.getByRole('button', { name: '声音设置' })
  const music = page.getByRole('slider', { name: '音乐' })
  const effects = page.getByRole('slider', { name: '音效' })
  await settings.click()
  await expect(music).toBeFocused()
  await music.press('Home')
  await effects.press('End')
  await page.getByRole('dialog', { name: '声音设置' }).getByRole('button', { name: '静音' }).click()
  await page.getByRole('button', { name: '完成' }).click()
  await expect(settings).toBeFocused()
  await page.reload()
  await page.getByRole('button', { name: '打开声音' }).click()
  await openRound(page)
  await expect(page.locator('.tide-arrival')).toHaveCSS('animation-duration', '0.25s')
  await page.keyboard.press('p')
  await settings.click()
  await expect(music).toHaveValue('0')
  await expect(effects).toHaveValue('100')
  await effects.press('ArrowDown')
  await expect(effects).toHaveValue('99')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: '暂停' })).toBeVisible()
  await page.getByRole('button', { name: '继续' }).click()
  await expect(page.locator('canvas')).toHaveAttribute('data-phase', 'aim')
  await page.keyboard.press('r')
  await expect(page.locator('.tide-arrival')).toHaveCSS('animation-duration', '0.15s')
  await page.keyboard.press('Space')
  await expect(page.locator('.tide-arrival')).toHaveCount(0)
  await page.keyboard.press('p')
  await settings.click()
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.locator('.tide-board')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('挑选后反悔，老板恢复原表情，离店期间锁定货单', async ({ page }) => {
  const canvas = await enterShop(page, '/tide.html')
  const shop = page.locator('.tide-shop')
  const gear = page.locator('.tide-goods.gear')
  await gear.click()
  await expect(shop).toHaveAttribute('data-mood', 'hopeful')
  await gear.click()
  await expect(shop).toHaveAttribute('data-mood', 'idle')
  await page.locator('.tide-depart').press('Enter')
  await expect(shop).toHaveAttribute('data-mood', 'sour')
  await page.clock.fastForward(450)
  expect(await gear.evaluate(button => !!button.closest('[inert]'))).toBe(true)
  await expect(canvas).toHaveCount(0)
  await page.clock.fastForward(185)
  await expect(canvas).toHaveAttribute('aria-label', /余额 895，目标 1900，剩余 30 秒/)
})

test('第二关后只卖一箱，报价不抽、结账各半、明牌不重抽', () => {
  for (let i = 0; i < stages.length - 1; i++) {
    expect(shopAfter(i, 200, 0).items.includes('parcel')).toBe(i === 1)
  }
  const counter = shopAfter(1, 100, 0)
  let calls = 0
  const draw = () => ++calls === 1 ? .49999 : .5
  expect(quote(counter, ['parcel', 'powder'])).toBe(0)
  expect(checkout(counter, ['parcel', 'gear'], draw)).toBeNull()
  expect(checkout(counter, ['parcel', 'parcel'], draw)).toBeNull()
  expect(checkout(shopAfter(0, 800, 0), ['parcel'], draw)).toBeNull()
  expect(checkout(counter, [], draw)?.gift).toBeUndefined()
  expect(calls).toBe(0)
  expect(checkout(counter, ['parcel', 'powder'], draw)).toMatchObject({ gift: 'feather', cash: 0, powder: 1 })
  expect(checkout(counter, ['parcel'], draw)).toMatchObject({ gift: 'fish', cash: 55 })
  const open = { ...counter, opened: 'feather' as const }
  expect(checkout(open, [], draw)?.cash).toBe(100)
  expect(checkout(open, ['parcel'], draw)?.gift).toBe('feather')
  expect(calls).toBe(2)
})

test('羽毛只对首块大金生效，快卷轴可以叠加，炸掉后不返还', () => {
  for (const gear of [true, false]) {
    const bill = checkout(shopAfter(1, 2150, 1), gear ? ['parcel', 'gear'] : ['parcel'], () => .1)!
    const r = new Round(2, undefined, bill)
    const small = r.pieces.find(p => p.kind === 'small')!
    r.advance(52 / 240)
    r.fire()
    r.advance(.65)
    expect(r.held?.kind).toBe('large')
    expect(r.held?.speed).toBe(small.speed)
    expect(r.gift).toBeUndefined()
    r.detonate()
    reel(r)
    expect(r.score).toBe(bill.cash)
    // The second nugget is exposed only at its edge behind the rocks.
    r.advance(432 / 240)
    expect(castPath(r.pieces, r.angle).piece?.kind).toBe('large')
    r.fire()
    r.advance(.65)
    expect(r.held?.speed).toBe(216 * (gear ? 1.4 : 1))
    reel(r)
    expect(r.score).toBe(bill.cash + 380)
    const retry = new Round(2, undefined, bill)
    retry.advance(26 / 240)
    retry.fire()
    reel(retry)
    expect(retry.gift).toBe('feather')
    expect(retry.powder).toBe(1)
  }
})

test('小鱼干不因炸药消耗，海鸥先占住碎金，再出钩和暂停都不重复给钱', () => {
  const loadout = { gift: 'fish' as const, cash: 2105, powder: 1 }
  const bomb = new Round(2, undefined, loadout)
  bomb.advance(26 / 240)
  bomb.fire()
  bomb.advance(.29)
  bomb.detonate()
  reel(bomb)
  expect(bomb.gift).toBe('fish')
  const sounds: string[] = []
  const r = new Round(2, s => sounds.push(s), loadout)
  const chip = r.pieces.find(p => p.x === 382)!
  r.advance(104 / 240)
  r.fire()
  r.advance(1.3)
  expect(r.delivery?.piece).toBe(chip)
  expect(r.pieces).not.toContain(chip)
  expect(r.gift).toBeUndefined()
  expect(r.score).toBe(2105)
  expect(r.phase).toBe('aim')
  r.fire()
  r.paused = true
  r.advance(4)
  expect(r.delivery?.paid).toBe(false)
  r.paused = false
  r.advance(.73)
  expect(r.score).toBe(2170)
  expect(r.delivery?.paid).toBe(true)
  r.advance(6)
  expect(sounds.filter(s => s === 'gull')).toHaveLength(1)
  expect(r.score + r.pieces.reduce((n, p) => n + p.points, 0)).toBe(
    2105 + new Round(2).pieces.reduce((n, p) => n + p.points, 0))
  const empty = new Round(2, undefined, loadout)
  for (const chip of empty.pieces.filter(p => p.kind === 'chip')) empty.pieces.splice(empty.pieces.indexOf(chip), 1)
  empty.advance(104 / 240)
  empty.fire()
  empty.advance(3)
  expect(empty.score).toBe(2105)
  expect(empty.delivery).toBeUndefined()
})

test('落日湾压哨空钩等海鸥落箱，3255 加 65 后才过关', () => {
  const bill = checkout(shopAfter(1, 1900, 0), ['powder', 'parcel'], () => .9)!
  const cues: string[] = []
  const r = new Round(2, cue => cues.push(cue), bill)
  for (const ticks of [46, 373, 439, 240, 189, 496, 125]) {
    r.advance(ticks / 240)
    r.fire()
    while (r.phase !== 'aim' && !r.done) r.advance(1 / 240)
  }
  r.advance(316 / 240)
  r.fire()
  r.advance(1.4)
  expect(r.remaining).toBe(0)
  expect(r.score).toBe(3255)
  expect(r.done).toBe(false)
  r.fire()
  expect(r.throws).toBe(8)
  r.advance(1)
  expect(r.score).toBe(3320)
  expect(r.phase).toBe('won')
  expect(r.settling).toBe(true)
  expect(cues.filter(x => x === 'goal')).toHaveLength(1)
})

for (const gift of ['羽毛', '小鱼干']) {
  test('杂货箱开出' + gift + '，读完再走，重试、重选都保留同一件', async ({ page, isMobile }) => {
    const canvas = await enterShop(page, gift === '羽毛' ? '/tide.html' : '/studio.html#/arcade/low-tide')
    const shop = page.locator('.tide-shop')
    const next = page.getByRole('button', { name: '下一关' })
    await expect(page.locator('.parcel')).toHaveCount(0)
    await next.press('Enter')
    await page.clock.fastForward(630)
    await castRoute(page, routes[1])
    await page.clock.fastForward(40000)
    await page.getByRole('button', { name: '去小卖部' }).press('Enter')
    const parcel = shop.getByRole('button', { name: /杂货箱 45 元/ })
    await expect(parcel).toBeVisible()
    await expect(shop).toContainText('余额 2150 元')
    if (isMobile) await parcel.tap()
    else await parcel.press('Enter')
    await expect(shop).toContainText('余额 2105 元')
    await parcel.click()
    await expect(shop).toContainText('余额 2150 元')
    await shop.locator('.powder').click()
    await parcel.click()
    await page.evaluate(n => { Math.random = () => n }, gift === '羽毛' ? .2 : .8)
    await shop.locator('.tide-depart').press('Enter')
    await shop.locator('.tide-depart').press('Enter')
    await expect(shop).toHaveAttribute('data-sale', 'opening')
    await page.clock.fastForward(1050)
    await expect(shop.locator('.tide-detail')).toContainText(gift)
    await expect(shop).toContainText('余额 2050 元')
    await page.clock.fastForward(30000)
    await expect(next).toBeVisible()
    expect(await shop.evaluate(node => {
      const a = node.querySelector('.tide-detail')!.getBoundingClientRect()
      const b = node.querySelector('.tide-depart')!.getBoundingClientRect()
      return a.right <= b.left && a.top >= node.querySelector('.tide-price')!.getBoundingClientRect().bottom
    })).toBe(true)
    await next.press('Enter')
    await expect(canvas).toHaveAttribute('aria-label', /余额 2050，目标 3310，剩余 27 秒/)
    const sign = page.locator('.tide-gift')
    await expect(sign).toHaveAccessibleName(new RegExp(gift))
    await expect(page.locator('.tide-powder')).toBeVisible()
    await finishIntro(page)
    await page.clock.fastForward(gift === '羽毛' ? 217 : 434)
    await page.keyboard.press('Space')
    await page.clock.fastForward(900)
    await expect(sign).toHaveCount(0)
    await page.clock.fastForward(2700)
    await expect(canvas).toHaveAttribute('aria-label', gift === '羽毛' ? /余额 2430/ : /余额 2115/)
    await page.clock.fastForward(40000)
    await page.getByRole('button', { name: '再来一次' }).press('Enter')
    await expect(sign).toHaveAccessibleName(new RegExp(gift))
    await expect(canvas).toHaveAttribute('aria-label', /余额 2050/)
    await finishIntro(page)
    await page.keyboard.press('Space')
    await page.clock.fastForward(41000)
    await page.getByRole('button', { name: '重选道具' }).press('Enter')
    await expect(shop).toContainText('余额 2150 元')
    await page.evaluate(n => { Math.random = () => n }, gift === '羽毛' ? .8 : .2)
    await shop.getByRole('button', { name: new RegExp(gift + ' 45 元') }).click()
    await next.press('Enter')
    await page.clock.fastForward(650)
    await expect(sign).toHaveAccessibleName(new RegExp(gift))
    await expect(canvas).toHaveAttribute('aria-label', /余额 2105/)
    await expect(page.locator('.tide-powder')).toHaveCount(0)
  })
}
