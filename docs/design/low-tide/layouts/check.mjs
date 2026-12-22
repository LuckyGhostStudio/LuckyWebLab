import assert from 'node:assert/strict'
import { castPath, pivot, reach, rest, stages } from '../../../../src/arcade/low-tide/game.ts'
import { round, examples, shoot } from './study.ts'

const before = structuredClone(stages)
for (const { coast, variant, waits, hits } of examples) {
  const r = round(coast, variant)
  const pieces = [...r.pieces]
  const scan = round(coast, variant)
  let shortest = Infinity
  const reachable = new Set()
  for (let i = 0; i < Math.round(scan.stage.period * 240); i++) {
    const { piece, distance } = castPath(scan.pieces, scan.angle)
    if (piece) {
      shortest = Math.min(shortest, distance - rest)
      reachable.add(scan.pieces.indexOf(piece))
    }
    scan.advance(1 / 240)
  }
  if (variant) {
    assert.ok(!reachable.has(hits[1]), 'Second catch should be screened at the start')
    for (const [i, p] of pieces.entries()) {
      const dx = p.x - pivot.x, dy = p.y - pivot.y
      const d = Math.hypot(dx, dy)
      const radius = Math.hypot(dx * (p.radius + 12), dy * (p.radius * .63 + 10)) / d
      assert.ok(d - radius - rest - reach >= 114)
      for (const q of pieces.slice(i + 1)) {
        // The crab walks right from its leftmost position. Include its shell and whole path.
        const x = Math.max(p.x - q.x, 0, q.x - (p.carrier?.home ?? p.x))
        const y = Math.max(p.y - q.y, 0, q.y - p.y - (p.carrier ? 71 : 0))
        assert.ok(Math.hypot(x, y / .8) > (p.carrier ? 53 : p.radius) + q.radius, 'Overlapping pieces')
      }
    }
  }
  const old = round(coast, variant)
  const previous = shoot(old, examples.find(e => e.coast === coast).waits[0])
  for (const [n, wait] of waits.entries()) {
    assert.equal(shoot(r, wait), pieces[hits[n]], 'Unexpected catch ' + (n + 1))
  }
  const left = r.remaining.toFixed(2)
  r.advance(30)
  assert.equal(r.phase, 'won')
  console.log(r.stage.name, variant ? 'B' : 'A', 'first contact (ms)', Math.ceil(shortest / 1140 * 240) * 1000 / 240,
    'A opening hits', previous?.carrier ? 'crab' : previous?.kind ?? 'miss', 'score', r.score, 'left after reset', left)
}
assert.deepEqual(stages, before)
