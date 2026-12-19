// Run with Node 24: node --experimental-transform-types scripts/tide-review.mjs
// This reads only the standalone simulation. No website, sound or player telemetry.
import assert from 'node:assert/strict'
import { Round, stages, pivot, rest, castPath, shopAfter } from '../src/arcade/low-tide/game.ts'
import { routes } from '../tests/tide-routes.ts'
import { checkout } from '../src/arcade/low-tide/supplies.ts'

// Keep the physical comparison repeatable when a shot is aimed at a bag.
const controlBag = () => .5 // normal weight, 80 at landing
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
    if (h.piece.carrier) {
      // The scan continues after a shot is recorded. Compare at contact,
      // not against the crab's position at the end of the scan.
      assert.equal(hit.held?.carrier?.home, h.piece.carrier.home)
      assert.equal(hit.held.x, h.piece.carrier.position(hit.time))
      assert.equal(hit.held.points, h.piece.points)
    } else assert.deepEqual(hit.held, h.piece.bag ? { ...h.piece, bag: { weight: 1 } } : h.piece)
    h.ms = Math.round(hit.elapsed * hz) * 1000 / hz
  }
  const nearest = hits[0]
  const gems = p => p.kind === 'gem'
  const ore = r.pieces.filter(p => !p.rock).reduce((sum, p) => sum + (p.bag ? 80 : p.points), 0)
  const need = stage.target - (stages[i - 1]?.target ?? 0)
  return {
    stage: stage.name, nearest: nearest.piece.kind, travel: fix(nearest.distance - rest),
    ms: fix(nearest.ms), goldMs: fix(hits.find(h => gold.includes(h.piece.kind))?.ms ?? NaN),
    within100ms: hits.filter(h => h.ms <= 100).length, reachable: hits.length,
    gems: hits.filter(h => gems(h.piece)).length + '/' + r.pieces.filter(gems).length,
    bag: r.pieces.some(p => p.bag) ? 80 : undefined, need, ore, share: fix(100 * need / ore),
  }
}

// Count the time spent aiming on each no-purchase route. The swing pauses
// while the reel is moving. Reusing just these ticks preserves each shot
// angle under gear without throwing away the time saved by the faster reel.
const waits = routes.map((frames, index) => {
  const ref = new Round(index, undefined, undefined, controlBag)
  return frames.map(frame => {
    const ticks = Math.floor(frame * 16 * hz / 1000) - Math.round(ref.time * hz)
    assert.ok(ticks >= 0)
    ref.advance(ticks / hz)
    const p = castPath(ref.pieces, ref.angle).piece
    assert.ok(p && !p.bag && !p.rock, 'Reference catch changed in ' + ref.stage.name)
    shoot(ref)
    return ticks
  })
})

function shoot(r) {
  assert.equal(r.phase, 'aim')
  r.fire()
  while (r.phase !== 'aim' && !r.done) r.advance(1 / hz)
}

function extraCatch(r) {
  r.advance(.2)
  for (let t = 0; t < Math.round(r.stage.period * hz) && !r.done; t++) {
    const p = castPath(r.pieces, r.angle).piece
    if (p && !p.bag && !p.rock && Math.abs(Math.atan2(p.x - pivot.x, p.y - pivot.y) - r.angle) < .035) {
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
  const rows = campaign(items)
  if (!items.length || items.includes('glass')) {
    assert.equal(rows.length, stages.length)
    assert.ok(rows.every(row => row.first > 0 && row.surplus >= 0))
  }
  console.table(rows)
}
console.log('快卷轴和放大镜，前七关有余时尝试再捞一件非石、非袋物品')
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
console.table([true, false].flatMap(gear => [stone(1, 349, 1044, gear), stone(4, 412, 652, gear)]))
