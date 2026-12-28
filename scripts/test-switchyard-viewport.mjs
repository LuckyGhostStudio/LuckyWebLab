import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { bot, width, height } from '../src/arcade/switchyard/world.ts'
import { anchorRoute } from './switchyard-anchor-route.mjs'

const fire = { x: 0, y: 0, jump: false, fire: true }
const pulse = (x, y) => ({ x, y, vx: 6.8, vy: 0, hostile: false, weapon: 'P' })

for (const scene of ['stage', 'viaduct', 'street', 'anchor', 'pilot']) {
  test(scene + ': stop at both camera edges even when the hitbox reaches into view', () => {
    const r = new Channel(undefined, scene)
    r.camera = 180
    for (const direction of [-1, 1]) {
      const edge = r.camera + (direction > 0 ? width - 1 : 0)
      const enemy = bot(edge + direction * 5, 90)
      r.bots = [enemy]
      r.resolveShot(pulse(edge, enemy.y))
      assert.equal(enemy.hp, enemy.max)
      assert.equal(r.resolveShot(pulse(edge + direction, enemy.y)), false)
      // A target on the last visible pixel can be shot, even before it fires.
      enemy.x = edge
      r.resolveShot(pulse(edge, enemy.y))
      assert.equal(enemy.hp, enemy.max - 1)
    }
  })
}

test('Shaft: a hanging mine is vulnerable only after its centre scrolls into view', () => {
  const r = new Channel(undefined, 'shaft')
  const mine = r.bots.find((e) => e.kind === 'saw')
  r.shaft.rise = -mine.y - 7
  r.resolveShot(pulse(mine.x, mine.y + 8))
  assert.equal(mine.hp, 1)
  r.shaft.rise += 8
  r.resolveShot(pulse(mine.x, mine.y))
  assert.equal(mine.hp, 0)
  const rover = r.bots[0]
  r.shaft.rise = height - rover.y + 1
  r.resolveShot(pulse(rover.x, rover.y - 3))
  assert.equal(rover.hp, rover.max)
})

test('Anchor: holding fire on the lower deck cannot clear the next screen with any weapon', () => {
  for (const weapon of 'PMSFL') {
    const r = new Channel(undefined, 'anchor')
    const target = r.bots.find((e) => e.anchor === 1903)
    Object.assign(r.player, { x: 1568, support: 1, weapon, rapid: true })
    r.bots = [target]
    for (let i = 0; i < 180; i++) r.step(fire)
    assert.equal(target.x - r.camera, width + 5)
    assert.equal(target.hp, target.max, weapon)
    assert.equal(r.kills, 0)
    for (let i = 0; i < 16; i++) r.step({ ...fire, x: 1 })
    for (let i = 0; i < 120; i++) r.step(fire)
    assert.equal(target.hp, 0, weapon)
  }
})

test('Anchor: moving fire never damages offscreen targets and can still intercept visible ones', () => {
  class Audit extends Channel {
    hitFeedback(b, e) {
      for (const point of [b, e]) {
        assert.ok(point.x >= this.camera && point.x < this.camera + width)
        assert.ok(point.y >= 0 && point.y < height)
      }
      super.hitFeedback(b, e)
    }
  }
  const r = new Audit(undefined, 'anchor')
  const commands = new Map(anchorRoute)
  let held = ''
  for (let i = 0; i < 2300 && !r.result; i++) {
    held = commands.get(i) ?? held
    r.step({
      ...fire,
      x: Number(held.includes('d')) - Number(held.includes('a')),
      jump: held.includes('k'),
    })
  }
  assert.equal(r.result, 'won')
  assert.equal(r.player.lives, 3)
})
