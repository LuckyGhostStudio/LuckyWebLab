import { type Ink, sheet, bone, hot, cold, cos, sin, random } from '../trial/ink.ts'
import type { Run } from '../world.ts'
import { range } from '../station/depth.ts'
import { hero, projectiles, place, px, py, scale } from '../station/paint.ts'
import { capsule, pickupArt } from '../bridge/armory-art.ts'
import {
  type Mill,
  type Bay,
  powered,
  crossing,
  gapHalf,
  ventZ,
  rodH,
  hopperZ,
  spray,
} from './mill.ts'

const dark = '#100f21',
  iron = '#372d44',
  edge = '#80738a',
  rust = '#a83f2a',
  flare = '#ff5920',
  red = '#ff322a'
const mist = '#bffff9'
function pipe(b: Ink, x: number, y: number, w: number, h: number) {
  b.block(x, y, w, h, dark)
  b.block(x + 2, y, w - 5, h, '#683644')
  b.block(x + 4, y, w * 0.33, h, '#b25038')
  b.block(x + 5, y, 2, h, '#ff9952')
  for (let i = y + 4; i < y + h - 5; i += 38) {
    b.block(x - 2, i, w + 4, 7, dark)
    b.block(x - 1, i + 1, w + 2, 3, edge)
    b.block(x + 4, i + 1, 3, 3, bone)
  }
}
function stripes(b: Ink, x: number, y: number, n: number) {
  b.block(x, y, n * 10, 7, dark)
  for (let i = 0; i < n; i++) b.bar(x + i * 10 + 3, y + 5, x + i * 10 + 6, y + 2, 4, hot)
}
function lamp(b: Ink, x: number, y: number, color: string, r = 3) {
  b.oval(x, y, r * 3, r * 3, color + '25')
  b.oval(x, y, r + 1, r + 1, dark)
  b.oval(x, y, r, r, color)
  b.block(x - r / 2, y - 1, r, 2, bone)
}

// Two rows of refractory brick, service galleries, suspension chains and glowing fireboxes.
function foundry(scale: number) {
  const b = sheet(480, 270, scale),
    rand = random(623)
  b.block(0, 0, 480, 270, b.shade(0, 270, '#150e20', '#832d36', '#ff5d16', '#ffb336', '#511629'))
  for (let i = 0; i < 16; i++)
    for (let x = (i % 2) * 13 - 26; x < 480; x += 26) {
      b.block(x, i * 11, 25, 10, rand() > 0.5 ? '#2a193369' : '#0c112655')
      b.block(x + 1, i * 11, 21, 1, '#ff87432b')
    }
  for (const d of [-1, 1]) {
    b.at(d < 0 ? 480 : 0, 0)
    b.c.scale(d, 1)
    for (const x of [7, 89, 148]) {
      pipe(b, x, 0, 19, 170)
      pipe(b, x + 22, -18, 12, 180)
    }
    b.block(28, 35, 60, 131, dark)
    b.oval(58, 45, 30, 29, dark)
    b.oval(58, 46, 24, 23, '#d54822')
    b.block(34, 46, 48, 107, b.shade(46, 107, '#d54822', hot, '#fff7ba', flare))
    for (let x = 37; x < 85; x += 10) b.block(x, 33, 4, 116, '#6a2430')
    for (let y = 46; y < 154; y += 18) b.block(31, y, 54, 5, '#331d2c')
    for (const y of [14, 97, 154]) {
      b.block(0, y, 197, 13, dark)
      b.block(0, y, 195, 2, '#c46d51')
      b.block(0, y + 3, 194, 3, '#573445')
      for (let i = 0; i < 195; i += 15) {
        b.block(i, y - 14, 2, 14, dark)
        b.block(i + 4, y + 5, 3, 3, edge)
      }
      b.block(0, y - 15, 194, 2, dark)
    }
    for (const x of [119, 185]) {
      b.block(x - 1, 0, 4, 91, dark)
      for (let y = 0; y < 88; y += 7) b.block(x, y, 2, 4, '#9a6553')
    }
    b.poly(dark, [0, 0, 53, 0, 150, 82, 150, 102, 0, 32])
    b.bar(0, 10, 148, 87, 5, '#714450')
    b.bar(0, 22, 136, 89, 2, flare)
    for (let i = 0; i < 6; i++) lamp(b, 7 + i * 24, 17 + i * 12, hot, 2)
    b.block(0, 166, 200, 104, b.shade(166, 104, '#6b1c2b', flare, hot, flare))
    for (let i = 0; i < 125; i++)
      b.block(rand() * 170, 167 + rand() * 103, 3 + rand() * 14, 2, rand() > 0.5 ? '#ffeb8966' : '#b3252466')
    b.end()
  }
  return b.canvas
}
let back: HTMLCanvasElement | undefined
function belts(b: Ink, m: Mill, t: number) {
  if (!back || back.width !== 480 * b.scale) back = foundry(b.scale)
  b.stamp(back, 0, 0)
  for (const d of [-1, 1]) {
    b.at(240, 0)
    b.c.scale(d, 1)
    for (let i = 0; i < 39; i++) {
      const x = 76 + ((i * 51) % 170),
        y = 265 - ((t * (1 + (i % 3)) * 0.46 + i * 17) % 244)
      b.block(x + sin(t * 0.05 + i) * 7, y, 1 + (i % 2), 2 + (i % 4), i % 3 ? hot : bone)
    }
    for (let i = 0; i < 7; i++) {
      const y = 186 + i * 12
      b.block(149 + 30 * sin(t * 0.07 + i), y, 62 + 17 * sin(t * 0.08 + i), 2, '#fffaa599')
    }
    b.end()
  }
  const far = 1180,
    near = -54
  const line = (x: number, h: number, w: number, c: string) =>
    b.bar(px(x, near), py(h, near), px(x, far), py(h, far), w, c)
  b.poly(dark, [px(-184, far), py(0, far), px(184, far), py(0, far), 480, 274, 0, 274])
  for (let z = far - (m.travel % 37); z > near; z -= 37) {
    const k = scale(z),
      y = py(0, z)
    for (const x of [-108, 0, 108]) {
      b.block(px(x - 50, z), y, 100 * k, Math.max(1, py(0, z - 34) - y), iron)
      b.block(px(x - 50, z), y, 100 * k, 2 * k, '#716174')
      for (const d of [-1, 1]) b.bar(px(x, z), y + 3 * k, px(x + 18 * d, z), y + 7 * k, 2 * k, '#504458')
    }
  }
  for (const d of [-1, 1]) {
    for (const x of [54, 163, 179]) {
      line(d * x, 0, 5, dark)
      line(d * x, 1, 2, x === 163 ? hot : edge)
    }
    for (let z = 605 - (m.travel % 100); z > near; z -= 100) {
      place(b, 179 * d, z)
      b.block(-4, -33, 8, 43, dark)
      b.block(-3, -29, 3, 34, rust)
      lamp(b, 0, -32, flare, 4)
      b.end()
    }
    line(d * 179, 25, 3, dark)
    line(d * 179, 26, 1, hot)
  }
  for (let z = 820 - (m.travel % 210); z > -70; z -= 210) {
    for (const d of [-1, 1]) {
      place(b, 211 * d, z)
      b.c.scale(d, 1)
      b.block(-13, -370, 30, 389, dark)
      b.block(-11, -370, 4, 369, '#ba5342')
      b.block(-4, -370, 12, 369, iron)
      b.block(-7, -139, 12, 54, '#801e2a')
      b.block(-5, -136, 7, 48, flare)
      b.block(-4, -135, 3, 46, bone)
      for (let j = 0; j < 5; j++) b.block(-7, -135 + j * 11, 14, 3, dark)
      b.bar(2, -205, -90, -282, 18, dark)
      b.bar(2, -199, -90, -276, 3, hot)
      b.block(-213, -288, 222, 19, dark)
      b.block(-213, -272, 221, 3, rust)
      b.end()
    }
  }
}
function clasp(b: Ink, lock: { hp: number; flash: number }) {
  b.poly(dark, [-22, -11, -11, -22, 11, -22, 22, -11, 22, 11, 11, 22, -11, 22, -22, 11])
  b.oval(0, 0, 17, 17, lock.flash ? bone : hot)
  b.oval(0, 0, 11, 11, rust)
  for (let j = 0; j < lock.hp; j++) b.block(6 * j - 7, -6, 3, 12, bone)
}
function launchers(b: Ink, m: Bay) {
  for (const gun of m.launchers) {
    b.block(gun.x - 12, -44, 24, 20, dark)
    if (!m.shift && powered(gun)) lamp(b, gun.x, -34, red, 8)
    else {
      b.block(gun.x - 9, -40, 18, 12, iron)
      b.bar(gun.x - 7, -30, gun.x + 7, -38, 3, edge)
    }
  }
}
// The rollers feed the bars through the slot. A brass clamp marks the lane
// where the next bar can be cut, even before it leaves the press.
function press(b: Ink, m: Bay, t: number) {
  const next = m.loaded
  const stroke = m.bars.find((c) => m.age >= c.at && m.age < c.at + 18)
  const stamped = !!stroke
  b.block(-193, -177, 386, 177, dark)
  b.block(-174, -152, 348, 142, rust)
  b.block(-150, -140, 300, 111, '#431629')
  for (let j = -6; j <= 6; j++) {
    b.block(j * 22 - 8, -130, 16, 90, dark)
    const h = 34 + 22 * sin(j * 39 + t * 0.13)
    b.block(j * 22 - 5, -45 - h, 10, h, stamped ? bone : flare)
  }
  for (const d of [-1, 1]) {
    pipe(b, 179 * d - 16, -165, 32, 166)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + d * t * 0.058
      b.oval(117 * d + cos(a) * 39, -114 + sin(a) * 39, 9, 9, dark)
    }
    for (const [r, c] of [
      [38, edge],
      [32, dark],
      [24, rust],
      [14, hot],
      [9, dark],
    ] as const)
      b.oval(117 * d, -114, r, r, c)
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2 + d * t * 0.058
      b.oval(117 * d + cos(a) * 19, -114 + sin(a) * 19, 4, 4, hot)
    }
  }
  b.block(-186, -182, 372, 24, dark)
  stripes(b, -180, -174, 36)
  b.block(-44, -158, 88, 94, dark)
  b.block(-32, -156, 64, 95, edge)
  b.block(-20, -156, 13, 95, bone)
  const drop = next ? Math.max(0, 1 - (next.at - m.age) / 34) : 0
  const y = -81 + 19 * (stroke ? 1 - (m.age - stroke.at) / 18 : drop)
  b.block(-154, y, 308, 37, dark)
  b.block(-147, y + 5, 294, 21, iron)
  for (let i = -6; i <= 6; i++)
    b.block(i * 22 - 7, y + 10, 14, 9, i === 0 || Math.abs(i) < drop * 7 ? hot : edge)
  b.block(-152, y + 31, 304, 5, flare)
  if (m.waitingForLocks) {
    for (const { lock } of m.bars) {
      b.at(lock.x, y + 17)
      if (lock.hp) clasp(b, lock)
      else lamp(b, 0, 0, cold, 9)
      b.end()
    }
  } else if (next && !stroke) {
    b.at(next.lock.x, y + 17)
    if (next.lock.hp) clasp(b, next.lock)
    else lamp(b, 0, 0, cold, 10)
    b.end()
  }
  b.block(-165, -27, 330, 23, dark)
  b.block(-160, -21, 320, 11, stamped ? bone : flare)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const age = (i * 13 + t) % 29
      b.block(d * (152 - age * 1.6), -17 - age * (2 + (i % 3)) + age * age * 0.12, 3, 4, i % 3 ? hot : bone)
    }
  }
}
function furnace(b: Ink, m: Bay, t: number, offset = 0) {
  const z = range + offset
  const lift = m.boss ? 0 : Math.min(304, m.shift * 5)
  if (m.rush) {
    place(b, 0, z, lift)
    press(b, m, t)
    launchers(b, m)
    b.end()
    return
  }
  const boss = m.boss
  place(b, 0, z)
  if (boss) {
    b.oval(0, -111, 185, 185, dark)
    b.oval(0, -111, 173, 173, '#8d3b3b')
    b.oval(0, -111, 163, 163, iron)
    b.oval(0, -111, 145, 145, dark)
    b.oval(0, -111, 134, 134, flare)
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16 + t * 0.009
      b.bar(cos(a) * 112, -111 + sin(a) * 112, cos(a + 0.08) * 147, -111 + sin(a + 0.08) * 147, 11, dark)
      b.oval(cos(a) * 168, -111 + sin(a) * 168, 5, 5, hot)
    }
    b.oval(0, -111, 115, 115, dark)
    b.oval(0, -111, 100, 100, red)
    b.oval(0, -111, 90, 90, hot)
    b.oval(0, -111, 66 + 6 * sin(t * 0.1), 66 + 6 * sin(t * 0.1), bone)
    for (let i = -2; i <= 2; i++) b.block(i * 29 - 6, -198, 12, 133, iron)
    for (const rod of m.rods) {
      b.block(rod.x - 35, -269, 70, 12, dark)
      if (rod.hp) b.block(rod.x - 32, -266, (64 * rod.hp) / rod.max, 6, rod === m.active ? hot : edge)
    }
  }
  b.at(0, -lift)
  b.block(-189, -157, 378, 157, dark)
  b.block(-177, -147, 354, 137, iron)
  for (let x = -174; x < 172; x += 22) {
    b.block(x, -144, 17, 127, '#5e3546')
    b.block(x, -144, 3, 127, '#995347')
  }
  stripes(b, -180, -144, 36)
  b.block(-173, -127, 346, 112, '#1c172b')
  for (const d of [-1, 1]) {
    pipe(b, d * 177 - 11, -143, 22, 148)
    lamp(b, d * 177, -122, m.shift ? cold : hot, 6)
  }
  for (const x of [-102, 0, 102]) {
    b.block(x - 44, -113, 88, 91, dark)
    for (let i = 0; i < 6; i++) {
      b.block(x - 39, -108 + i * 14, 78, 10, iron)
      b.block(x - 38, -106 + i * 14, 76, 2, edge)
    }
  }
  for (const r of m.rods) {
    b.at(r.x, -rodH)
    const active = r.hp && (!boss || m.active === r)
    if (!r.hp) {
      b.oval(0, 0, 30, 30, dark)
      for (let j = 0; j < 8; j++) b.block(24 * cos(j * 5), 22 * sin(j * 5), 6, 5, rust)
      b.end()
      continue
    }
    const open = active && m.open
    b.block(-40, -50, 80, 96, dark)
    b.block(-36, -44, 72, 84, open ? '#872731' : iron)
    if (open) {
      b.block(-11, -43, 22, 85, edge)
      b.block(-6, -43, 5, 85, bone)
      b.oval(0, 0, 33, 33, dark)
      b.oval(0, 0, 29, 29, hot)
      b.oval(0, 0, 24, 24, '#99222c')
      b.oval(0, 0, 18, 18, r.flash ? bone : red)
      b.oval(0, 0, 10 + sin(t * 0.15) * 2, 10 + sin(t * 0.15) * 2, bone)
      for (let i = 0; i < 4; i++) {
        const a = t * 0.04 + (Math.PI * i) / 2
        b.oval(cos(a) * 26, sin(a) * 26, 4, 4, dark)
      }
    } else {
      for (let j = 0; j < 5; j++) {
        b.block(-34, -38 + j * 15, 68, 12, edge)
        b.block(-34, -32 + j * 15, 68, 6, iron)
      }
      b.block(-4, -42, 8, 80, dark)
      if (active) {
        lamp(b, 0, 0, t % 16 < 8 ? hot : flare, 8)
        // Piston teeth light up in sequence over the last half-second before unlocking.
        const wait = m.wait
        for (let j = 0; j < 5; j++) b.block(-25 + 11 * j, 31, 7, 5, wait <= 30 - j * 6 ? hot : dark)
      }
    }
    if (!boss) {
      b.block(-33, -57, 66, 7, dark)
      b.block(-31, -55, (62 * r.hp) / r.max, 3, hot)
    }
    b.end()
  }
  launchers(b, m)
  b.end()
  b.end()
  if (boss && m.open && !m.shift)
    for (const d of [-1, 1])
      for (let i = 0; i < 14; i++) {
        const v = (t + 7 * i) % 38
        b.oval(240 + d * (69 + v * 0.67), 77 - v * 0.9 + sin(i * 9) * 6, 3 + v / 7, 3 + v / 9, '#fff3c76f')
      }
}
function hopper(b: Ink, x: number, z: number) {
  place(b, x, z)
  b.oval(0, 0, 58, 6, '#09061699')
  for (const d of [-1, 1]) {
    b.oval(29 * d, -6, 8, 8, dark)
    b.oval(29 * d, -6, 4, 4, edge)
  }
  for (let j = 0; j < 15; j++) {
    const u = ((j * 17) % 73) - 36,
      y = -46 - (37 - Math.abs(u)) * 0.31
    b.oval(u, y, 8, 7, dark)
    b.block(u - 4, y - 5, 6, 2, iron)
    if (j % 4 === 0) b.block(u, y, 4, 2, flare)
  }
  b.poly(dark, [-48, -50, 48, -50, 36, -8, -36, -8])
  b.poly('#1d6573', [-42, -45, 42, -45, 32, -13, -32, -13])
  b.block(-48, -51, 96, 7, dark)
  b.block(-46, -49, 92, 3, cold)
  for (const d of [-1, 1]) {
    b.bar(d * 34, -43, d * 27, -13, 4, '#5aadab')
    b.oval(d * 31, -35, 3, 3, dark)
  }
  b.poly(dark, [-13, -39, 13, -39, 11, -24, 0, -16, -11, -24])
  b.poly(cold, [-9, -36, 9, -36, 7, -26, 0, -21, -7, -26])
  b.end()
}
function machinery(b: Ink, m: Bay, t: number, offset = 0) {
  // Withdraw the nozzles and roll the hopper off its track as the gate rises.
  const retreat = Math.min(1, m.shift / 30)
  if (retreat === 1) return
  b.at(0, 0)
  b.c.globalAlpha *= Math.min(1, (1 - retreat) * 3)
  const cart = m.hopper === undefined ? undefined : m.hopper + retreat * (m.hopper < 0 ? -290 : 290)
  const railZ = hopperZ + offset
  if (cart !== undefined) {
    const y = py(0, railZ)
    const w = 176 * scale(railZ)
    b.block(240 - w, y - 1, 2 * w, 4, dark)
    b.block(240 - w, y, 2 * w, 1, edge)
  }
  for (const v of m.vents) {
    const phase = m.pressure(v),
      marked = phase >= 0 && phase < m.steamStart + spray
    place(b, v.x, ventZ + offset)
    b.c.scale(1, 1 - retreat)
    if (v.hp) {
      b.block(-15, -41, 30, 43, dark)
      b.block(-9, -38, 18, 39, rust)
      b.block(-5, -33, 4, 32, hot)
      stripes(b, -20, -10, 4)
      b.oval(0, -42, 24, 24, dark)
      b.oval(0, -42, 20, 20, v.flash ? bone : edge)
      b.oval(0, -42, 16, 16, dark)
      b.oval(0, -42, 11, 11, marked ? flare : '#258ea5')
      for (let i = 0; i < 3; i++) b.block(-9, -49 + i * 6, 18, 3, marked ? bone : mist)
      if (marked) lamp(b, 0, -70, t % 12 < 6 ? red : hot, 5)
    } else {
      b.block(-19, -10, 38, 10, dark)
      b.block(-10, -14, 20, 4, rust)
    }
    b.end()
    if (!marked) continue
    const stop = v.stopped ? hopperZ : 0
    const steam = phase >= m.steamStart
    // Preview interception at ignition, even when the cart is still approaching.
    const protectedLane = m.covered(m.beam(v, hopperZ), Math.max(0, m.steamStart - phase))
    const color = protectedLane ? cold : red
    if (!steam || !v.stopped) {
      b.block(240 + v.aim - 23, 221, 46, 4, color)
      b.block(240 + v.aim - 22, 219, 44, 2, bone)
    }
    for (let j = 0; j < 35; j++) {
      const z = ventZ * (1 - ((j + t * 0.43) % 35) / 35)
      if (z < stop) continue
      const k = scale(z),
        x = px(m.beam(v, z), z),
        y = py(20 + (22 * z) / ventZ, z)
      if (steam) {
        b.oval(x + sin(j * 9) * 6 * k, y + cos(j * 7) * 6 * k, 14 * k, 10 * k, '#a7ecfa87')
        b.oval(x, y, 8 * k, 5 * k, '#fff7d8be')
      } else if (j % 3 === 0) b.block(x - 1, y - 1, 3, 3, color)
    }
    if (steam && v.stopped)
      for (let j = 0; j < 12; j++) {
        const a = (j * 5 + t * 2) % 45
        b.oval(px(m.beam(v, hopperZ), hopperZ) + sin(j * 5) * 10, 149 - a, 4 + a / 7, 5 + a / 8, '#c8fff982')
      }
  }
  if (cart !== undefined) hopper(b, cart, railZ)
  b.end()
}
export function paintBoiler(b: Ink, m: Mill, r: Run) {
  const t = r.tick
  belts(b, m, t)
  const room = m.room
  const progress = room.shift / crossing
  // Ease both sides of the same crossing. The distant machine is the one
  // that goes live on arrival, so its pose matches the first playable frame.
  const eased = progress * progress * (3 - 2 * progress)
  if (m.next) {
    const offset = 520 * (1 - eased)
    b.at(0, 0)
    b.c.globalAlpha = Math.min(1, progress * 4)
    furnace(b, m.next, t, offset)
    machinery(b, m.next, t, offset)
    b.end()
  }
  furnace(b, room, t, m.next ? -420 * eased : 0)
  b.block(0, 226, 480, 44, b.shade(226, 44, '#231c31', '#100f20'))
  stripes(b, 0, 231, 48)
  for (let i = 0; i < 12; i++) {
    b.block(i * 40 + 1, 241, 37, 26, iron)
    b.block(i * 40 + 4, 242, 29, 4, edge)
    for (let j = 0; j < 4; j++) b.block(i * 40 + 6 + j * 7, 249, 5, 15, dark)
  }
  const targets = room.waitingForLocks ? room.bars.map((b) => b.lock) : room.rods
  for (const u of targets) {
    if (!u.hp || room.shift || (room.boss && u !== room.active)) continue
    const color = Math.abs(u.x - m.x) < (room.rush ? 24 : 30) ? cold : hot
    for (const d of [-1, 1])
      for (let j = 0; j < 2; j++) b.bar(240 + u.x + 9 * d, 214 - j * 7, 240 + u.x, 209 - j * 7, 2, color)
  }
  machinery(b, room, t)
  for (const g of m.gifts) {
    place(b, g.x, g.z, 24 + sin(t / 10) * 4)
    capsule(b, 0, 0, g.code, t)
    b.end()
  }
  for (const o of m.incoming) {
    const k = scale(o.z),
      x = px(o.x, o.z),
      y = py(o.kind === 'bolt' ? 34 : 11, o.z)
    if (o.kind === 'bar') {
      const lock = o.lock
      place(b, 0, o.z, 11)
      const beam = (left: number, right: number) => {
        b.block(left, -7, right - left, 14, dark)
        b.block(left, -4, right - left, 9, flare)
        b.block(left, -2, right - left, 3, bone)
      }
      if (lock.hp) {
        beam(-170, 170)
        b.block(lock.x - 11, -32, 22, 33, dark)
        b.block(lock.x - 5, -32, 10, 33, hot)
        b.at(lock.x, -33)
        clasp(b, lock)
        b.end()
      } else {
        beam(-170, lock.x - gapHalf)
        beam(lock.x + gapHalf, 170)
        for (const d of [-1, 1]) {
          const edge = lock.x + d * gapHalf
          lamp(b, edge, 0, cold, 7)
          b.bar(edge, -6, edge + d * 9, -19, 4, cold)
        }
      }
      for (const d of [-1, 1]) lamp(b, 166 * d, 0, red, 8)
      b.end()
    } else {
      b.oval(x, py(0, o.z), 12 * k, 4 * k, '#ff251a80')
      lamp(b, x, y, red, 11 * k)
    }
  }
  projectiles(b, m)
  hero(b, m, r)
  if (m.pickup) pickupArt(b, 240 + m.x, 195 - m.height, m.pickup.code, m.pickup.age)
  if (r.player.respawn > 36) b.block(0, 0, 480, 270, '#ff452733')
}
