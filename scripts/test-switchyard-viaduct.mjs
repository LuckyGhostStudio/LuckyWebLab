import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import {
  service,
  canopy,
  freight,
  cabin,
  beams,
  coils,
  phase,
  charged,
} from '../src/arcade/switchyard/viaduct/fleet.ts'
import { viaductRoute, cabinRoute } from './switchyard-viaduct-route.mjs'

const run = () => new Channel(undefined, 'viaduct')
const idle = { x: 0, y: 0, fire: false, jump: false }
function advance(r, count, input = {}) {
  for (let i = 0; i < count; i++) r.step({ ...idle, ...input })
}
function onCar(r, car, at) {
  const d = r.decks[car]
  Object.assign(r.player, { support: car, x: d.x + at, y: d.y })
}

for (const [lane, route, ticks] of [
  ['roof', viaductRoute, 3478],
  ['cabin', cabinRoute, 3806],
])
  test(lane + ' route clears all eleven train crossings without losing a life', () => {
    const r = run(),
      f = r.fleet
    const commands = new Map(route),
      visited = new Set()
    let keys = '',
      sawRoller = false
    for (let i = 0; i < route.at(-1)[0] && !r.result; i++) {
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
    assert.deepEqual(
      [...visited].filter((i) => i !== canopy),
      Array.from({ length: service + 1 }, (_, i) => i),
    )
    assert.equal(visited.has(canopy), lane === 'roof')
    assert.ok(sawRoller && f.coupled)
    assert.deepEqual(
      f.boxes.filter((b) => !b.taken).map((b) => b.code),
      [lane === 'roof' ? 'F' : 'M'],
    )
    assert.deepEqual(
      [r.result, r.player.lives, r.player.weapon, r.player.rapid, r.tick],
      ['won', 3, 'L', true, ticks],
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
  onCar(r, service - 1, 410)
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

test('standing stops at a beam, prone fire clears it and movement resumes on the other side', () => {
  const r = run(),
    p = r.player,
    u = beams[0].x
  onCar(r, freight, u - r.decks[freight].x - 29)
  advance(r, 14, { x: 1 })
  assert.ok(!p.crouch && p.x < u - 14)
  const entry = p.x
  advance(r, 10, { x: 1, y: 1, fire: true })
  assert.ok(p.crouch && p.x > entry)
  assert.equal(p.angle, 0)
  assert.ok(r.bullets.some((b) => !b.hostile && b.y === p.y - 5))
  advance(r, 40, { x: 1, jump: true })
  assert.equal(p.support, freight)
  assert.ok(p.crouch)
  advance(r, 31, { x: 1 })
  assert.ok(!p.crouch && p.x > u + beams[0].w)
})

test('a blocked runner can jump to the canopy and drop back through clear space', () => {
  const r = run(),
    p = r.player,
    u = beams[0].x
  onCar(r, freight, u - r.decks[freight].x - 15)
  advance(r, 1, { x: 1, jump: true })
  advance(r, 39, { x: 1 })
  assert.equal(p.support, canopy)
  assert.ok(p.x >= u && p.x < u + beams[0].w)
  advance(r, 1, { y: 1, jump: true })
  assert.equal(p.support, canopy)
  advance(r, 19, { x: 1 })
  advance(r, 1, { y: 1, jump: true })
  advance(r, 20)
  assert.equal(p.support, freight)
})

test('both sides of the canopy stop bullets, leaving the low crawl space open', () => {
  const r = run(),
    x = beams[0].x + 26
  onCar(r, freight, x - r.decks[freight].x - 60)
  r.bullets = [
    { x, y: cabin.y - 1, vy: 2, vx: 0, hostile: true },
    { x, y: cabin.y + 8, vy: -4, vx: 0, hostile: false },
    { x, y: cabin.y + 26, vy: 0, vx: 2, hostile: true },
    { x, y: cabin.y + 43, vy: 0, vx: 2, hostile: false },
  ]
  advance(r, 1)
  assert.deepEqual(
    r.bullets.map((b) => b.y),
    [cabin.y + 43],
  )
})

test('the warning is safe, then the live conductor hits only the exposed deck', () => {
  for (const car of [canopy, freight]) {
    const r = run()
    onCar(r, car, coils[0].x - r.decks[car].x)
    while (phase(r.tick, 0) !== 104) r.tick++
    advance(r, 1)
    assert.ok(!charged(phase(r.tick, 0)))
    assert.equal(r.player.lives, 3)
    advance(r, 1)
    assert.equal(r.player.lives, car === canopy ? 2 : 3)
  }
})
