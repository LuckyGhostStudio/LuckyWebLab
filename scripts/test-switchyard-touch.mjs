import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/arcade/switchyard/world.ts'
import { stickAxes } from '../src/arcade/switchyard/controls.ts'
import { createStage } from './switchyard-campaign.mjs'

const idle = { x: 0, y: 0, jump: false, fire: false, touch: true }
test('Touch stick: horizontal thumb drift, diagonal intent and neutral', () => {
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const x = sx * 0.32
      assert.deepEqual(stickAxes(x, sy * 0.18, true, 0), { x: sx, y: 0 })
      assert.deepEqual(stickAxes(x, sy * 0.18, true, sy), { x: sx, y: sy })
      assert.deepEqual(stickAxes(x, sy * 0.15, true, sy), { x: sx, y: 0 })
      assert.deepEqual(stickAxes(x, sy * 0.18, false, 0), { x: sx, y: sy })
      assert.deepEqual(stickAxes(x, sy * 0.32, true, 0), { x: sx, y: sy })
      assert.deepEqual(stickAxes(sx * 0.02, sy * 0.3, true, 0), { x: 0, y: sy })
      assert.deepEqual(stickAxes(0.04, 0.04, true, sy), { x: 0, y: 0 })
    }
  }
})

test('Touch stick: horizontal jump clears a platform, deliberate down still drops', () => {
  for (const [offset, drop] of [[0.18, false], [0.32, true]]) {
    const r = new Run()
    Object.assign(r.player, { x: 200, y: r.decks[1].y, support: 1 })
    r.step({ ...idle, ...stickAxes(0.32, offset, true, 0), jump: true })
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
