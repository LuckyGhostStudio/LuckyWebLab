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
import { viaductRoute, cabinRoute, craneRoute } from './switchyard-viaduct-route.mjs'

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
  ['roof', viaductRoute, 4100],
  ['cabin', cabinRoute, 4428],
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
        x: Number(keys.includes('d')) - Number(keys.includes('a')),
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

test('practice starts on the last orange car and the unmodified pulse gun can win', () => {
  const r = run(),
    f = r.fleet
  f.startPractice(r)
  assert.deepEqual(
    [r.player.support, r.player.weapon, r.player.lives, r.bots.length],
    [service - 1, 'P', 3, 1],
  )
  let prev = 0,
    held = ''
  for (const [frame, keys] of craneRoute) {
    advance(r, frame - prev, {
      x: +held.includes('d') - Number(held.includes('a')),
      y: +held.includes('s'),
      fire: true,
      jump: held.includes('k'),
    })
    held = keys
    prev = frame
  }
  assert.deepEqual([r.result, r.kills, r.player.lives, r.player.weapon, r.tick], ['won', 1, 3, 'P', 1295])
})

function onService() {
  const r = run()
  r.fleet.startPractice(r)
  onCar(r, service, 64)
  advance(r, 1)
  return r
}
function coreShot(r, damage = 1) {
  const { x, y } = r.fleet.core
  r.bullets.push({ x: x - 22, y, vx: 5, vy: 0, damage, hostile: false })
}

test('breaking the housing clamps damage from the whole volley and keeps the rolling wheel live', () => {
  const r = onService(),
    f = r.fleet
  advance(r, 100, { y: 1 })
  const wheel = f.roller
  assert.ok(wheel)
  for (let i = 0; i < 5; i++) coreShot(r, 22)
  advance(r, 1, { y: 1 })
  assert.equal(f.core.hp, 42)
  assert.equal(f.roller, wheel)
  assert.ok(f.shield && !f.brake)
  advance(r, 17, { y: 1 })
  advance(r, 1, { jump: true })
  advance(r, 24)
  assert.ok(f.roller && !f.brake)
  advance(r, 35)
  assert.equal(r.player.lives, 3)
  assert.ok(f.brake && f.press)
})

test('the first jaw locks on the last tracked position and punishes staying prone', () => {
  const r = onService(),
    f = r.fleet
  f.age = 187
  advance(r, 10, { x: 1 })
  const a = f.press
  assert.equal(a.x, r.player.x)
  advance(r, 12)
  assert.ok(a.locked)
  const target = a.x
  advance(r, 35, { y: 1 })
  assert.equal(a.x, target)
  assert.equal(r.player.lives, 3)
  advance(r, 1, { y: 1 })
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.support, service)
  advance(r, 18)
  assert.equal(r.player.lives, 2)
})

test('the second jaw retargets the sidestep and the shield opens between presses', () => {
  const r = onService(),
    f = r.fleet
  coreShot(r, 45)
  advance(r, 1)
  advance(r, 42)
  assert.ok(f.brake && f.shield)
  advance(r, 15)
  const first = f.press.x
  coreShot(r)
  advance(r, 23, { x: 1 })
  assert.equal(f.press.x, first)
  assert.equal(f.core.hp, 42)
  advance(r, 19)
  assert.ok(!f.shield)
  coreShot(r)
  advance(r, 1)
  assert.equal(f.core.hp, 41)
  advance(r, 34)
  assert.ok(f.press.locked && f.shield)
  assert.ok(f.press.x > first + 50)
  advance(r, 22, { x: -1 })
  advance(r, 26)
  assert.deepEqual([r.player.lives, f.shield], [3, false])
})

test('the old crouch-and-fire strategy cannot outlast the press', () => {
  const r = onService()
  advance(r, 2100, { y: 1, fire: true })
  assert.equal(r.result, 'lost')
})

test('electrified rails and the wheel have their own rising charge cue, distinct from laser fire', () => {
  const cues = []
  const r = new Channel((c) => cues.push([r.tick, c]), 'viaduct')
  onCar(r, canopy, coils[0].x - r.decks[canopy].x - 84)
  r.tick = (73 - coils[0].offset + 152) % 152
  r.player.weapon = 'L'
  advance(r, 1, { fire: true })
  assert.deepEqual(
    cues.map(([, id]) => id),
    ['laser', 'charge'],
  )
  cues.length = 0
  const practice = new Channel((c) => cues.push([practice.tick, c]), 'viaduct')
  practice.fleet.startPractice(practice)
  onCar(practice, service, 60)
  advance(practice, 101, { y: 1 })
  assert.deepEqual(
    cues.filter(([, id]) => id === 'charge' || id === 'laser'),
    [[65, 'charge']],
  )
  assert.ok(practice.fleet.roller)
})
