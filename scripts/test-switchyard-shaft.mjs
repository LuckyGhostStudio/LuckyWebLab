import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { centers, curtains, levelY, summit, pumpPeriod } from '../src/arcade/switchyard/shaft/well.ts'
import { shaftRoute } from './switchyard-shaft-route.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }
function startAt(row) {
  const r = new Channel(undefined, 'shaft')
  Object.assign(r.player, { x: centers[row], y: levelY(row), support: row })
  r.shaft.rise = Math.max(0, 173 - levelY(row))
  r.step(idle)
  return r
}
for (const lift of [false, true]) {
  test('Shaft: clear via ' + (lift ? 'basket' : 'stairs') + ' with no hits', () => {
    const r = new Channel(undefined, 'shaft')
    const s = r.shaft,
      p = r.player,
      commands = new Map(shaftRoute(lift))
    const landings = new Set([p.support]),
      targets = []
    let held = '',
      progress = 0
    for (let i = 0; i < 1600 && !r.result; i++) {
      held = commands.get(i) ?? held
      r.step({
        x: Number(held.includes('d')) - Number(held.includes('a')),
        y: -Number(held.includes('w')),
        jump: held.includes('k'),
        fire: true,
      })
      if (p.support >= 0) landings.add(p.support)
      if (s.age && s.pump.x !== targets.at(-1)) targets.push(s.pump.x)
      assert.ok(r.progress >= progress && r.progress <= 1)
      progress = r.progress
      assert.equal(r.camera, 0)
    }
    assert.equal(r.result, 'won')
    assert.equal(r.progress, 1)
    assert.equal(p.lives, 3)
    assert.equal(p.weapon, 'S')
    assert.ok(p.rapid)
    assert.deepEqual(targets, [200, 280, 200])
    assert.equal(s.rings, 0)
    assert.equal(landings.has(s.steps.length), lift)
    assert.equal(landings.has(3), !lift)
    assert.equal(s.boxes[0].taken, !lift)
    assert.equal(landings.size, s.steps.length - (lift ? 2 : 0))
    console.log(lift ? 'basket' : 'stairs', r.tick)
  })
}

test('Shaft: jumping alone never advances the camera, dropping through finds the lower step', () => {
  const r = startAt(3),
    s = r.shaft
  const rise = s.rise
  r.step({ ...idle, jump: true })
  for (let i = 0; i < 28; i++) r.step(idle)
  assert.equal(s.rise, rise)
  assert.equal(s.highest, 3)
  const q = startAt(3)
  q.player.x = 162
  q.step({ ...idle, y: 1, jump: true })
  for (let i = 0; i < 25; i++) q.step(idle)
  assert.equal(q.player.support, 2)
  assert.equal(q.shaft.highest, 3)
  assert.equal(q.player.lives, 3)
})
test('Shaft: missing every visible step returns to the last fixed platform with gear', () => {
  const r = startAt(9),
    p = r.player
  Object.assign(p, { x: 50, support: -1, y: 276 - r.shaft.rise, vy: 5, weapon: 'F', rapid: true })
  r.step(idle)
  assert.equal(p.support, 9)
  assert.equal(p.x, centers[9])
  assert.equal(p.weapon, 'F')
  assert.ok(p.rapid && p.invincible)
  assert.equal(p.lives, 3)
})
test('Shaft: heavy curtains stop the crossing without damage, trickles allow it', () => {
  for (const row of curtains) {
    const r = startAt(row),
      p = r.player,
      x = row === 12 ? -1 : 1
    p.x = 240 - x * 15
    r.tick = 360 - row * 17
    r.step({ ...idle, x })
    assert.equal(p.x, 240 - x * 14)
    assert.equal(p.lives, 3)
    r.tick += 67
    r.step({ ...idle, x })
    assert.ok((p.x - 240) * x > -14)
  }
})
test('Shaft: hanging mines can be shot before release, otherwise they fall', () => {
  for (const fire of [true, false]) {
    const r = startAt(4)
    const mine = r.shaft.bots.find((e) => e.kind === 'saw')
    r.player.x = mine.x + 10
    for (let i = 0; i < 50; i++) r.step({ ...idle, y: -1, fire })
    assert.equal(mine.hp, fire ? 0 : 1)
    assert.equal(mine.y > mine.base, !fire)
  }
})
test('Shaft: pump ignores early fire and announces a jet before crossing sides', () => {
  const q = startAt(23)
  assert.equal(q.hits(q.shaft.pump, q.shaft.pump), false)
  const r = startAt(summit),
    s = r.shaft
  r.player.x = s.jetX
  for (let i = 0; i < 54; i++) r.step(idle)
  assert.equal(r.player.lives, 3)
  r.step(idle)
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.support, summit)
  assert.equal(r.player.x, 240)
  for (let i = 0; i < pumpPeriod; i++) r.step(idle)
  assert.equal(s.jetX, 200)
})
test('Shaft: breaking a ring vents both sides, then exposes the other hub', () => {
  const r = startAt(summit),
    s = r.shaft
  r.player.x = 200
  for (let i = 0; i < 100 && !s.vent; i++) r.step({ ...idle, fire: true, y: -1 })
  assert.equal(s.vent, 30)
  assert.equal(s.pump.hp, 18)
  assert.ok(!s.blasting)
  for (let i = 0; i < 29; i++) r.step({ ...idle, fire: true, y: -1 })
  assert.equal(s.pump.hp, 18)
  r.step(idle)
  assert.equal(s.pump.x, 280)
  assert.equal(s.phase, 0)
})
