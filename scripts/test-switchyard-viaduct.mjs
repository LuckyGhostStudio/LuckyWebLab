import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { service } from '../src/arcade/switchyard/viaduct/fleet.ts'
import { viaductRoute } from './switchyard-viaduct-route.mjs'

const run = () => new Channel(undefined, 'viaduct')
const idle = { x: 0, y: 0, fire: false, jump: false }
function advance(r, count, input = {}) {
  for (let i = 0; i < count; i++) r.step({ ...idle, ...input })
}
function onCar(r, car, at) {
  const d = r.decks[car]
  Object.assign(r.player, { support: car, x: d.x + at, y: d.y })
}

test('one continuous roof run boards every car and dodges the traction unit without losing a life', () => {
  const r = run(),
    f = r.fleet
  const commands = new Map(viaductRoute),
    visited = new Set()
  let keys = '',
    sawRoller = false
  for (let i = 0; i < 1830 && !r.result; i++) {
    keys = commands.get(i) ?? keys
    advance(r, 1, {
      fire: true,
      x: Number(keys.includes('d')),
      y: Number(keys.includes('s')),
      jump: keys.includes('k'),
    })
    if (r.player.support >= 0) visited.add(r.player.support)
    if (!f.coupled) assert.equal(f.core.hp, f.core.max)
    if (f.roller) sawRoller = true
  }
  assert.deepEqual([...visited], [0, 1, 2, 3, 4, 5, 6, 7])
  assert.ok(sawRoller && f.coupled)
  assert.ok(f.boxes.every((b) => b.taken))
  assert.deepEqual(
    [r.result, r.player.lives, r.player.weapon, r.player.rapid, r.tick],
    ['won', 3, 'L', true, 1809],
  )
})

test('roof, gun carriage and supply stay aligned while the camera moves in both directions', () => {
  const r = run(),
    d = r.decks[1],
    f = r.fleet,
    p = r.player
  onCar(r, 1, 30)
  const tank = r.bots.find((e) => f.mounts.get(e)?.car === 1 && e.kind === 'rover')
  advance(r, 1)
  const camera = r.camera
  advance(r, 75)
  assert.ok(r.camera < camera - 30)
  assert.ok(Math.abs(p.x - d.x - 30) < 0.001)
  assert.equal(tank.x - d.x, 305)
  advance(r, 24, { x: 1 })
  assert.equal(p.weapon, 'M')
  assert.ok(f.boxes[0].taken)
  const before = p.x
  advance(r, 1, { jump: true })
  assert.equal(p.support, -1)
  assert.ok(p.x < before)
  const drift = f.drift
  advance(r, 1)
  assert.ok(f.drift > drift && f.drift < 0)
})

test('falling into the sea restores a moving roof even during respawn protection', () => {
  const r = run(),
    p = r.player,
    d = r.decks[1]
  onCar(r, 1, d.w - 5)
  // Step off, then release right so the lower train passes ahead.
  advance(r, 4, { x: 1 })
  advance(r, 32)
  assert.deepEqual([p.lives, p.support, p.y], [2, 1, d.y])
  const local = p.x - d.x
  advance(r, p.respawn)
  assert.ok(Math.abs(p.x - d.x - local) < 0.001)
  assert.ok(p.invincible > 0)
  Object.assign(p, { support: -1, y: 253 })
  advance(r, 1)
  assert.deepEqual([p.lives, p.support, p.y], [2, 1, d.y])
})

test('the last step extends from the nose, protects the core from premature fire, and latches on landing', () => {
  const r = run(),
    f = r.fleet,
    d = r.decks[service]
  onCar(r, 6, 410)
  advance(r, 1)
  assert.equal(f.extension, 0)
  const e = f.core
  r.bullets.push({ x: e.x - 8, y: e.y, vx: 3, vy: 0, hostile: false })
  advance(r, 1)
  assert.equal(e.hp, e.max)
  assert.equal(r.bullets.length, 0)
  advance(r, 158, { y: 1 })
  assert.equal(f.extension, 78)
  assert.equal(d.x + f.extension, f.nose)
  onCar(r, service, 40)
  advance(r, 1)
  const latched = d.x
  assert.ok(f.coupled)
  advance(r, 38, { fire: true })
  assert.equal(d.x, latched)
  assert.ok(e.hp < e.max)
})

test('crouch ducks both bolts but a warned floor discharge costs a life', () => {
  const r = run(),
    f = r.fleet
  onCar(r, service, 85)
  advance(r, 65, { y: 1 })
  assert.ok(f.warning)
  advance(r, 36, { y: 1 })
  assert.ok(f.roller && !f.warning)
  assert.equal(r.player.lives, 3)
  advance(r, 33, { y: 1 })
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.support, service)
  assert.equal(f.roller, undefined)
})

test('staying still on the first roof loses the run, then the simulation stops', () => {
  const r = run()
  advance(r, 1200)
  assert.equal(r.result, 'lost')
  const pos = r.decks[1].x
  advance(r, 40)
  assert.equal(r.decks[1].x, pos)
})
