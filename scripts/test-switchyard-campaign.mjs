import { test } from 'node:test'
import assert from 'node:assert/strict'
import { classic, relaxed } from '../src/arcade/switchyard/difficulty.ts'
import { offer, passage, totals } from '../src/arcade/switchyard/bridge/campaign.ts'
import { createStage } from './switchyard-campaign.mjs'

function enter(rules, previous) {
  const r = createStage('pilot')
  r.previous = previous?.previous ?? { ticks: 0, kills: 0, deaths: 0 }
  r.rules = previous?.rules ?? rules
  r.continuesUsed = previous?.continuesUsed ?? 0
  if (previous) {
    Object.assign(r.player, previous.gear)
    r.rescue.collected = previous.collected
    r.rescue.takenHere = previous.takenHere
  }
  return r
}

function lose(r) {
  r.result = 'lost'
  r.player.lives = 0
  return passage(r)
}

test('classic credits belong to the campaign, not each stage', () => {
  let r = enter(classic)
  Object.assign(r.player, { lives: 1, weapon: 'S', rapid: true })
  assert.equal(passage(r), undefined)
  r.result = 'lost'
  assert.equal(passage(r), undefined)
  r = enter(relaxed, lose(r))
  assert.equal(r.rules, classic)
  assert.equal(offer(r).remaining, 1)
  assert.deepEqual([r.player.lives, r.player.weapon, r.player.rapid], [3, 'P', false])
  Object.assign(r.player, { lives: 2, weapon: 'L', rapid: true })
  for (let i = 1; i < 8; i++) {
    r.result = 'won'
    const next = passage(r)
    assert.deepEqual(next.gear, { lives: 2, weapon: 'L', rapid: true })
    r = enter(relaxed, next)
    assert.equal(offer(r).remaining, 1)
  }
  r = enter(relaxed, lose(r))
  assert.equal(r.player.lives, 3)
  assert.equal(offer(r).remaining, 0)
  assert.equal(lose(r), undefined)
})

function collect(r) {
  r.player.x = 1760
  r.player.lives = 2
  r.camera = 1610
  return r.rescue.step(r)
}

test('relaxed continues keep the stage pickup and the four-heart campaign limit', () => {
  let r = enter(relaxed)
  for (let i = 0; i < 8; i++) {
    assert.equal(collect(r), i < 4)
    Object.assign(r.player, { weapon: 'S', rapid: true })
    const next = lose(r)
    assert.deepEqual(next.gear, { lives: 4, weapon: 'P', rapid: false })
    assert.equal(next.collected, Math.min(i + 1, 4))
    r = enter(classic, next)
    assert.equal(r.rules, relaxed)
    assert.equal(offer(r).remaining, Infinity)
    assert.equal(collect(r), false)
    assert.equal(r.rescue.box, undefined)
    r.result = 'won'
    r = enter(classic, passage(r))
    assert.equal(r.rescue.takenHere, false)
  }
})

test('a missed relaxed crate costs nothing and can be offered after a continue', () => {
  const r = enter(relaxed)
  r.player.lives = 1
  r.player.x = 1700
  assert.equal(r.rescue.step(r), false)
  assert.ok(r.rescue.box)
  assert.ok(collect(enter(classic, lose(r))))
})

test('totals count each attempt once, including a death followed by a heart', () => {
  let r = enter(relaxed)
  r.player.lives = 3
  r.loseLife(45)
  r.player.respawn = 0
  assert.ok(collect(r))
  assert.equal(r.player.lives, 3)
  r.tick = 120
  r.kills = 4
  r.result = 'won'
  const next = passage(r)
  assert.deepEqual(passage(r), next)
  r = enter(relaxed, next)
  for (let i = 0; i < 3; i++) r.loseLife(45)
  r.tick = 240
  r.kills = 10
  r = enter(relaxed, lose(r))
  r.tick = 59
  r.kills = 3
  const score = { ticks: 419, kills: 17, deaths: 4, continuesUsed: 1 }
  assert.deepEqual(totals(r), score)
  assert.deepEqual(totals(r), score)
  assert.deepEqual(totals(enter(relaxed)), { ticks: 0, kills: 0, deaths: 0, continuesUsed: 0 })
})
