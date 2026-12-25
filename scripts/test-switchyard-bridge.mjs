import test from 'node:test'
import assert from 'node:assert/strict'
import {
  railShot,
  railRound,
  hatchShot,
  hatchOpen,
  railHeight,
} from '../src/arcade/switchyard/bridge/yard.ts'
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

test('guard telegraphs one diagonal shot, drops, then fires a pair above a prone player', () => {
  const r = new Channel(undefined, true)
  const guard = r.bots.find((b) => b.kind === 'guard')
  r.bots = [guard]
  r.squads.length = 0
  Object.assign(r.player, { x: guard.x - 210, support: 1, y: pier })
  step(r, railShot - 1)
  assert.equal(guard.y, guard.base - railHeight)
  assert.equal(r.bullets.length, 0)
  step(r, 1)
  assert.equal(r.bullets.length, 1)
  assert.equal(r.bullets[0].vy, railRound.vy)
  assert.equal(r.bullets[0].vx, railRound.vx)
  step(r, 50, { y: 1 })
  const stop = guard.x
  assert.equal(guard.y, guard.base)
  step(r, 28, { y: 1 })
  assert.equal(guard.x, stop)
  assert.equal(r.bullets.length, 0)
  step(r, 16, { y: 1 })
  assert.equal(r.bullets.length, 2)
  step(r, 65, { y: 1 })
  assert.equal(r.player.lives, 3)
})

test('a bay sends a staggered pair, one reinforcement for lingering, and never refills', () => {
  const r = new Channel(undefined, true)
  r.bots = []
  const bay = r.squads[0]
  r.player.x = bay.door - 295
  step(r, 1)
  assert.equal(r.bots.length, 1)
  assert.equal(r.bots[0].y, bay.deck.y - 13)
  step(r, 22)
  assert.equal(r.bots.length, 2)
  assert.ok(r.bots[0].x < r.bots[1].x)
  step(r, 35)
  assert.equal(r.bots[0].y, pier - 13)
  step(r, 60)
  assert.equal(r.bots.length, 3)
  r.player.x = 20
  step(r, 25)
  r.player.x = bay.door - 290
  step(r, 240, { fire: true })
  assert.equal(r.bots.length, 3)
  assert.ok(r.bots.every((b) => b.kind === 'runner' && b.max === 1))
})

test('a player passing a doorway cannot trigger a point-blank reinforcement', () => {
  const r = new Channel(undefined, true)
  const bay = r.squads[0]
  assert.ok(bay.advance(bay.door - 300))
  assert.equal(bay.advance(bay.door - 28), undefined)
  for (let n = 0; n < 150; n++) assert.equal(bay.advance(bay.door - 250), undefined)
})

test('shutter warns before opening, then takes two hits without cancelling its fired round', () => {
  const r = new Channel(undefined, true)
  r.squads.length = 0
  const hatch = r.bots.find((b) => b.kind === 'hatch')
  r.bots = [hatch]
  Object.assign(r.player, { x: hatch.x - 160, support: 1, y: pier })
  step(r, hatchShot - 1, { fire: true })
  assert.equal(hatch.hp, 2)
  assert.ok(!hatchOpen(hatch))
  assert.ok(!r.bullets.some((b) => b.hostile))
  step(r, 1, { fire: true })
  assert.ok(hatchOpen(hatch))
  step(r, 16, { fire: true })
  assert.equal(hatch.hp, 0)
  assert.equal(r.bullets.filter((b) => b.hostile).length, 1)
  step(r, 80, { y: 1 })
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

test('blind right + fire fails even with any of the 27 running jumps that collect spread', () => {
  for (const leap of [0, ...Array.from({ length: 27 }, (_, i) => 195 + i)]) {
    const r = new Channel(undefined, true)
    for (let n = 1; n <= 330; n++) step(r, 1, { ...right, jump: leap === n })
    assert.equal(r.player.spread, leap !== 0)
    assert.equal(r.player.lives, 3)
    until(r, () => !!r.result, right, 1400)
    assert.equal(r.result, 'lost', 'takeoff frame ' + leap)
  }
})

for (const path of ['jump', 'prone', 'spread', 'spread-prone', 'dive'])
  test('yard clear without damage: ' + path, () => {
    let volleys = 0
    const r = new Channel((cue) => {
      if (cue === 'bolt') volleys++
    }, true)
    const high = path.startsWith('spread')
    const jumps = high ? [427, 593, 861, 1008, 1218] : [483, 649, 810, 917, 1064, 1152, 1274]
    const pauses = path.endsWith('prone') ? jumps.map((frame, i) => frame + i * 48) : []
    assert.equal(r.gateX, yardExit)
    for (let n = 1; n < 2050 && !r.result; n++) {
      const jump = (high && n === 205) || (!pauses.length && jumps.includes(n))
      const duck = pauses.some((first) => n >= first && n < first + 48)
      const dive = path === 'dive' && n > 200 && n < 362
      step(r, 1, { x: duck ? 0 : 1, y: +(duck || (dive && n > 247)), fire: !dive, jump })
    }
    assert.equal(r.result, 'won')
    assert.equal(r.player.lives, 3)
    assert.equal(r.turret.hp, high || path === 'dive' ? 3 : 0)
    assert.equal(r.player.spread, high)
    assert.equal(r.bots.filter((b) => b.kind !== 'lock').length, 25)
    assert.equal(r.bots.filter((b) => b.kind === 'runner').length, 10)
    assert.ok(volleys >= 5)
  })
