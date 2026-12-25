import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel, pier, lockX, yardExit } from '../src/arcade/switchyard/bridge/channel.ts'
import {
  room,
  exit,
  stopLine,
  launcher,
  pinHP,
  wireY,
  spindle,
  departureTicks,
  trapWarning,
  updateTrap,
  rollingX,
} from '../src/arcade/switchyard/bridge/stage.ts'

const start = () => new Channel(undefined, 'stage')
const idle = { x: 0, y: 0, jump: false, fire: false },
  right = { ...idle, x: 1 }
function step(r, n, input = idle) {
  for (let i = 0; i < n; i++) r.step(input)
}
function clearDeck(x) {
  const r = start()
  r.bots.length = r.squads.length = 0
  Object.assign(r.player, { x, support: 1 })
  return r
}
function arena() {
  const r = start()
  Object.assign(r.player, { x: room + 150, support: 1 })
  r.bullets.push({ x: r.player.x, y: wireY, vx: 0, vy: 0, hostile: true })
  r.step(idle)
  assert.equal(r.winch.phase, 'ready')
  assert.equal(r.player.lives, 3)
  assert.equal(r.bullets.length + r.bots.length, 0)
  return r
}
test('only the full stage removes the gate, with finite reinforcements', () => {
  for (const [r, x] of [
    [new Channel(), lockX],
    [new Channel(undefined, true), yardExit],
  ]) {
    assert.equal(r.gateX, x)
    assert.equal(r.bots.at(-1).kind, 'lock')
    assert.ok(!r.winch && !r.freight)
  }
  const r = start()
  assert.equal(r.gateX, exit)
  assert.equal(
    r.bots.some((e) => e.kind === 'lock'),
    false,
  )
  assert.equal(r.bots.length, 30)
  assert.equal(r.squads.length, 11)
  assert.equal(r.freight.lifts.length, 3)
})
test('cargo blocks movement and rounds in either direction, but supports jumping up to the spare guns', () => {
  for (const [index, d] of start().freight.crates.entries()) {
    const r = clearDeck(d.x - 8)
    step(r, 25, { ...right, fire: true })
    assert.equal(r.player.x, d.x - 4)
    assert.equal(r.bullets.length, 0)
    r.bullets.push({ x: d.x + d.w + 4, y: wireY, vx: -5, vy: 0, hostile: true })
    r.step(idle)
    assert.equal(r.bullets.length, 0)
    r.player.x = d.x + d.w + 7
    step(r, 10, { ...idle, x: -1 })
    assert.equal(r.player.x, d.x + d.w + 4)
    r.player.x = d.x - 55
    for (let i = 0; i < 44; i++) r.step({ ...idle, x: r.player.x < d.x + 36 ? 1 : 0, jump: i === 0 })
    assert.equal(r.player.y, d.y)
    const target = index === 0 ? r.items[1] : r.items[2]
    if (index !== 1) {
      r.step({ ...idle, jump: true })
      step(r, 45)
      assert.ok(r.player.y < d.y)
      step(r, Math.ceil((target.x - r.player.x) / 2.48), right)
      assert.ok(r.player.spread)
    }
  }
})
test('lifts carry a standing player and allow intentional drop-through', () => {
  for (let i = 0; i < 3; i++) {
    const r = clearDeck(0),
      d = r.freight.lifts[i]
    Object.assign(r.player, { x: d.x + 40, y: d.y, support: r.decks.indexOf(d) })
    for (let j = 0; j < 333; j++) {
      r.step(idle)
      assert.equal(r.player.y, d.y)
    }
    r.step({ ...idle, y: 1, jump: true })
    step(r, 35)
    assert.equal(r.player.y, pier)
  }
})
test('one-shot guides are harmless before launch, and each attack rewards a different response', () => {
  const r = start(),
    p = r.player
  for (const t of r.freight.traps) {
    p.x = t.x - 307
    assert.equal(updateTrap(t, p), false)
    assert.equal(t.age, 0)
    p.x = t.x - 100
    p.y = pier
    for (let n = 1; n < trapWarning; n++) assert.equal(updateTrap(t, p), false)
    if (t.type === 'wire') {
      p.crouch = true
      assert.equal(updateTrap(t, p), false)
      p.crouch = false
      assert.equal(updateTrap(t, p), true)
      p.y = 107
      assert.equal(updateTrap(t, p), false)
    } else {
      for (let n = 0; n < 22; n++) updateTrap(t, p)
      p.crouch = true
      assert.equal(updateTrap(t, p), true)
      p.crouch = false
      p.y = pier - 25
      assert.equal(updateTrap(t, p), false)
    }
    for (let n = 0; n < 170; n++) updateTrap(t, p)
    p.y = pier
    const age = t.age
    for (let n = 0; n < 150; n++) assert.equal(updateTrap(t, p), false)
    assert.equal(t.age, age)
  }
})
test('no passive clear in either loadout, including holding right and fire at the winch', () => {
  for (const spread of [false, true]) {
    const run = start()
    for (let i = 1; i < 2500; i++) run.step({ ...right, fire: true, jump: spread && i === 205 })
    assert.equal(run.result, 'lost')
    const r = arena()
    r.player.spread = spread
    step(r, 1200, { ...right, fire: true })
    assert.equal(r.result, 'lost')
    assert.equal(r.winch.broken, 0)
  }
})
test('winch rejects high shots and overkill, preserves damage across a missed window and a death', () => {
  const r = arena(),
    w = r.winch
  const target = { x: spindle, y: wireY }
  assert.equal(w.impact(target), 'armor')
  for (let i = 0; i < 250 && w.phase !== 'open'; i++) r.step({ ...idle, y: 1 })
  assert.equal(w.impact({ ...target, y: 80 }), 'armor')
  assert.equal(w.impact(target), 'hit')
  step(r, 156)
  assert.equal(w.hp, pinHP - 1)
  assert.equal(w.phase, 'tension')
  for (let i = 0; i < 250 && w.phase !== 'open'; i++) r.step({ ...idle, y: 1 })
  for (let i = 1; i < pinHP; i++) w.impact(target)
  assert.equal(w.broken, 1)
  assert.equal(w.impact(target), 'armor')
  assert.equal(w.hp, pinHP)
  r.player.spread = true
  for (let n = 0; n < 225 && !r.player.respawn; n++) r.step(right)
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.spread, false)
  assert.equal(w.broken, 1)
  assert.equal(w.phase, 'ready')
  assert.equal(r.camera, room)
  assert.equal(r.player.x, room + 115)
  assert.equal(start().winch.broken, 0)
})
test('closest stance still gives twenty ticks after launch before a ground hit', () => {
  assert.ok(rollingX(launcher, 20) - stopLine >= 15)
  const r = arena()
  step(r, 42, right)
  assert.equal(r.player.x - room, stopLine)
})
for (const upper of [true, false])
  test(
    (upper ? 'bridge and spread' : 'water and standard') +
      ' route encounters 52 enemies and clears three pins before boarding',
    () => {
      const r = start(),
        w = r.winch
      const jumps = upper ? [205, 427, 593, 861, 1008, 1220] : [483, 649, 810, 917, 1064, 1152, 1274]
      const jumpAt = upper
        ? [3805, 4249, 4458, 4900, 5678, 5980, 6233, 6651]
        : [3805, 4249, 4458, 4629, 4900, 5678, 5980, 6233, 6446, 6651]
      let at = 0,
        duck = 0,
        arrival = 0,
        broken = 0,
        enemies = 0
      const phases = []
      for (let i = 1; i < 5400 && !r.result; i++) {
        if (!w.engaged) enemies = r.bots.length
        else if (!arrival) arrival = r.tick
        if (!at && r.player.x >= 5280) {
          at = i
          duck = 70
        }
        let jump = jumps.includes(i)
        if (r.player.x >= jumpAt[0]) {
          jump = true
          jumpAt.shift()
        }
        if (w.phase === 'roll' && w.age === 11) jump = true
        const down = duck > 0 || w.phase === 'tension' || w.phase === 'wire'
        if (duck) duck--
        if (w.phase === 'depart') {
          if (!broken) broken = r.tick
          r.step({ x: -1, y: 1, fire: true, jump: true })
        } else r.step({ x: down ? 0 : 1, y: +down, fire: true, jump })
        if (w.age === 0 && ['open', 'wire', 'roll'].includes(w.phase)) phases.push(w.phase)
      }
      assert.equal(enemies, 52)
      assert.deepEqual(phases, ['wire', 'open', 'roll', 'open', 'wire', 'roll', 'open'])
      assert.ok(arrival > 48 * 60 && arrival < 51 * 60)
      assert.ok(broken > 60 * 60 && broken < 75 * 60)
      assert.equal(r.tick - broken, departureTicks)
      assert.equal(w.broken, 3)
      assert.equal(r.result, 'won')
      assert.equal(r.player.spread, upper)
      assert.equal(r.player.lives, 3)
      assert.ok(r.player.x > room + 480)
      console.log({ upper, arrival, broken, won: r.tick, kills: r.kills })
    },
  )
