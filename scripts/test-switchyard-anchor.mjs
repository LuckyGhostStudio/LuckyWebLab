import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { floor, room, warning, tension } from '../src/arcade/switchyard/anchor/deck.ts'
import { anchorRoute, drumsRoute } from './switchyard-anchor-route.mjs'

const create = () => new Channel(undefined, 'anchor')
const idle = { x: 0, y: 0, jump: false, fire: false }
function step(r, n, input = {}) {
  for (let i = 0; i < n; i++) r.step({ ...idle, ...input })
}
for (const [name, route, frames] of [
  ['deck', anchorRoute, 2225],
  ['practice', drumsRoute, 460],
]) {
  test('Anchor: ' + name + ' clears with three lives', () => {
    const r = create(),
      commands = new Map(route),
      a = r.anchor
    if (route === drumsRoute) a.startPractice(r)
    let held = '',
      raised = 0
    const rides = new Set()
    for (let i = 0; i < frames; i++) {
      held = commands.get(i) ?? held
      r.step({
        ...idle,
        x: Number(held.includes('d')) - Number(held.includes('a')),
        jump: held.includes('k'),
        fire: true,
      })
      if (a.riding) rides.add(r.player.support)
      if (a.raised) raised++
    }
    assert.equal(r.tick, frames)
    assert.equal(r.result, 'won')
    assert.equal(r.player.lives, 3)
    assert.equal(r.progress, 1)
    assert.deepEqual(
      a.drums.map((e) => e.hp),
      [0, 0],
    )
    if (route === drumsRoute) assert.equal(r.player.weapon, 'P')
    else {
      assert.equal(rides.size, 2)
      assert.equal(a.barrier.hp, 0)
      assert.equal(r.player.weapon, 'S')
      assert.ok(raised > 0)
    }
  })
}
test('Anchor: each trolley waits for its rider, carries a stationary player and stops flush', () => {
  for (const [index, cart] of create().anchor.carts.entries()) {
    const r = create(),
      c = r.anchor.carts[index],
      p = r.player
    r.bots = []
    Object.assign(p, { x: cart.start - 32, support: index * 2 })
    step(r, 90)
    assert.equal(c.age, 0)
    step(r, 20, { x: 1 })
    const offset = p.x - c.platform.x
    step(r, 90)
    assert.ok(c.platform.x > c.start + 100)
    assert.ok(Math.abs(p.x - c.platform.x - offset) < 0.001)
    step(r, 120, { y: index })
    assert.equal(c.platform.x + c.platform.w, c.end)
    step(r, 50, { x: 1 })
    assert.equal(p.support, index * 2 + 1)
  }
})
test('Anchor: a fall returns to the near quay with the trolley reset, even during protection', () => {
  const r = create(),
    p = r.player,
    c = r.anchor.carts[0]
  r.bots = []
  for (const expected of [2, 2]) {
    c.age = 70
    c.platform.x = c.start + 110
    Object.assign(p, { x: c.start + 65, y: 254, vy: 4, support: -1 })
    step(r, 1)
    assert.equal(p.lives, expected)
    assert.equal(p.support, 0)
    assert.equal(c.platform.x, c.start)
    assert.equal(c.age, 0)
    step(r, 30)
  }
})
test('Anchor: intact underside of the gate catches a standing rider, clears a prone one', () => {
  for (const crouch of [false, true]) {
    const r = create(),
      c = r.anchor.carts[1]
    r.bots = []
    c.age = 90
    c.platform.x = r.anchor.barrier.x - 55
    Object.assign(r.player, { x: c.platform.x + 55, support: r.decks.indexOf(c.platform) })
    step(r, 15, { y: Number(crouch) })
    assert.equal(r.player.lives, crouch ? 3 : 2)
  }
})
test('Anchor: warning is harmless, tension matches the visible wire and slack is safe again', () => {
  for (const high of [true, false]) {
    for (const age of [warning - 1, warning, warning + tension - 1, warning + tension]) {
      const r = create(),
        a = r.anchor,
        c = a.chains.find((c) => c.high === high)
      r.bots = []
      r.player.x = c.x
      c.age = age - 1
      step(r, 1, { y: 1 })
      assert.equal(r.player.lives, !high && age >= warning && age < warning + tension ? 2 : 3)
    }
  }
})
test('Anchor: one diagonal pulse releases the pull without damaging the hub', () => {
  const r = create(),
    a = r.anchor
  a.startPractice(r)
  r.player.x = a.drums[0].x + 134
  step(r, 1, { x: -1, y: -1, fire: true })
  step(r, 100)
  assert.ok(a.released)
  assert.equal(a.drums[0].hp, 16)
  assert.equal(r.player.lives, 3)
  step(r, 11)
  assert.equal(a.released, false)
  assert.equal(a.side, 1)
})
test('Anchor: a closed drum is shielded, both must be destroyed, and a wreck cannot pull again', () => {
  for (const first of [0, 1]) {
    const r = create(),
      a = r.anchor
    a.startPractice(r)
    a.age = first * 112
    const drum = a.drums[first]
    assert.equal(a.hit(drum, drum), false)
    step(r, 16)
    assert.equal(a.hit(drum, drum), true)
    assert.equal(a.hit(a.drums[1 - first], a.drums[1 - first]), false)
    drum.hp = 0
    a.damaged(r, drum)
    r.player.x = room + (first ? 320 : 152)
    step(r, 600)
    assert.equal(r.player.lives, 3)
    assert.equal(a.side, 1 - first)
    assert.equal(r.finish, 0)
    assert.equal(r.result, null)
    assert.equal(r.camera, room)
    assert.equal(r.player.y, floor)
  }
})
test('Anchor: failing to dodge a live pull costs a life and keeps drum damage on respawn', () => {
  const r = create(),
    a = r.anchor
  a.startPractice(r)
  step(r, 1, { x: -1, fire: true })
  step(r, 30, { fire: true })
  step(r, 20) // Let the rounds already fired reach the drum.
  const remaining = a.drums[0].hp
  assert.ok(remaining < 16)
  step(r, 60)
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.respawn, 0)
  assert.equal(a.drums[0].hp, remaining)
  assert.equal(r.camera, room)
})
