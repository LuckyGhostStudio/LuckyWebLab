// Run with Node 24: node --experimental-transform-types scripts/tide-timing.mjs
// A repeatable sensitivity check, not an estimate of human completion rates.
// Compare two target schedules on identical casts on the current layouts.
import { castPath, pivot, rest, Round, shopAfter, stages } from '../src/arcade/low-tide/game.ts'
import { checkout } from '../src/arcade/low-tide/supplies.ts'

const old = [800, 1900, 3310, 4590, 6020, 7480, 9030, 10680]
const step = .016
const samples = 100
function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Examine one swing without firing. Group consecutive frames that hit the
// same visible item. Aim as close to its centre as the blockers allow.
function choose(r, reaction, random) {
  const look = Object.assign(Object.create(Round.prototype), r)
  const start = r.throws ? Math.ceil(reaction / step) : 1
  const choices = []
  let last
  for (let j = 1; j < r.stage.period / step + start; j++) {
    look.advance(step)
    if (!look.remaining) break
    if (j < start) continue
    const { piece, distance } = castPath(look.pieces, look.angle)
    if (!piece || piece.bag || piece.rock) {
      last = undefined
      continue
    }
    const diff = Math.abs(Math.atan2(piece.x - pivot.x, piece.y - pivot.y) - look.angle)
    if (last?.piece !== piece) {
      last = { piece, distance, diff, j, frames: 1 }
      choices.push(last)
    } else {
      if (diff < last.diff) Object.assign(last, { distance, diff, j })
      last.frames++
    }
  }
  // Prefer returns per second and wider openings. Vary the estimates so
  // every replay does not use an identical order. A final cast may run over.
  let best = 0, wait
  for (const { piece, distance, j, frames } of choices) {
    const travel = (distance - rest) / 1140 + distance / piece.speed + .43
    const occupied = Math.min(travel * (.7 + random() * .6), r.remaining - j * step + .35)
    const value = piece.points * (.55 + random() * .9) * Math.min(1, (frames + 1) / 6)
    const score = value / (occupied + (r.throws ? j * step : 0))
    if (score > best) { best = score; wait = j }
  }
  return wait
}

function replay(items, sigma, seed) {
  const random = randomSource(seed)
  const bags = randomSource(seed + 1)
  let cash = 0, powder = 0, current = 0, previous = 0, ready = false
  for (const [i, stage] of stages.entries()) {
    const shop = i && shopAfter(i - 1, cash, powder)
    const start = shop ? checkout(shop, items.filter(k => shop.items.includes(k))) : { cash, powder }
    // Preserve the two seeded inputs per stage used by the V7 comparison.
    const values = [bags(), bags()]
    const r = new Round(i, undefined, start, () => values.shift())
    if (i === stages.length - 1) ready = r.qualified
    const reaction = .22 + random() * .22
    while (!r.done) {
      const wait = choose(r, reaction, random)
      if (!wait) break
      // Three independent uniforms give a centred error with standard
      // deviation sigma ms before rounding to a display frame.
      const error = (random() + random() + random() - 1.5) * 2 * sigma
      r.advance(Math.max(1, wait + Math.round(error / 16)) * step)
      if (!r.remaining) break
      r.fire()
      while (r.phase !== 'aim' && !r.done) r.advance(step)
    }
    r.advance(stage.seconds + 1)
    cash = r.score
    powder = r.powder
    if (previous === i && cash >= old[i]) previous++
    if (current === i && r.qualified) current++
    if (current <= i && previous <= i) break
  }
  return { previous, current, ready: ready && current >= stages.length - 1 }
}

for (const items of [['gear', 'glass'], ['glass'], []]) {
  const rows = [30, 45, 60].map(ms => {
    const runs = Array.from({ length: samples }, (_, i) => replay(items, ms, 3451325 + i * 1009))
    return {
      ms, oldClear: runs.filter(r => r.previous === stages.length).length,
      currentClear: runs.filter(r => r.current === stages.length).length,
      metOnEntry: runs.filter(r => r.ready).length,
      clearedByStage: stages.map((_, i) => runs.filter(r => r.current > i).length).join(' / '),
    }
  })
  console.log(items.join(' + ') || '无道具', samples)
  console.table(rows)
}
