import test from 'node:test'
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
import { distance } from '../src/arcade/switchyard/station/convoy.ts'
import { Rail, crossing } from '../src/arcade/switchyard/station/rail.ts'
import { trainRoute, interlockRoute } from './switchyard-station-route.mjs'

function station(practice = false) {
  const run = new Channel()
  const rail = (run.rail = new Rail(() => {}, practice))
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
  const { rail, advance } = station(true)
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
  for (let t = 0; t < 5400 && !run.result; t++) {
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
  assert.ok(run.tick >= 5000 && run.tick <= 5400)
})
test('crane locks require both plates and do not choose a branch', () => {
  const { rail, run, advance } = station()
  let held = ''
  for (const [frame, keys] of trainRoute(false)) {
    if (rail.section === 'locks' && rail.units[0].hp === 0 && held === 's') break
    advance(frame - run.tick, held)
    held = keys
  }
  assert.equal(rail.section, 'locks')
  assert.deepEqual(
    rail.units.filter((u) => u.kind === 'signal').map((u) => u.hp > 0),
    [false, true],
  )
  assert.equal(rail.shift, 0)
  while (rail.section === 'locks' && !run.result && run.tick < 2200) advance(1, held)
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
  assert.ok(rail.convoy.actors.some((a) => a.kind === 'drop' && a.z < 0))
  advance(65, '', false)
  assert.equal(run.player.weapon, 'P')
  assert.equal(
    rail.convoy.actors.some((a) => a.kind === 'drop'),
    false,
  )
  assert.equal(run.kills, 0)
})

test('a runner turns back, a guard and cannon stay active, and their lanes are reserved', () => {
  const { rail } = station()
  const convoy = rail.convoy
  const shots = []
  convoy.update('freight', 1, 0, shots)
  convoy.update('freight', 60, 0, shots)
  convoy.update('tunnel', 1, 0, shots)
  const runner = convoy.actors.find((a) => a.kind === 'runner')
  let returned = false
  for (let tick = 0; tick < 390; tick++) {
    const x = runner.x
    convoy.update('freight', undefined, 0, shots)
    if (x > 80 && runner.x < x) returned = true
    assert.ok(convoy.actors.every((a) => a.hp === a.max))
    assert.ok(Math.abs(runner.x) <= 156)
  }
  assert.ok(returned)
  assert.ok(shots.filter((o) => o.kind === 'bolt').length >= 6)
  assert.ok(shots.filter((o) => o.kind === 'shell').length >= 3)
  assert.equal(convoy.canAdvance('freight', 198), false)
  assert.equal(convoy.canAdvance('freight', 248), false)
  assert.equal(convoy.canAdvance('freight', 445), false)
})

for (const [section, next] of [
  ['freight', 'locks'],
  ['tunnel', 'exit'],
]) {
  test(section + ' waits for a surviving guard and incoming fire, then approaches the next gate', () => {
    const { rail, run, advance } = station()
    rail.section = section
    rail.units = []
    rail.age = distance[section] - 1
    rail.convoy.update(section, section === 'freight' ? 581 : 748, 0, [])
    const guard = rail.convoy.actors[0]
    rail.x = guard.x
    advance(300, 's', false)
    assert.equal(rail.shift, 0)
    assert.equal(guard.hp, guard.max)
    assert.equal(guard.age, 301)
    assert.equal(rail.age, distance[section])
    assert.ok(rail.travel > 0)
    // Keep one last shell in flight after the guard is killed.
    rail.incoming.push({ kind: 'shell', x: 0, z: 310, speed: 2, vx: 0, h: 14, radius: 17 })
    advance(125, 's')
    assert.equal(run.kills, 1)
    assert.equal(rail.convoy.actors.length, 0)
    assert.equal(rail.shift, 0)
    assert.equal(rail.incoming.length, 1)
    advance(30, 's')
    assert.equal(rail.shift, 1)
    const preview = rail.approach
    assert.equal(preview.section, next)
    const progress = rail.progress
    advance(crossing - 2, 'd')
    assert.equal(rail.section, section)
    assert.ok(rail.progress > progress)
    assert.equal(rail.incoming.length, 0)
    advance(1)
    assert.equal(rail.section, next)
    assert.equal(rail.units, preview.units)
    assert.equal(rail.shift, 0)
    assert.equal(run.player.lives, 3)
  })
}

test('a blocked wave waits for a kill without stopping the train or duplicating spawns', () => {
  const { rail, advance } = station()
  rail.section = 'freight'
  rail.units = []
  rail.age = 197
  rail.convoy.update('freight', 1, 0, [])
  const first = rail.convoy.actors[0]
  advance(230, 's', false)
  assert.equal(rail.age, 197)
  assert.equal(first.age, 231)
  assert.ok(rail.travel > 0)
  assert.deepEqual(rail.convoy.actors, [first])
  rail.convoy.hit({ x: first.x, z: first.z, damage: first.hp }, first.z - 4, rail.bursts)
  advance(2, 's', false)
  assert.equal(rail.age, 198)
  assert.equal(rail.convoy.actors.length, 1)
  assert.equal(rail.convoy.actors[0].age, 1)
  assert.notEqual(rail.convoy.actors[0], first)
})

test('a missed ram passes under the camera and cannot deal a second hit', () => {
  const { rail, run, advance } = station()
  rail.section = 'freight'
  rail.units = []
  rail.age = 131
  advance(126, '', false)
  const ram = rail.convoy.actors.find((a) => a.kind === 'ram')
  assert.ok(ram.z < 0)
  assert.equal(run.player.lives, 2)
  assert.equal(rail.convoy.hit({ x: ram.x, z: 10, damage: 10 }, 0, []), false)
  advance(52, '', false)
  assert.equal(rail.convoy.actors.includes(ram), false)
  assert.equal(run.player.lives, 2)
  assert.equal(run.kills, 0)
})

test('shooting the center cannot skip the locks, even with rapid laser', () => {
  const { rail, run, advance } = station(true)
  Object.assign(run.player, { weapon: 'L', rapid: true })
  advance(141, 's')
  advance(46, 'sk')
  advance(100, 's')
  assert.ok(rail.units.every((u) => u.hp === u.max))
  assert.equal(rail.interlock.open, false)
  assert.equal(run.player.lives, 3)
})

test('either gun can go first and only its matching shunter withdraws', () => {
  for (const side of [-1, 1]) {
    const { rail, advance } = station(true)
    rail.x = 114 * side
    advance(141, 's')
    advance(46, 'sk')
    advance(145, 's')
    assert.equal(rail.units.find((u) => u.x * side > 0).hp, 0)
    assert.equal(rail.interlock.open, false)
    assert.equal(rail.screens.length, 1)
    assert.equal(Math.sign(rail.screens[0].x), -side)
    assert.equal(rail.units[0].hp, rail.units[0].max)
  }
})

test('the press aims once, blocks jumping and allows a sidestep', () => {
  for (const keys of ['s', 'k', 'd']) {
    const { rail, run, advance } = station(true)
    rail.units[1].hp = rail.units[2].hp = 0
    rail.interlock.destroy(-114, 0)
    rail.interlock.destroy(114, 0)
    advance(59, 's', false)
    assert.equal(rail.interlock.open, false)
    advance(22, 's', false)
    assert.equal(rail.interlock.locking, true)
    assert.equal(rail.interlock.aim, 0)
    advance(48, keys === 'd' ? 'd' : 's', false)
    assert.equal(rail.incoming[0].kind, 'press')
    assert.equal(rail.incoming[0].x, 0)
    advance(66, 's', false)
    advance(25, keys, false)
    assert.equal(run.player.lives, keys === 'd' ? 3 : 2)
    assert.equal(rail.units[0].x, 96)
  }
})

test('practice clears with both guns down, a moving core and the complete departure', () => {
  const { rail, run, advance } = station(true)
  let held = ''
  const positions = new Set()
  for (const [t, keys] of interlockRoute()) {
    advance(t - run.tick, held)
    held = keys
    positions.add(Math.round(rail.units[0].x))
  }
  assert.ok(positions.has(-96) && positions.has(96))
  assert.equal(rail.shift, crossing)
  assert.equal(run.kills, 3)
  assert.equal(run.player.lives, 3)
  assert.equal(run.result, 'won')
})
