import assert from 'node:assert/strict'
import { deckY, trace } from './jump.mjs'

for (const rise of [0, 32]) {
  const { frames } = trace(30, rise)
  const last = frames.at(-1)
  const distance = last.x - frames[0].x
  console.log({
    rise,
    ticks: frames.length - 1,
    distance: +distance.toFixed(2),
    peak: +(deckY - Math.min(...frames.map((p) => p.y))).toFixed(2),
  })
}

// Sweep integer starting distances. Keep going right until reaching the gun.
for (let d = 0; d <= 40; d++) {
  const { run } = trace(d)
  assert.equal(run.player.support, 1, 'landing from ' + d)
  for (let t = 0; t < 34 && !run.player.spread; t++) {
    run.step({ x: 1, y: 0, jump: false, fire: false })
    assert.equal(run.player.support, 1)
  }
  assert.ok(run.player.spread, 'pickup from ' + d)
}
assert.equal(trace(65).run.player.support, -1, 'early jump misses the platform')
console.log('41 landing and pickup cases passed. Early miss passed.')
