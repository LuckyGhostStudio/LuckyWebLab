import { tourJumps, fight } from './switchyard-routes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { bot, deck } from '../src/arcade/switchyard/world.ts'
import { Channel, pier } from '../src/arcade/switchyard/bridge/channel.ts'
import { Carrier, advanceRound, volleyFor } from '../src/arcade/switchyard/bridge/arsenal.ts'
import { room } from '../src/arcade/switchyard/bridge/stage.ts'

const stage = () => new Channel(undefined, 'stage')
const fire = { x: 0, y: 0, jump: false, fire: true }
const origin = { x: 0, y: 0 }

test('first twelve seconds and a jump let the player deliberately sample each gun and keep R', () => {
  const r = stage(),
    p = r.player
  const samples = []
  for (let i = 1; i <= 780; i++) {
    r.step({ ...fire, x: 1, jump: tourJumps.includes(i) })
    if (r.pickup === 85) samples.push([r.bonus, p.weapon, p.rapid])
  }
  assert.deepEqual(samples, [
    ['M', 'M', false],
    ['S', 'S', false],
    ['F', 'F', false],
    ['R', 'F', true],
    ['L', 'L', true],
  ])
  assert.equal(p.lives, 3)
  r.hurt()
  assert.equal(p.weapon, 'P')
  assert.equal(p.rapid, false)
  assert.equal(r.pickup, 0)
  assert.equal(r.carriers[0].mode, 'gone')
  assert.equal(stage().carriers[0].mode, 'waiting')
})

test('a box cycles, splits once, and the drop rests on the highest platform and follows it', () => {
  const c = new Carrier('M', 'box', 210, 102),
    p = stage().player
  const lift = deck(190, 117, 60, true),
    decks = [deck(0, pier, 500), lift]
  assert.equal(c.hit(c), false)
  for (let i = 0; i < 121; i++) c.update(p, decks)
  assert.equal(c.open, false)
  assert.equal(c.hit(c), false)
  for (let i = 0; i < 36; i++) c.update(p, decks)
  assert.equal(c.hit(c), true)
  assert.equal(c.hit(c), false)
  c.update(p, decks)
  assert.ok(c.y < 102)
  for (let i = 0; i < 50; i++) c.update(p, decks)
  assert.equal(c.support, lift)
  lift.y -= 10
  c.update(p, decks)
  assert.equal(c.y, lift.y - 10)
  Object.assign(p, { x: c.x, y: lift.y, respawn: 1 })
  assert.equal(c.update(p, decks), undefined)
  p.respawn = 0
  assert.equal(c.update(p, decks), 'M')
  assert.equal(c.update(p, decks), undefined)
})

test('a missed drone leaves, while hostile bullets cannot claim a delivery', () => {
  const r = stage(),
    drone = r.carriers.find((c) => c.kind === 'drone')
  r.player.x = drone.home - 300
  drone.update(r.player, r.decks)
  assert.equal(drone.open, true)
  assert.equal(r.intercept({ hostile: true, x: drone.x, y: drone.y }), false)
  assert.equal(drone.mode, 'live')
  for (let i = 0; i < 500; i++) drone.update(r.player, r.decks)
  assert.equal(drone.mode, 'gone')
  assert.equal(drone.hit(drone), false)
})

test('automatic fire has a distinct cadence, and only full-stage spread fires five pellets', () => {
  for (const [weapon, shots] of [
    ['P', 9],
    ['M', 15],
    ['S', 30],
    ['F', 5],
    ['L', 4],
  ]) {
    const r = stage()
    r.player.weapon = weapon
    let count = 0
    for (let i = 0; i < 60; i++) {
      r.bullets.length = 0
      r.step(fire)
      count += r.bullets.length
    }
    assert.equal(count, shots)
  }
  for (const yard of [false, true]) {
    const r = new Channel(undefined, yard)
    r.player.spread = true
    r.step(fire)
    assert.equal(r.bullets.length, 3)
    assert.deepEqual(r.carriers, [])
  }
})

test('rapid fire preserves aim and delay for every gun and all eight directions', () => {
  const p = stage().player
  for (const weapon of 'PMSFL')
    for (let i = 0; i < 8; i++) {
      Object.assign(p, { weapon, angle: (i * Math.PI) / 4, rapid: false })
      const plain = volleyFor(p, origin),
        delay = p.cooldown
      p.rapid = true
      const fast = volleyFor(p, origin)
      assert.equal(p.cooldown, delay)
      assert.equal(fast.length, weapon === 'S' ? 5 : 1)
      for (const [j, q] of fast.entries()) {
        const a = j - (fast.length - 1) / 2
        assert.ok(Math.abs(Math.sin(Math.atan2(q.vy, q.vx) - p.angle - a * 0.16)) < 1e-6)
        assert.ok(Math.abs(q.vx - plain[j].vx * 1.35) < 1e-6)
        assert.ok(Math.abs(q.vy - plain[j].vy * 1.35) < 1e-6)
      }
    }
})
test('spiral loops and keeps a bounded path history in the original firing direction', () => {
  const p = stage().player
  p.weapon = 'F'
  const [q] = volleyFor(p, origin)
  p.weapon = 'P'
  let back = false,
    last = 0
  for (let i = 0; i < 30; i++)
    advanceRound(q, (pt) => {
      back ||= pt.x < last
      last = pt.x
      assert.ok(Math.abs(Math.hypot(pt.x - pt.distance - 14, pt.y) - 14) < 0.001)
      return true
    })
  assert.equal(back, true)
  assert.equal(q.damage, 2)
  assert.equal(q.trail.length, 10)
})

test('laser damages each target once and stops at solid freight', () => {
  const r = stage(),
    box = r.freight.crates[0]
  r.camera = box.x - 280
  r.bots = [-130, -80, 125].map((dx) => ({ ...bot(box.x + dx, pier - 12), hp: 6 }))
  Object.assign(r.player, { weapon: 'L', rapid: true })
  const [q] = volleyFor(r.player, { x: box.x - 200, y: pier - 12 })
  let ticks = 0
  while (r.tickShot(q) && ++ticks < 60) {}
  assert.ok(q.x >= box.x && q.x < box.x + 10)
  assert.deepEqual(
    r.bots.map((e) => e.hp),
    [3, 3, 6],
  )
})

test('all guns can clear on the last life with or without rapid fire from different entry positions', () => {
  for (const weapon of 'PMSFL')
    for (const rapid of [false, true])
      for (const x of [150, 200]) {
        const r = stage()
        Object.assign(r.player, { x: room + x, support: 1, weapon, rapid, lives: 1 })
        let last = -100
        while (!r.result && r.tick < 1700) {
          const input = fight(r, last)
          if (input.jump) last = r.tick
          r.step(input)
        }
        assert.equal(r.result, 'won', weapon + ' ' + rapid + ' ' + x)
        assert.equal(r.winch.hp, 0)
        assert.equal(r.kills, 1)
      }
})

test('repeated pickups keep their original pulse and do not replay the upgrade sound', () => {
  const cues = []
  const r = new Channel((cue) => cues.push(cue), 'stage')
  for (const code of ['M', 'R']) {
    r.equip(code, origin, '#ffeebb')
    assert.equal(r.pickup, 85)
    r.step(fire)
    r.equip(code, origin, '#ffeebb')
    assert.equal(r.pickup, 84)
  }
  assert.deepEqual(
    cues.filter((c) => c === 'rapid' || c === 'pickup'),
    ['pickup', 'rapid'],
  )
  assert.equal(r.player.rapid, true)
  assert.equal(r.player.weapon, 'M')
})

test('the last hit breaks a machine once and leaves the impact at the point of contact', () => {
  const r = stage(),
    e = bot(155, 154)
  r.bots = [e]
  const q = { x: e.x, y: e.y, vx: 7, vy: 0, weapon: 'M', damage: 1, hostile: false }
  const { events } = r.impacts
  r.resolveShot(q)
  assert.equal(e.hp, e.max - 1)
  assert.deepEqual(
    events.map((a) => a.kind),
    ['strike'],
  )
  for (let i = 1; i <= e.max; i++) r.resolveShot(q)
  q.x += 15
  assert.equal(r.kills, 1)
  assert.equal(events[0].x, 155)
  assert.equal(events.filter((a) => a.kind === 'wreck').length, 1)
  r.impacts.expire(28)
  assert.equal(events.length, 0)
})

test('a volley against plating is harmless, capped and audible only once every ten ticks', () => {
  const cues = []
  const r = new Channel((cue) => cues.push(cue), 'stage')
  r.camera = room
  r.winch.resetCycle()
  const hp = r.winch.hp
  const q = { x: room + 350, y: 150, vx: 8, vy: 0, weapon: 'S', damage: 1, hostile: false }
  for (let i = 0; i < 60; i++) assert.equal(r.intercept(q), true)
  assert.equal(r.impacts.events.length, 48)
  assert.ok(r.impacts.events.every((e) => e.kind === 'armor'))
  r.tick += 9
  r.intercept(q)
  assert.deepEqual(cues, ['ricochet'])
  r.tick++
  r.intercept(q)
  assert.deepEqual(cues, ['ricochet', 'ricochet'])
  assert.equal(r.winch.hp, hp)
})

test('injury stays at the old position during respawn and expires before control returns', () => {
  const r = stage()
  r.player.x = 230
  r.hurt()
  r.hurt()
  assert.equal(r.player.lives, 2)
  assert.deepEqual(
    r.impacts.events.map((e) => [e.kind, e.x]),
    [['hurt', 230]],
  )
  for (let i = 0; i < 21; i++) r.step(fire)
  assert.ok(r.player.respawn > 0)
  assert.equal(r.impacts.events.length, 0)
})
