import { figure, revival } from '../trial/revival.ts'
import { rescueArt } from './rescue-art.ts'
import { paintPilot } from '../pilot/paint.ts'
import { paintAnchor } from '../anchor/paint.ts'
import { paintBoiler } from '../boiler/paint.ts'
import { paintShaft } from '../shaft/paint.ts'
import { paintStreet } from '../street/paint.ts'
import { type Channel, edge, gap, span, pier, jetty, foot, water, warning } from './channel.ts'
import { Ink, bone, ink, hot, cold, sheet, cos, sin, random } from '../trial/ink.ts'
import { girder, hook, horizon } from '../trial/harbor.ts'
import { operator, ordnance, machine } from '../trial/actors.ts'
import { clamp, width, height } from '../world.ts'
import { gunpost, patrolArt, hatchArt, defenseArt } from './enemies.ts'
import { railHeight } from './yard.ts'
import { room } from './stage.ts'
import { freightArt, freightScenery, winchArt } from './stage-art.ts'
import { impactArt } from './feedback.ts'
import { tint } from './arsenal.ts'
import { cargo, capsule, roundArt, enemyRound, pickupArt } from './armory-art.ts'
import { shipyard, foundations } from './shipyard.ts'
import { stationPainter } from '../station/paint.ts'
import { paintViaduct } from '../viaduct/paint.ts'
import { ride } from './ride.ts'
import { shipyardDepth } from './depth.ts'
import port from '../trial/assets/A1.webp'

const ammunition = {
  spread: (b: Ink, x: number, y: number, t: number) => capsule(b, x, y, 'S', t),
  round: roundArt,
  hostile: enemyRound,
}

const image = new Image()
image.src = port
const loading = document.getElementById('loading')!
await image.decode().catch((err) => {
  loading.textContent = '港口装载失败，请刷新重试'
  throw err
})
const paintStation = await stationPainter()
const dark = '#0a1526',
  iron = '#535365',
  rust = '#984831',
  foam = '#b8fff5'

function yardScenery(b: Ink, r: Channel) {
  // Cargo rails and loading numbers establish the change of scene past the old gate.
  for (const [i, e] of r.bots.filter((e) => e.kind === 'guard').entries()) {
    const x = e.anchor
    b.at(x, 0)
    b.c.globalAlpha = 0.87
    for (const side of [-1, 1]) {
      b.block(side * 119, 0, 8, pier, '#222339')
      b.block(side * 119 + 1, 0, 2, pier, '#905249')
      b.bar(side * 119, 73, side * 67, 24, 6, ink)
      b.bar(side * 119, 71, side * 69, 23, 2, rust)
      for (let j = 0; j < 7; j++) b.block(side * 119 - 1, 21 + j * 20, 10, 3, iron)
    }
    b.block(-119, 20, 246, 12, ink)
    for (let k = 0; k < 15; k++) {
      b.block(-116 + k * 16, 22, 14, 7, '#683e47')
      b.bar(-116 + k * 16, 28, -105 + k * 16, 23, 1, iron)
    }
    b.block(-40, 24, 80, 12, dark)
    b.block(-14, 35, 28, 8, iron)
    const cradle = pier - railHeight
    for (const d of [-1, 1]) b.block(d * 10, 40, 1, cradle - 40, dark)
    b.block(-18, cradle, 36, 5, ink)
    b.block(-16, cradle, 32, 1, hot)
    b.block(-111, 38, 37, 22, '#422a33')
    b.c.fillStyle = '#f8b36a'
    b.c.font = 'bold 17px monospace'
    b.c.fillText('0' + (i + 1), -103, 55)
    b.c.globalAlpha = 0.76
    for (const side of [-1, 1]) {
      const u = side < 0 ? -111 : 42
      b.block(u, pier - 39, 76, 39, ink)
      b.block(u + 1, pier - 37, 74, 36, side === 1 ? '#453644' : '#2b3a50')
      for (let j = 0; j < 10; j++) b.block(u + 4 + j * 7, pier - 35, 3, 32, '#211f30')
      b.block(u + 2, pier - 38, 70, 1, '#ba6b58')
      b.block(u + 6, pier - 31, 12, 7, '#b39775')
      b.block(u + 8, pier - 30, 7, 2, ink)
    }
    b.end()
  }
  for (const s of r.squads) {
    b.at(s.door, s.deck.y)
    b.block(-15, -33, 30, 33, ink)
    b.block(-14, -32, 28, 32, '#6e484a')
    b.block(-11, -29, 22, 29, dark)
    b.block(-15, -33, 30, 1, '#f78456')
    for (const x of [-13, 11]) {
      b.block(x, -26, 2, 26, iron)
      for (let n = 0; n < 3; n++) b.block(x, -9 + n * 3, 2, 2, hot)
    }
    b.end()
  }
}

// Draw the solid parts just once. The bridge, ramp and reflections stay animated.
function piers(r: Channel, scale: number, start: number, spanWidth: number) {
  const lockX = r.gateX
  const b = sheet(spanWidth, height, scale)
  b.c.translate(-start, 0)
  const rng = random(124)
  for (let i = 0; i * 128 < lockX + 67; i++) {
    const x = i * 128
    b.c.save()
    b.c.beginPath()
    b.c.rect(x, pier, 128, 100)
    b.c.clip()
    b.c.beginPath()
    b.c.rect(0, pier, edge, 100)
    b.c.rect(jetty, pier, lockX, 100)
    b.c.clip()
    b.at(x, pier)
    girder(b, 128, true, false, i + 23)
    for (let j = 0; j < 4; j++) {
      b.block(14 + j * 32, 9, 12, 3, '#111a2b')
      b.block(16 + j * 32, 10, rng() * 8, 1, '#f78d4f')
    }
    b.end()
    b.c.restore()
  }
  if (r.freight) {
    if (scale === 1) foundations(b)
    freightScenery(b, r.freight)
  }
  if (r.yard) yardScenery(b, r)
  for (const { x, y, w } of r.platforms) {
    b.c.save()
    b.c.beginPath()
    b.c.rect(x, 0, w, pier - y + 11 + y)
    b.c.clip()
    b.at(x, y)
    girder(b, w, false, false, x)
    b.end()
    b.c.restore()
  }
  // Raised deck beyond the broken portion is open underneath.
  for (const x of [edge - 10, span + 11, span + 79, jetty + 2]) {
    b.block(x, pier, 9, 61, dark)
    b.block(x + 1, pier, 2, 49, '#4d4953')
    b.block(x + 3, pier, 1, 39, '#a25d47')
    for (let i = 0; i < 3; i++) {
      b.block(x - 2, pier + 8 + i * 12, 13, 3, ink)
      b.block(x - 1, pier + 8 + i * 12, 11, 1, '#866454')
    }
  }
  for (const x of [edge - 46, jetty + 14, 1159, 1516]) {
    for (let i = 0; i < 3; i++) {
      b.bar(x + i * 6, pier - 12, x + i * 6 + 4, pier - 8, 3, ink)
      b.bar(x + i * 6, pier - 4, x + i * 6 + 4, pier - 8, 3, ink)
      b.bar(x + i * 6, pier - 12, x + i * 6 + 4, pier - 8, 1, hot)
      b.bar(x + i * 6, pier - 4, x + i * 6 + 4, pier - 8, 1, hot)
    }
  }
  for (let x = span + 96; x < jetty; x += 5) {
    b.block(x, pier, 5, 7, ink)
    b.block(x, pier, 5, 1, bone)
    b.block(x + 1, pier + 1, 2, 5, '#716676')
    b.block(x + 3, pier + 7, 2, 2, '#534556')
  }
  for (const x of [10, 126, 413, 862, 1224, 1487]) {
    for (let k = 0; k < 6; k++) b.block(x + k * 13, pier - 13, 1, 13, '#2e2a3e')
    b.block(x, pier - 14, 66, 2, ink)
    b.block(x, pier - 14, 66, 1, '#e89b76')
    b.block(x, pier - 7, 65, 1, '#443341')
    b.block(x + 7, pier - 6, 6, 6, iron)
  }
  if (r.freight) return b.canvas
  // The winch-room door frames the breakable lock.
  b.at(lockX, pier)
  b.block(-30, -109, 106, 109, dark)
  b.block(-28, -106, 102, 106, '#3b3d50')
  b.block(-26, -80, 52, 80, ink)
  for (let y = -76; y < 0; y += 6) b.block(-23, y, 46, 4, '#4c4a56')
  for (const x of [-32, 22]) {
    b.block(x, -98, 10, 98, ink)
    b.block(x + 1, -96, 5, 96, rust)
    for (let j = -94; j < 0; j += 14) b.block(x - 1, j, 12, 3, iron)
  }
  b.block(-35, -109, 110, 2, hot)
  for (let i = 0; i < 5; i++) b.block(38, -75 + i * 13, 28, 4, dark)
  b.block(-20, -98, 40, 14, dark)
  b.c.fillStyle = bone
  b.c.font = 'bold 9px sans-serif'
  b.c.textAlign = 'center'
  b.c.fillText('绞盘室', 0, -88)
  b.end()
  return b.canvas
}

function fracture(b: Ink, r: Channel, t: number) {
  const age = r.bridge - warning
  const flash = r.bridge && age <= 0 && age % 8 > -5
  // Unseat the pins before the two leaves swing into the water.
  for (const x of [edge - 4, span + 3]) {
    b.block(x - 3, pier - 13, 6, 15, dark)
    b.block(x - 2, pier - 11, 4, 5, flash ? '#ff3c22' : '#744043')
    b.block(x - 1, pier - 10, 2, 3, flash ? bone : '#df864b')
    if (flash) b.oval(x, pier - 9, 8, 8, '#ff3e253a')
  }
  for (const side of [1, -1]) {
    const d = clamp((age - 1 - (side < 0 ? 3 : 0)) / 19, 0, 1)
    b.at(side > 0 ? edge : span, pier)
    b.c.scale(side, 1)
    b.c.rotate(d * d * 1.34 + (r.bridge && !r.broken ? sin(t * 2) * 0.025 : 0))
    b.block(0, 0, 28, 7, ink)
    b.block(0, 0, 28, 1, hot)
    b.block(1, 2, 26, 3, rust)
    for (let j = 1; j < 26; j += 5) b.bar(j, 4, j + 2, 1, 1, dark)
    b.block(0, 6, 28, 1, '#806473')
    b.end()
  }
  if (age > 0 && age < 34) {
    for (let i = 0; i < 7; i++) {
      const x = edge + 6 + i * 7 + cos(i * 31) * age * 0.6
      const y = pier + (age * 0.14 - 1.8 - (i % 3)) * age
      if (y < water) b.block(x, y, 3, 3, i % 2 ? hot : ink)
    }
  }
  if (age >= 16 && age < 39) spray(b, edge + gap / 2, age - 16)
  // A hinged gangway unfolds to meet the swimmer.
  const fall = clamp(age / 29, 0, 1)
  const left = jetty - (jetty - foot) * fall
  const low = pier + 49 * fall
  if (fall) {
    b.bar(left, low, jetty, pier, 5, dark)
    b.bar(left, low, jetty, pier, 2, '#657989')
    b.bar(left, low - 11, jetty, pier - 11, 1, ink)
    for (let i = 0; i < 13; i++) {
      const x = left + ((jetty - left) * i) / 12,
        y = low - ((low - pier) * i) / 12
      if (i % 4 === 0) b.bar(x, y, x, y - 11, 1, ink)
      b.block(x - 2, y - 1, 5, 2, i % 3 ? '#d5be94' : cold)
    }
  }
  gunpost(b, r.turret, r.aiming, t)
}

function spray(b: Ink, x: number, age: number) {
  for (let i = 0; i < 21; i++) {
    const y = water + age * (age * 0.19 - 2.6 - (i % 6) * 0.38)
    if (y <= water) b.block(x + sin(i * 11.2) * (2 + age * 1.4), y, 2, 1 + (i % 3), i % 3 ? foam : cold)
  }
}

// A relaxed surface stroke and a tucked, fully submerged kick. The shoulder height
// at the surface uses the same muzzle origin as shots in the simulator.
function swimmer(b: Ink, r: Channel, t: number) {
  const p = r.player
  const view = revival(r)
  if (view === 'hidden') return
  const deep = p.y > (r.street?.line ?? water) + 15
  b.at(p.x, p.y - 11 + sin(t * 0.09))
  b.c.scale(p.dir, 1)
  figure(b, view === 'outline', (layer) => swimPose(layer, r, t, deep))
  b.end()
  if (deep)
    for (let i = 0; i < 5; i++) {
      const v = (t + i * 7) % 35
      b.block(p.x - p.dir * v * 0.53 + sin(v * 0.25) * 2, p.y - 13 - v * 0.75, 1 + (i % 2), 1, foam)
    }
}

function swimPose(b: Ink, r: Channel, t: number, deep: boolean) {
  const p = r.player
  const kick = sin(t * 0.24) * 3
  for (const side of [-1, 1]) {
    b.bar(-4, 3, -10, 4 + side * kick, 5, ink)
    b.bar(-4, 3, -10, 4 + side * kick, 3, '#657484')
    b.bar(-10, 4 + side * kick, -15, 1 + side * kick, 3, ink)
    b.block(-17, side * kick, 3, 4, '#11192a')
  }
  b.bar(-5, 3, 1, 0, 9, ink)
  b.bar(-5, 3, 1, 0, 6, '#d7521e')
  b.bar(-6, 1, 0, -2, 2, hot)
  b.bar(-1, 2, -4, -1, 1, bone)
  b.block(0, -9, 7, 8, ink)
  b.block(2, -6, 5, 4, '#c56842')
  b.block(2, -6, 5, 2, '#263e5a')
  b.block(4, -6, 3, 1, cold)
  b.block(0, -8, 5, 1, '#86412e')
  if (!deep) {
    b.at(0, -2)
    b.c.rotate(p.dir === 1 ? p.angle : Math.PI - p.angle)
    b.block(2, -1, 14, 4, ink)
    b.block(5, -1, 9, 1, '#9cb3bc')
    b.block(10, 0, 3, 1, r.freight || r.street ? tint[p.weapon] : p.spread ? cold : '#efe7c0')
    if (p.flash) b.block(16, -1, p.flash * 2, 3, bone)
    b.end()
  }
  b.bar(0, 0, 5, 3 + kick, 4, ink)
  b.bar(0, 0, 5, 3 + kick, 2, '#f5893d')
  b.bar(5, 3 + kick, deep ? 11 : 8, deep ? 1 : 0, 2, '#efb075')
}

export function makePainter(canvas: HTMLCanvasElement) {
  const art = import.meta.env.VITE_RUST_REVIEW ? new URLSearchParams(location.search).get('art') : null
  const scale = art === 'fine' || art === 'depth' ? 2 : 1
  canvas.width = width * scale
  canvas.height = height * scale
  const b = new Ink(canvas, scale, true),
    c = b.c
  c.scale(scale, scale)
  const scenery = shipyard()
  const { sky, layer } = horizon(b, image)
  // Keep each backing canvas below 8192 pixels wide even for the double grid.
  const segment = 3840
  let cachedExit = -1
  const fixed: HTMLCanvasElement[] = []
  const shallows = b.shade(water, 58, '#087985c8', '#114369eb', '#0a1e38', '#061122')
  const cabinet = document.getElementById('cabinet')!
  const factoryWater = b.shade(water, 58, '#793f39ae', '#3b2438a6', '#10162778')
  loading.remove()
  function scene(r: Channel, t: number) {
    if (r.pilot) {
      if (!cabinet.dataset.pilot)
        for (const name of ['anchor', 'bay', 'row', 'car', 'rail', 'turret', 'bridge', 'phase'])
          delete cabinet.dataset[name]
      const phase = r.pilot.broken === 3 ? 'horizon' : r.pilot.engaged ? 'helm' : 'gallery'
      if (cabinet.dataset.pilot !== phase) cabinet.dataset.pilot = phase
      cabinet.dataset.motion = r.player.respawn ? 'respawn' : 'land'
      cabinet.toggleAttribute('data-equip', r.pickup > 65)
      paintPilot(b, r, r.pilot, ammunition)
      return
    }
    if (cabinet.dataset.pilot) delete cabinet.dataset.pilot
    if (r.mill) {
      if (!cabinet.dataset.bay) {
        for (const name of ['rail', 'car', 'turret', 'bridge', 'row', 'motion', 'equip', 'phase'])
          delete cabinet.dataset[name]
      }
      const bay = r.mill.room.shift ? 'crossing' : r.mill.room.bay
      if (cabinet.dataset.bay !== bay) cabinet.dataset.bay = bay
      paintBoiler(b, r.mill, r)
      return
    }
    if (cabinet.dataset.bay) delete cabinet.dataset.bay
    if (r.shaft) {
      if (!cabinet.dataset.row) {
        for (const name of ['rail', 'car', 'turret', 'bridge', 'phase']) delete cabinet.dataset[name]
      }
      const row = String(Math.floor(r.shaft.highest))
      if (cabinet.dataset.row !== row) cabinet.dataset.row = row
      const motion = r.player.respawn ? 'respawn' : r.mode
      if (cabinet.dataset.motion !== motion) cabinet.dataset.motion = motion
      cabinet.toggleAttribute('data-equip', r.pickup > 65)
      paintShaft(b, r, r.shaft, ammunition)
      return
    }
    if (cabinet.dataset.row) delete cabinet.dataset.row
    if (r.anchor) {
      if (!cabinet.dataset.anchor)
        for (const name of ['car', 'rail', 'turret', 'bridge', 'phase']) delete cabinet.dataset[name]
      const phase = r.anchor.engaged ? 'drums' : r.anchor.riding ? 'cart' : 'deck'
      if (cabinet.dataset.anchor !== phase) cabinet.dataset.anchor = phase
      cabinet.dataset.motion = r.player.respawn ? 'respawn' : 'land'
      cabinet.toggleAttribute('data-equip', r.pickup > 65)
      paintAnchor(b, r, r.anchor, ammunition)
      return
    }
    if (cabinet.dataset.anchor) delete cabinet.dataset.anchor
    if (r.street) {
      const motion = r.player.respawn ? 'respawn' : r.submerged ? 'dive' : r.mode
      if (cabinet.dataset.motion !== motion) cabinet.dataset.motion = motion
      if (cabinet.dataset.car) delete cabinet.dataset.car
      if (cabinet.dataset.rail) delete cabinet.dataset.rail
      cabinet.toggleAttribute('data-equip', r.pickup > 65)
      paintStreet(b, r, r.street, swimmer)
      return
    }
    if (r.fleet) {
      if (!cabinet.dataset.car) {
        for (const name of ['rail', 'turret', 'bridge']) delete cabinet.dataset[name]
        cabinet.dataset.phase = 'idle'
      }
      const car = String(r.player.support)
      if (cabinet.dataset.car !== car) cabinet.dataset.car = car
      const motion = r.player.respawn ? 'respawn' : r.mode
      if (cabinet.dataset.motion !== motion) cabinet.dataset.motion = motion
      cabinet.toggleAttribute('data-equip', r.pickup > 65)
      paintViaduct(b, r, r.fleet)
      return
    }
    if (cabinet.dataset.car) delete cabinet.dataset.car
    if (r.rail) {
      const phase = r.rail.shift ? 'crossing' : r.rail.section
      if (!cabinet.dataset.rail) {
        for (const name of ['equip', 'bridge', 'turret', 'motion']) delete cabinet.dataset[name]
        cabinet.dataset.phase = 'idle'
      }
      if (cabinet.dataset.rail !== phase) cabinet.dataset.rail = phase
      paintStation(b, r.rail, r)
      return
    }
    if (cabinet.dataset.rail) delete cabinet.dataset.rail
    if (r.result === 'won' && r.winch) {
      ride(b, sky.canvas, layer, r, t)
      return
    }
    const p = r.player,
      x = r.camera
    c.save()
    if (r.shake) c.translate(Math.round(sin(t * 7) * r.shake * 0.45), Math.round(cos(t * 9) * r.shake * 0.4))
    b.stamp(sky.canvas, -6 - Math.min(19, x * 0.009), -15)
    c.globalAlpha = 0.22
    const off = (x * 0.21 + 28) % 640
    b.stamp(layer, -off, 66)
    b.stamp(layer, 640 - off, 66)
    c.globalAlpha = 1
    if (art === 'depth' && x < room + 10) shipyardDepth(b, x, t)
    for (let i = 0; i < 5; i++) {
      const u = 490 - ((t * 0.16 + i * 119) % 530),
        v = 44 + sin(t * 0.018 + i) * 8 + (i % 3) * 23
      for (const d of [-1, 1]) b.bar(u, v, u + 3 * d, v - 1 + sin(t * 0.22 + i) * 2, 1, bone)
    }
    if (r.freight && scale === 1) scenery(b, x, r.tick)
    b.at(-x, 0)
    for (const sx of [28, 424, 900, 1263])
      if (sx > x - 15 && sx < x + 500) hook(b, sx, 40 + (sx % 23), sin(t * 0.025 + sx) * 0.055)
    const lockX = r.gateX
    if (cachedExit !== lockX) {
      fixed.length = 0
      cachedExit = lockX
      for (let start = 0; start < lockX + 80; start += segment)
        fixed.push(piers(r, scale, start, Math.min(segment, lockX + 80 - start)))
    }
    for (let i = 0; i < fixed.length; i++)
      if (x + width + 6 >= i * segment && x - 6 < (i + 1) * segment) b.stamp(fixed[i], i * segment, 0)
    if (x > edge - 490 && x < jetty + 20) fracture(b, r, t)
    if (r.finish) {
      b.block(lockX - 23, pier - 64, 46, 64, dark)
      b.block(lockX - 23, pier - 65, 46, 2, cold)
    }
    b.block(x - 4, water, 488, 70, shallows)
    const warmth = r.freight && scale === 1 ? clamp((x - 5030) / 900, 0, 1) : 0
    if (warmth) {
      c.globalAlpha = warmth
      b.block(x - 4, water, 488, 70, factoryWater)
      c.globalAlpha = 1
    }
    // Narrow bands of moving reflections are offset from the collision surface.
    for (let i = 0; i < 104; i++) {
      const xx = ((i * 137 + t * 0.05 - x * 0.16 + 960) % 490) - 4
      const v = (i * 17) % 54
      b.block(
        x + xx + sin(i + t * 0.03) * 2,
        water + v,
        2 + (i % 9),
        1,
        i % 10 < warmth * 10 ? (v < 12 ? '#ffb7619e' : '#e171543e') : v < 12 ? '#9dfbf999' : '#4ab4c33b',
      )
    }
    if (r.freight) freightArt(b, r.freight, x)
    if (r.winch && x > room - width) winchArt(b, r.winch, t, scale === 1 ? sky.canvas : undefined)
    for (const s of r.squads) {
      if (s.door < x - 16 || s.door > x + 496) continue
      const lit = s.age > 0 && s.age < 23
      b.block(s.door - 4, s.deck.y - 36, 8, 3, lit ? (t % 8 < 4 ? bone : hot) : iron)
    }
    // A passing patrol can overlap the F box just above the first landing.
    for (const s of r.carriers) if (s.x > x - 24 && s.x < x + 504) cargo(b, s, t)
    for (const e of r.bots) {
      if (e.kind === 'turret' || e.x < x - 26 || e.x > x + 510) continue
      if (e.kind === 'hatch') hatchArt(b, e, t)
      else if (!e.hp) continue
      else if (e.kind === 'guard' || e.kind === 'saw' || e.kind === 'runner') patrolArt(b, e, t)
      else machine(b, e, t)
      if (r.freight) defenseArt(b, e, r.sights.get(e), t, r.freight.crates)
    }
    const accent = r.freight ? tint[p.weapon] : undefined
    if (r.freight) {
      impactArt(b, r.impacts, r.tick)
      if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - (p.crouch ? 5 : 13), r.bonus, 85 - r.pickup)
    }
    if (r.mode === 'swim') swimmer(b, r, t)
    else if (r.mode === 'ramp') operator(b, r, t, accent, { ...p, support: 1, angle: p.dir === 1 ? 0 : Math.PI })
    else operator(b, r, t, accent)
    b.block(x - 5, water, 490, 1, '#88e5d9ab')
    b.block(x - 5, water + 1, 490, 52, '#06547025')
    if (r.mode === 'swim' && p.y < water + 16 && !p.respawn) {
      for (let k = 0; k < 6; k++) b.block(p.x - 16 + k * 6, water + sin(t * 0.28 + k) * 1.3, 4, 1, foam)
    }
    if (r.splashTime) spray(b, r.splashX, 26 - r.splashTime)
    ordnance(b, r, t, r.freight ? ammunition : undefined)
    b.end()
    for (let j = -1; j < 2; j++) {
      const u = j * 390 - ((x * 1.35) % 390)
      b.bar(u, 260, u + 94, 260, 5, ink)
      b.bar(u + 94, 260, u + 141, 280, 6, dark)
      b.block(u + 36, 246, 8, 24, dark)
      b.block(u + 35, 244, 10, 3, iron)
      b.block(u + 36, 244, 8, 1, '#ca7547')
    }
    c.restore()
    // Mirror the simulation state without putting an input or debug API on window.
    const mode = p.respawn ? 'respawn' : r.submerged ? 'dive' : r.mode
    if (cabinet.dataset.motion !== mode) cabinet.dataset.motion = mode
    cabinet.toggleAttribute('data-equip', !!r.freight && r.pickup > 65)
    const phase = r.winch?.phase ?? 'idle'
    if (cabinet.dataset.phase !== phase) cabinet.dataset.phase = phase
    const cannon = String(r.turret.hp)
    if (cabinet.dataset.turret !== cannon) cabinet.dataset.turret = cannon
    const state = r.broken ? 'open' : r.bridge ? 'warning' : 'intact'
    if (cabinet.dataset.bridge !== state) cabinet.dataset.bridge = state
  }
  return (r: Channel, t: number) => {
    scene(r, t)
    if (r.rescue.box || r.rescue.flash) rescueArt(b, r)
    cabinet.toggleAttribute('data-recovered', r.rescue.flash > 0)
  }
}
