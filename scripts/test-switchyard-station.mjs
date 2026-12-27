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

test('supply run collects all five drops, keeps rapid fire through swaps and advances continuously', () => {
  const { run, rail } = station()
  const route = new Map(trainRoute(true, true))
  const items = []
  let keys = '',
    progress = 0
  for (let t = 0; t < 4800 && !run.result; t++) {
    keys = route.get(t) ?? keys
    run.step({
      x: Number(keys.includes('d')) - Number(keys.includes('a')),
      y: Number(keys.includes('s')),
      fire: true,
      jump: keys.includes('k'),
    })
    if (rail.convoy.pickup?.age === 0) items.push(rail.convoy.pickup.code)
    assert.ok(rail.progress >= progress)
    progress = rail.progress
  }
  assert.deepEqual(items, ['M', 'R', 'S', 'F', 'L'])
  assert.equal(run.player.weapon, 'L')
  assert.equal(run.player.rapid, true)
  assert.equal(run.player.lives, 3)
  assert.equal(run.result, 'won')
  assert.ok(run.tick >= 3600 && run.tick <= 4800)
})
test('crane locks require both plates and do not choose a branch', () => {
  const { rail, run, advance } = station()
  let held = ''
  for (const [frame, keys] of trainRoute(false)) {
    if (frame > 1578) break
    advance(frame - run.tick, held)
    held = keys
  }
  assert.equal(rail.section, 'locks')
  assert.deepEqual(
    rail.units.filter((u) => u.kind === 'signal').map((u) => u.hp > 0),
    [false, true],
  )
  assert.equal(rail.shift, 0)
  advance(224, held)
  assert.equal(rail.section, 'fork')
  assert.equal(rail.branch, 0)
})
test('closed guard cover deflects a shot, exposing the shooter on the next interval', () => {
  const { rail } = station()
  const group = rail.convoy
  group.update('freight', 60, 0, [])
  const guard = group.actors[0]
  const hit = () => group.hit({ x: guard.x, z: guard.z + 2, damage: 2 }, guard.z - 10, [])
  assert.equal(hit(), true)
  assert.equal(guard.hp, guard.max)
  for (let t = 61; t <= 84; t++) group.update('freight', t, 0, [])
  assert.equal(hit(), true)
  assert.equal(guard.hp, guard.max - 2)
})
test('a charging ram tracks only at first and can be shot or sidestepped', () => {
  for (const action of ['shoot', 'dodge', 'stay']) {
    const { run, rail, advance } = station()
    rail.section = 'freight'
    rail.age = 131
    rail.units = []
    advance(62, '', action === 'shoot')
    advance(64, action === 'dodge' ? 'd' : '', false)
    assert.equal(run.player.lives, action === 'stay' ? 2 : 3)
    if (action === 'shoot') assert.equal(run.kills, 1)
  }
})
test('crouching evades rifle rounds, but low shells require a jump or a lane change', () => {
  for (const action of ['s', 'k', 'd']) {
    const { run, rail, advance } = station()
    rail.section = 'tunnel'
    rail.units = []
    advance(117, 's', false)
    assert.equal(
      rail.incoming.some((o) => o.kind === 'shell'),
      true,
    )
    advance(30, action, false)
    assert.equal(run.player.lives, action === 's' ? 2 : 3)
  }
})
test('missed supply is gone at the next gate and carries no kill credit', () => {
  const { run, rail, advance } = station()
  rail.section = 'freight'
  rail.units = []
  rail.age = 17
  rail.x = 100
  advance(45, '', true)
  assert.ok(rail.convoy.actors.some((a) => a.kind === 'drop'))
  advance(90, 'a', false)
  assert.equal(run.player.weapon, 'P')
  assert.equal(
    rail.convoy.actors.some((a) => a.kind === 'drop'),
    false,
  )
  assert.equal(run.kills, 0)
})
