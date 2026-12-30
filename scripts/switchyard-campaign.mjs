// Build a keyboard recording against the game logic. The browser replays only
// key events and clicks the real next button, without access to this state.
import assert from 'node:assert/strict'
import { Channel, startingLives } from '../src/arcade/switchyard/bridge/channel.ts'
import { relaxed } from '../src/arcade/switchyard/difficulty.ts'
import { Rail } from '../src/arcade/switchyard/station/rail.ts'
import { Mill } from '../src/arcade/switchyard/boiler/mill.ts'
import { waterRoute, bridgeRoute, fight } from './switchyard-routes.mjs'
import { trainRoute } from './switchyard-station-route.mjs'
import { shaftRoute } from './switchyard-shaft-route.mjs'
import { boilerRoute } from './switchyard-boiler-route.mjs'
import { cabinRoute, viaductRoute } from './switchyard-viaduct-route.mjs'
import { canalRoute, roofRoute } from './switchyard-street-route.mjs'
import { anchorRoute } from './switchyard-anchor-route.mjs'
import { pilotRoute } from './switchyard-pilot-route.mjs'

// Enter with spread and rapid rounds. A hit at the lamp resets both upgrades.
// Use the existing freight and tunnel inputs relative to each crossing.
const station = trainRoute(false)
const section = (start, end, offset) =>
  station.filter(([t]) => t >= start && t < end).map(([t, k]) => [t + offset, k])
const spreadStation = [
  ...section(0, 374, 0),
  ...section(374, 1285, -76),
  [1209, 'a'],
  [1236, 's'],
  [1323, 'd'],
  [1350, 's'],
  [1388, 'a'],
  [1415, 's'],
  [1466, 'd'],
  [1520, 's'],
  [1566, 'a'],
  [1593, 's'],
  [1637, 'a'],
  [1663, 's'],
  [1736, 'd'],
  [1762, 's'],
  [1799, 'a'],
  [1825, 's'],
  [1884, 'd'],
  [1936, 's'],
  [1955, 'a'],
  [1957, 's'],
  [2097, 'sk'],
  [2098, 's'],
  [2187, 'd'],
  [2211, 's'],
  ...section(2477, 3587, -161),
  [3426, 'a'],
  [3456, 's'],
  [3568, 'sk'],
  [3569, 's'],
  [3694, 'd'],
  [3754, 's'],
  [3778, 'sk'],
  [3779, 's'],
  [3988, 'sk'],
  [3989, 's'],
  [4037, 'a'],
  [4067, 's'],
  [4165, 'd'],
  [4190, 's'],
  [4352, 'sk'],
  [4353, 's'],
  [4465, 'a'],
  [4515, 's'],
]

// Let the first cable hit, then clear both drums with the pulse gun.
const recovery = [
  ...anchorRoute.filter(([t]) => t < 1781),
  [1826, 'a'],
  [1827, ''],
  [1839, 'd'],
  [1840, ''],
  [1969, 'k'],
  [1970, ''],
  [2081, 'd'],
  [2082, ''],
]
export function stages(alternate) {
  return [
    ['stage', '拆船滩', []],
    ['station', '盐雾车站', alternate ? spreadStation : station],
    ['shaft', '排水井', shaftRoute(alternate)],
    ['boiler', '锅炉腹地', boilerRoute],
    ['viaduct', '悬轨桥', alternate ? cabinRoute.map(([t, k]) => [t >= 3816 ? t + 17 : t, k]) : viaductRoute],
    ['street', '沉箱街', alternate ? canalRoute : roofRoute],
    // With rapid rounds the last approach and the last sweep need different timing.
    [
      'anchor',
      '走锚甲板',
      alternate ? recovery : anchorRoute.map(([t, k]) => [t === 1603 || t === 1604 ? t - 10 : t, k]),
    ],
    ['pilot', '领航室', alternate ? pilotRoute : pilotRoute.map(([t, k]) => [t === 2755 ? 2769 : t, k])],
  ]
}
function shore(r, lastJump, path) {
  if (r.winch.engaged) {
    if (r.winch.phase === 'depart') return ''
    const { x, y, jump } = fight(r, lastJump)
    return (x === 1 ? 'd' : x === -1 ? 'a' : '') + (y ? 's' : '') + (jump ? 'k' : '')
  }
  const t = r.tick + 1
  const down = path.ducks.some(([a, b]) => a <= t && t < b)
  const [a, b] = path.dive ?? [0, 0]
  return (down ? 's' : a <= t && t < b ? 'ds' : 'd') + (path.jumps.includes(t) ? 'k' : '')
}
export function createStage(route, practice = false) {
  const r = new Channel(undefined, route === 'station' || route === 'boiler' ? false : route)
  if (route === 'station') r.rail = new Rail(() => {}, practice)
  if (route === 'boiler') r.mill = new Mill(() => {}, practice)
  return r
}
export function controls(k) {
  return {
    x: Number(k.includes('d')) - Number(k.includes('a')),
    y: Number(k.includes('s')) - Number(k.includes('w')),
    jump: k.includes('k'),
    fire: true,
  }
}
const equipment = (p) => ({ weapon: p.weapon, rapid: p.rapid, lives: p.lives })
export function campaign(alternate = false, easy = false, recoverAt = -1) {
  let collected = 0
  let kit = { weapon: 'P', rapid: false, lives: startingLives }
  const trip = stages(alternate)
  if (easy) {
    // Retaining spread after the lamp changes the tunnel and press timings.
    trip[1][2] = [
      ...spreadStation.filter(([t]) => t < 2316),
      ...section(2477, 3453, -155).filter(([t]) => ![2455, 2456, 2628, 2629].includes(t)),
      [2600, 'sk'], [2601, 's'], [3194, 'sk'], [3195, 's'],
      [3297, 'a'], [3354, 's'], [3440, 'sk'], [3441, 's'],
      [3630, 'd'], [3650, 'dk'], [3651, 'd'], [3690, 's'],
      [3860, 'sk'], [3861, 's'], [3920, 'a'], [3950, 's'],
      [4048, 'd'], [4073, 's'], [4236, 'sk'], [4237, 's'],
      [4348, 'a'], [4398, 's'], [4536, 'sk'], [4537, 's'],
    ]
    trip[2][2] = shaftRoute(true)
    // Jump before the slower diagonal shots and duck the high sweep.
    trip[3][2] = boilerRoute.map(([t, k]) => [t === 1983 || t === 1984 ? t - 6 : t, k])
    trip[7][2] = [
      ...pilotRoute.filter(([t]) => t < 2090).map(([t, k]) => [t === 1031 || t === 1032 ? t + 1 : t, k]),
      [2094, 's'], [2130, ''], [2304, 'k'], [2305, ''],
    ]
  }
  return trip.map(([route, name, keys], index) => {
    const r = createStage(route)
    if (easy) r.rules = relaxed
    // Keep the original no-drop recording repeatable. Optionally replay
    // an eligible roll on a specific stage to check both kinds of handoff.
    r.rescue.roll = () => index === recoverAt ? 0.1 : 0.99
    r.rescue.collected = collected
    let drop = 0, pickup = 0
    const before = kit
    Object.assign(r.player, before)
    const commands = new Map(keys),
      edges = []
    let held = '',
      lastJump = -100,
      boss = 0
    while (!r.result && r.tick < 6000) {
      const room = r.mill?.room
      // Start each belt's input sequence at its own opening. The old timestamps
      // were recorded with the pulse gun and a different gate break time.
      const frame = room ? [0, 231, 595, 1180, 1605][room.index] + room.age : r.tick
      const k =
        route === 'stage'
          ? shore(r, lastJump, alternate || easy ? bridgeRoute : waterRoute)
          : (commands.get(frame) ?? held)
      if (k !== held) edges.push([r.tick, k])
      if (k.includes('k')) lastJump = r.tick
      held = k
      r.step({ ...controls(k), touch: easy })
      if (!drop && r.rescue.box) drop = r.tick
      if (!pickup && r.rescue.flash) pickup = r.tick
      if (
        !boss &&
        (r.winch?.engaged ||
          r.rail?.section === 'exit' ||
          r.shaft?.running ||
          r.mill?.room.boss ||
          r.fleet?.encounter ||
          (r.street && r.camera + 480 > r.street.valve.x) ||
          r.anchor?.engaged ||
          r.pilot?.engaged)
      )
        boss = r.tick
    }
    assert.equal(r.result, 'won', name)
    kit = equipment(r.player)
    const losses = easy ? Number(index > 0) : alternate ? [0, 1, 1, 1, 1, 1, 2, 2][index] : 0
    collected = r.rescue.collected
    if (easy && recoverAt >= 0) assert.equal(collected, Number(index >= recoverAt), name)
    assert.equal(kit.lives, startingLives - losses + collected, name)
    if (easy && index === 1) assert.deepEqual(kit, { weapon: 'S', rapid: false, lives: 7 + collected })
    edges.push([r.tick, ''])
    return { route, name, before, after: kit, edges, boss, drop, pickup, frames: r.tick, kills: r.kills }
  })
}
if (import.meta.main) {
  const runs = campaign(process.argv.includes('--alternate'), process.argv.includes('--easy'))
  for (const { name, before, after, boss, frames, kills } of runs)
    console.log(name, before, after, boss, frames, kills)
  console.log(
    'Total frames',
    runs.reduce((n, r) => n + r.frames, 0),
  )
}
