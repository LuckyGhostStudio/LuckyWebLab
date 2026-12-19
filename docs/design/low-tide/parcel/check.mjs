import assert from 'node:assert/strict'
import { Visit, Bay, price, casts, trial } from './model.ts'
import { castPath, Round } from '../../../../src/arcade/low-tide/game.ts'
import { routes } from '../../../../tests/tide-routes.ts'

let count = 0
const visit = new Visit(100, 0, () => {
  count++
  return 0.49
})
assert.equal(visit.quote(['ore'], true), null)
assert.equal(visit.pay(['ore'], true), null)
assert.equal(visit.pay(['powder', 'powder'], true), null)
assert.equal(visit.quote([], true).cash, 100 - price)
assert.equal(count, 0)
const bill = visit.pay(['powder'], true)
assert.equal(bill.loadout.cash, 0)
assert.equal(bill.loadout.powder, 1)
assert.equal(bill.find, 1)
assert.equal(visit.pay([], true), bill)
assert.equal(visit.retry().find, 1)
assert.notEqual(visit.retry().r, visit.retry().r)
visit.reselect()
assert.equal(visit.pay([], false).loadout.cash, 100)
assert.equal(visit.retry().find, undefined)
visit.reselect()
assert.equal(visit.pay([], true).find, 1)
assert.equal(count, 1)
assert.equal(new Visit(45, 0, () => 0).pay([], true).find, 0)
assert.equal(new Visit(45, 0, () => 0.999).pay([], true).find, 2)
assert.equal(new Visit(44).pay([], true), null)

for (const find of [0, 1, 2]) {
  const timings = []
  for (const gears of [false, true])
    for (const enabled of [false, true]) {
      const run = new Bay({ loadout: { cash: 0, powder: 0, gear: gears }, find: enabled ? find : undefined })
      const { r } = run
      run.advance(casts[find] / 240)
      const hit = castPath(r.pieces, r.angle).piece
      assert.equal(hit?.kind, ['large', 'small', undefined][find])
      r.fire()
      run.advance(0.14)
      const time = r.time
      r.paused = true
      run.advance(2)
      assert.equal(time, r.time)
      r.paused = false
      while (r.phase !== 'aim') run.advance(1 / 240)
      const elapsed = r.elapsed
      run.advance(2)
      timings.push([elapsed.toFixed(3), r.score])
      assert.equal(r.score, (hit?.points ?? 0) + (enabled && find === 2 ? 65 : 0))
      if (enabled) {
        assert.equal(r.score, [380, 180, 65][find])
        const before = run.activated
        assert.ok(before > 0)
        assert.equal(
          r.pieces.reduce((n, p) => p.points + n, 0) + r.score,
          new Round(2).pieces.reduce((n, p) => n + p.points, 0)
        )
        r.fire()
        run.advance(6)
        assert.equal(run.activated, before)
      }
    }
  console.log('candidate', find, 'normal, gift, gear, both', timings)
}
for (const [find, delay] of [
  [0, 26],
  [1, 150],
  [2, 52],
]) {
  const run = trial(find)
  run.advance(delay / 240)
  run.r.fire()
  run.advance(7)
  assert.equal(run.activated, undefined)
}
let cash = 0
for (let i = 0; i <= 2; i++) {
  const r = new Round(i, undefined, { cash, powder: 0 })
  let prev = 0
  for (const f of routes[i]) {
    r.advance((f - prev) * 0.016)
    r.fire()
    prev = f
  }
  r.advance(35)
  cash = r.score
  assert.equal(cash, [895, 2150, 3670][i])
}
console.log('Ledger, single-use, pause, reselect, baseline OK')

// Compare at identical aim angles: a faster reel must not spend its time
// savings waiting for the old wall-clock input, which would change the path.
function pull(b, ticks) {
  const { r } = b
  b.advance(ticks / 240)
  assert.equal(r.phase, 'aim')
  const p = castPath(r.pieces, r.angle).piece
  r.fire()
  while (!r.done && r.phase !== 'aim') b.advance(1 / 240)
  return p?.kind ?? 'miss'
}
const control = new Bay({ loadout: { cash: 2150, powder: 0 } })
const waits = routes[2].map((frame) => {
  const n = Math.floor((frame * 16 * 240) / 1000) - Math.round(control.r.time * 240)
  assert.ok(n >= 0)
  pull(control, n)
  return n
})
const rows = []
for (const find of [undefined, 0, 1, 2]) {
  const b = find === undefined ? new Bay({ loadout: { cash: 2150, powder: 0 } }) : trial(find)
  let active = 0
  const hits = waits.map((n, j) => {
    const k = pull(b, n)
    if (!active && b.activated) active = j + 1
    return k
  })
  const spare = b.r.remaining.toFixed(3)
  b.advance(5)
  rows.push([find, hits.join(' '), active, b.r.score, spare])
}
console.table(rows)
assert.deepEqual(
  rows.map((r) => r.slice(2)),
  [
    [0, 3670, '0.000'],
    [1, 3625, '1.129'],
    [1, 3625, '0.000'],
    [0, 3625, '0.000'],
  ]
)
// Watch how much can be recovered by *using* the time/free shot.
for (const [id, steps, delay, kind, final] of [
  [0, 8, 250, 'small', 3740],
  [1, 7, 457, 'chip', 3690],
]) {
  const b = trial(id)
  for (const n of waits.slice(0, steps)) pull(b, n)
  assert.equal(pull(b, delay), kind)
  b.advance(4)
  assert.equal(b.r.score, final)
  console.log('changed aim', id, b.r.score)
}

// An empty final cast expires before the gull reaches the bin. The shop's
// powder plus carton cost 100 and the player starts with exactly 1,900.
const last = new Visit(1900, 0, () => 0.9)
last.pay(['powder'], true)
const bird = last.retry()
for (const n of waits.slice(0, 7)) pull(bird, n)
assert.equal(pull(bird, 316), 'miss')
assert.ok(bird.r.done)
assert.equal(bird.r.score, 3255)
assert.equal(bird.verdict, undefined)
bird.r.paused = true
bird.advance(3)
assert.equal(bird.r.score, 3255)
bird.r.paused = false
bird.advance(3)
assert.equal(bird.r.score, 3320)
assert.equal(bird.verdict, 'won')
bird.advance(3)
assert.equal(bird.r.score, 3320)
console.log('last empty cast, pause, delivery and final verdict OK')

// A charge is used on contact. A bomb discards the entire load.
for (const id of [0, 1]) {
  const v = new Visit(2150, 1, () => (id + 0.5) / 3)
  v.pay([], true)
  const b = v.retry()
  b.advance(casts[id] / 240)
  b.r.fire()
  while (b.r.phase === 'out') b.advance(1 / 240)
  const grip = b.activated
  assert.ok(grip)
  b.r.detonate()
  b.advance(3)
  assert.equal(b.r.score, 2105)
  assert.equal(b.r.powder, 0)
  assert.equal(b.activated, grip)
  assert.equal(b.r.pieces.length, new Round(2).pieces.length - (id + 1))
  const again = v.retry()
  assert.equal(again.activated, undefined)
  assert.equal(again.r.powder, 1)
  assert.equal(again.r.score, 2105)
  assert.equal(again.find, id)
}
const chips = new Round(2).pieces.filter((p) => p.kind === 'chip')
const minPair = Math.min(
  ...chips.flatMap((p) => chips.filter((q) => q !== p).map((q) => Math.hypot(q.x - p.x, q.y - p.y)))
)
assert.ok(minPair > 260)
console.log('detonation, retry, minimum chip distance:', minPair)
