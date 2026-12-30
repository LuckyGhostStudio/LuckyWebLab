import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classic, relaxed, revival } from '../src/arcade/switchyard/difficulty.ts'
import { warning } from '../src/arcade/switchyard/boiler/mill.ts'
import { createStage, stages } from './switchyard-campaign.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false }
const bolt = () => ({ kind: 'bolt', x: 0, z: 1, h: 32, radius: 9, speed: 4, vx: 0 })

for (const [route] of stages(false)) {
  test(route + ' revives with the selected protection and equipment', () => {
    for (const rules of [classic, relaxed]) {
      const r = createStage(route)
      assert.equal(r.rules, classic)
      r.rules = rules
      const p = r.player
      Object.assign(p, { lives: 8, weapon: 'S', rapid: true })
      if (r.rail) {
        r.rail.incoming.push(bolt())
        r.step(idle)
      } else if (r.mill) r.mill.hurt(r)
      else r.hurt()
      assert.equal(p.lives, 7)
      assert.equal(p.weapon, rules === relaxed ? 'S' : 'P')
      assert.equal(p.rapid, false)
      const depth = !!(r.mill || r.rail)
      assert.equal(p.respawn, depth ? 45 : 29)
      while (p.respawn) r.step(idle)
      assert.equal(p.invincible, rules === relaxed ? 180 : depth ? 115 : 117)
      r.step(idle)
      assert.equal(p.lives, 7)
    }
  })
}

for (const [route] of stages(false)) {
  test(route + ' switches from blinking to a steady silhouette for the last 90 protected ticks', () => {
    const r = createStage(route)
    const depth = !!(r.rail || r.mill)
    for (const rules of [classic, relaxed]) {
      r.rules = rules
      const p = r.player
      p.respawn = 1
      assert.equal(revival(r, depth), 'hidden')
      p.respawn = 0
      const duration = rules === relaxed ? 180 : depth ? 115 : 117
      for (let left = duration; left >= 0; left--) {
        p.invincible = left
        const blink = depth ? left % 8 < 3 : (left >> 2) % 2
        const outlined = rules === relaxed && left > 0 && left <= 90
        assert.equal(revival(r, depth), outlined ? 'outline' : left && blink ? 'hidden' : 'normal')
        assert.equal(p.invincible, left)
      }
    }
  })
}

test('changing difficulty during protection only changes the visual cue', () => {
  const r = createStage('stage')
  r.player.invincible = 60
  for (const rules of [relaxed, classic, relaxed]) {
    r.rules = rules
    assert.equal(revival(r), rules === relaxed ? 'outline' : 'hidden')
    r.hurt()
    assert.equal(r.player.invincible, 60)
    assert.equal(r.player.lives, 3)
  }
  for (let i = 0; i < 60; i++) r.step(idle)
  assert.equal(revival(r), 'normal')
  r.hurt()
  assert.equal(r.player.lives, 2)
})

test('slow hostile fire on both axes without slowing friendly rounds or jumping', () => {
  const paths = [classic, relaxed].map((rules) => {
    const r = createStage('stage')
    r.rules = rules
    for (const hostile of [false, true]) {
      const b = { x: 150, y: 100, vx: 10, vy: -4, hostile }
      r.tickShot(b)
      const slow = hostile && rules === relaxed
      assert.equal(b.x, slow ? 158.5 : 160)
      assert.equal(b.y, slow ? 96.6 : 96)
    }
    const result = []
    for (let t = 0; t < 50; t++) {
      r.step({ ...idle, x: 1, jump: t === 1, fire: true })
      result.push([r.player.x, r.player.y, r.player.cooldown])
    }
    return result
  })
  assert.deepEqual(paths[0], paths[1])
})

test('depth bolts keep their aim and cables travel at their original speed', () => {
  const r = createStage('station')
  r.rules = relaxed
  const a = { ...bolt(), z: 200, vx: 2 }
  const b = { ...a, kind: 'cable' }
  r.rail.incoming.push(a, b)
  r.step(idle)
  assert.deepEqual([a.x, a.z, b.x, b.z], [1.7, 196.6, 2, 196])
})

test('a grazing bullet misses and a nearby supply is reachable in relaxed mode', () => {
  for (const rules of [classic, relaxed]) {
    const r = createStage('pilot')
    r.rules = rules
    const p = r.player
    const box = r.pilot.boxes[0]
    Object.assign(box, { x: p.x + 17, y: p.y - 13 })
    r.step(idle)
    assert.equal(box.taken, rules === relaxed)
    r.resolveShot({ x: p.x + 5.5, y: p.y - 12, vx: 0, vy: 0, hostile: true })
    assert.equal(p.lives, rules === relaxed ? 3 : 2)
  }
})

test('furnace warns earlier and gives two safe ticks at the head of a steam pulse', () => {
  for (const rules of [classic, relaxed]) {
    const r = createStage('boiler', true)
    r.rules = rules
    const m = r.mill, bay = m.room, v = bay.vents[0]
    bay.covered = () => false
    bay.age = v.offset - 10
    r.step(idle)
    assert.equal(bay.pressure(v), rules === relaxed ? 0 : -1)
    bay.age = v.offset + warning - 1
    r.step(idle)
    assert.equal(bay.pressure(v), bay.steamStart)
    assert.equal(r.player.respawn, rules === relaxed ? 0 : 45)
    if (rules === relaxed) {
      r.step(idle)
      assert.equal(r.player.respawn, 0)
      r.step(idle)
      assert.equal(r.player.respawn, 45)
    }
  }
})

test('drum windup gains nine ticks and the pull ends four ticks sooner', () => {
  for (const rules of [classic, relaxed]) {
    const r = createStage('anchor')
    r.rules = rules
    const a = r.anchor
    a.startPractice(r)
    a.age = 6
    a.scan(r)
    assert.equal(a.canRelease, rules === relaxed)
    a.age = 85
    assert.equal(a.scan(r), true)
    assert.equal(a.scan(r), rules === classic)
  }
})
