import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { heat, nets, tidePeriod, waterline, valveX, Street } from '../src/arcade/switchyard/street/tide.ts'
import { roofRoute, canalRoute } from './switchyard-street-route.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }

for (const [name, route, ticks] of [
  ['roof', roofRoute, 2518],
  ['canal', canalRoute, 3414],
]) {
  test('Street: clear via ' + name + ' without taking a hit', () => {
    const run = new Channel(undefined, 'street')
    const commands = new Map(route)
    let held = '',
      swimming = 0
    for (let i = 0; i < ticks; i++) {
      held = commands.get(i) ?? held
      run.step({
        x: Number(held.includes('d')),
        y: Number(held.includes('s')),
        jump: held.includes('k'),
        fire: true,
      })
      if (run.mode === 'swim') swimming++
    }
    assert.equal(run.result, 'won')
    assert.equal(run.player.lives, 3)
    assert.equal(run.tick, ticks)
    assert.equal(run.street.valve.hp, 0)
    assert.ok(name === 'roof' ? swimming < 20 : swimming > 2000)
  })
}
test('Street: both teams hit the floating barrier at high tide only', () => {
  const street = new Street(() => {})
  for (const hostile of [true, false]) {
    const b = { x: valveX - 32, y: 137, vx: 2, vy: 0, hostile }
    street.advance(0)
    assert.equal(street.blocks(b), false)
    street.advance(tidePeriod / 2)
    assert.equal(street.blocks(b), true)
    assert.equal(street.blocks({ ...b, y: 102 }), false)
  }
})
test('Street: a flooded burner stays cold, a live flame always follows the spark', () => {
  let fires = 0
  for (let i = 1; i < 5000; i++) {
    const current = heat(188, 77, i)
    if (waterline(i) <= 188) assert.equal(current, 'cold')
    if (current === 'fire' && heat(188, 77, i - 1) !== 'fire') {
      fires++
      for (let j = 1; j <= 36; j++) assert.equal(heat(188, 77, i - j), 'spark')
    }
  }
  assert.ok(fires > 2)
})
test('Street: dive under fire and jump out with the stick still down', () => {
  const run = new Channel(undefined, 'street')
  Object.assign(run.player, { x: 350, support: -1, y: 222 })
  for (let i = 0; i < 12; i++) run.step({ ...idle, fire: true, y: 1 })
  assert.equal(run.submerged, true)
  assert.ok(!run.bullets.some((b) => !b.hostile))
  run.step({ ...idle, y: 1, x: 1, jump: true })
  assert.equal(run.mode, 'land')
  assert.ok(run.player.vy < 0)
})
test('Street: a submerged player cannot pass through a live net', () => {
  const run = new Channel(undefined, 'street')
  Object.assign(run.player, { x: nets[0], support: -1, y: 222 })
  run.step({ ...idle, y: 1 })
  assert.equal(run.player.lives, 2)
  assert.ok(run.player.respawn > 0)
})
