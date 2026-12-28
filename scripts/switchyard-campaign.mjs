// Build a keyboard recording against the game logic. The browser replays only
// key events and clicks the real next button, without access to this state.
import assert from 'node:assert/strict'
import { Channel } from '../src/arcade/switchyard/bridge/channel.ts'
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
  ...section(0, 404, 0),
  ...section(404, 1345, -76),
  ...[
    [1269, 'a'],
    [1296, 's'],
    [1383, 'd'],
    [1410, 's'],
    [1448, 'a'],
    [1475, 's'],
    [1526, 'd'],
    [1580, 's'],
    [1626, 'a'],
    [1653, 's'],
    [1727, 'a'],
    [1753, 's'],
    [1826, 'd'],
    [1852, 's'],
    [1889, 'a'],
    [1915, 's'],
    [1974, 'd'],
    [2026, 's'],
    [2075, 'a'],
    [2077, 's'],
    [2217, 'sk'],
    [2218, 's'],
    [2307, 'd'],
    [2331, 's'],
  ],
  ...section(2627, 3943, -161),
  ...[
    [3782, 'a'],
    [3812, 's'],
    [3924, 'sk'],
    [3925, 's'],
    [4050, 'd'],
    [4110, 's'],
    [4134, 'sk'],
    [4135, 's'],
    [4344, 'sk'],
    [4345, 's'],
    [4393, 'a'],
    [4423, 's'],
    [4521, 'd'],
    [4546, 's'],
    [4708, 'sk'],
    [4709, 's'],
    [4821, 'a'],
    [4871, 's'],
  ],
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
export function campaign(alternate = false) {
  let kit = { weapon: 'P', rapid: false, lives: 3 }
  return stages(alternate).map(([route, name, keys], index) => {
    const r = createStage(route)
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
          ? shore(r, lastJump, alternate ? bridgeRoute : waterRoute)
          : (commands.get(frame) ?? held)
      if (k !== held) edges.push([r.tick, k])
      if (k.includes('k')) lastJump = r.tick
      held = k
      r.step(controls(k))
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
    assert.equal(kit.lives, alternate ? [3, 2, 2, 2, 2, 2, 1, 1][index] : 3, name)
    edges.push([r.tick, ''])
    return { route, name, before, after: kit, edges, boss, frames: r.tick, kills: r.kills }
  })
}
if (import.meta.main) {
  const runs = campaign(process.argv.includes('--alternate'))
  for (const { name, before, after, boss, frames, kills } of runs)
    console.log(name, before, after, boss, frames, kills)
  console.log(
    'Total frames',
    runs.reduce((n, r) => n + r.frames, 0),
  )
}
