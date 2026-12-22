// Node 24: node --experimental-transform-types scripts/tide-chapters.mjs
// Compare the same aimed shots. A lens affects payoffs, never reel time.
// No simulated player skill or claim about human completion rates.
import assert from 'node:assert/strict'
import { Round, castPath, dayTwo, dayTwoStart, shopAfter, stages } from '../src/arcade/low-tide/game.ts'
import { checkout } from '../src/arcade/low-tide/supplies.ts'
import { routes, replayRoutes, secondRoutes } from '../tests/tide-routes.ts'

const control = () => .5
const hz = 240

// One full opening swing, starting at the actual spawn angle. Verify the
// fastest contact in the engine, including moving loads and barrel blasts.
function opening(index, route) {
  const fresh = () => new Round(index, undefined, undefined, control, route)
  const r = fresh()
  let shortest = Infinity, at = 0
  const hits = new Set()
  for (let tick = 0; tick < r.stage.period * hz; tick++) {
    const { piece, distance } = castPath(r.pieces, r.angle)
    if (piece) {
      hits.add(piece)
      if (distance < shortest) {
        shortest = distance
        at = tick
      }
    }
    r.advance(1 / hz)
  }
  const shot = fresh()
  shot.advance(at / hz)
  const kind = castPath(shot.pieces, shot.angle).piece.kind
  shot.fire()
  while (shot.phase === 'out') shot.advance(1 / hz)
  assert.ok(shot.held, r.stage.name)
  return { kind, firstMs: Math.round(shot.elapsed * 1000), accessible: hits.size }
}

function play(index, route, frames, cash, lens) {
  const first = index === 0 || index === dayTwoStart
  const offer = first ? null : shopAfter(index - 1, cash, 0)
  const basket = lens && offer?.items.includes('glass') ? ['glass'] : []
  const start = first ? { cash: 0, powder: 0 } : checkout(offer, basket, control)
  assert.ok(start)
  const r = new Round(index, undefined, start, control, route)
  let previous = 0
  let at = r.qualified ? 0 : undefined
  const advance = seconds => {
    r.advance(seconds)
    if (r.qualified && at === undefined) at = r.throws
  }
  for (const frame of frames) {
    advance((frame - previous) * .016)
    assert.equal(r.phase, 'aim', r.stage.name)
    r.fire()
    previous = frame
  }
  advance(r.stage.seconds + 10)
  assert.equal(r.phase, 'won', r.stage.name)
  return { balance: r.score, at }
}

for (const [chapter, start, route, frames] of [
  ['第一天', 0, 'original', routes],
  ['第一天重玩', 0, 'alternate', replayRoutes],
  ['第二天', dayTwoStart, 'original', secondRoutes],
]) {
  const levels = start ? dayTwo : stages
  assert.equal(frames.length, levels.length)
  let cash = 0, boosted = 0, oneLens = 0
  const rows = levels.map(({ name, target, seconds }, i) => {
    const normal = play(start + i, route, frames[i], cash, false)
    const lens = play(start + i, route, frames[i], boosted, true)
    const single = play(start + i, route, frames[i], oneLens, i === 3)
    oneLens = single.balance
    cash = normal.balance
    boosted = lens.balance
    return { name, seconds, ...opening(start + i, route), target, cash, surplus: cash - target,
      casts: frames[i].length, metOn: normal.at, onceOn: single.at, lensCash: boosted, lensMetOn: lens.at }
  })
  console.log(chapter, rows.reduce((total, row) => total + row.seconds, 0), 'seconds')
  console.table(rows)
}
