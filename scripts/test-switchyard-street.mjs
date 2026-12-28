import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { warningTicks } from '../src/arcade/switchyard/bridge/defense.ts'
import { heat, lockAt, nets, releaseAt, relief, tidePeriod, waterline, valveX, Street } from '../src/arcade/switchyard/street/tide.ts'
import { roofRoute, canalRoute, valveRoute, reliefRoute } from './switchyard-street-route.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }

for (const [name, route, ticks] of [
  ['roof', roofRoute, 2318],
  ['canal', canalRoute, 3486],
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

function practice() {
  const r = new Channel(undefined, 'street')
  r.street.startPractice(r)
  return r
}

for (const [name, route, ticks, interruptions] of [
  ['jump over both discharges', valveRoute, 655, 0],
  ['interrupt both discharges', reliefRoute, 690, 2],
]) {
  test('Street practice: pulse gun, ' + name, () => {
    const r = practice()
    const commands = new Map(route)
    const attacks = new Set()
    let keys = '', vents = 0
    for (let i = 0; i < ticks; i++) {
      keys = commands.get(i) ?? keys
      r.step({ ...idle, fire: true, jump: keys.includes('k'), y: Number(keys.includes('s')) })
      if (r.street.vented === 26) vents++
      if (r.street.pressure?.age === releaseAt) attacks.add(r.street.pressure.kind)
    }
    assert.deepEqual([...attacks], interruptions ? [] : ['jet', 'wave'])
    assert.equal(vents, interruptions)
    assert.equal(r.street.valve.max, 34)
    assert.equal(r.player.weapon, 'P')
    assert.equal(r.player.lives, 3)
    assert.equal(r.tick, ticks)
    assert.equal(r.result, 'won')
  })
}

test('Street: locked jet stays put, spares the adjacent roof and hits the marked spot', () => {
  const r = practice(), s = r.street
  s.valve.hp = 21
  s.damaged(r)
  assert.equal(s.valve.hp, 21)
  for (let i = 0; i < lockAt; i++) r.step({ ...idle, x: 1 })
  const x = r.player.x
  for (let i = lockAt; i < releaseAt; i++) r.step({ ...idle, x: -1 })
  assert.equal(s.pressure.x, x)
  assert.equal(r.player.lives, 3)
  r.player.x = x
  r.step(idle)
  assert.equal(r.player.lives, 2)
  for (let i = 0; i < 60; i++) r.step(idle)
  assert.equal(s.stage, 1)
  assert.equal(s.valve.hp, 21)
  assert.equal(s.pressure, undefined)
})

test('Street: shutter protects the hub, only a friendly round can open the brass valve', () => {
  const r = practice(), s = r.street
  s.valve.hp = 23
  s.damaged(r)
  const shot = { x: relief.x, y: relief.y, vx: 6, vy: 0, hostile: false }
  assert.equal(s.blocks(shot), false)
  for (let i = 0; i < lockAt; i++) r.step({ ...idle, fire: true })
  assert.equal(s.valve.hp, 23)
  assert.equal(s.blocks({ ...shot, hostile: true }), false)
  assert.equal(s.covered, true)
  assert.equal(s.blocks(shot), true)
  assert.equal(s.covered, false)
  assert.equal(s.valve.hp, 23)
  for (let i = 0; i < releaseAt; i++) r.step(idle)
  assert.equal(r.player.lives, 3)
})

test('Street: a wave reaches a stationary player, a fresh practice starts without damage or charges', () => {
  const r = practice(), s = r.street
  s.stage = 1
  s.valve.hp = 11
  s.damaged(r)
  for (let i = 0; i < releaseAt + 46; i++) r.step(idle)
  assert.equal(r.player.lives, 3)
  for (let i = 0; i < 18; i++) r.step(idle)
  assert.equal(r.player.lives, 2)
  const retry = practice()
  assert.equal(retry.street.stage, 0)
  assert.equal(retry.street.pressure, undefined)
  assert.equal(retry.street.valve.hp, 34)
  assert.deepEqual(retry.bots, [retry.street.valve])
})

test('Street: rooftop crossings tolerate a jump 0.1 s early or late with the campaign laser', () => {
  const commands = new Map(roofRoute)
  for (const at of [894, 942, 978, 1512]) {
    assert.ok(commands.get(at).includes('k'))
    for (const delta of [-6, 6]) {
      const run = new Channel(undefined, 'street')
      Object.assign(run.player, { weapon: 'L', rapid: true })
      let held = ''
      for (let t = 0; t < at + 180; t++) {
        held = commands.get(t) ?? held
        run.step({
          x: Number(held.includes('d')),
          y: Number(held.includes('s')),
          jump: t === at + delta || (t !== at && held.includes('k')),
          fire: true,
        })
      }
      assert.equal(run.player.lives, 3, 'jump at ' + (at + delta))
    }
  }
})
