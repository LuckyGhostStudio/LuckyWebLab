import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { Rail } from '../src/arcade/switchyard/station/rail.ts'
import { trainRoute } from './switchyard-station-route.mjs'

function station() {
  const run = new Channel()
  const rail = (run.rail = new Rail(() => {}))
  function advance(n, keys = '', fire = true) {
    for (let i = 0; i < n; i++)
      run.step({
        x: Number(keys.includes('d')) - Number(keys.includes('a')),
        y: Number(keys.includes('s')),
        jump: i === 0 && keys.includes('k'),
        fire,
      })
  }
  return { run, rail, advance }
}

for (const siding of [false, true]) {
  test('station with pulse rifle, no damage via ' + (siding ? 'siding' : 'shortcut'), () => {
    const { run, rail, advance } = station()
    let held = ''
    const sections = new Set()
    for (const [frame, keys] of trainRoute(siding)) {
      advance(frame - run.tick, held)
      held = keys
      sections.add(rail.section)
      if (rail.section === 'light') {
        assert.equal(rail.dark, siding)
        assert.equal(
          rail.units.some((u) => u.kind === 'lamp'),
          !siding,
        )
      }
    }
    assert.equal(sections.has('siding'), siding)
    assert.equal(rail.branch, siding ? 1 : -1)
    assert.equal(run.player.lives, 3)
    assert.equal(run.result, 'won')
    assert.equal(rail.progress, 1)
    const end = run.tick
    advance(30)
    assert.equal(run.tick, end)
  })
}
test('a crate protects the signal and hits a stationary shooter even during a jump', () => {
  const { rail, run, advance } = station()
  advance(100)
  assert.equal(rail.units[0].hp, rail.units[0].max)
  advance(20)
  advance(27, 'k')
  assert.equal(run.player.lives, 2)
  advance(1500)
  assert.notEqual(run.result, 'won')
})
test('a hit resets equipment, invulnerability expires and no input leads to defeat', () => {
  const { run, advance } = station()
  Object.assign(run.player, { rapid: true, weapon: 'L' })
  advance(200, '', false)
  assert.equal(run.player.weapon, 'P')
  assert.equal(run.player.rapid, false)
  assert.ok(run.player.invincible > 0)
  advance(640, '', false)
  assert.equal(run.result, 'lost')
  assert.equal(run.player.lives, 0)
})
test('all carried weapons including rapid rounds can break the side gun', () => {
  for (const weapon of ['M', 'P', 'S', 'L', 'F']) {
    for (const rapid of [true, false]) {
      const { rail, run, advance } = station()
      Object.assign(run.player, { weapon, rapid })
      advance(27, 'd')
      advance(100)
      assert.equal(rail.units[1].hp, 0, weapon)
      assert.equal(run.kills, 1)
    }
  }
})
test('both shunters can block a central pulse and leave genuine firing windows', () => {
  const { rail, advance } = station()
  rail.section = 'exit'
  const blocked = new Set()
  for (let i = 0; i < 194; i++) {
    const mask = rail.screens.map((s) => Math.abs(s.x) < s.width)
    blocked.add(mask.join())
    advance(1, 's', false)
  }
  assert.ok(blocked.has('false,false'))
  assert.ok(blocked.has('true,false'))
  assert.ok(blocked.has('false,true'))
})
