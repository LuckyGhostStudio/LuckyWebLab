import { type Ink, ink, bone, hot, cos, sin, PI } from '../trial/ink.ts'
import {
  type Winch,
  room,
  spindle,
  coreY,
  coreHP,
  mortarX,
  mortarY,
  mortarHP,
  cableX,
  cableHP,
  wireY,
  blastRadius,
  aimTicks,
  flightTicks,
} from './stage.ts'

const dark = '#080f1e',
  metal = '#48546a',
  rim = '#abb8b9',
  rust = '#a9412d',
  light = '#ff8642',
  red = '#ff3525'
const hub = spindle - room

function pin(b: Ink, x: number, y: number) {
  b.block(x - 2, y - 2, 5, 5, dark)
  b.block(x - 1, y - 1, 3, 3, metal)
  b.block(x - 1, y - 1, 3, 1, rim)
}

function smoke(b: Ink, x: number, y: number, t: number) {
  for (let j = 0; j < 6; j++) {
    const a = (t + 9 * j) % 54
    b.oval(
      x + sin(j * 11 + a * 0.07) * 4 + a * 0.21,
      y - a * 0.7,
      3 + a * 0.1,
      3 + a * 0.11,
      a < 30 ? '#141522ad' : '#28203465',
    )
  }
}

// Armoured salvage head. The hot rotor doubles as the actual target.
function wheel(b: Ink, w: Winch, t: number, dead: boolean) {
  b.at(hub, coreY)
  const a = w.rotation
  b.oval(0, 0, 65, 65, dark)
  for (let j = 0; j < 24; j++) {
    const r = (PI * j) / 12 + a
    const x = cos(r) * 60,
      y = sin(r) * 60
    b.block(x - 5, y - 5, 10, 10, metal)
    b.block(x - 5, y - 5, 10, 2, rim)
    b.block(x - 4, y + 1, 8, 4, '#25263b')
  }
  b.oval(0, 0, 58, 58, ink)
  b.oval(0, -1, 55, 55, dead ? metal : light)
  b.oval(0, 0, 54, 54, dead ? ink : rust)
  b.oval(0, 0, 48, 48, dark)
  for (let j = 0; j < 4; j++) {
    b.oval(0, 0, 46 - j * 4, 46 - j * 4, '#674348')
    b.oval(0, 1, 45 - j * 4, 45 - j * 4, ink)
  }
  for (let j = 0; j < 10; j++) {
    const r = (PI * j) / 5 + a,
      x = cos(r),
      y = sin(r)
    b.bar(22 * x, 22 * y, 46 * x, 46 * y, 11, dark)
    b.bar(22 * x, 22 * y, 46 * x, 46 * y, 7, dead ? metal : '#b14a2b')
    b.bar(22 * x, 22 * y - 3, 45 * x, 45 * y - 3, 2, dead ? rim : hot)
    pin(b, x * 51, y * 51)
    if (!dead)
      b.bar(
        31 * x - 6 * y,
        31 * y + 6 * x,
        36 * x - 7 * y,
        36 * y + 7 * x,
        3,
        w.hp <= coreHP / 3 ? red : light,
      )
  }
  b.oval(0, 0, 30, 30, dark)
  b.oval(0, -1, 27, 27, rim)
  b.oval(0, 0, 26, 26, metal)
  b.oval(0, 0, 23, 23, dark)
  if (dead) {
    for (let i = 0; i < 7; i++) b.block(-12 + i * 3, -5 + (i % 3), 2, 6, metal)
  } else {
    const pulse = sin(t * 0.19)
    b.oval(0, 0, 31 + pulse * 4, 31 + pulse * 4, '#ff241b4d')
    b.oval(0, 0, 21, 21, '#901828')
    b.oval(0, 0, 19, 19, w.flash ? bone : red)
    b.oval(0, 0, 15, 15, '#b21a25')
    b.oval(0, 0, 12 + pulse, 12 + pulse, w.flash ? bone : '#ff6727')
    b.oval(0, 0, 7 + pulse, 7 + pulse, bone)
    for (let j = 0; j < 4; j++) {
      const x = cos((j * PI) / 2),
        y = sin((j * PI) / 2)
      const r = 22 + pulse * 2
      for (const s of [-1, 1]) b.bar(x * r, y * r, x * (r + 5) + 5 * s * y, y * (r + 5) + 5 * s * x, 2, bone)
    }
    if (w.hp < coreHP / 2) smoke(b, 43, -18, t)
  }
  b.end()
}

// Both batteries have a separate recoil, casing, ammo light and wreck state.
function battery(b: Ink, w: Winch, upper: boolean, t: number) {
  const x = upper ? mortarX : cableX,
    y = upper ? mortarY : wireY
  const hp = upper ? w.mortar : w.cable
  const charge = w.phase === (upper ? 'mark' : 'tension')
  const firing = w.phase === (upper ? 'flight' : 'wire')
  const flash = upper ? w.mortarFlash : w.cableFlash
  b.at(x, y)
  b.block(-18, -14, 54, 28, dark)
  b.block(-16, -13, 49, 25, metal)
  for (let i = 0; i < 4; i++) b.block(17, -10 + i * 6, 16, 3, ink)
  if (hp && w.phase !== 'depart') {
    const kick = firing ? Math.max(0, 8 - w.age) : 0
    if (upper) {
      b.block(-33, -13, 17, 10, ink)
      b.block(-31, -11, 13, 6, charge ? red : light)
      b.block(-31, -11, 13, 2, bone)
    }
    b.at(kick, 0)
    if (upper) b.c.rotate(0.62)
    b.block(-40, -8, 39, 16, dark)
    b.block(-39, -6, 36, 11, metal)
    b.block(-38, -5, 35, 2, rim)
    b.block(-38, 2, 35, 3, '#28283a')
    for (const dx of [-39, -32, -22]) {
      b.block(dx, -8, 4, 16, ink)
      b.block(dx, -7, 2, 13, dx === -22 ? light : rim)
    }
    b.block(-41, -5, 3, 10, charge || firing ? red : ink)
    if (charge) b.oval(-42, 0, 7 + sin(t * 0.3) * 2, 7, '#ff3c254a')
    if (kick > 3) b.poly(bone, [-39, -6, -55, -9, -49, 0, -62, 1, -40, 6])
    b.end()
    b.poly(dark, [-21, 5, -21, -6, -12, -15, 11, -15, 19, -6, 19, 7, 12, 14, -14, 14])
    b.poly(flash ? bone : rust, [-18, 5, -18, -5, -11, -12, 10, -12, 16, -6, 16, 6, 10, 11, -12, 11])
    b.block(-10, -12, 21, 2, light)
    b.block(-13, 7, 24, 3, '#61303a')
    b.oval(0, 0, 10, 10, dark)
    b.oval(0, 0, 8, 8, metal)
    b.oval(0, 0, 6, 6, ink)
    b.oval(0, 0, 4, 4, charge && t % 8 < 4 ? bone : red)
    b.block(-2, -2, 3, 2, bone)
    pin(b, 12, 1)
    const n = upper ? mortarHP : cableHP
    b.block(-n - 1, -20, n * 2 + 2, 5, ink)
    b.block(-n, -19, hp * 2, 3, charge ? red : hot)
    for (let j = 2; j < n; j += 2) b.block(-n + 2 * j, -19, 1, 3, dark)
  } else {
    b.block(-15, -10, 31, 20, dark)
    for (let i = -12; i <= 12; i += 5) b.bar(i, 7, i + 3, 1 + sin(i) * 4, 3, '#6e4543')
    b.block(-8, 4, 7, 2, t % 20 < 10 ? rust : light)
    smoke(b, 0, 0, t)
  }
  b.end()
}

export function breaker(b: Ink, w: Winch, t: number) {
  const dead = w.phase === 'depart'
  b.at(dead ? Math.min(270, w.age * w.age * 0.045) : 0, 0)
  // Riveted boiler, copper feed lines, a heavy cantilever supporting the gun cradle.
  b.poly(dark, [258, 163, 261, 104, 323, 54, 344, 36, 405, 27, 460, 59, 480, 58, 480, 170, 258, 170])
  for (let i = 0; i < 4; i++) {
    const x = 424 + i * 14
    b.block(x, 23 + i * 6, 12, 146, ink)
    b.block(x + 1, 25 + i * 6, 8, 140, '#713641')
    b.block(x + 2, 25 + i * 6, 2, 137, light)
    for (let j = 0; j < 4; j++) b.block(x - 1, 47 + j * 31, 14, 5, metal)
  }
  b.bar(270, 112, 344, 42, 23, ink)
  b.bar(270, 112, 344, 42, 16, metal)
  b.bar(268, 106, 339, 39, 3, rim)
  b.bar(275, 110, 345, 45, 6, '#273042')
  b.bar(293, 93, 340, 49, 3, light)
  b.bar(319, 137, 353, 106, 15, metal)
  b.block(305, 133, 168, 36, metal)
  b.block(311, 139, 155, 25, dark)
  for (let x = 314; x < 462; x += 8) b.block(x, 141, 4, 21, '#613737')
  wheel(b, w, t, dead)
  b.poly(ink, [405, 148, 442, 74, 470, 74, 470, 166, 395, 166])
  b.poly(metal, [408, 150, 444, 77, 466, 77, 466, 160, 402, 160])
  b.bar(405, 154, 444, 77, 2, rim)
  b.poly(dead ? ink : rust, [416, 145, 445, 85, 463, 85, 463, 152, 416, 152])
  for (let j = 0; j < 5; j++) b.block(446 - 3 * j, 96 + j * 8, 14 + 3 * j, 4, dark)
  for (let j = 0; j < 6; j++) b.bar(419 + j * 7, 149, 422 + j * 7, 143, 4, j % 2 ? ink : hot)
  pin(b, 455, 81)
  pin(b, 410, 156)
  battery(b, w, true, t)
  battery(b, w, false, t)
  // The floor launcher is mechanically separate from the two batteries.
  b.block(304, 156, 30, 14, dark)
  b.block(305, 157, 28, 2, rim)
  b.block(305, 160, 28, 8, metal)
  for (let i = 0; i < 3; i++) b.bar(310 + i * 8, 166, 313 + i * 8, 161, 3, w.phase === 'wind' ? hot : ink)
  b.block(303, 159, 4, 10, w.phase === 'roll' ? red : dark)
  if (!dead) {
    // Keep the core gauge below the mobile HUD and above the exposed rotor.
    b.at(0, 17)
    b.block(326, 27, 116, 12, dark)
    b.block(328, 29, 112, 8, '#5c2938')
    b.block(328, 29, (112 * w.hp) / coreHP, 8, red)
    b.block(328, 29, (112 * w.hp) / coreHP, 2, '#ffbf86')
    for (let i = 1; i < 7; i++) b.block(328 + i * 16, 29, 1, 8, dark)
    for (const x of [320, 448]) pin(b, x, 33)
    b.end()
  }
  b.end()
}

export function bombardment(b: Ink, w: Winch) {
  const { target: x, age, phase } = w
  if (phase === 'blast') {
    const dim = age > 12
    b.block(x - blastRadius, 65, blastRadius * 2, 105, '#ff392246')
    for (let i = -5; i <= 5; i++) {
      const h = 76 + sin(i * 12 + age * 0.8) * 24 - Math.abs(i) * 6
      b.block(x + i * 6 - 3, 170 - h, 6, h, dim ? '#d5312188' : '#fc3e23bf')
      b.block(x + i * 6 - 1, 180 - h, 3, h - 10, dim ? '#ff882699' : hot)
    }
    b.oval(x, 161, blastRadius, 9, bone)
  } else if (phase === 'mark' || phase === 'flight') {
    const rem = phase === 'mark' ? aimTicks + flightTicks - age : flightTicks - age
    const color = rem % 12 < 6 ? hot : red
    b.block(x - blastRadius, 69, blastRadius * 2, 101, '#f724234a')
    for (const side of [-1, 1]) {
      const u = x + side * blastRadius
      for (let y = 68; y < 164; y += 11) b.block(u - 1, y, 2, 6, color)
      b.block(u - 3, 166, 6, 4, bone)
    }
    b.block(x - blastRadius, 169, blastRadius * 2, 2, red)
    b.block(x - blastRadius - 1, 60, 2 * blastRadius + 2, 6, dark)
    b.block(x - blastRadius, 61, (2 * blastRadius * rem) / (aimTicks + flightTicks), 4, color)
    for (let j = 0; j < 2; j++)
      for (const side of [-1, 1]) b.bar(x + 8 * side, 69 + j * 8, x, 75 + j * 8, 3, bone)
    if (w.coveringFront) {
      // Mark the safe side of the locked zone without obscuring the player's feet.
      const left = x - blastRadius
      for (let i = 0; i < 2; i++) {
        const u = left - 17 + i * 7 - (age % 12) / 3
        for (const side of [-1, 1]) {
          b.bar(u, 118, u + 5, 118 + side * 5, 4, dark)
          b.bar(u, 118, u + 5, 118 + side * 5, 2, bone)
        }
      }
    }
    if (phase === 'flight') {
      for (let j = 4; j >= 0; j--) {
        const a = Math.max(0, (age - j) / flightTicks)
        const px = mortarX - 32 + (x - mortarX + 32) * a
        const y = mortarY - 22 + 62 * a - 288 * a * (1 - a)
        if (j) b.oval(px, y, 7 - j, 7 - j, '#ffc76d9a')
        else {
          b.oval(px, y, 8, 8, ink)
          b.oval(px, y, 7, 7, red)
          b.oval(px, y, 4, 4, bone)
        }
      }
    }
  }
}
