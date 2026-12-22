// Distinguish pieces present, reachable at the start and actually brought back
// by the two test routes. Neither route is a sample of human play.
import assert from 'node:assert/strict'
import { stages, Round, castPath } from '../../../../src/arcade/low-tide/game.ts'
import { routes, replayRoutes } from '../../../../tests/tide-routes.ts'

for (const [route, frames] of [['original', routes], ['alternate', replayRoutes]]) {
  let cash = 0
  console.log(route)
  console.table(stages.map(({ name, period }, index) => {
    const r = new Round(index, undefined, { cash, powder: 0 }, undefined, route)
    const scan = new Round(index, undefined, undefined, undefined, route)
    const seen = new Set()
    for (let tick = 0; tick < Math.round(period * 240); tick++) {
      const hit = castPath(scan.pieces, scan.angle).piece
      if (hit) seen.add(hit)
      scan.advance(1 / 240)
    }
    const total = [...r.pieces]
    let last = 0
    for (const frame of frames[index]) {
      r.advance((frame - last) * .016)
      last = frame
      assert.equal(r.phase, 'aim')
      r.fire()
    }
    r.advance(40)
    assert.equal(r.phase, 'won')
    cash = r.score
    const landed = total.filter(p => !r.pieces.includes(p))
    const count = select => [total, [...seen], landed].map(xs => xs.filter(select).length).join('/')
    return { name, gems: count(p => p.kind === 'gem'), bags: count(p => p.bag), crabs: count(p => p.carrier), cash }
  }))
}
