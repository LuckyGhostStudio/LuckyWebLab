import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { Mill, bays, hopperZ, warning, spray } from '../src/arcade/switchyard/boiler/mill.ts'
import { boilerRoute, directRoute, furnaceRoute, bleedRoute } from './switchyard-boiler-route.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }
function create(practice = false) {
  const r = new Channel()
  r.mill = new Mill(() => {}, practice)
  return r
}
function advance(r, n, input = idle) {
  for (let i = 0; i < n; i++) r.step(input)
}

for (const [name, route, frames, kills, boss] of [
  ['across the belts', boilerRoute, 2314, 11, false],
  ['left fork', directRoute, 2154, 11, false],
  ['wait for pressure release', furnaceRoute, 749, 3, true],
  ['break the left nozzle', bleedRoute, 721, 4, true],
]) {
  test('Boiler: ' + name, () => {
    const r = create(boss),
      m = r.mill,
      commands = new Map(route),
      seen = new Set(),
      locks = new Set()
    let held = '',
      progress = 0
    for (let i = 0; i < 2600 && !r.result; i++) {
      seen.add(m.bay)
      if (m.boss && m.active) locks.add(m.active.x)
      held = commands.get(i) ?? held
      r.step({
        x: Number(held.includes('d')) - Number(held.includes('a')),
        y: Number(held.includes('s')),
        jump: held.includes('k'),
        fire: true,
      })
      assert.ok(r.progress >= progress && r.progress <= 1)
      progress = r.progress
    }
    assert.equal(r.result, 'won')
    assert.equal(r.tick, frames)
    assert.equal(progress, 1)
    assert.deepEqual([...seen], boss ? ['heart'] : bays)
    assert.deepEqual([...locks], [0, -92, 92])
    assert.equal(r.player.lives, 3)
    assert.equal(r.kills, kills)
    assert.equal(r.player.weapon, boss ? 'P' : 'S')
    assert.equal(r.player.rapid, !boss)
  })
}
test('Boiler: the moving shield catches a low shot but not a jumping shot', () => {
  for (const jump of [false, true]) {
    const r = create(),
      m = r.mill
    advance(r, 53)
    r.step({ ...idle, jump })
    advance(r, 13)
    r.step({ ...idle, fire: true })
    advance(r, 27)
    assert.equal(m.active.hp, jump ? 15 : 16)
  }
})
test('Boiler: forecast at lock-on matches interception for the whole steam pulse', () => {
  for (const x of [0, -100]) {
    const r = create(),
      m = r.mill,
      v = m.vents[0]
    m.x = x
    advance(r, v.offset)
    assert.equal(v.aim, x)
    assert.equal(m.covered(m.beam(v, hopperZ), warning), x === 0)
    advance(r, warning - 1)
    assert.equal(r.player.lives, 3)
    advance(r, spray)
    assert.equal(v.stopped, x === 0)
    assert.equal(r.player.lives, x === 0 ? 3 : 2)
  }
})
test('Boiler: escaping the locked lane works, crouching under steam does not', () => {
  for (const move of [true, false]) {
    const r = create(),
      m = r.mill
    m.x = -100
    Object.assign(r.player, { weapon: 'L', rapid: true })
    advance(r, 36)
    advance(r, warning, { ...idle, x: Number(move), y: Number(!move) })
    assert.equal(m.vents[0].aim, -100)
    assert.equal(r.player.lives, move ? 3 : 2)
    assert.equal(r.player.weapon, move ? 'L' : 'P')
    assert.equal(r.player.rapid, move)
    if (!move) {
      advance(r, 45)
      assert.equal(m.x, 0)
      assert.ok(r.player.invincible > 0)
    }
  }
})
test('Boiler: removing either nozzle lengthens the opening without adding rod HP', () => {
  const r = create(true),
    m = r.mill
  for (let n = 0; n < 3; n++) {
    let open = 0
    for (m.age = 0; m.age < 202; m.age++) if (m.open) open++
    assert.equal(open, 104 + 44 * n)
    assert.equal(m.active.hp, 11)
    if (n < 2) m.vents[n].hp = 0
  }
})
test('Boiler: stationary fire cannot clear the split gates and defeat stops the clock', () => {
  const r = create()
  advance(r, 3200, { ...idle, fire: true })
  assert.equal(r.result, 'lost')
  assert.equal(r.player.lives, 0)
  const tick = r.tick
  advance(r, 100)
  assert.equal(r.tick, tick)
})
