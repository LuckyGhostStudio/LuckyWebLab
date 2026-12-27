import { type Ink, hot, cold, bone, sin, cos } from '../trial/ink.ts'
import type { Rail, Unit } from './rail.ts'
import { eyeHeight, hatchTime } from './interlock.ts'

const voidColor = '#090e1d',
  dark = '#151d33',
  body = '#30415a',
  edge = '#778da0',
  rust = '#8b3722',
  brass = '#df692d',
  cyan = '#3dabc1',
  red = '#ff3a33'

function rivets(b: Ink, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    b.block(x + i * 14, y, 6, 7, voidColor)
    b.block(x + i * 14, y, 5, 4, edge)
  }
}
function caution(b: Ink, x: number, y: number, n: number) {
  b.block(x - 4, y - 3, n * 18 + 8, 18, voidColor)
  for (let i = 0; i < n; i++) {
    const a = x + i * 18
    b.poly(hot, [a, y + 12, a + 7, y, a + 16, y, a + 9, y + 12])
  }
}
function panel(b: Ink, w: number, h: number, c: string) {
  b.poly(
    c,
    [-w + 15, -h, w - 15, -h, w, -h + 15, w, h - 15, w - 15, h, -w + 15, h, -w, h - 15, -w, -h + 15],
    voidColor,
    9,
  )
  b.block(-w + 14, -h, 2 * w - 28, 4, c === brass ? hot : edge)
}
function bearing(b: Ink, r: number, c: string) {
  b.oval(0, 0, r, r, voidColor)
  b.oval(0, -2, r - 4, r - 5, c)
  b.oval(0, 0, r - 9, r - 9, dark)
}
function meter(b: Ink, u: Unit, w: number, y: number) {
  b.block(-w - 4, y - 3, 2 * w + 8, 12, voidColor)
  if (u.hp) b.block(-w, y, (2 * w * u.hp) / u.max, 6, u.kind === 'gun' ? red : hot)
}
function turret(b: Ink, u: Unit, charge: number) {
  b.at(u.x, -eyeHeight)
  panel(b, 44, 48, u.hp ? brass : body)
  bearing(b, 39, u.hp ? edge : rust)
  if (u.hp) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      b.block(26 * cos(angle) - 3, 26 * sin(angle) - 3, 6, 6, i * 5 < charge ? hot : edge)
    }
    b.oval(0, 0, 22, 22, voidColor)
    b.oval(0, 0, 17, 17, u.flash ? bone : red)
    b.oval(0, 0, 10, 10, charge ? hot : rust)
    b.block(-4, -4, 8, 8, bone)
    meter(b, u, 37, -62)
  } else {
    for (let i = -2; i <= 2; i++) b.block(-20, i * 9, 40, 5, voidColor)
    b.bar(-20, -24, 21, 22, 6, voidColor)
  }
  b.end()
}
function carriage(b: Ink, r: Rail, u: Unit, age: number) {
  const lock = r.interlock
  const k = lock.unlocked < 0 ? 0 : Math.min(1, (age - lock.unlocked) / hatchTime)
  b.at(u.x, -eyeHeight)
  panel(b, 59, 63, body)
  bearing(b, 54, u.hp ? brass : body)
  if (!u.hp) {
    b.oval(0, 0, 36, 36, voidColor)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      b.bar(20 * cos(a), 20 * sin(a), 46 * cos(a + 0.2), 46 * sin(a + 0.2), 5, voidColor)
      if (r.shift < 30) b.block(35 * cos(a) - 3, 35 * sin(a) - 3, 6, 6, brass)
    }
    b.end()
    return
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6 + age * (lock.open ? 0.06 : 0.007)
    b.block(cos(a) * 40 - 4, sin(a) * 40 - 4, 8, 8, lock.locking ? red : hot)
  }
  b.oval(0, 0, 33, 33, u.flash ? bone : rust)
  const glow = 27 + 3 * sin(age * 0.14)
  for (const [size, c] of [
    [glow, red],
    [glow - 7, hot],
    [glow - 14, bone],
  ] as const)
    b.poly(c, [0, -size, size, 0, 0, size, -size, 0])
  if (k < 1) {
    for (const s of [-1, 1]) {
      b.at(s * 45 * k, 0)
      b.c.scale(s, 1)
      b.poly(body, [0, -49, 21, -49, 49, -23, 49, 23, 21, 49, 0, 49], voidColor, 6)
      b.block(3, -45, 6, 90, edge)
      for (let j = -2; j <= 2; j++) b.block(16, j * 13 - 3, 21, 7, voidColor)
      b.block(40, -16, 5, 32, lock.released.has(s) ? cold : rust)
      b.end()
    }
    b.at(0, 0)
    b.c.globalAlpha *= 1 - k
    b.block(-17, -12, 34, 27, voidColor)
    b.block(-10, -22, 20, 13, edge)
    b.block(-5, -17, 10, 8, voidColor)
    b.block(-12, -8, 24, 18, hot)
    b.block(-3, -5, 6, 12, dark)
    b.end()
  } else meter(b, u, 52, -76)
  b.end()
}

// Draw in track coordinates. At full approach the sockets and rail
// share the same projection as player rounds and warning cones.
export function interlockArt(b: Ink, r: Rail, units: Unit[], preview: boolean, t: number) {
  const age = preview ? 0 : r.age
  const [eye, left, right] = units
  const split = Math.max(0, (t - 0.21) / 0.79)
  const kick = t > 0 && t < 0.59 ? 5 * sin(210 * t) : 0
  b.at(kick, 0)
  for (const s of [-1, 1]) {
    b.at(s * split * split * 430, 0)
    b.c.scale(s, 1)
    // Paired exhaust stacks, pipework and walking gantry.
    for (let j = 0; j < 5; j++) {
      const p = (j / 5 + age / 110) % 1
      b.oval(214 + 32 * p + 6 * sin(8 * p), -223 - 70 * p, 13 + p * 30, 10 + p * 12, '#7890a328')
    }
    b.block(194, -228, 39, 165, voidColor)
    b.block(200, -220, 27, 157, body)
    b.block(201, -220, 6, 143, edge)
    for (let j = 0; j < 3; j++) b.block(192, -224 + j * 16, 43, 9, j === 0 ? hot : rust)
    b.bar(85, -176, 247, -131, 23, voidColor)
    b.bar(85, -178, 247, -133, 9, edge)
    b.bar(181, -166, 284, -77, 22, voidColor)
    b.bar(181, -167, 284, -78, 11, brass)
    b.block(135, -181, 28, 94, voidColor)
    b.block(140, -175, 17, 90, rust)
    b.block(141, -175, 5, 88, hot)
    b.block(0, -159, 268, 147, voidColor)
    b.block(0, -153, 268, 8, edge)
    b.block(0, -143, 222, 7, body)
    b.block(0, -38, 242, 17, body)
    b.block(0, -31, 218, 4, edge)
    rivets(b, 10, -35, 10)
    for (let i = 0; i < 15; i++) b.block(i * 14, -124, 8, 73, dark)
    for (let j = 0; j < 3; j++) {
      b.at(190 + j * 39, -19)
      bearing(b, 24, body)
      b.block(cos(age * 0.2) * 10 - 3, sin(age * 0.2) * 10 - 3, 6, 6, edge)
      b.end()
    }
    b.at(232, -94)
    panel(b, 63, 72, brass)
    b.block(-56, -57, 104, 76, rust)
    for (let j = 0; j < 6; j++) {
      b.block(-49, -52 + j * 11, 89, 9, voidColor)
      b.block(-49, -52 + j * 11, 89, 2, edge)
    }
    b.block(-54, 26, 95, 24, voidColor)
    for (let j = 0; j < 4; j++) b.block(-48 + j * 23, 30, 16, 12, t ? cold : j === 0 ? red : bone)
    rivets(b, -42, 56, 7)
    b.end()
    b.block(162, -36, 144, 24, voidColor)
    caution(b, 171, -31, 7)
    b.block(272, -155, 12, 96, hot)
    b.block(282, -144, 14, 30, voidColor)
    b.block(285, -140, 9, 20, age % 44 < 22 ? red : rust)
    b.end()
  }
  // Upper cabin lifts clear while the chassis splits around the train.
  b.at(0, -split * 240)
  b.at(0, -189)
  panel(b, 110, 34, body)
  b.block(-86, -24, 172, 48, voidColor)
  for (let i = -2; i <= 2; i++) {
    b.block(i * 32 - 13, -18, 26, 35, '#175366')
    b.block(i * 32 - 13, -3, 26, 20, cyan)
    b.bar(i * 32 - 11, 12, i * 32 + 6, -8, 5, '#94ebdf')
  }
  b.block(-88, -44, 176, 13, voidColor)
  b.block(-82, -44, 164, 4, brass)
  for (const s of [-1, 1]) {
    b.block(s * 113 - 4, -64, 8, 57, voidColor)
    b.block(s * 113 - 6, -66, 12, 10, age % 60 < 30 ? red : rust)
  }
  b.end()
  for (const pod of [left, right]) {
    const cut = r.interlock.released.get(Math.sign(pod.x))
    const slide = cut === undefined ? 0 : Math.min(1, (age - cut) / 42)
    if (slide < 1) {
      b.at(0, slide * 46)
      b.c.globalAlpha *= 1 - slide
      turret(b, pod, preview ? 0 : r.charge(pod))
      b.end()
    }
  }
  if (t > 0 && t < 0.64) {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const p = (t * 2 + i / 12) % 1
        const radius = 10 + p * 29
        b.oval(s * (115 + p * 103), -65 - 120 * p + sin(7 * i) * 16, radius * 0.83, radius, '#afc3c633')
      }
    }
  }
  carriage(b, r, eye, age)
  b.end()
  b.end()
}

export function pressArt(b: Ink) {
  b.poly(voidColor, [-44, 0, -44, -63, -34, -71, 34, -71, 44, -63, 44, 0])
  b.block(-26, -73, 52, 8, body)
  b.block(-15, -72, 30, 4, red)
  b.block(-40, -64, 80, 61, rust)
  b.block(-40, -64, 80, 5, hot)
  b.block(-32, -57, 64, 33, '#6d271e')
  rivets(b, -24, -56, 4)
  b.block(-5, -47, 10, 6, red)
  caution(b, -36, -18, 4)
  for (const s of [-1, 1]) {
    b.block(s * 37 - 5, -56, 10, 39, body)
    b.block(s * 37 - 3, -54, 6, 33, edge)
    b.bar(0, -26, s * 24, -49, 12, voidColor)
    b.bar(0, -29, s * 24, -52, 6, hot)
  }
}
