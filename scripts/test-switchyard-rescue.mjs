import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classic, relaxed } from '../src/arcade/switchyard/difficulty.ts'
import { chance, flashTicks, recoveryLimit } from '../src/arcade/switchyard/bridge/rescue.ts'
import { campaign, controls, createStage } from './switchyard-campaign.mjs'

function start(route, lives = 2) {
  const r = createStage(route)
  r.rules = relaxed
  r.player.lives = lives
  r.rescue.roll = () => 0.999
  return r
}
function reach(r, x) {
  r.player.x = x
  r.camera = x - 150
  return r.rescue.step(r)
}

test('roll thresholds use the current life count, including full and last life', () => {
  const rates = [0, 1, 1, 1, 0.3, 0.3, 0.15, 0.15, 0]
  for (const [lives, rate] of rates.entries()) {
    assert.equal(chance(lives), rate)
    for (const roll of [0, 0.149, 0.15, 0.299, 0.3, 0.499, 0.5, 0.999]) {
      const r = start('stage', lives)
      r.rescue.roll = () => roll
      reach(r, 3300)
      assert.equal(!!r.rescue.box, roll < rate)
    }
  }
})

test('a full bar consumes the checkpoint, not the later low-life offer', () => {
  const r = start('stage', 8)
  reach(r, 3300)
  r.player.lives = 1
  reach(r, 3000)
  reach(r, 3300)
  assert.equal(r.rescue.box, undefined)
  reach(r, 6800)
  assert.equal(r.rescue.box.x, 6960)
})

test('one failed roll per window, even on backtracking and during pauses', () => {
  const r = start('stage', 5)
  let rolls = 0
  r.rescue.roll = () => { rolls++; return 0.99 }
  for (let i = 0; i < 5; i++) {
    for (const x of [3300, 3100, 3500, 5550, 5300, 5600, 6800, 6500, 6900]) reach(r, x)
  }
  assert.equal(rolls, 3)
  assert.equal(r.rescue.box, undefined)
})

test('classic never rolls or heals and switching modes cannot farm a missed drop', () => {
  const r = start('pilot')
  r.rules = classic
  r.rescue.roll = () => assert.fail('classic roll')
  reach(r, 1700)
  r.rules = relaxed
  reach(r, 1760)
  assert.equal(r.player.lives, 2)
  r.rescue.roll = () => 0.99
  reach(r, 3100)
  assert.ok(r.rescue.box)
  r.rules = classic
  reach(r, 3240)
  assert.equal(r.rescue.box, undefined)
  r.rules = relaxed
  reach(r, 3240)
  assert.equal(r.player.lives, 2)
})

test('a missed crate closes the stage without spending the campaign allowance', () => {
  const r = start('stage')
  reach(r, 3300)
  reach(r, 6800)
  assert.equal(r.rescue.box.x, 3432)
  r.winch.resetCycle()
  reach(r, 7180)
  assert.equal(r.rescue.box, undefined)
  assert.equal(r.rescue.collected, 0)
})

test('pickup requires a living player and never replaces gun, rapid or invulnerability', () => {
  const r = start('pilot', 7)
  r.rescue.roll = () => 0.01
  Object.assign(r.player, { weapon: 'L', rapid: true, respawn: 4, invincible: 170 })
  reach(r, 1760)
  assert.equal(r.player.lives, 7)
  r.player.respawn = 0
  assert.ok(reach(r, 1760))
  assert.equal(r.player.lives, 8)
  assert.equal(r.player.weapon, 'L')
  assert.equal(r.player.rapid, true)
  assert.equal(r.player.invincible, 170)
  assert.equal(r.rescue.flash, flashTicks)
  for (let i = 0; i < flashTicks; i++) reach(r, 1760)
  assert.equal(r.rescue.flash, 0)
  const fatal = start('pilot', 1)
  reach(fatal, 1700)
  fatal.player.lives = 0
  reach(fatal, 1760)
  assert.equal(fatal.player.lives, 0)
})

test('four successful pickups across stages exhaust the allowance until a fresh start', () => {
  let collected = 0
  for (let i = 0; i < 8; i++) {
    const r = start('pilot', 1)
    r.rescue.collected = collected
    reach(r, 1760)
    reach(r, 3240)
    assert.equal(r.player.lives, i < 4 ? 2 : 1)
    collected = r.rescue.collected
  }
  assert.equal(collected, recoveryLimit)
  assert.equal(start('pilot').rescue.collected, 0)
})

test('standalone demos and boss practice have no drops', () => {
  for (const route of [false, true, 'stage', 'station', 'shaft', 'boiler', 'viaduct', 'street', 'anchor', 'pilot']) {
    const r = createStage(route, true)
    r.rules = relaxed
    r.player.lives = 2
    r.rescue.roll = () => assert.fail('unexpected offer in ' + route)
    if (r.winch) r.winch.resetCycle()
    for (const boss of [r.shaft, r.fleet, r.street, r.anchor, r.pilot]) boss?.startPractice(r)
    if (r.rail) r.rail.shift = 1
    if (r.mill) r.mill.room.shift = 1
    if (!r.street) r.player.x = 7000
    r.rescue.step(r)
    assert.equal(r.rescue.box, undefined)
  }
})

test('station guarantees the next crossing at three hearts, including after two misses', () => {
  for (const window of [0, 1, 2]) {
    const r = start('station', 5)
    const sections = ['freight', 'light', 'tunnel']
    for (const [i, section] of sections.entries()) {
      if (i === window) {
        r.player.lives = 3
        r.rescue.roll = () => assert.fail('guaranteed delivery needs no roll')
      }
      r.rail.section = section
      r.rail.x = -98
      for (let frame = 1; frame <= 71; frame++) {
        r.rail.shift = frame
        const picked = r.rescue.step(r)
        assert.equal(picked, i === window && frame === 54)
        assert.equal(!!r.rescue.box, i === window && frame < 54)
      }
    }
    assert.equal(r.player.lives, 4)
    assert.equal(r.rescue.collected, 1)
  }
})

test('a missed lane delivery expires and cannot be repeated at the next crossing', () => {
  const r = start('station', 3)
  Object.assign(r.rail, { section: 'freight', shift: 1, x: 0 })
  r.rescue.step(r)
  assert.ok(r.rescue.box)
  r.rail.x = 100
  for (let t = 2; t <= 71; t++) {
    r.rail.shift = t
    assert.equal(r.rescue.step(r), false)
  }
  r.rail.shift = 0
  r.rescue.step(r)
  assert.equal(r.rescue.box, undefined)
  Object.assign(r.rail, { section: 'light', shift: 1 })
  r.rescue.step(r)
  assert.equal(r.rescue.box, undefined)
  assert.equal(r.rescue.collected, 0)
})

// Replay the same movement and fire edges as V86, once for each possible
// delivery. Grant no extra movement, autocollection or protection to the test.
const recording = campaign(false, true)
for (const trip of recording) {
  for (const window of [0, 1, 2]) {
    test(trip.route + ' delivery ' + (window + 1) + ' is reachable before the boss', () => {
      const r = start(trip.route)
      Object.assign(r.player, trip.before, { lives: 5 })
      const commands = new Map(trip.edges)
      let rolls = 0, held = '', picked = 0
      r.rescue.roll = () => rolls++ === window ? 0.1 : 0.99
      for (let t = 0; t < trip.frames; t++) {
        held = commands.get(t) ?? held
        const lives = r.player.lives
        r.step({ ...controls(held), touch: true })
        if (r.player.lives > lives) {
          assert.equal(r.player.lives, lives + 1)
          assert.ok(r.tick < trip.boss)
          picked++
        }
        if (r.tick >= trip.boss) assert.equal(r.rescue.box, undefined)
      }
      assert.equal(picked, 1)
      assert.equal(rolls, window + 1)
      assert.equal(r.rescue.collected, 1)
      assert.equal(r.result, 'won')
      assert.equal(r.kills, trip.kills)
      assert.equal(r.player.weapon, trip.after.weapon)
      assert.equal(r.player.rapid, trip.after.rapid)
    })
  }
}

// Simulate one additional loss entering each stage, on top of the lamp hit.
// Force the two extremes to catch a cap that counts rolls instead of pickups.
for (const draw of [0, 0.999]) {
  test('eight-stage recovery budget with roll ' + draw, () => {
    let lives = 8, collected = 0
    const deliveries = []
    for (const [i, trip] of recording.entries()) {
      const r = start(trip.route)
      Object.assign(r.player, trip.before, { lives: lives - 1 })
      r.rescue.collected = collected
      r.rescue.roll = () => draw
      const commands = new Map(trip.edges)
      let held = ''
      for (let t = 0; t < trip.frames; t++) {
        held = commands.get(t) ?? held
        r.step({ ...controls(held), touch: true })
      }
      assert.equal(r.result, 'won')
      lives = r.player.lives
      if (r.rescue.collected > collected) deliveries.push(i + 1)
      collected = r.rescue.collected
    }
    assert.deepEqual(deliveries, draw === 0 ? [1, 2, 3, 4] : [4, 5, 6, 7])
    assert.equal(lives, 3)
  })
}
