import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { clutch, floor, pinHP, room, turn } from '../src/arcade/switchyard/pilot/helm.ts'
import { pilotRoute, helmRoute } from './switchyard-pilot-route.mjs'

function create(practice = false) {
  const r = new Channel(undefined, 'pilot')
  if (practice) r.pilot.startPractice(r)
  return r
}
const idle = { x: 0, y: 0, fire: false, jump: false }
const round = ({ x, y }, damage = 1) => ({ x, y, damage, vx: 6.8, vy: 0, hostile: false })

for (const [name, route, frames, ending] of [
  ['gallery', pilotRoute, 3121, turn],
  ['practice', helmRoute, 1153, 60],
]) {
  test('Pilot: ' + name + ' takes all three pins before the exit, with three lives', () => {
    const r = create(route === helmRoute),
      h = r.pilot,
      commands = new Map(route)
    let held = ''
    const pins = []
    for (let i = 0; i < frames; i++) {
      held = commands.get(i) ?? held
      const before = h.broken
      r.step({
        x: Number(held.includes('d')),
        y: Number(held.includes('s')),
        jump: held.includes('k'),
        fire: true,
      })
      if (before !== h.broken) pins.push(h.pins.hp)
      if (i === frames - ending - 1) {
        assert.equal(h.clearing, ending)
        assert.equal(r.bots.length, 0)
      }
      if (i < frames - 1) assert.ok(!r.result)
    }
    assert.deepEqual(pins, [24, 12, 0])
    assert.equal(r.result, 'won')
    assert.equal(r.player.lives, 3)
    assert.equal(r.progress, 1)
    assert.equal(r.player.weapon, h.practice ? 'P' : 'S')
    if (!h.practice) assert.ok(h.relays.every((e) => !e.hp))
    assert.equal(h.arm, undefined)
    assert.equal(h.open, false)
    r.step(idle)
    assert.equal(r.tick, frames)
  })
}

test('Pilot: bulkheads block jumping and shots in both directions until their socket breaks', () => {
  const r = create(),
    h = r.pilot
  for (const gate of h.relays) {
    r.camera = gate.x - 240
    r.player.x = gate.x + 6
    r.player.y = 93
    h.limit(r)
    assert.equal(r.player.x, gate.x - 30)
    const b = round({ x: gate.x, y: 100 })
    assert.equal(r.resolveShot(b), false)
    assert.equal(r.resolveShot({ ...b, hostile: true, vx: -2 }), false)
    assert.equal(gate.hp, 6)
    for (let i = 0; i < 6; i++) r.resolveShot(round(gate))
    assert.equal(gate.hp, 0)
    assert.equal(r.resolveShot(b), true)
    r.player.x = gate.x + 6
    h.limit(r)
    assert.equal(r.player.x, gate.x + 6)
    h.scan(r)
    assert.equal(gate.active, false)
  }
})

test('Pilot: a closed pin deflects fire at its drawn position and excess damage cannot skip pins', () => {
  const r = create(true),
    h = r.pilot
  h.age = 63
  assert.equal(r.resolveShot(round(h.pin(0))), false)
  r.resolveShot(round(h.pins))
  assert.equal(h.pins.hp, 3 * pinHP)
  h.age = 134
  h.pins.hp = 2 * pinHP + 1
  r.resolveShot(round(h.pins, 3))
  r.resolveShot(round(h.pins, 3))
  assert.equal(h.broken, 1)
  assert.equal(h.pins.hp, 2 * pinHP)
  assert.equal(h.open, false)
  r.hurt()
  assert.equal(r.player.lives, 2)
  assert.equal(r.camera, room)
  assert.equal(h.broken, 1)
  assert.equal(h.pins.hp, 2 * pinHP)
})

test('Pilot: one diagonal pulse interrupts the warning and exposes the socket for this turn', () => {
  const r = create(true),
    h = r.pilot
  r.player.x = clutch.x - 98
  assert.equal(h.stop(clutch), false)
  h.age = 30
  r.step({ ...idle, x: 1, y: -1, fire: true })
  for (let j = 0; j < 24; j++) r.step(idle)
  assert.ok(h.stopped && h.open)
  assert.equal(h.arm, undefined)
  r.resolveShot(round(h.pins))
  assert.equal(h.pins.hp, 35)
  while (h.age < 240) r.step(idle)
  assert.ok(!h.stopped && !h.open)
  h.age = 88
  assert.equal(h.stop(clutch), false)
})

test('Pilot: duck under high sweeps, jump over low sweeps, alternate on the last pin', () => {
  const r = create(true),
    h = r.pilot
  for (const [pin, cycle, high] of [
    [0, 0, false],
    [1, 0, true],
    [2, 0, false],
    [2, 1, true],
  ]) {
    h.broken = pin
    h.cycle = cycle
    assert.equal(h.high, high)
    for (const [y, crouch, hit] of [
      [floor, false, true],
      [floor, true, !high],
      [floor - 55, false, false],
    ]) {
      Object.assign(r.player, { y, crouch })
      h.age = 128
      assert.equal(h.scan(r), hit)
    }
  }
})

test('Pilot: waiting cannot bypass a lock or win by countdown', () => {
  const r = create(true)
  for (let i = 0; i < 1000; i++) r.step(idle)
  assert.equal(r.result, 'lost')
  assert.equal(r.pilot.broken, 0)
})
