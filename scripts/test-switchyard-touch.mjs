import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/arcade/switchyard/world.ts'
import { padOffset, stickAxes } from '../src/arcade/switchyard/controls.ts'
import { createStage } from './switchyard-campaign.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false, touch: true }
test('Touch stick: horizontal thumb drift, diagonal intent and neutral', () => {
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const x = sx * 0.32
      assert.deepEqual(stickAxes(x, sy * 0.18, true), { x: sx, y: 0 })
      assert.deepEqual(stickAxes(x, sy * 0.18, true, { x: sx, y: sy }), { x: sx, y: sy })
      assert.deepEqual(stickAxes(x, sy * 0.15, true, { x: sx, y: sy }), { x: sx, y: 0 })
      assert.deepEqual(stickAxes(x, sy * 0.18, false), { x: sx, y: sy })
      assert.deepEqual(stickAxes(x, sy * 0.32, true), { x: sx, y: sy })
      assert.deepEqual(stickAxes(sx * 0.02, sy * 0.3, true), { x: 0, y: sy })
      assert.deepEqual(stickAxes(0.04, 0.04, true), { x: 0, y: 0 })
    }
  }
})

test('Touch stick: the old one-pixel crouch boundary no longer starts a run', () => {
  const r = createStage('stage')
  const origin = r.player.x
  for (const sign of [-1, 1]) {
    let axes = { x: sign, y: 0 }
    for (const dx of [12, 13, 19, 23, 24, 22, 13]) {
      axes = stickAxes(sign * dx / 117, 30 / 117, true, axes)
      r.step({ ...idle, ...axes })
      assert.equal(r.player.crouch, true)
      assert.equal(r.player.x, origin)
    }
    axes = stickAxes(sign * 30 / 117, 30 / 117, true, axes)
    assert.deepEqual(axes, { x: sign, y: 1 })
    r.step({ ...idle, ...axes })
    assert.equal(r.player.crouch, false)
    assert.equal(r.player.x, origin + sign * 2.48)
    r.player.x = origin
  }
})

test('Touch stick: enter at 35 degrees, hold through 40 and release before diagonal', () => {
  const down = { x: 0, y: 1 }
  const sample = (angle, last) => stickAxes(Math.tan(angle * Math.PI / 180) * 0.3, 0.3, true, last)
  for (const sign of [-1, 1]) {
    const diag = { x: sign, y: 1 }
    assert.deepEqual(sample(sign * 34, diag), down)
    assert.deepEqual(sample(sign * 36, diag), diag)
    assert.deepEqual(sample(sign * 40, down), down)
    assert.deepEqual(sample(sign * 41, down), diag)
    assert.deepEqual(sample(sign * 45, down), diag)
  }
})

test('Touch stick: small moves engage early, returning to centre always stops', () => {
  const right = { x: 1, y: 0 }
  const rest = { x: 0, y: 0 }
  assert.deepEqual(stickAxes(0.07, 0, false), rest)
  assert.deepEqual(stickAxes(0.07, 0, true), right)
  assert.deepEqual(stickAxes(0.045, 0, true, right), right)
  assert.deepEqual(stickAxes(0.045, 0, true), rest)
  assert.deepEqual(stickAxes(0.03, 0, true, right), rest)
  assert.deepEqual(stickAxes(0, 0, true, right), rest)
  assert.deepEqual(stickAxes(-0.08, 0, true, right), { x: -1, y: 0 })
})

test('Touch stick: base follows outer presses within screen and layout limits', () => {
  assert.deepEqual(padOffset(0.34, 0, 0.2), { x: 0, y: 0 })
  assert.deepEqual(padOffset(0.6, 0, 0.2), { x: 0.13, y: 0 })
  assert.deepEqual(padOffset(0.6, 0, 0.02), { x: 0.02, y: 0 })
  assert.deepEqual(padOffset(0.6, 0, -0.02), { x: 0, y: 0 })
  const { x, y } = padOffset(-0.45, 0.45, 0.2)
  assert.equal(x, -y)
  assert.ok(Math.hypot(x, y) <= 0.130001)
})

test('Touch stick: horizontal jump clears a platform, deliberate down still drops', () => {
  for (const [offset, drop] of [[0.18, false], [0.32, true]]) {
    const r = new Run()
    Object.assign(r.player, { x: 200, y: r.decks[1].y, support: 1 })
    r.step({ ...idle, ...stickAxes(0.32, offset, true), jump: true })
    assert.equal(r.player.vy > 0, drop)
  }
})

test('Jump after running off an edge: touch gets nine ticks, keyboard keeps four', () => {
  for (const [touch, last] of [[true, 9], [false, 4]]) {
    for (const delay of [last, last + 1]) {
      const r = new Run()
      const platform = r.decks[1]
      Object.assign(r.player, { x: platform.x + platform.w + 3, y: platform.y, support: 1 })
      r.step({ ...idle, x: 1, touch })
      assert.equal(r.player.support, -1)
      for (let t = 1; t <= delay; t++) r.step({ ...idle, touch, jump: t === delay })
      assert.equal(r.player.vy < 0, delay === last)
      if (delay === last) {
        const vy = r.player.vy
        r.step({ ...idle, touch, jump: true })
        assert.ok(r.player.vy > vy)
      }
    }
  }
})

test('Jump just before landing: touch gets nine ticks, keyboard keeps five', () => {
  for (const [touch, last] of [[true, 9], [false, 5]]) {
    for (const delay of [last, last + 1]) {
      const r = new Run()
      Object.assign(r.player, { y: r.decks[0].y - 7 * delay, vy: 7, support: -1, grace: 0 })
      for (let t = 0; t < delay; t++) r.step({ ...idle, touch, jump: t === 0 })
      assert.equal(r.player.support, 0)
      r.step({ ...idle, touch })
      assert.equal(r.player.vy < 0, delay === last)
      assert.equal(r.player.buffer, 0)
    }
  }
})

for (const [route, field] of [['station', 'rail'], ['boiler', 'mill']]) {
  test(route + ': touch can queue one jump in the last nine ticks, cleared on death', () => {
    for (const [touch, left, expected] of [[true, 9, true], [true, 10, false], [false, 1, false]]) {
      const r = createStage(route)
      const pose = r[field]
      pose.jump = left
      for (let i = 0; i <= left; i++) r.step({ ...idle, jump: i === 0, touch })
      assert.equal(pose.jump, expected ? 45 : 0)
      assert.equal(r.player.buffer, 0)
    }
    const r = createStage(route)
    r[field].jump = 4
    r.step({ ...idle, jump: true })
    assert.ok(r.player.buffer > 0)
    r.player.respawn = 1
    r[field].jump = 0
    r.step(idle)
    r.step(idle)
    assert.equal(r[field].jump, 0)
  })
}
