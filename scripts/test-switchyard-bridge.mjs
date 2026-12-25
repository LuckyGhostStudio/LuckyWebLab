import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Channel,
  edge,
  pier,
  terrace,
  span,
  jetty,
  water,
  surface,
  volley,
  muzzle,
  yardExit,
  warning,
} from '../src/arcade/switchyard/bridge/channel.ts'

const right = { x: 1, fire: true }
const swim = { x: 1, y: 1 }
function step(r, n, input = {}) {
  for (let t = 0; t < n; t++) r.step({ x: 0, y: 0, fire: false, jump: false, ...input })
}
function until(r, predicate, input = right, max = 450) {
  while (!predicate() && max-- > 0) step(r, 1, input)
  assert.ok(predicate(), 'expected state at tick ' + r.tick)
}
function fall() {
  const r = new Channel()
  until(r, () => r.mode === 'swim')
  return r
}
test('only the fragile deck detaches, even if the player stops to watch', () => {
  const sounds = []
  const r = new Channel((name) => sounds.push(name))
  until(r, () => r.bridge === 1)
  const x = r.player.x
  assert.ok(x >= edge - 150 && x < edge - 147)
  step(r, warning - 1)
  assert.equal(r.broken, false)
  assert.ok(r.decks.some((d) => d.x === edge))
  step(r, 1)
  assert.ok(r.broken)
  assert.ok(!r.decks.some((d) => d.x === edge))
  step(r, 120)
  assert.equal(sounds.filter((id) => id === 'snap').length, 1)
  assert.equal(r.player.y, pier)
  assert.equal(r.player.x, x)
  assert.equal(r.player.lives, 3)
})
test('actual bridge and gun accept all 41 planned takeoff points', () => {
  for (let n = 0; n <= 40; n++) {
    const r = new Channel()
    until(r, () => r.broken)
    r.player.x = edge - n
    step(r, 1, { ...right, jump: true })
    step(r, 41, right)
    assert.equal(r.player.y, terrace)
    assert.ok(r.player.x >= span)
    until(r, () => r.player.spread, right, 35)
    assert.equal(r.mode, 'land')
  }
})
test('early jump misses, falling in costs neither a life nor a weapon', () => {
  const r = new Channel()
  until(r, () => r.player.x >= edge - 65)
  r.player.spread = true
  step(r, 1, { ...right, jump: true })
  until(r, () => r.mode === 'swim')
  assert.equal(r.player.lives, 3)
  assert.ok(r.player.spread)
  assert.equal(r.items[0].x, span + 56)
})
test('dive suppresses fire until fully surfaced, jump does not buffer, left bank holds', () => {
  const r = fall()
  step(r, 11, { y: 1, jump: true })
  assert.ok(r.player.y > surface + 20)
  step(r, 100, { x: -1, y: 1, jump: true, fire: true })
  assert.equal(r.player.lives, 3)
  assert.equal(r.player.buffer, 0)
  assert.equal(r.player.x, edge + 7)
  assert.equal(r.player.cooldown, 0)
  step(r, 4, { fire: true })
  assert.equal(r.player.cooldown, 0)
  step(r, 4, { fire: true })
  assert.equal(r.player.y, surface)
  assert.ok(r.player.cooldown > 0)
  assert.ok(r.bullets.some((b) => !b.hostile && b.y < water))
})
test('surface warning precedes one shot, danger persists until it passes, no new warning', () => {
  const r = fall()
  until(r, () => r.aiming, {})
  assert.equal(r.wetTicks, 13)
  until(r, () => r.wetTicks === volley, { y: 1 })
  assert.ok(!r.aiming && r.danger)
  assert.equal(r.bullets.filter((b) => b.hostile).length, 1)
  step(r, 100, { y: 1 })
  assert.equal(r.danger, false)
  step(r, 180)
  assert.equal(r.player.lives, 3)
  assert.equal(r.player.y, surface)
})
test('hit in channel restores near bank with open gap, second attempt can jump', () => {
  const r = fall()
  until(r, () => !!r.player.respawn, { x: 1 })
  assert.equal(r.player.lives, 2)
  until(r, () => r.mode === 'land', {})
  assert.ok(r.broken && r.player.x < edge)
  assert.equal(r.player.y, pier)
  assert.equal(r.camera, Math.round(r.player.x - 150))
  until(r, () => r.player.x >= edge - 30)
  step(r, 1, { ...right, jump: true })
  until(r, () => r.player.spread)
})
test('hold diagonal down through the ramp, no stored jump or fall through the exit', () => {
  const r = fall()
  until(r, () => r.mode === 'ramp', swim)
  until(r, () => r.player.x > jetty - 3, swim)
  step(r, 1, { ...swim, jump: true })
  step(r, 12, swim)
  assert.equal(r.mode, 'land')
  assert.equal(r.player.y, pier)
  assert.equal(r.player.buffer, 0)
  assert.equal(r.player.lives, 3)
})
for (const high of [false, true])
  test('clear with ' + (high ? 'spread' : 'standard') + ' gun and no damage', () => {
    const r = new Channel()
    until(r, () => r.player.x >= edge - 30)
    if (high) step(r, 1, { ...right, jump: true })
    else {
      until(r, () => r.aiming, { x: 1 })
      until(r, () => r.mode === 'land', swim)
      assert.equal(r.turret.hp, 3)
    }
    until(r, () => !!r.result, right, 550)
    assert.equal(r.result, 'won')
    assert.equal(r.player.lives, 3)
    assert.equal(r.player.spread, high)
  })

test('the hanging gun takes three hits, stops warning and never fires after destruction', () => {
  const r = fall()
  r.bots = [r.turret]
  const count = r.kills
  until(r, () => r.turret.hp === 2)
  assert.ok(r.turret.flash > 0)
  until(r, () => !r.turret.hp)
  assert.ok(r.wetTicks < volley)
  assert.ok(!r.aiming)
  step(r, 100)
  assert.equal(r.player.lives, 3)
  assert.equal(r.kills, count + 1)
  assert.ok(!r.danger)
  assert.ok(!r.bullets.some((b) => b.hostile && b.y === r.turret.y))
})

test('a point blank shot and a shot from above both connect', () => {
  const r = fall()
  r.bullets = []
  r.player.cooldown = 0
  r.player.x = muzzle - 2
  step(r, 1, { fire: true })
  assert.equal(r.turret.hp, 2)
  const s = new Channel()
  until(s, () => s.broken)
  Object.assign(s.player, { x: muzzle, y: pier - 20, support: -1, vy: 1, cooldown: 0 })
  step(s, 1, { y: 1, fire: true })
  step(s, 9)
  assert.equal(s.turret.hp, 2)
})

test('destroying a gun after launch leaves its last round in flight', () => {
  const r = fall()
  r.bullets = []
  until(r, () => r.wetTicks === volley, {})
  r.turret.hp = 1
  step(r, 1, { fire: true })
  until(r, () => !r.turret.hp, {})
  assert.ok(r.danger)
  step(r, 60, { y: 1 })
  assert.equal(r.player.lives, 3)
  assert.ok(!r.danger)
})

test('guard drops from the rail, pauses and fires a pair that clears a prone player', () => {
  const r = new Channel(undefined, true)
  const guard = r.bots.find((b) => b.kind === 'guard')
  r.bots = [guard]
  Object.assign(r.player, { x: guard.x - 210, support: 1, y: pier })
  step(r, 1)
  assert.ok(guard.y < pier - 70)
  step(r, 50, { y: 1 })
  const stop = guard.x
  assert.equal(guard.y, guard.base)
  step(r, 27, { y: 1 })
  assert.equal(guard.x, stop)
  assert.equal(r.bullets.length, 0)
  step(r, 16, { y: 1 })
  assert.equal(r.bullets.length, 2)
  step(r, 65, { y: 1 })
  assert.equal(r.player.lives, 3)
})

test('upright shots miss a rolling saw, prone fire stops it', () => {
  const r = new Channel(undefined, true)
  const saw = r.bots.find((b) => b.kind === 'saw')
  r.bots = [saw]
  Object.assign(r.player, { x: saw.x - 195, support: 1, y: pier })
  step(r, 55, { fire: true })
  assert.equal(saw.hp, 1)
  assert.ok(saw.x < saw.anchor)
  step(r, 40, { fire: true, y: 1 })
  assert.equal(saw.hp, 0)
  assert.equal(r.player.lives, 3)
})

for (const path of ['jump', 'prone', 'spread', 'dive'])
  test('yard clear without damage: ' + path, () => {
    const r = new Channel(undefined, true)
    assert.equal(r.gateX, yardExit)
    for (let n = 1; n < 1800 && !r.result; n++) {
      const jump = path === 'spread' ? n === 205 : path !== 'prone' && (n === 814 || n === 1155)
      const duck = path === 'prone' && ((n >= 790 && n < 815) || (n >= 1157 && n < 1182))
      const dive = path === 'dive' && n > 200 && n < 362
      step(r, 1, { x: duck ? 0 : 1, y: +(duck || (dive && n > 247)), fire: !dive, jump })
    }
    assert.equal(r.result, 'won')
    assert.equal(r.player.lives, 3)
    assert.equal(r.turret.hp, path === 'spread' || path === 'dive' ? 3 : 0)
    assert.equal(r.player.spread, path === 'spread')
  })
