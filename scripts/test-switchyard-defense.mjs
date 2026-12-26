import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel, pier } from '../src/arcade/switchyard/bridge/channel.ts'
import { sight, warningTicks } from '../src/arcade/switchyard/bridge/defense.ts'
import { hatchShot } from '../src/arcade/switchyard/bridge/yard.ts'
import { bridgeRoute, waterRoute } from './switchyard-routes.mjs'

const idle = { x: 0, y: 0, fire: false, jump: false }
const run = () => new Channel(undefined, 'stage')
function advance(r, n, keys = {}) {
  for (let i = 0; i < n; i++) r.step({ ...idle, ...keys })
}
function isolated() {
  const r = run(),
    e = r.bots.find((b) => b.anchor === 979)
  r.bots = [e]
  r.squads.length = 0
  Object.assign(r.player, { x: e.x - 200, support: 1 })
  return { r, e }
}

test('reinforcements belong only to the complete stage', () => {
  const stage = run(),
    yard = new Channel(undefined, true)
  for (const [kind, old, hp] of [
    ['rover', 3, 6],
    ['flyer', 2, 3],
    ['guard', 2, 4],
    ['hatch', 2, 7],
    ['saw', 1, 2],
    ['turret', 3, 6],
  ]) {
    assert.equal(yard.bots.find((e) => e.kind === kind).hp, old)
    const targets = stage.bots.slice(1).filter((e) => e.kind === kind)
    assert.ok(targets.length && targets.every((e) => e.hp === hp && e.max === hp))
  }
  assert.equal(stage.bots[0].hp, 4)
  advance(stage, 50, { x: 1, fire: true })
  assert.ok(stage.bots.some((e) => e.kind === 'runner' && e.max === 1))
})
test('each weapon can beat a sentry at 200px but the gun gets a shot away first', () => {
  const times = {}
  for (const weapon of 'PMSFL') {
    const { r, e } = isolated()
    r.player.weapon = weapon
    let fired = false
    while (e.hp && r.tick < 100) {
      advance(r, 1, { fire: true })
      if (e.hp && r.bullets.some((b) => b.hostile)) fired = true
    }
    assert.ok(fired, weapon)
    assert.equal(e.hp, 0, weapon)
    assert.equal(r.player.lives, 3)
    times[weapon] = r.tick
  }
  assert.ok(times.L < times.P && times.M < times.P)
  console.log('Sentry defeat frames', times)
})
test('the marked lane stays fixed through a jump and can be cleared by lying down', () => {
  const { r, e } = isolated()
  advance(r, e.timer - warningTicks)
  const lock = r.sights.get(e)
  assert.ok(lock && Math.abs(lock.vy) < 1e-8)
  advance(r, 1, { jump: true })
  advance(r, warningTicks - 2)
  assert.equal(r.bullets.length, 0)
  assert.ok(r.player.y < pier - 40)
  advance(r, 1)
  assert.equal(r.bullets[0].vy, lock.vy)
  assert.equal(r.sights.size, 0)
  advance(r, 81, { y: 1 })
  assert.equal(r.player.lives, 3)
})
test('destroying the gun or scrolling it off screen cancels a pending shot', () => {
  for (const destroy of [true, false]) {
    const { r, e } = isolated()
    advance(r, e.timer - warningTicks)
    assert.ok(r.sights.has(e))
    if (destroy) e.hp = 0
    else r.player.x = e.x + 200
    advance(r, warningTicks + 1)
    assert.equal(r.sights.size, 0)
    assert.equal(r.bullets.length, 0)
  }
})
test('a hovering flyer leads movement and stays on its marked vector after a reversal', () => {
  const r = run(),
    e = r.bots.find((e) => e.kind === 'flyer')
  Object.assign(r.player, { x: e.x - 240, axis: 1 })
  r.camera = r.player.x - 140
  while (e.timer > warningTicks) r.tickBot(e)
  const lock = r.sights.get(e)
  assert.ok(lock.vy > sight(e, { ...r.player, axis: 0 }).vy)
  r.player.axis = -1
  for (let i = 0; i < warningTicks; i++) r.tickBot(e)
  assert.deepEqual(r.bullets, [{ ...lock, hostile: true }])
})
test('hatch opens with level fire and marks the elevated lane for the second shot', () => {
  const r = run(),
    e = r.bots.find((e) => e.kind === 'hatch')
  Object.assign(r.player, { x: e.x - 220, y: pier - 55 })
  r.camera = r.player.x - 140
  for (let i = 0; i < hatchShot; i++) r.tickBot(e)
  assert.equal(r.bullets[0].vy, 0)
  const lock = r.sights.get(e)
  assert.ok(lock.vy < 0)
  r.player.y = pier
  for (let i = 0; i < warningTicks; i++) r.tickBot(e)
  assert.deepEqual(r.bullets[1], { ...lock, hostile: true })
})
test('water gun repeats with warning, diving works, M can preempt the first shot', () => {
  const r = run()
  while (r.mode === 'land' && r.tick < 300) advance(r, 1, { x: 1, fire: true })
  const times = []
  for (let i = 0; i < 170; i++) {
    const count = r.bullets.length,
      aim = r.aiming
    advance(r, 1, { y: 1 })
    if (r.bullets.length > count) {
      assert.ok(aim)
      times.push(r.wetTicks)
    }
  }
  assert.deepEqual(times, [44, 150])
  assert.equal(r.player.lives, 3)
  for (const weapon of ['P', 'M']) {
    const s = run()
    s.player.weapon = weapon
    advance(s, 310, { x: 1, fire: true })
    assert.equal(s.turret.hp, 0)
    assert.equal(s.player.lives, weapon === 'P' ? 2 : 3)
  }
})
class Counter extends Channel {
  rounds = []
  scan() {
    const count = this.bullets.length
    super.scan()
    if (this.bullets.length > count) this.rounds.push(this.turret)
  }
  tickBot(e) {
    const count = this.bullets.length
    super.tickBot(e)
    for (let i = count; i < this.bullets.length; i++) this.rounds.push(e)
  }
}
test('regular enemies return fire on both clean routes, including at least six ground sentries', () => {
  for (const route of [bridgeRoute, waterRoute]) {
    const r = new Counter(undefined, 'stage')
    for (let i = 1; !r.winch.engaged && i <= 3100; i++) {
      const down = route.ducks.some(([a, b]) => i >= a && i < b)
      const dive = route.dive && i >= route.dive[0] && i < route.dive[1]
      r.step({ x: down ? 0 : 1, y: down || dive ? 1 : 0, jump: route.jumps.includes(i), fire: true })
    }
    assert.ok(r.winch.engaged)
    assert.equal(r.player.lives, 3)
    assert.equal(r.player.weapon, route === bridgeRoute ? 'S' : 'P')
    const firing = new Set(r.rounds.filter((e) => e.kind === 'rover')).size
    assert.ok(firing >= 6)
    assert.ok(r.rounds.length >= 15)
    console.log(r.player.weapon, { firing, rounds: r.rounds.length })
  }
})
