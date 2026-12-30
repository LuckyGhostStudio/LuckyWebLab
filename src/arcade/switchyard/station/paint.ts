import { figure, revival } from '../trial/revival.ts'
import type { Pose, Shot, Burst } from './depth.ts'
import { Ink, bone, hot, cold, sin, cos, sheet } from '../trial/ink.ts'
import { tint } from '../bridge/arsenal.ts'
import type { Run } from '../world.ts'
import { type Rail, range, crossing, type Unit, type Section } from './rail.ts'
import { capsule, pickupArt } from '../bridge/armory-art.ts'
import { armored, charge, type Actor } from './convoy.ts'
import { coast } from './coast.ts'
import { interlockArt, pressArt } from './interlock-art.ts'
import { eyeHeight } from './interlock.ts'
import harbor from './harbor.webp'

const night = '#0a1121',
  steel = '#404966',
  rim = '#8597a6',
  oxide = '#973e2e',
  orange = '#ff7031',
  red = '#ff392e'
const sea = new Image()
sea.src = harbor
const ready = sea.decode().catch(() => null)
export const scale = (z: number) => 230 / (230 + z)
export const px = (x: number, z: number) => 240 + x * scale(z)
export const py = (h: number, z: number) => 70 + (155 - h) * scale(z)

// Sprites are drawn at deck scale, then stamped with nearest-neighbour
// sampling. World-space hazards and their shadows share the same projection.
export function place(b: Ink, x: number, z: number, h = 0) {
  b.at(px(x, z), py(h, z))
  b.c.scale(scale(z), scale(z))
}
function light(b: Ink, x: number, y: number, color: string, r = 3) {
  b.block(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4, color + '38')
  b.block(x - r, y - r, r * 2, r * 2, color)
  b.block(x - r / 2, y - 1, r, 2, bone)
}
function stripes(b: Ink, x: number, y: number, n: number) {
  b.block(x, y, n * 12, 6, night)
  for (let i = 0; i < n; i++) b.bar(x + i * 12 + 3, y + 4, x + i * 12 + 7, y + 1, 4, hot)
}
function line(b: Ink, x: number, h: number, z: number, end: number, color: string, size = 1) {
  b.bar(px(x, z), py(h, z), px(x, end), py(h, end), size, color)
}
function tracks(b: Ink, r: Rail) {
  const far = 1680,
    near = -56
  b.poly('#1b283c', [px(-184, far), py(0, far), px(184, far), py(0, far), 510, 279, -30, 279])
  for (let z = far - (r.travel % 38); z > near; z -= 38) {
    const k = scale(z)
    b.block(240 - 178 * k, py(0, z), 356 * k, 6 * k, '#090f20')
    b.block(240 - 170 * k, py(0, z), 340 * k, 2 * k, '#334154')
  }
  for (const side of [-1, 1]) {
    for (const offset of [28, 72, 128, 176]) {
      line(b, side * offset, 0, near, far, '#101629', 6)
      line(b, side * offset, 1, near, far, '#697182', 2)
      line(b, side * offset, 2, near, far, '#e9996a')
    }
    for (const h of [2, 19, 26]) {
      line(b, 190 * side, h, near, far, night, h === 2 ? 5 : 2)
      line(b, 190 * side, h + 1, near, far, '#526076')
    }
    for (let z = far - (r.travel % 78); z > near; z -= 78) {
      place(b, 190 * side, z)
      b.block(-4, -32, 8, 42, night)
      b.block(-3, -31, 2, 31, steel)
      b.block(-4, -29, 8, 3, hot)
      b.end()
    }
  }
  for (let z = far - (r.travel % 480); z > near; z -= 480) {
    const k = scale(z)
    if (z > range) b.c.globalAlpha = Math.max(0.15, 1 - z / far)
    for (const s of [-1, 1]) {
      place(b, s * 208, z)
      b.block(-11, -234, 22, 252, night)
      b.block(-7, -232, 11, 209, '#294057')
      for (let y = -210; y < -32; y += 28) b.bar(-6, y, 6, y + 18, 3, night)
      b.block(-12, -59, 25, 52, steel)
      b.block(-10, -54, 21, 42, night)
      light(b, 0, -44, orange, 4)
      b.bar(0, -143, -68 * s, -226, 11, night)
      b.bar(0, -143, -68 * s, -226, 3, steel)
      b.end()
      if (z < 830) line(b, 160 * s, 197, z, z + 480, '#141830')
    }
    b.block(240 - 230 * k, py(240, z), 460 * k, 22 * k, night)
    b.block(240 - 230 * k, py(225, z), 460 * k, 4 * k, steel)
    for (const n of [-145, 112]) b.block(240 + n * k, py(218, z), 33 * k, 4 * k, bone)
    b.c.globalAlpha = 1
  }
}
function deck(b: Ink) {
  b.poly(night, [80, 193, 400, 193, 487, 270, -7, 270])
  b.poly('#364158', [84, 195, 396, 195, 475, 270, 5, 270])
  b.block(82, 194, 316, 2, '#bf765d')
  for (let i = -3; i <= 3; i++) {
    line(b, i * 50, 0, -50, 49, night, 3)
    line(b, i * 50 + 2, 0, -50, 49, '#596079')
  }
  for (const y of [202, 218, 243, 262]) {
    const w = y * 1.04 - 122
    b.block(240 - w * 2, y, 4 * w, 2, night)
    b.block(240 - w * 2, y + 2, 4 * w, 1, '#56637a')
    for (let i = -3; i < 3; i++) {
      b.block(240 + (i + 0.5) * w * 0.58, y + 5, 6, 2, night)
      b.block(240 + (i + 0.5) * w * 0.58, y + 5, 4, 1, rim)
    }
  }
  for (const s of [-1, 1]) {
    b.bar(240 + s * 153, 196, 240 + s * 229, 270, 10, night)
    b.bar(240 + s * 153, 196, 240 + s * 229, 270, 6, oxide)
    b.bar(240 + s * 149, 196, 240 + s * 225, 270, 2, hot)
    stripes(b, 240 + s * 141 - 23, 235, 4)
    for (const x of [108, 134]) b.block(240 + x * s - 6, 196, 12, 2, cold)
    for (let i = 0; i < 7; i++) b.block(240 + s * 96 - 19 + i * 6, 252, 4, 6, night)
  }
}
function wagon(b: Ink, x: number, z: number, shunter = false) {
  place(b, x, z)
  b.oval(0, 0, 47, 5, '#060913ba')
  for (const s of [-1, 1]) {
    b.block(s * 29 - 6, -14, 12, 15, night)
    b.block(s * 29 - 4, -13, 7, 10, steel)
  }
  b.block(-43, -65, 86, 57, night)
  b.block(-40, -62, 80, 48, shunter ? steel : oxide)
  b.block(-40, -63, 80, 3, shunter ? rim : hot)
  b.block(-45, -17, 90, 10, night)
  stripes(b, -42, -14, 7)
  if (shunter) {
    b.block(-42, -111, 84, 38, night)
    b.block(-39, -104, 78, 24, steel)
    stripes(b, -36, -100, 6)
    for (let x = -30; x <= 30; x += 12) b.block(x, -91, 7, 9, night)
    b.block(-37, -77, 74, 39, night)
    b.block(-33, -73, 66, 3, hot)
    for (const s of [-1, 1]) {
      b.block(s * 16 - 14, -66, 28, 20, '#207a90')
      b.block(s * 16 - 14, -55, 28, 9, '#63d0cc')
      b.bar(s * 16 - 10, -52, s * 16, -63, 4, '#8aede0')
      light(b, s * 30, -30, red, 5)
    }
    for (let i = 0; i < 3; i++) b.block(-14, -35 + i * 5, 28, 3, night)
  } else {
    for (let i = -32; i <= 32; i += 8) {
      b.block(i, -57, 4, 38, '#6e2926')
      b.block(i + 3, -57, 2, 38, '#d46038')
    }
    b.bar(-32, -54, 32, -22, 4, night)
    b.bar(-32, -22, 32, -54, 4, night)
    b.block(-9, -48, 18, 20, night)
    b.block(-6, -45, 12, 14, '#b16a41')
    for (const s of [-1, 1]) light(b, s * 34, -53, red, 4)
  }
  b.end()
}
function consoleUnit(b: Ink, u: Unit, r: Rail) {
  b.at(u.x, -42)
  b.block(-38, -39, 76, 80, night)
  b.block(-35, -36, 70, 72, u.flash ? '#ffdb9b' : steel)
  b.block(-33, -33, 66, 66, '#141e36')
  if (!u.hp) {
    for (let i = -20; i <= 20; i += 10) b.block(-22, i, 44, 5, night)
    b.end()
    return
  }
  if (u.kind === 'signal') {
    const on = Math.abs(u.x - r.x) < 32
    const color = u.flash ? bone : orange
    for (const s of [-1, 1]) {
      b.block(30 * s - 2, -21, 4, 42, on ? cold : oxide)
      b.block(-17, s * 29 - 1, 34, 3, hot)
    }
    for (const [size, paint] of [
      [29, oxide],
      [24, color],
      [18, night],
      [12, color],
      [6, bone],
    ] as const)
      b.poly(paint, [0, -size, size, 0, 0, size, -size, 0])
  } else {
    b.oval(0, 0, 28, 28, night)
    b.oval(0, 0, 23, 23, r.charge(u) ? red : rim)
    b.oval(0, 0, 18, 18, '#182e46')
    if (u.kind === 'lamp') {
      b.oval(0, 0, 14, 14, hot)
      b.oval(-3, -2, 9, 9, bone)
    } else {
      for (const s of [-1, 1]) {
        b.block(s * 14 - 5, -14, 10, 28, night)
        b.block(s * 14 - 4, -10, 8, 14, oxide)
      }
      light(b, 0, 0, r.charge(u) ? orange : red, r.charge(u) ? 11 : 6)
    }
  }
  b.block(-30, -47, 60, 6, night)
  b.block(-29, -46, (58 * u.hp) / u.max, 4, u.kind === 'signal' ? hot : red)
  b.end()
}
function gantry(b: Ink, r: Rail, preview = false, offset = 0) {
  const { units, section } = preview ? r.approach! : r
  if (!units.length) return
  const t = preview ? 0 : r.shift / crossing
  const z = range + offset - 445 * t * t
  place(b, 0, z)
  if (section === 'exit') {
    interlockArt(b, r, units, preview, t)
    b.end()
    return
  }
  for (const s of [-1, 1]) {
    b.block(170 * s - 12, -162, 24, 174, night)
    b.block(170 * s - 8, -154, 16, 136, steel)
    b.block(170 * s - 5, -149, 4, 112, rim)
    light(b, 170 * s, -124, t ? cold : red, 5)
    b.block(s * 170 - 15, -84, 30, 65, night)
    for (let i = 0; i < 4; i++) b.block(s * 170 - 11, -78 + i * 14, 22, 6, orange)
  }
  b.at(0, -Math.min(1, t * 2.25) * 202)
  b.block(-171, -123, 342, 123, night)
  b.block(-160, -114, 320, 103, '#243655')
  for (let i = -148; i <= 148; i += 11) b.block(i, -112, 6, 102, '#142032')
  b.block(-178, -127, 356, 8, night)
  b.block(-172, -123, 344, 3, rim)
  stripes(b, -156, -112, 26)
  for (const x of [-142, -48, 48, 142]) b.block(x, -98, 4, 91, steel)
  b.block(-158, -6, 316, 3, t ? cold : oxide)
  if (section === 'locks') {
    for (const u of units) {
      if (u.kind !== 'signal') continue
      const side = Math.sign(u.x)
      b.block(u.x - 6, -141, 12, 67, night)
      b.block(Math.min(0, u.x), -142, 101, 14, night)
      b.block(Math.min(0, u.x), -139, 101, 6, u.hp ? orange : cold)
      b.block(u.x - 3, -139, 6, 64, u.hp ? orange : cold)
      light(b, u.x, -135, u.hp ? orange : cold, 9)
      if (u.hp) b.block(side * 161 - 8, -78, 16, 80, hot)
    }
    b.block(-18, -151, 36, 33, night)
    stripes(b, -12, -138, 2)
  }
  for (const u of units) consoleUnit(b, u, r)
  b.end()
  b.end()
}
function actor(b: Ink, a: Actor) {
  const lock = charge(a)
  const size = scale(a.z)
  const x = px(a.x, a.z),
    y = py(32, a.z)
  const shade = a.flash ? bone : '#c34b31'
  const heavy = a.kind === 'cannon'
  if (lock || (a.kind === 'ram' && a.z > 0)) {
    const ram = a.kind === 'ram'
    const target = 240 + (ram ? a.x : a.aim)
    const w = ram ? 33 : heavy ? 27 : 13
    const from = ram ? py(0, a.z) : y
    b.poly(heavy ? '#ff892334' : '#ff413938', [x - 6, from, x + 6, from, target + w, 223, target - w, 223])
    b.bar(x, from, target, 215, 1, heavy ? hot : '#ff685890')
    if (heavy || ram) for (const s of [-1, 1]) b.block(target + s * w - 1, 206, 3, 12, heavy ? hot : red)
  }
  if (a.code) {
    const color = tint[a.code]
    b.oval(x, py(0, a.z), 24 * size, 4 * size, color + '55')
    if (a.kind === 'drop' && a.z > 0) {
      b.bar(x, py(0, a.z), x, py(a.h, a.z), 2, color)
      for (const s of [-1, 1]) b.bar(240 + a.x + s * 16, 209, 240 + a.x + s * 9, 214, 3, color)
    }
    place(b, a.x, a.z, a.h)
    if (a.kind === 'drone') {
      for (const s of [-1, 1]) {
        b.bar(s * 6, 0, s * 28, -10, 7, night)
        b.block(s * 28 - 7, -15, 14, 17, night)
        b.block(s * 28 - 5, -13, 10, 6, rim)
        b.block(s * 28 - 3, 1, 6, 5, color)
        b.block(s * 28 - 1, 5, 2, 5 + (a.age % 4), bone)
        const span = 8 + 8 * Math.abs(sin(a.age * 0.7))
        b.block(s * 28 - span, -19, span * 2, 2, bone)
      }
    }
    b.c.scale(1.85, 1.85)
    capsule(b, 0, 0, a.code, a.age)
    b.end()
    return
  }
  place(b, a.x, a.z)
  b.oval(0, 0, a.radius + 5, 5, '#060a19bb')
  if (heavy || a.kind === 'ram') {
    for (const s of [-1, 1]) {
      b.block(s * 23 - 9, -29, 18, 30, night)
      for (let j = 0; j < 4; j++) b.block(s * 23 - 6, -27 + j * 7 + (a.age % 3), 12, 3, steel)
    }
    b.block(-29, -42, 58, 34, night)
    b.block(-26, -39, 52, 25, shade)
    b.block(-26, -39, 52, 3, hot)
    for (const s of [-1, 1]) light(b, 20 * s, -28, red, 4)
    if (heavy) {
      b.block(-18, -56, 36, 42, night)
      b.block(-14, -52, 28, 36, steel)
      b.oval(0, -34, 16, 16, night)
      b.oval(0, -34, 12, 12, lock ? orange : rim)
      b.oval(0, -34, 9, 9, night)
      if (lock) light(b, 0, -34, hot, 3 + lock / 9)
    } else {
      b.block(-18, -51, 36, 21, night)
      b.block(-14, -48, 28, 10, '#821e38')
      b.block(-12, -46, 24, 4, red)
      b.block(-5, -46, 10, 3, bone)
      for (const s of [-1, 1]) {
        b.bar(s * 29, -22, s * 3, -10, 10, night)
        b.bar(s * 29, -22, s * 3, -10, 4, hot)
      }
    }
  } else {
    const cover = a.kind === 'guard'
    const crouch = armored(a)
    b.at(0, crouch ? 22 : 0)
    if (crouch) {
      b.c.beginPath()
      b.c.rect(-35, -75, 70, 45)
      b.c.clip()
    }
    for (const s of [-1, 1]) {
      const step = cover || lock ? 0 : sin(a.age * 0.39) * 7
      b.bar(s * 6, -21, s * (9 + step), -5, 10, night)
      b.bar(s * 6, -20, s * (8 + step), -7, 5, steel)
      b.block(s * (9 + step) - 6, -6, 12, 6, night)
    }
    b.block(-15, -42, 30, 24, night)
    b.block(-12, -40, 24, 17, shade)
    b.block(-6, -36, 12, 10, oxide)
    b.block(-11, -60, 22, 21, night)
    b.block(-8, -59, 16, 5, cover ? rim : orange)
    b.block(-14, -54, 28, 5, cover ? steel : shade)
    b.block(-8, -48, 16, 4, red)
    b.block(-3, -48, 6, 3, bone)
    for (const s of [-1, 1]) {
      b.bar(s * 15, -36, s * 10, -30, 10, night)
      b.block(s * 15 - 5, -41, 10, 8, shade)
      b.block(s * 10 - 4, -31, 8, 5, rim)
    }
    b.block(-7, -39, 14, 15, night)
    light(b, 0, -32, lock ? orange : rim, lock ? 5 : 2)
    b.end()
    if (cover) {
      b.oval(0, 0, 32, 5, '#060a19bb')
      b.block(-28, -27, 56, 30, night)
      b.block(-25, -25, 50, 22, steel)
      b.block(-25, -25, 50, 3, rim)
      stripes(b, -24, -12, 4)
      if (crouch) {
        b.block(-25, -45, 50, 23, night)
        b.block(-22, -42, 44, 17, steel)
        b.block(-17, -40, 34, 4, hot)
      }
    }
  }
  if (a.hp < a.max && a.z > 0) {
    b.block(-22, -70, 44, 6, night)
    b.block(-20, -69, (40 * a.hp) / a.max, 3, red)
  }
  b.end()
}
export function hero(b: Ink, r: Pose, run: Run) {
  const { player: p } = run
  if (p.respawn) return
  b.at(240 + r.x, 225)
  b.oval(0, 0, 21 - r.height * 0.12, 4, '#060a19b0')
  const view = revival(run, true)
  if (view !== 'hidden') {
    b.at(0, -r.height)
    figure(b, view === 'outline', (layer) => rearPose(layer, r, run))
    b.end()
  }
  b.end()
}

function rearPose(b: Ink, r: Pose, { player: p, tick }: Run) {
  const tuck = p.crouch ? 15 : 0
  const step = p.axis ? sin(tick * 0.36) * 5 : 0
  const lean = p.axis * 3
  for (const s of [-1, 1]) {
    const knee = 11 * s + step,
      boot = 13 * s - step
    const lift = r.jump ? 7 + (s + 1) * 3 : Math.max(0, step * s)
    for (const [weight, color] of [
      [11, night],
      [7, steel],
      [3, '#74798a'],
    ] as const) {
      b.bar(s * 4, -21 + tuck * 0.6, knee, -11 + lift, weight, color)
      b.bar(knee, -11 + lift, boot, -4 - lift, weight, color)
    }
    b.block(boot - 6, -6 - lift, 13, 7, night)
    b.block(boot - 5, -6 - lift, 9, 2, '#82523b')
  }
  b.at(lean, -21 + tuck)
  b.block(-11, -21, 22, 22, night)
  b.block(-10, -19, 20, 16, oxide)
  b.block(-9, -18, 18, 10, orange)
  for (const s of [-1, 1]) {
    b.bar(9 * s, -16, 15 * s, -9, 9, night)
    b.bar(9 * s, -16, 15 * s, -10, 6, orange)
    b.bar(10 * s, -17, 14 * s, -12, 2, hot)
  }
  b.block(7, -28, 7, 17, night)
  b.block(8, -26, 3, 12, rim)
  b.block(7, -23, 7, 3, tint[p.weapon])
  if (p.flash) {
    b.bar(10, -27, 4, -35, 4, hot)
    b.block(7, -32, 6, 6, bone)
  }
  b.bar(-7, -19, 7, -3, 4, night)
  b.bar(-7, -19, 7, -3, 2, bone)
  b.block(-9, -14, 13, 12, night)
  b.block(-8, -13, 10, 9, '#81533c')
  b.block(-7, -11, 8, 2, hot)
  b.block(-5, -7, 4, 2, cold)
  b.block(-10, -3, 20, 5, night)
  b.block(4, -3, 4, 4, '#af8462')
  b.block(-7, -30, 14, 12, night)
  b.block(-5, -32, 10, 3, night)
  b.block(-6, -30, 11, 3, '#563331')
  b.block(-6, -31, 8, 1, hot)
  b.block(-8, -25, 16, 3, '#845444')
  b.block(-7, -25, 4, 2, hot)
  b.block(-4, -20, 8, 2, '#b56848')
  b.end()
}
const environment = (s: Section) => (s === 'freight' || s === 'locks' ? 'containers' : s)
const fog = (s: Section) => (s === 'siding' ? 0.14 : s === 'light' ? 0.24 : s === 'exit' ? 0.36 : 0)

// The view through a portal grows out from the vanishing point. Both
// landscapes share the same track, deck and camera for the entire crossing.
function portal(b: Ink, t: number) {
  const c = b.c
  const k = 1.74 * t * t
  b.at(240, 70)
  c.scale(k, k)
  for (const side of [-1, 1]) {
    b.block(side * 209 - 12, -96, 24, 276, night)
    b.block(side * 209 - 7, -94, 14, 256, steel)
    b.block(side * 209 - 4, -86, 3, 235, rim)
    b.bar(side * 206, -46, side * 146, -98, 16, night)
    b.bar(side * 206, -46, side * 146, -98, 6, steel)
    for (const h of [-35, 28, 91]) {
      b.block(side * 209 - 14, h, 28, 38, night)
      light(b, side * 209, h + 13, cold, 7)
    }
  }
  b.block(-221, -118, 442, 29, night)
  b.block(-218, -114, 436, 5, rim)
  stripes(b, -192, -103, 32)
  b.block(-77, -111, 154, 17, night)
  for (const dx of [-42, 0, 42]) b.block(dx - 15, -106, 30, 6, bone)
  b.end()
  c.beginPath()
  for (const s of [-1, 1]) {
    const pts = [
      [198, 186],
      [198, -44],
      [146, -90],
    ]
    for (const [x, y] of s < 0 ? pts : pts.reverse()) c.lineTo(240 + s * k * x, 70 + k * y)
  }
  c.closePath()
  c.clip()
}
export async function stationPainter() {
  await ready
  const sky = sheet(480, 270, 1)
  sky.block(0, 0, 480, 270, sky.shade(0, 270, night, '#367b83', night))
  if (sea.naturalWidth) {
    sky.c.imageSmoothingEnabled = true
    sky.c.imageSmoothingQuality = 'high'
    sky.c.drawImage(sea, 0, 0, 480, 175)
    sky.block(0, 136, 480, 134, sky.shade(136, 39, '#0a192c00', '#0a192c'))
  }
  const shore = coast(sky)
  return (b: Ink, r: Rail, run: Run) => {
    const c = b.c
    c.save()
    const t = r.shift / crossing
    const next = r.approach?.section
    const density = fog(r.section) * (1 - t) + fog(next ?? r.section) * t
    const backdrop = (s: Section) => {
      shore(b, s, run.tick, r.travel, r.dark, r.branch)
      if (density) {
        c.globalAlpha = density
        for (let i = 0; i < 4; i++) {
          const x = 215 + sin(run.tick * 0.009 + i * 3) * 80
          b.oval(x, 73 + i * 9, 360, 10 + i * 5, '#83c7cd85')
        }
        c.globalAlpha = 1
      }
    }
    backdrop(r.section)
    if (next && environment(next) !== environment(r.section)) {
      c.save()
      portal(b, t)
      backdrop(next)
      c.restore()
    }
    const bend = r.section === 'fork' ? r.branch * sin(Math.PI * t) : 0
    c.save()
    c.transform(1, 0, -bend * 0.36, 1, bend * 81, 0)
    tracks(b, r)
    if (r.section === 'fork' || next === 'fork') {
      c.globalAlpha = r.section === 'fork' ? 1 - t : t
      for (const side of [-1, 1]) {
        if (r.section === 'fork' && r.shift && r.branch !== side) continue
        for (const offset of [-27, 27]) {
          const x = px(offset, 45),
            goal = px(side * 100 + offset, range)
          b.bar(x, py(0, 45), goal, py(0, range), 4, night)
          b.bar(x, py(1, 45), goal, py(1, range), 2, r.section === 'fork' && r.shift ? cold : rim)
        }
      }
      c.globalAlpha = 1
    }
    if (next) {
      const offset = 1250 * (1 - t) ** 2
      c.globalAlpha = Math.min(1, t * 3)
      gantry(b, r, true, offset)
      if (next === 'exit')
        for (const screen of r.interlock.shunters(r.shift - crossing, offset).reverse())
          wagon(b, screen.x, screen.z, true)
      c.globalAlpha = 1
    }
    gantry(b, r)
    c.restore()
    for (const u of r.units) {
      if (!r.charge(u)) continue
      const a = px(u.x, range),
        y = py(r.section === 'exit' ? eyeHeight : 42, range)
      const w = u.kind === 'lamp' ? 54 : 15
      b.poly(u.kind === 'lamp' ? '#ffbf503c' : '#ff3c3d36', [
        a - 3,
        y,
        a + 3,
        y,
        240 + u.aim + w,
        224,
        240 + u.aim - w,
        224,
      ])
      b.bar(a, y, 240 + u.aim, 209, 1, '#ff7131ab')
    }
    for (const screen of r.screens.reverse()) wagon(b, screen.x, screen.z, true)
    deck(b)
    if (r.section === 'exit' && !r.shift && r.interlock.locking) {
      const center = 240 + r.interlock.aim
      const y = py(0, 324)
      b.poly('#ff3a304a', [
        px(r.interlock.aim - 44, 324),
        y,
        px(r.interlock.aim + 44, 324),
        y,
        center + 44,
        225,
        center - 44,
        225,
      ])
      for (const s of [-1, 1]) {
        b.bar(px(r.interlock.aim + s * 44, 324), y, center + s * 44, 225, 2, red)
        light(b, center + s * 44, 213, r.age % 12 < 6 ? bone : red, 7)
      }
    }
    for (const u of r.units) {
      const locked = r.section === 'exit' && !r.interlock.open
      if ((locked ? u.kind !== 'gun' : u.kind !== 'signal') || !u.hp || r.shift) continue
      const aligned = Math.abs(u.x - r.x) < (locked ? 25 : 32)
      for (const s of [-1, 1]) {
        b.bar(240 + u.x + 8 * s, 208, 240 + u.x, 203, 2, aligned ? cold : hot)
        b.bar(240 + u.x + 8 * s, 214, 240 + u.x, 209, 2, aligned ? cold : hot)
      }
    }
    for (let i = r.convoy.actors.length - 1; i >= 0; i--) actor(b, r.convoy.actors[i])
    for (const o of [...r.incoming].sort((a, b) => b.z - a.z)) {
      const k = scale(o.z),
        x = px(o.x, o.z),
        y = py(o.kind === 'bolt' && r.section === 'exit' ? o.h + ((eyeHeight - o.h) * o.z) / range : o.h, o.z)
      if (o.kind === 'press') {
        if (o.z > 0)
          b.poly('#fd532655', [
            x - 44 * k,
            py(0, o.z),
            x + 44 * k,
            py(0, o.z),
            284 + o.x,
            225,
            196 + o.x,
            225,
          ])
        place(b, o.x, o.z)
        pressArt(b)
        b.end()
      } else if (o.kind === 'box') {
        b.poly('#fd532632', [x - 40 * k, py(0, o.z), x + 40 * k, py(0, o.z), 280 + o.x, 225, 200 + o.x, 225])
        wagon(b, o.x, o.z)
      } else if (o.kind === 'cable') {
        b.block(240 - 180 * k, y - 3, 360 * k, 7, night)
        b.block(240 - 180 * k, y - 2, 360 * k, 4, red)
        b.block(240 - 180 * k, y, 360 * k, 1, bone)
        for (const s of [-1, 1]) light(b, 240 + 175 * k * s, y, orange, 6)
      } else if (o.kind === 'shell') {
        b.oval(x, py(0, o.z), 22 * k, 4, red + '88')
        b.oval(x, y, 17 * k, 14 * k, night)
        b.oval(x, y, 14 * k, 11 * k, orange)
        b.oval(x, y, 9 * k, 7 * k, hot)
        b.block(x - 5 * k, y - 2, 10 * k, 4, bone)
      } else {
        b.oval(x, py(0, o.z), 8 * k, 2, '#ff493555')
        b.oval(x, y, 10 * k, 10 * k, night)
        b.oval(x, y, 8 * k, 8 * k, red)
        b.oval(x, y, 4 * k, 4 * k, bone)
      }
    }
    projectiles(b, r)
    hero(b, r, run)
    const gift = r.convoy.pickup
    if (gift) pickupArt(b, 240 + r.x, 195 - r.height, gift.code, gift.age)
    if (run.player.respawn > 36) b.block(0, 0, 480, 270, '#ff452733')
    c.restore()
  }
}

export function projectiles(b: Ink, r: { shots: Shot[]; bursts: Burst[] }) {
  for (const s of r.shots) {
    const x = px(s.x, s.z),
      y = py(s.h, s.z)
    const tail = Math.max(0, s.z - (s.gun === 'L' ? 88 : 22))
    const tx = px(s.x - ((s.z - tail) * s.vx) / s.speed, tail)
    const ty = py(s.start + ((s.h - s.start) * tail) / s.z, tail)
    b.bar(tx, ty, x, y, 4, tint[s.gun])
    b.bar(tx, ty, x, y, 1, bone)
  }
  for (const spark of r.bursts) {
    const v = spark.age / 18
    for (let i = 0; i < 9; i++) {
      const d = spark.size * scale(spark.z) * v * 1.7
      b.block(
        px(spark.x, spark.z) + cos(i * 2.4) * d,
        py(spark.h, spark.z) + sin(i * 2.4) * d + v * v * 4,
        (1 - v) * 5,
        (1 - v) * 4,
        i % 2 ? hot : bone,
      )
    }
  }
}
