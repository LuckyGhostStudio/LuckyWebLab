import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { warningTicks } from '../src/arcade/switchyard/bridge/defense.ts'
import { heat, nets, tidePeriod, waterline, valveX, Street } from '../src/arcade/switchyard/street/tide.ts'
import { roofRoute, canalRoute } from './switchyard-street-route.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }

for (const [name, route, ticks] of [
  ['roof', roofRoute, 2268],
  ['canal', canalRoute, 3334],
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
    assert.equal(run.street.divingCache.taken, name === 'canal')
    assert.ok(run.player.rapid)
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

test('Street: a diver can take the tethered R at either tide, a surface swimmer passes over it', () => {
  for (const tick of [0, tidePeriod / 2]) {
    const run = new Channel(undefined, 'street')
    const gift = run.street.divingCache
    run.tick = tick
    run.mode = 'swim'
    Object.assign(run.player, { x: gift.x, y: waterline(tick) + 7, support: -1, weapon: 'L' })
    run.step(idle)
    assert.equal(gift.taken, false)
    for (let i = 0; i < 10; i++) run.step({ ...idle, y: 1 })
    assert.equal(gift.taken, true)
    assert.equal(run.player.rapid, true)
    assert.equal(run.player.weapon, 'L')
  }
})

test('Street: the second net leaves room for an earlier jump and a clean landing', () => {
  for (const jump of [1035, 1045, 1055, 1067]) {
    const run = new Channel(undefined, 'street')
    const commands = new Map(canalRoute.filter(([t]) => t !== 1067 && t !== 1068))
    commands.set(jump, 'dk')
    commands.set(jump + 1, 'd')
    let keys = ''
    for (let t = 0; t < 1200; t++) {
      keys = commands.get(t) ?? keys
      run.step({ x: 1, y: Number(keys.includes('s')), jump: keys.includes('k'), fire: true })
    }
    assert.equal(run.player.lives, 3)
    assert.ok(run.player.x > nets[1] + 200)
  }
})

test('Street: pulse rounds reach the raised valve on a jump and the lowered valve on foot', () => {
  for (const [tick, jump, hit] of [[0, false, true], [190, false, false], [190, true, true]]) {
    const run = new Channel(undefined, 'street')
    const s = run.street
    run.tick = tick
    Object.assign(run.player, { x: valveX - 160, y: 150, support: s.decks.findIndex((d) => d.x === 4750) })
    for (let i = 0; i < 50; i++) run.step({ ...idle, jump: jump && i === 0, fire: i === 22 })
    assert.equal(s.valve.hp, s.valve.max - Number(hit))
  }
})

test('Street: no firing in transit, full warning on arrival, then high shot or low fan', () => {
  for (const [tick, hp, count] of [[120, 34, 1], [300, 34, 3], [300, 17, 5]]) {
    const run = new Channel(undefined, 'street')
    const s = run.street
    run.player.x = valveX - 140
    s.valve.hp = hp
    s.valve.timer = 1
    let warned = 0
    for (let t = tick; t < tick + 80 && !run.bullets.length; t++) {
      run.tick = t
      s.advance(t)
      s.cannon(run, s.valve)
      if (s.moving) assert.equal(run.bullets.length, 0)
      if (!run.bullets.length && s.valve.timer <= warningTicks) warned++
    }
    assert.equal(warned, warningTicks)
    assert.equal(run.bullets.length, count)
    assert.ok(run.bullets.every((b) => b.hostile && b.y === s.valve.y))
  }
})

test('Street: the valve holds its warning until it can finish it at the same height', () => {
  const run = new Channel(undefined, 'street')
  const s = run.street
  run.tick = 100
  run.player.x = valveX - 180
  s.advance(run.tick)
  assert.equal(s.moving, false)
  s.valve.timer = warningTicks + 1
  s.cannon(run, s.valve)
  assert.equal(s.valve.timer, warningTicks + 1)
})
