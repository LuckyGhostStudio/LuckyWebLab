import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import {
  Mill,
  Bay,
  bays,
  crossing,
  rushTime,
  hopperZ,
  warning,
  spray,
} from '../src/arcade/switchyard/boiler/mill.ts'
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
  ['across the belts', boilerRoute, 2285, 14, false],
  ['left fork', directRoute, 2135, 14, false],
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
      seen.add(m.room.bay)
      if (m.room.boss && m.room.active) locks.add(m.room.active.x)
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
    assert.equal(m.room.active.hp, jump ? 15 : 16)
  }
})
test('Boiler: forecast at lock-on matches interception for the whole steam pulse', () => {
  for (const x of [0, -100]) {
    const r = create(),
      m = r.mill,
      v = m.room.vents[0]
    m.x = x
    advance(r, v.offset)
    assert.equal(v.aim, x)
    assert.equal(m.room.covered(m.room.beam(v, hopperZ), warning), x === 0)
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
    assert.equal(m.room.vents[0].aim, -100)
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
    for (m.room.age = 0; m.room.age < 202; m.room.age++) if (m.room.open) open++
    assert.equal(open, 104 + 44 * n)
    assert.equal(m.room.active.hp, 11)
    if (n < 2) m.room.vents[n].hp = 0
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

test('Boiler: each gate reveals the actual next machine, with live fire and no early hazards', () => {
  const r = create(),
    m = r.mill
  const commands = new Map(boilerRoute)
  let held = '',
    approach = 0,
    passes = 0
  for (let t = 0; t < 2400 && !r.result; t++) {
    const next = m.next
    if (next) {
      assert.equal(m.room.shift, ++approach)
      assert.equal(next.age, 0)
      assert.equal(next.index, m.room.index + 1)
      assert.equal(m.incoming.length, 0)
      assert.ok(m.shots.length > 0)
    }
    held = commands.get(t) ?? held
    r.step({
      x: Number(held.includes('d')) - Number(held.includes('a')),
      y: Number(held.includes('s')),
      jump: held.includes('k'),
      fire: true,
    })
    if (next && !m.next) {
      assert.equal(m.room, next)
      assert.equal(approach, crossing - 1)
      passes++
      approach = 0
    }
  }
  assert.equal(passes, 4)
})

function atPress() {
  const r = create()
  r.mill.room = new Bay(bays.indexOf('run'))
  return r
}
test('Boiler: pulse rifle cuts each moving bar and the opening is local', () => {
  for (const [i, x] of [-102, 0, 102].entries()) {
    for (const stay of [true, false]) {
      const r = atPress(),
        m = r.mill
      m.room.age = m.room.bars[i].at - 1
      m.x = x
      advance(r, 1)
      const bar = m.incoming[0]
      assert.equal(bar.lock.hp, 3)
      advance(r, 37, { ...idle, fire: true })
      assert.equal(bar.lock.hp, 0)
      assert.equal(r.kills, 1)
      if (!stay) m.x = x === 0 ? 102 : 0
      advance(r, 47)
      assert.equal(r.player.lives, stay ? 3 : 2)
    }
  }
})
test('Boiler: pre-cut the second bar before release and walk through it', () => {
  const r = atPress(),
    m = r.mill
  m.room.age = 129
  const lock = m.room.loaded.lock
  advance(r, 50, { ...idle, fire: true })
  assert.equal(lock.hp, 0)
  advance(r, 34)
  assert.equal(m.incoming[0].lock, lock)
  advance(r, 84)
  assert.equal(r.player.lives, 3)
})
test('Boiler: jumping all three bars leaves three locks to finish without another wave', () => {
  const r = atPress(),
    m = r.mill
  for (let i = 0; i < rushTime; i++) {
    r.step({ ...idle, jump: [90, 275, 451].includes(i), y: Number([176, 177, 360, 361].includes(i)) })
  }
  assert.ok(m.room.waitingForLocks)
  assert.equal(r.player.lives, 3)
  assert.equal(r.kills, 0)
  advance(r, 600)
  assert.equal(m.room.bay, 'run')
  assert.equal(m.room.shift, 0)
  assert.equal(m.next, undefined)
  assert.equal(m.incoming.length, 0)
  const progress = r.progress
  r.player.weapon = 'P' // Test each lane separately. A full spread can clear all three at once.
  advance(r, 40, { ...idle, fire: true })
  assert.equal(r.kills, 1)
  assert.ok(r.progress > progress)
  advance(r, 27, { ...idle, x: 1 })
  advance(r, 40, { ...idle, fire: true })
  assert.equal(r.kills, 2)
  assert.equal(m.room.shift, 0)
  advance(r, 54, { ...idle, x: -1 })
  advance(r, 40, { ...idle, fire: true })
  assert.equal(r.kills, 3)
  assert.equal(m.next.bay, 'kiln')
  advance(r, crossing)
  assert.equal(m.room.bay, 'kiln')
})

test('Boiler: a missed lock keeps its damage, including after respawn', () => {
  const r = atPress(),
    m = r.mill
  m.x = -102
  m.room.age = m.room.bars[0].at - 1
  r.step({ ...idle, fire: true })
  advance(r, 40)
  assert.equal(m.room.bars[0].lock.hp, 2)
  // Take the first hit, then dodge the remaining bars and the second shot.
  while (m.room.age < rushTime) {
    const i = m.room.age
    r.step({
      ...idle,
      x: i >= 380 && i < 407 ? -1 : 0,
      jump: [275, 451].includes(i),
      y: Number([360, 361].includes(i)),
    })
  }
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.respawn, 0)
  assert.ok(m.room.waitingForLocks)
  assert.equal(m.room.bay, 'run')
  assert.equal(m.room.shift, 0)
  assert.equal(m.room.bars[0].lock.hp, 2)
  assert.equal(r.player.weapon, 'P')
  advance(r, 31, { ...idle, fire: true })
  assert.equal(m.room.bars[0].lock.hp, 0)
  assert.equal(r.kills, 1)
})

for (const [bay, frame] of [
  ['split', 314],
  ['run', 282],
  ['heart', 290],
]) {
  test('Boiler: ' + bay + ' guns require an intact mount on the firing side', () => {
    for (const side of [-1, 1]) {
      const r = create(),
        m = r.mill
      m.room = new Bay(bays.indexOf(bay))
      const mount = m.room.rush
        ? m.room.bars.find((b) => side * b.lock.x > 0).lock
        : m.room.rods.find((u) => side * u.x > 0)
      m.room.age = frame - 1
      m.x = -side * 100
      mount.hp = 0
      r.step(idle)
      assert.equal(m.incoming.length, 0)
      m.room.age = frame - 1
      m.x = side * 100
      r.step(idle)
      assert.equal(m.incoming.length, 1)
      assert.equal(m.incoming[0].source.x, -side * 120)
      advance(r, 45)
      m.incoming[0].source.mount.hp = 0
      r.step(idle)
      assert.equal(m.incoming.length, 0)
    }
  })
}

test('Boiler: a destroyed furnace nozzle disables the corresponding gun', () => {
  for (const side of [-1, 1]) {
    const r = create(true),
      m = r.mill
    if (side > 0) m.room.age = 202 // Wait for the hopper to clear the right lane.
    m.x = side * 134
    advance(r, 80, { ...idle, fire: true })
    const vent = m.room.vents.find((v) => v.x * side > 0)
    assert.equal(vent.hp, 0)
    m.x = -side * 100
    advance(r, 8)
    assert.equal(m.incoming.length, 0)
    assert.equal(m.room.pressure(vent), -1)
  }
})
