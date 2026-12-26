import { bridgeRoute, waterRoute, fight } from './switchyard-routes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel, pier, lockX, yardExit } from '../src/arcade/switchyard/bridge/channel.ts'
import {
  room,
  exit,
  stopLine,
  launcher,
  coreHP,
  coreY,
  mortarX,
  mortarY,
  mortarHP,
  cableX,
  cableHP,
  tensionTicks,
  aimTicks,
  flightTicks,
  blastRadius,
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
    assert.ok(r.winch.hp > 0)
  }
})

const core = { x: spindle, y: coreY },
  upperGun = { x: room + mortarX, y: mortarY },
  lowerGun = { x: room + cableX, y: wireY }
test('an exposed core is a direct win, regardless of either gun', () => {
  const r = arena(),
    w = r.winch
  assert.equal(w.impact({ ...core, y: wireY }), 'armor')
  assert.equal(w.impact(core, coreHP + 3), 'clear')
  assert.equal(w.hp, 0)
  assert.equal(w.impact(core), undefined)
  assert.equal(w.mortar, mortarHP)
  assert.equal(w.cable, cableHP)
  step(r, departureTicks)
  assert.equal(r.result, 'won')
})
test('the drive stops on core failure but the exit animation and boarding continue', () => {
  const r = arena(),
    w = r.winch
  step(r, 30)
  const angle = w.rotation
  assert.ok(angle > 0)
  assert.equal(w.impact(core, coreHP), 'clear')
  step(r, 70)
  assert.equal(w.rotation, angle)
  assert.equal(w.age, 70)
  assert.ok(w.slide > 0)
  step(r, departureTicks - 70)
  assert.equal(w.rotation, angle)
  assert.equal(r.result, 'won')
})
test('last life can beat the intact fortress with pulse jump shots alone', () => {
  const r = arena()
  r.player.lives = 1
  let last = -100
  while (!r.result && r.tick < 2200) {
    const input = fight(r, last)
    if (input.jump) last = r.tick
    input.fire = r.player.y < 118
    r.step(input)
  }
  assert.equal(r.result, 'won')
  assert.equal(r.winch.mortar, mortarHP)
  assert.equal(r.winch.cable, cableHP)
  assert.equal(r.player.lives, 1)
})
test('breaking the cable gun before it fires starts a close shot that can still be interrupted', () => {
  const r = arena(),
    w = r.winch
  r.player.weapon = 'M'
  step(r, 40, { ...right, fire: true })
  step(r, 60, { ...idle, y: 1, fire: true })
  assert.equal(w.cable, 0)
  assert.equal(w.phase, 'mark')
  assert.ok(w.coveringFront)
  w.impact(upperGun, mortarHP - 6)
  step(r, 35, { ...right, y: -1, fire: true })
  assert.equal(w.mortar, 0)
  assert.equal(w.phase, 'cool')
  assert.equal(w.coveringFront, false)
  assert.equal(r.player.lives, 3)
  assert.equal(w.hp, coreHP)
})
test('the striped line is covered once across respawns, then ordinary targeting resumes', () => {
  for (const x of [150, stopLine]) {
    const r = arena(),
      w = r.winch
    r.player.x = room + x
    w.impact(lowerGun, cableHP)
    step(r, 47)
    assert.ok(w.coveringFront)
    assert.equal(w.target, 182)
    step(r, aimTicks + flightTicks - 1)
    assert.equal(r.player.lives, 3)
    step(r, 1)
    assert.equal(r.player.lives, 2)
    for (let i = 0; i < 120 && w.phase !== 'mark'; i++) r.step(right)
    assert.equal(w.phase, 'mark')
    assert.equal(w.coveringFront, false)
    assert.equal(w.target, stopLine)
  }
})
test('a distant lock leaves the close shot available for a later approach', () => {
  const r = arena(),
    w = r.winch
  r.player.x = room + 149
  w.impact(lowerGun, cableHP)
  step(r, 47)
  assert.equal(w.target, 149)
  assert.equal(w.coveringFront, false)
  step(r, aimTicks + flightTicks + 20, right)
  assert.equal(r.player.lives, 3)
  for (let i = 0; i < 300 && w.phase !== 'mark'; i++)
    r.step({ ...right, jump: w.phase === 'roll' && w.age === 8 })
  assert.equal(r.player.lives, 3)
  assert.ok(w.coveringFront)
})
test('the mortar locks once and the blast column stays put through takeoff and movement', () => {
  const r = arena(),
    w = r.winch
  step(r, 152, { ...idle, y: 1 })
  assert.equal(w.phase, 'mark')
  assert.equal(w.coveringFront, false)
  assert.equal(w.target, 150)
  step(r, aimTicks, right)
  assert.equal(w.phase, 'flight')
  assert.equal(w.target, 150)
  assert.equal(w.impact(upperGun, mortarHP), 'break')
  step(r, flightTicks)
  assert.equal(w.phase, 'blast')
  assert.equal(r.player.lives, 3)
  r.player.x = room + w.target + blastRadius
  step(r, 1, { ...idle, jump: true })
  assert.equal(r.player.lives, 2)
  assert.equal(w.phase, 'ready')
  assert.equal(w.mortar, 0)
})
test('a deployed cable still sweeps after a gun kill, both guns stay down after respawn', () => {
  const r = arena(),
    w = r.winch
  w.impact(upperGun, mortarHP)
  assert.equal(w.impact(core, 7), 'hit')
  step(r, 47)
  assert.equal(w.phase, 'tension')
  step(r, tensionTicks, { ...idle, y: 1 })
  assert.equal(w.phase, 'wire')
  assert.equal(w.impact(lowerGun, cableHP), 'break')
  r.player.weapon = 'S'
  step(r, 1)
  assert.equal(r.player.weapon, 'P')
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.x, room + 115)
  assert.equal(r.camera, room)
  assert.equal(w.hp, coreHP - 7)
  assert.equal(w.mortar + w.cable, 0)
  step(r, 115)
  assert.equal(w.phase, 'wind')
  assert.equal(start().winch.hp, coreHP)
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
      ' route encounters 52 enemies and breaks the core before boarding',
    () => {
      const r = start(),
        w = r.winch
      const route = upper ? bridgeRoute : waterRoute
      const { jumps, ducks } = route
      let last = -100
      let arrival = 0,
        broken = 0,
        enemies = 0
      const phases = []
      for (let i = 1; i < 5400 && !r.result; i++) {
        if (!w.engaged) enemies = r.bots.length
        else if (!arrival) arrival = r.tick
        if (w.phase === 'depart') {
          if (!broken) broken = r.tick
          r.step({ x: -1, y: 1, fire: true, jump: true })
        } else if (w.engaged) {
          const input = fight(r, last)
          if (input.jump) last = r.tick
          r.step(input)
        } else {
          const diving = route.dive && i >= route.dive[0] && i < route.dive[1]
          const down = ducks.some(([start, end]) => i >= start && i < end)
          r.step({ x: down ? 0 : 1, y: down || diving ? 1 : 0, fire: true, jump: jumps.includes(i) })
        }
        if (w.age === 0 && ['blast', 'roll', 'wire'].includes(w.phase)) phases.push(w.phase)
      }
      assert.equal(enemies, 52)
      assert.deepEqual(
        phases,
        upper
          ? ['wire', 'blast', 'roll', 'roll']
          : ['wire', 'blast', 'roll', 'blast', 'roll', 'blast', 'roll'],
      )
      assert.equal(arrival, route.arrival)
      assert.equal(broken - arrival, route.release)
      assert.equal(r.tick - broken, departureTicks)
      assert.equal(w.hp, 0)
      assert.equal(r.result, 'won')
      assert.equal(r.player.spread, upper)
      assert.equal(r.player.lives, 3)
      assert.ok(r.player.x > room + 480)
      console.log({ upper, arrival, broken, won: r.tick, kills: r.kills })
    },
  )
