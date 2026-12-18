// Run with Node 24: node --experimental-transform-types scripts/tide-review.mjs
// This reads only the standalone simulation. No website, sound or player telemetry.
import assert from 'node:assert/strict'
import { Round, stages, pivot, rest, castPath, shopAfter } from '../src/arcade/low-tide/game.ts'
import { checkout } from '../src/arcade/low-tide/supplies.ts'

// Keep the physical comparison repeatable when a shot is aimed at a bag.
const controlBag = { weight: 1, reward: 80 }
const hz = 240
const fix = n => Number(n.toFixed(2))
const gold = ['chip', 'small', 'gold', 'large']

function launch(index, ticks, loadout) {
  const r = new Round(index, undefined, loadout, controlBag)
  r.advance(ticks / hz)
  r.fire()
  while (r.phase === 'out') r.advance(1 / hz)
  return r
}

// Test every possible first shot in one swing, including shots that graze
// the side of an item. Count each reachable item once, at its shortest path.
function scan(stage, i) {
  const r = new Round(i, undefined, undefined, controlBag)
  const shots = new Map()
  for (let tick = 0; tick < Math.round(stage.period * hz); tick++) {
    const { piece, distance } = castPath(r.pieces, r.angle)
    if (piece && distance < (shots.get(piece)?.distance ?? Infinity)) {
      shots.set(piece, { distance, tick, piece })
    }
    r.advance(1 / hz)
  }
  const hits = [...shots.values()].sort((a, b) => a.distance - b.distance)
  for (const h of hits) {
    const hit = launch(i, h.tick)
    assert.deepEqual(hit.held, h.piece)
    h.ms = Math.round(hit.elapsed * hz) * 1000 / hz
  }
  const nearest = hits[0]
  const gems = p => p.kind === 'gem'
  const ore = r.pieces.filter(p => !p.rock).reduce((sum, p) => sum + p.points, 0)
  const need = stage.target - (stages[i - 1]?.target ?? 0)
  return {
    stage: stage.name, nearest: nearest.piece.kind, travel: fix(nearest.distance - rest),
    ms: fix(nearest.ms), goldMs: fix(hits.find(h => gold.includes(h.piece.kind))?.ms ?? NaN),
    within100ms: hits.filter(h => h.ms <= 100).length, reachable: hits.length,
    gems: hits.filter(h => gems(h.piece)).length + '/' + r.pieces.filter(gems).length,
    bag: r.pieces.find(p => p.kind === 'bag')?.points, need, ore, share: fix(100 * need / ore),
  }
}

// Fixed V4 reference (cf7b49f). The no-purchase routes from tests/tide.spec.ts
// expressed as 240 Hz aiming ticks from the start or the previous reset.
// Reeling stops the swing, so these waits preserve aim across different gear.
const waits = [
  [134, 276, 73, 177],
  [288, 119, 98, 98, 220, 73, 71, 108],
  [53, 124, 150, 85, 91, 227, 83, 61],
  [11, 137, 103, 136, 134, 80, 261, 87],
  [372, 82, 68, 195, 127, 88],
  [111, 161, 223, 293, 107, 451, 112],
  [468, 229, 97, 154, 199, 101, 183],
  [19, 72, 97, 122, 76, 130, 171, 179],
]

function shoot(r) {
  assert.equal(r.phase, 'aim')
  r.fire()
  while (r.phase !== 'aim' && !r.done) r.advance(1 / hz)
}

function extraCatch(r) {
  r.advance(.2)
  for (let t = 0; t < Math.round(r.stage.period * hz) && !r.done; t++) {
    const p = castPath(r.pieces, r.angle).piece
    if (p && !p.rock && Math.abs(Math.atan2(p.x - pivot.x, p.y - pivot.y) - r.angle) < .035) {
      shoot(r)
      return p.points
    }
    r.advance(1 / hz)
  }
  return 0
}

function campaign(items, extra = false) {
  const rows = []
  let cash = 0
  for (const [i, stage] of stages.entries()) {
    const shop = i && shopAfter(i - 1, cash, 0)
    const start = shop ? checkout(shop, items.filter(k => shop.items.includes(k))) : { cash, powder: 0 }
    assert.ok(start)
    const r = new Round(i, undefined, start, controlBag)
    let first = r.qualified ? 0 : undefined
    let left = r.qualified ? stage.seconds : undefined
    for (const ticks of waits[i]) {
      r.advance(ticks / hz)
      if (r.done) break
      shoot(r)
      if (r.qualified && first === undefined) {
        first = r.throws
        left = fix(Math.max(0, stage.seconds - (r.reward.at - waits[i][0] / hz)))
      }
    }
    const bonus = extra && i + 1 < stages.length && !r.done && r.qualified ? extraCatch(r) : 0
    r.advance(stage.seconds + 1)
    rows.push({ stage: stage.name, start: start.cash, first, left, bonus, end: r.score, surplus: r.score - stage.target })
    if (r.phase !== 'won') break
    cash = r.score
  }
  return rows
}

console.table(stages.map(scan))
for (const items of [[], ['gear'], ['glass'], ['gear', 'glass']]) {
  console.log('购买', items.join(' + ') || '无')
  console.table(campaign(items))
}
console.log('快卷轴和放大镜，前七关各多捞一件')
console.table(campaign(['gear', 'glass'], true))

// Same contact, with 250 ms to decide. The end point is readiness to fire again.
function stone(index, ticks, x, gear) {
  const [haul, blast] = [false, true].map(usePowder => {
    const r = launch(index, ticks, { cash: 0, gear, powder: 1 })
    assert.ok(r.held?.rock && r.held.x === x, 'Stone has moved. Retake this measurement.')
    r.advance(.25)
    if (usePowder) r.detonate()
    while (!r.done && r.phase !== 'aim') r.advance(1 / hz)
    return r.elapsed
  })
  return { stage: stages[index].name, x, gear, haul: fix(haul), blast: fix(blast), saved: fix(haul - blast) }
}
console.table([true, false].flatMap(gear => [stone(1, 349, 1044, gear), stone(4, 412, 636, gear)]))
