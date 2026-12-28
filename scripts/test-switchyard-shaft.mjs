import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import {
  centers,
  curtains,
  levelY,
  summit,
  pumpPeriod,
  returnTime,
} from '../src/arcade/switchyard/shaft/well.ts'
import { shaftRoute, pumpRoute } from './switchyard-shaft-route.mjs'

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
    assert.equal(r.tick, lift ? 1444 : 1446)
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

test('Shaft: camera eases into the new landing and settles before the next jump', () => {
  const r = startAt(3),
    s = r.shaft
  const start = s.rise
  Object.assign(r.player, { x: centers[4], y: levelY(4), support: 4 })
  const steps = []
  for (let i = 0; i < 35; i++) {
    const old = s.rise
    r.step(idle)
    const dy = s.rise - old
    assert.ok(dy >= 0 && dy <= 3)
    steps.push(dy)
  }
  assert.equal(s.rise, start + 56)
  assert.ok(steps[0] < steps[4])
  assert.ok(steps[20] < steps[4])
})

test('Pump: practice can use both counterplays with the starting gun and no damage', () => {
  const r = new Channel(undefined, 'shaft')
  const s = r.shaft
  s.startPractice(r)
  const commands = new Map(pumpRoute)
  let held = '',
    twin = false,
    counter = false
  for (let i = 0; i < 480 && !r.result; i++) {
    held = commands.get(i) ?? held
    r.step({
      x: Number(held === 'd') - Number(held === 'a'),
      y: -Number(held === 'w'),
      jump: false,
      fire: true,
    })
    twin ||= s.twin
    counter ||= !!s.rebound
    assert.equal(r.player.support, summit)
  }
  assert.ok(twin && counter)
  assert.equal(r.result, 'won')
  assert.equal(r.player.lives, 3)
  assert.equal(r.player.weapon, 'P')
  assert.equal(r.kills, 1)
  assert.equal(r.tick, 422)
})

function ring(n) {
  const r = startAt(summit)
  r.shaft.pump.hp = n * 9
  r.shaft.rings = n
  return r
}
test('Pump: all three jet patterns remain inside the previous danger window', () => {
  for (const [n, frames] of [
    [3, 61],
    [2, 45],
    [1, 36],
  ]) {
    const r = ring(n),
      s = r.shaft
    let count = 0
    for (let i = 0; i < pumpPeriod; i++) {
      if (s.blasting) {
        assert.ok(i >= 55 && i < 116)
        assert.ok(!s.warning)
        count++
      }
      assert.equal(s.jetX, 280)
      assert.ok(r.hits(s.pump, s.pump))
      assert.equal(r.hits({ x: 280, y: s.pump.y }, s.pump), false)
      r.step(idle)
    }
    assert.equal(count, frames)
    assert.equal(s.jetX, 200)
    assert.equal(r.player.lives, 3)
  }
})
test('Pump: a valve hit cancels both pulses and opens the opposite hub for this cycle only', () => {
  const r = ring(2),
    s = r.shaft
  for (let i = 0; i < 57; i++) r.step(idle)
  assert.ok(s.blasting)
  const part = s.attachment
  assert.equal(part.kind, 'valve')
  assert.equal(r.intercept({ ...part, hostile: true }), false)
  assert.equal(r.intercept({ ...part, hostile: false }), true)
  assert.equal(r.intercept({ ...part, hostile: false }), false)
  assert.ok(s.twin)
  r.player.x = s.jetX
  for (let i = 57; i < pumpPeriod; i++) {
    assert.ok(!s.warning && !s.blasting)
    assert.ok(r.hits({ x: s.jetX, y: s.pump.y }, s.pump))
    r.step(idle)
  }
  assert.ok(!s.twin && s.warning)
  assert.equal(r.player.lives, 3)
  assert.equal(s.attachment.x, 162)
})
test('Pump: the cell is single-use and a returned shot can score the last hit', () => {
  for (const hp of [9, 5]) {
    const r = ring(1),
      s = r.shaft
    s.pump.hp = hp
    for (let i = 0; i < 36; i++) r.step(idle)
    const c = s.attachment
    assert.equal(c.kind, 'cell')
    assert.equal(c.x, 240)
    assert.ok(s.intercept({ ...c, hostile: false }))
    assert.ok(!s.intercept({ ...c, hostile: false }))
    for (let i = 1; i < returnTime; i++) r.step(idle)
    assert.equal(s.pump.hp, hp)
    r.step(idle)
    assert.equal(s.pump.hp, hp - 5)
    assert.equal(s.rebound, undefined)
    for (let i = 0; i < 64; i++) {
      r.step(idle)
      assert.ok(!s.blasting)
    }
    assert.equal(r.result, hp === 5 ? 'won' : null)
    assert.equal(r.kills, hp === 5 ? 1 : 0)
  }
})

test('Shaft: centred spiral fire touches the lit valve with and without rapid fire', () => {
  for (const rapid of [false, true]) {
    const r = new Channel(undefined, 'shaft')
    const s = r.shaft
    s.startPractice(r)
    s.rings = 2
    s.pump.hp = 18
    Object.assign(r.player, { weapon: 'F', rapid, x: s.valveX })
    const part = s.attachment
    assert.equal(s.intercept({ ...part, x: part.x + 16, hostile: false, weapon: 'F' }), false)
    assert.equal(s.intercept({ ...part, x: part.x + 12, hostile: false, weapon: 'P' }), false)
    assert.equal(s.intercept({ ...part, hostile: true, weapon: 'F' }), false)
    for (let t = 0; t < 22 && !s.diverted; t++) r.step({ ...idle, y: -1, fire: t === 0 })
    assert.equal(s.twin, true)
  }
})
