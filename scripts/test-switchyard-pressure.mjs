import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { room } from '../src/arcade/switchyard/bridge/stage.ts'
import { fight } from './switchyard-routes.mjs'

const kits = Array.from('PMSFL').flatMap((weapon) => [false, true].map((rapid) => ({ weapon, rapid })))
function practice(kit) {
  const r = new Channel(undefined, 'stage')
  Object.assign(r.player, kit, { x: room + 150, support: 1, lives: 1 })
  r.camera = room
  r.bots.length = 0
  r.winch.resetCycle()
  return r
}

// Fire from the same spot through the opening sweep. Once marked, either
// rush the striped line to fire diagonally, or back away and then return.
function dismantle(kit, retreat) {
  const r = practice(kit),
    w = r.winch
  while (!r.result && r.tick < 700) {
    const { phase, age } = w
    const input = {
      x: phase === 'ready' ? 0 : 1,
      y: w.cable ? 0 : -1,
      jump: phase === 'roll' && age === 8,
      fire: true,
    }
    if (phase === 'wire' || phase === 'tension') {
      input.x = 0
      input.y = 1
    }
    if (retreat && phase === 'mark') {
      input.x = age >= 16 ? -1 : 0
      input.y = 0
    }
    if (retreat && (phase === 'flight' || phase === 'blast')) {
      input.x = 0
      input.y = 0
    }
    r.step(input)
    if (!r.player.lives) return false
    if (!w.mortar && !w.cable && w.phase !== 'flight' && w.phase !== 'blast') return true
  }
  assert.fail('dismantling timed out')
}
test('all ten kits can return to the line after evading, only four win the immediate damage race', () => {
  for (const kit of kits) assert.ok(dismantle(kit, true), JSON.stringify(kit))
  assert.equal(kits.filter((kit) => dismantle(kit, false)).length, 4)
})

test('the opening sweep usually fires, and all three attacks can be dodged across jump timings', () => {
  let sweeps = 0
  for (const kit of kits)
    for (let offset = 0; offset < 54; offset += 3) {
      const r = practice(kit),
        seen = new Set()
      let last = offset - 54
      while (!r.result && r.tick < 2000 && r.winch.hp) {
        const input = fight(r, last)
        if (input.jump) last = r.tick
        r.step(input)
        seen.add(r.winch.phase)
      }
      if (seen.has('wire')) sweeps++
      assert.ok(seen.has('flight') && seen.has('roll'))
      assert.equal(r.winch.hp, 0, JSON.stringify({ kit, offset }))
      assert.equal(r.player.lives, 1)
    }
  assert.equal(sweeps, 172)
})
