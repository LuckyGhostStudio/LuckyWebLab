import { type Ink, sheet, random, ink, hot, cold, bone, sin, cos } from '../trial/ink.ts'
import { operator, machine, ordnance } from '../trial/actors.ts'
import { patrolArt } from '../bridge/enemies.ts'
import { impactArt } from '../bridge/feedback.ts'
import { tint } from '../bridge/arsenal.ts'
import { capsule, roundArt, enemyRound, pickupArt } from '../bridge/armory-art.ts'
import type { Channel } from '../bridge/channel.ts'
import { nearY, farY, service, cabin, canopy, beams, coils, phase, charged, type Fleet } from './fleet.ts'

const steel = '#333650',
  iron = '#1d2339',
  rim = '#697088'
function sunset() {
  const b = sheet(480, 270, 1),
    rnd = random(839)
  b.block(0, 0, 480, 171, b.shade(0, 171, '#46476e', '#bd6773', '#ff9956', '#ffda8a', '#f99966'))
  for (let i = 0; i < 50; i++) {
    const x = rnd() * 520 - 40,
      y = rnd() * 92,
      w = 8 + rnd() * 62
    for (let j = 0; j < 8; j++)
      b.block(x + rnd() * w * 0.72, y + rnd() * 8, w * 0.39, rnd() * 4, j === 7 ? '#ffc68a55' : '#91426140')
  }
  for (let i = -43; i <= 43; i++) {
    const a = Math.floor(Math.sqrt(43 ** 2 - i * i))
    if (i > 12 && i % 6 === 0) continue
    b.block(345 - a, 91 + i, 2 * a, 1, i > 27 ? '#ffce66' : i > 9 ? '#ffe08a' : '#fff1b0')
  }
  for (let i = 0; i < 28; i++) b.block(240 + rnd() * 220, 62 + rnd() * 69, 8 + rnd() * 56, 1, '#ffb16885')
  b.block(0, 167, 480, 103, b.shade(167, 103, '#e28765', '#744a69', '#2c3659', '#191f34'))
  for (let i = 0; i < 640; i++) {
    const x = rnd() * 480,
      y = rnd() * 101
    b.block(x, 167 + y, 1 + rnd() * 13, 1, Math.abs(x - 337) < (15 + y) * rnd() ? '#ffcf82a6' : '#f7997d38')
  }
  return b.canvas
}
function ridge() {
  const b = sheet(800, 220, 1),
    rnd = random(74)
  for (const i of [0, 1]) {
    let h = 0
    for (let x = 0; x < 800; x++) {
      h = h * 0.84 + rnd() * 4 - 2
      const y = Math.round(125 + 19 * i + sin((x * Math.PI) / 200 + i) * 15 + cos((x * Math.PI) / 80) * 6 + h)
      b.block(x, y, 1, 168 - y, i ? '#90526a' : '#c86a64')
      if (rnd() < 0.1) b.block(x, y - 2, 4, 4, i ? '#90526a' : '#c86a64')
    }
  }
  for (let x = 0; x < 800; x += 40) {
    b.block(x, 153, 40, 3, '#66405c')
    b.bar(x, 154, x + 11, 163, 2, '#66405c')
    b.bar(x + 29, 163, x + 40, 154, 2, '#66405c')
    b.block(x + 11, 154, 18, 17, '#66405c')
    b.block(x + 11, 167, 18, 5, '#8f4e61')
  }
  return b.canvas
}
// Cache the distant layers once. Moving cables and rails share the ground speed.
let sky: HTMLCanvasElement, cliffs: HTMLCanvasElement
function crossing(b: Ink, scroll: number, t: number, left: number) {
  sky ??= sunset()
  cliffs ??= ridge()
  b.c.drawImage(sky, 0, 0)
  const x = (scroll * 0.075) % 800
  b.c.drawImage(cliffs, -Math.round(x), 0)
  if (x > 320) b.c.drawImage(cliffs, 800 - Math.round(x), 0)
  for (let i = 0; i < 4; i++) {
    const u = 490 - ((scroll * 0.21 + 145 * i) % 580),
      y = 92 + (i % 3) * 11
    b.bar(u, y, u, 154, 3, '#874962')
    for (let k = 0; k < 3; k++) {
      const a = t * 0.021 + i + k * 2.094
      b.bar(u, y, u + cos(a) * 28, y + sin(a) * 28, 1, '#874962')
      b.bar(u + cos(a) * 6, y + sin(a) * 6, u + cos(a) * 17, y + sin(a) * 17, 3, '#874962')
    }
    b.block(u - 2, y - 2, 5, 5, '#ffba77')
  }
  for (let i = 0; i < 6; i++) {
    const u = 504 - ((scroll * 0.13 + i * 16) % 560),
      y = 53 + sin(i * 3.4) * 9 + sin(t / 60 + i) * 3
    for (const side of [-1, 1]) b.bar(u, y, u + side * 4, y - 1 + sin(t / 10 + i) * 2, 1, '#522f4c')
  }
  for (let u = -(scroll * 0.55 + 194) % 600; u < 480; u += 600) {
    const cable = (j: number) => Math.round(28 + sin((j * Math.PI) / 600) * 71)
    for (let j = 0; j < 600; j += 30) {
      if (u + j < -32 || u + j > 480) continue
      b.bar(u + j, cable(j), u + j + 30, cable(j + 30), 2, '#58374c')
      b.block(u + j, cable(j), 1, 190 - cable(j), '#613b5166')
    }
    b.block(u - 8, 21, 16, 205, '#492f47')
    b.block(u - 7, 21, 3, 205, '#aa5356')
    for (let j = 21; j < 190; j += 20) {
      b.block(u - 10, j, 20, 4, '#382942')
      b.block(u - 9, j, 18, 1, '#d87152')
      b.bar(u - 4, j + 4, u + 5, j + 19, 2, '#744158')
    }
    b.block(u - 2, 17, 4, 4, t % 50 < 29 ? '#ff663a' : bone)
  }
  span(b, scroll, left, t)
  for (const y of [farY + 51, nearY + 51]) {
    // Keep the distant truss dim where it passes just below the near roof.
    b.at(0, 0)
    if (y < nearY + 10) b.c.globalAlpha = 0.58
    b.block(0, y, 480, 5, iron)
    b.block(0, y, 480, 1, rim)
    for (let u = -scroll % 64; u < 480; u += 64) {
      b.block(u, y + 3, 8, 32, ink)
      b.bar(u + 6, y + 28, u + 31, y + 5, 4, ink)
      b.bar(u + 31, y + 5, u + 62, y + 28, 4, ink)
      b.block(u + 2, y + 5, 3, 21, steel)
      b.block(u + 35, y - 1, 9, 3, steel)
    }
    b.block(0, y + 27, 480, 6, ink)
    b.end()
  }
}

function chevrons(b: Ink, x: number, y: number, n: number) {
  b.block(x, y, 6 * n, 5, hot)
  for (let i = 0; i < n; i++) b.bar(x + 6 * i + 1, y + 4, x + 6 * i + 4, y, 2, ink)
}
function car(b: Ink, w: number, upper: boolean, t: number, lead: boolean, tail: boolean) {
  const enamel = upper ? '#168b99' : '#d84829',
    light = upper ? '#58ded2' : '#ff9240',
    shade = upper ? '#145372' : '#902c29'
  for (const start of [12, w - 42]) {
    b.block(start, 35, 31, 11, ink)
    b.block(start + 3, 38, 24, 4, rim)
    for (const u of [start + 6, start + 24]) {
      b.oval(u, 44, 7, 7, ink)
      b.oval(u, 44, 5, 5, steel)
      b.bar(u, 44, u + cos(t * 0.48) * 4, 44 + sin(t * 0.48) * 4, 2, rim)
      b.block(u - 1, 43, 3, 3, iron)
    }
  }
  if (!tail) {
    b.block(-3, 8, 6, 22, ink)
    for (let j = 9; j < 30; j += 4) b.block(-2, j, 4, 1, steel)
  }
  b.block(4, 29, w - 8, 10, iron)
  b.block(43, 38, w - 86, 5, steel)
  b.block(2, 1, w - 4, 34, ink)
  b.block(4, 3, w - 8, 29, shade)
  b.block(4, 5, w - 8, 21, enamel)
  b.block(4, 6, w - 8, 2, light)
  b.block(4, 27, w - 8, 2, light)
  b.block(4, 10, w - 8, 13, iron)
  const panels = Math.floor((w - 26) / 20),
    step = Math.floor((w - 26) / panels)
  for (let i = 0; i < panels; i++) {
    const x = 13 + i * step
    if (i === 1 || i === panels - 2) {
      b.block(x - 1, 7, step - 1, 26, shade)
      b.block(x, 8, step - 3, 24, enamel)
      for (let j = 11; j < 28; j += 3) b.block(x + 2, j, step - 7, 2, iron)
    } else {
      b.block(x, 11, step - 3, 10, '#244864')
      b.block(x, 18, step - 3, 3, '#378595')
      for (let k = 0; k < 5; k++) b.bar(x + 2 + k, 20, x + 9 + k, 11, 1, '#73dbd280')
      b.block(x, 11, step - 3, 1, '#ffc578')
      b.block(x, 24, 2, 2, light)
    }
  }
  // Raised shutter on the middle wagon, inset cab on the leading end.
  if (!lead && !tail) {
    b.block(10, 7, w - 20, 26, shade)
    for (let i = 12; i < w - 18; i += 9) {
      b.block(i, 8, 6, 23, enamel)
      b.block(i, 9, 1, 21, light)
      b.block(i, 8, 6, 1, light)
    }
    for (let i = 0; i < 2; i++) {
      const u = Math.round(w / 2) + i * 30 - 30
      b.block(u, 7, 30, 26, iron)
      b.block(u + 1, 9, 28, 22, shade)
      for (let j = 9; j < 30; j += 3) b.block(u + 2, j, 26, 2, enamel)
      b.block(u + 3, 12, 24, 3, light)
      b.block(u + 5, 21, 20, 2, iron)
    }
  }
  if (lead) {
    b.block(w - 46, 7, 33, 24, shade)
    b.block(w - 45, 8, 31, 22, iron)
    b.block(w - 44, 9, 29, 19, '#235268')
    for (let k = 0; k < 12; k++) b.bar(w - 44 + k, 26, w - 31 + k, 9, 1, k === 9 ? '#275173' : '#56adad')
    b.block(w - 44, 9, 29, 2, bone)
    b.block(w - 44, 22, 29, 6, iron)
    b.block(w - 36, 10, 3, 13, iron)
    b.block(w - 23, 10, 3, 13, iron)
    chevrons(b, w - 44, 24, 5)
  }
  for (let i = 12; i < w - 10; i += 14) {
    b.block(i, 33, 9, 1, rim)
    b.block(i, 36, 3, 1, steel)
  }
  for (let i = 2; i < w - 90; i += 7) b.block(43 + i, 39, 4, 3, iron)
  b.block(0, 0, w, 5, iron)
  b.block(0, 0, w, 2, upper ? '#abfff7' : bone)
  b.block(0, 2, w, 1, light)
  for (let i = 9; i < w - 6; i += 22) b.block(i, 3, 6, 1, rim)
  for (const edge of [tail ? 0 : -1, lead ? w - 12 : -1]) {
    if (edge < 0) continue
    chevrons(b, edge, 4, 2)
    b.block(edge + 2, 11, 8, 18, ink)
    b.block(edge + 3, 13, 6, 12, '#ff512c')
    b.block(edge + 4, 14, 4, 7, t % 30 < 20 ? bone : hot)
    if (edge > 0) {
      for (let j = 0; j < 26; j++)
        b.block(
          w - 2 + j,
          15 - Math.floor(j / 5),
          1,
          4 + 2 * Math.floor(j / 5),
          j < 8 ? '#ffde8d4d' : j < 17 ? '#ffde8d2d' : '#ffde8d18',
        )
    }
  }
}
// The same telescopic arm runs out along the overhead rail and then
// drops vertically. Its projected footprint stays put once the jaws close.
function arm(b: Ink, f: Fleet, t: number) {
  const a = f.press,
    slide = a?.slide ?? 0,
    drop = a?.reach ?? 0
  const x = -39 + ((a?.x ?? f.core.x) - f.core.x + 39) * slide
  const wrist = -29 - 15 * slide + 37 * drop
  const tint = f.brake ? '#ee4027' : hot
  const locked = a?.locked && a.frame < a.impact
  const beam = locked ? '#ff4832' : hot
  b.bar(42, 1, 35, -59, 19, ink)
  b.bar(42, 1, 35, -59, 14, '#962d2c')
  b.bar(38, 1, 31, -59, 6, tint)
  b.bar(18, -37, 30, -57, 7, steel)
  b.bar(18, -37, 30, -57, 3, bone)
  for (const [i, w] of [16, 11, 7].entries()) {
    const u = 20 + ((x - 20) * (i + 1)) / 3
    const v = 35 + ((x - 20) * i) / 3
    b.block(u, -59 - w / 2, v - u, w, ink)
    b.block(u, -57 - w / 2, v - u, w - 4, i === 2 ? rim : '#b84624')
    b.block(u, -57 - w / 2, v - u, 2, i === 2 ? bone : tint)
    b.block(u, -60 - w / 2, 5, w + 2, iron)
    b.block(u + 1, -60 - w / 2, 2, w + 1, rim)
  }
  b.oval(34, -58, 10, 10, ink)
  b.oval(34, -58, 7, 7, tint)
  b.oval(34, -58, 4, 4, steel)
  b.block(32, -60, 4, 4, bone)
  if (a && a.frame < a.impact) {
    const aim = a.x - f.core.x
    b.block(aim - 19, 12, 38, 4, ink)
    b.block(aim - 18, 13, 36, 2, beam)
    for (const s of [-1, 1]) {
      const u = aim + s * 18
      b.block(u - 1, 3, 3, 12, ink)
      b.block(u, 4, 1, 11, bone)
      b.bar(u, 5, u - 5 * s, 5, 2, beam)
      if (locked) for (let j = -31; j < 1; j += 6) b.block(u, j + (t % 6), 1, 3, '#ff4832c9')
    }
    if (locked) b.block(aim - 17, -31, 34, 43, t % 8 < 4 ? '#ff372629' : '#ff372615')
  }
  b.at(x, wrist)
  const height = wrist + 59
  b.block(-6, -height, 13, height, ink)
  b.block(-4, -height, 9, height, rim)
  b.block(-3, -height, 3, height, bone)
  b.block(-10, -height - 6, 21, 13, ink)
  b.block(-8, -height - 4, 17, 8, tint)
  b.block(-6, -height - 3, 13, 3, bone)
  for (let i = 0; i < 3; i++) b.block(-6, -height + 2 + i * drop * 10, 13, 3, steel)
  const gap = locked ? 14 : 11
  for (const s of [-1, 1]) {
    b.bar(6 * s, 2, gap * s, 10, 7, ink)
    b.bar(6 * s, 2, gap * s, 10, 4, tint)
    b.bar(gap * s, 10, (gap - 2) * s, 19, 6, ink)
    b.bar(gap * s, 10, (gap - 2) * s, 19, 3, rim)
    b.bar((gap - 2) * s, 19, (gap - 7) * s, 21, 4, ink)
    b.block(gap * s - 1, 9, 3, 3, bone)
  }
  b.block(-12, -6, 25, 13, ink)
  b.block(-10, -4, 21, 8, steel)
  chevrons(b, -9, -3, 3)
  b.block(-4, 3, 9, 3, locked ? bone : '#ff4d27')
  b.end()
  if (a?.striking) {
    const i = a.frame - a.impact
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const dx = 14 + i * (j + 3) * 0.62,
          dy = i * (j + 2) * 0.48 - i * i * 0.13
        b.bar(x + dx * s, 15 - dy, x + (dx + 3) * s, 14 - dy, 1, j % 2 ? hot : bone)
      }
      b.oval(x + s * (18 + i * 2), 12 - i * 0.42, 4 + i * 0.66, 2 + i * 0.44, '#ffca8388')
    }
  }
}
function crane(b: Ink, f: Fleet, t: number) {
  const e = f.core,
    x = e.x,
    y = e.y,
    lit = e.flash ? bone : f.brake ? '#4cfff5' : '#ff5931'
  b.at(x, y)
  b.block(-26, 9, 92, 7, ink)
  b.block(-22, 10, 79, 2, rim)
  chevrons(b, 12, 11, 7)
  if (e.hp) {
    arm(b, f, t)
    b.block(17, -37, 43, 46, ink)
    b.block(19, -39, 36, 3, hot)
    b.block(23, -34, 33, 23, f.brake ? '#b42c30' : '#963d28')
    b.block(25, -32, 29, 15, '#236178')
    for (let i = 0; i < 3; i++) b.bar(27 + i * 8, -18, 34 + i * 8, -30, 3, '#80d7c7')
    b.block(41, -33, 3, 16, ink)
    b.block(20, -16, 38, 4, f.brake ? '#fe382b' : hot)
    for (let i = 0; i < 5; i++) b.block(24 + i * 6, -9, 3, 14, steel)
    b.block(49, -43, 7, 5, (f.shifting || f.brake) && t % 16 < 8 ? bone : '#ed342b')
    b.block(-20, -19, 41, 32, ink)
    b.block(-18, -17, 37, 28, steel)
    if (!f.shield) {
      b.oval(0, 0, 16, 16, ink)
      for (let i = 0; i < 8; i++) {
        const a = t / (f.brake ? 6 : 11) + (i * Math.PI) / 4
        b.bar(cos(a) * 8, sin(a) * 8, cos(a + 0.26) * 13, sin(a + 0.26) * 13, 4, lit)
      }
      b.oval(0, 0, 8, 8, lit)
      b.oval(0, 0, 5, 5, bone)
      b.block(-27, -4, 11, 8, ink)
      b.block(-27, -3, 3, 6, hot)
    } else {
      for (let j = -15; j < 11; j += 5) b.block(-17, j, 35, 3, rim)
      chevrons(b, -15, -4, 5)
      b.block(-3, -17, 6, 29, iron)
      b.block(-1, -15, 2, 24, f.brake ? '#fa492e' : rim)
    }
    if (f.coupled) {
      b.block(-24, -82, 88, 8, ink)
      for (let i = 0; i < 2; i++) {
        const u = -22 + 42 * i,
          n = Math.min(40, Math.ceil((80 * e.hp) / e.max) - 40 * i)
        b.block(u, -80, 40, 4, steel)
        if (n > 0) b.block(u, -80, n, 4, i ? hot : cold)
      }
    }
    if (f.shifting) {
      const dt = 42 - f.shifting
      for (let j = 0; j < 9; j++) {
        const n = (dt + j * 6) % 42
        b.oval(
          8 - j * 3 - sin(j * 2) * n * 0.55,
          -15 - n * 0.9,
          2 + n * 0.14,
          2 + n * 0.17,
          n < 9 ? hot : '#41384e98',
        )
      }
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const j = (t * 1.4 + i * 13) % 70
      b.oval(21 - j * 0.47 + sin(i) * 14, -j, 6 + j / 8, 6 + j / 8, j < 21 ? hot : '#282236bb')
    }
  }
  b.end()
  if (f.warning && e.hp) {
    for (let u = f.decks[service].x + (12 - (t % 12)); u < x - 16; u += 12)
      b.block(u, farY - 4, 7, 2, t % 6 < 3 ? '#ff3739' : bone)
  }
  if (e.hp && f.roller) {
    const { x: u, y: v } = f.roller
    b.oval(u, v, 8, 8, ink)
    b.oval(u, v, 7, 7, '#ff3723')
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 0.4 - t * 0.44
      b.bar(u, v, u + cos(a) * 6, v + sin(a) * 6, 2, hot)
      b.block(u + ((t * 3 + i * 5) % 22), v + sin(i + t) * 4, 4, 1, hot)
    }
    b.oval(u, v, 3, 3, bone)
  }
}

// Cool shadows roll over the train as it enters the covered section.
function span(b: Ink, scroll: number, left: number, t: number) {
  const start = Math.max(0, cabin.x - left - 115)
  const end = Math.min(480, cabin.x + cabin.w - left + 110)
  if (start >= end) return
  b.at(0, 0)
  b.c.beginPath()
  b.c.rect(start, 0, end - start, 270)
  b.c.clip()
  b.block(start, 0, end - start, 270, '#171d41a3')
  for (let x = -(scroll * 0.68) % 196; x < 480; x += 196) {
    for (const s of [-1, 1]) {
      b.bar(x, 171, x + 88 * s, 14, 11, '#302641')
      b.bar(x + 3, 171, x + 88 * s + 3, 14, 2, '#74435a')
      b.bar(x, 48, x + 40 * s, 11, 8, iron)
    }
    b.block(x - 9, 0, 18, 202, iron)
    b.block(x - 9, 0, 3, 196, '#945064')
    for (let j = 36; j < 184; j += 34) {
      b.block(x - 12, j, 24, 8, '#171c32')
      b.block(x - 12, j, 24, 2, '#635272')
      for (const k of [-8, 6]) b.block(x + k, j + 3, 2, 2, rim)
    }
    b.block(x - 5, 83, 10, 20, ink)
    for (let j = 0; j < 3; j++) b.block(x - 3, 85 + 5 * j, 6, 3, t % 100 < 65 ? hot : '#914542')
  }
  b.block(0, 0, 480, 27, ink)
  for (let j = 5; j < 24; j += 7) {
    b.block(0, j, 480, 5, steel)
    b.block(0, j, 480, 1, '#655071')
  }
  for (let x = -scroll % 98; x < 480; x += 98) {
    b.block(x, 0, 8, 30, iron)
    b.block(x + 19, 27, 55, 5, ink)
    b.block(x + 24, 29, 44, 2, '#9bf8e5')
    for (let i = 0; i < 5; i++)
      b.block(
        x + 24 - i * 4,
        31 + i * 7,
        44 + i * 8,
        7,
        ['#6deaf229', '#6deaf21a', '#6deaf212', '#6deaf20b', '#6deaf206'][i],
      )
  }
  b.end()
  for (const [u, s] of [
    [cabin.x - left - 115, 1],
    [cabin.x + cabin.w - left + 110, -1],
  ]) {
    if (u < -90 || u > 570) continue
    b.at(u, 0)
    b.c.scale(s, 1)
    for (let j = 0; j < 6; j++)
      b.block(
        j * 12,
        0,
        12,
        208,
        ['#ffa75244', '#ff974636', '#ff95462c', '#ffa3531e', '#ff9f4815', '#ffa5410a'][j],
      )
    b.bar(0, 88, 60, 26, 13, iron)
    b.bar(0, 88, 60, 26, 3, rim)
    b.block(-6, 0, 17, 192, iron)
    b.block(-5, 0, 3, 190, '#ca6544')
    b.block(-6, 0, 1, 190, hot)
    for (let j = 9; j < 189; j += 29) {
      b.block(-8, j, 21, 8, ink)
      b.block(-8, j, 21, 1, rim)
      b.block(-5, j + 2, 3, 3, hot)
    }
    b.end()
  }
}
function carriage(b: Ink, left: number, t: number) {
  const { x, y, w } = cabin
  if (left + 480 < x || left > x + w) return
  b.at(x, y)
  b.block(0, 3, w, 45, '#19203a')
  b.block(0, 10, w, 37, '#363655')
  for (let j = 0; j < 12; j++) {
    const u = Math.round((j * w) / 12),
      width = Math.round(((j + 1) * w) / 12) - u
    if (u + x > left + 480 || u + x + width < left) continue
    b.at(u, 0)
    b.block(0, 9, width, 3, ink)
    b.block(0, 36, width, 11, '#242744')
    b.block(0, 37, width, 1, rim)
    b.block(0, 44, width, 2, ink)
    for (let k = 0; k < 3; k++) {
      const v = 10 + k * 42
      b.block(v, 14, 39, 21, iron)
      b.block(v + 2, 16, 35, 16, '#74526c')
      b.block(v + 2, 27, 35, 5, '#a86b70')
      for (let i = 0; i < 4; i++) b.bar(v + 3 + i * 6, 31, v + 16 + i * 6, 16, 2, '#e1a48455')
      b.block(v + 18, 15, 3, 18, iron)
      b.block(v + 1, 32, 37, 2, '#b65946')
    }
    if (j % 3 === 1) {
      b.block(38, 11, 58, 34, ink)
      for (let i = 0; i < 2; i++) {
        const l = 40 + i * 27
        b.block(l, 12, 26, 32, '#794048')
        b.block(l + 2, 15, 22, 13, iron)
        b.block(l + 4, 17, 18, 9, '#38728a')
        b.block(l + 2, 31, 22, 2, '#ca6851')
      }
    }
    b.block(0, 3, 8, 45, ink)
    b.block(1, 7, 5, 38, '#8d3732')
    b.block(2, 8, 1, 36, '#e06535')
    b.block(32, 7, 76, 5, ink)
    b.block(35, 8, 69, 2, '#8bf5ed')
    b.block(33, 10, 73, 3, '#78eafa25')
    b.end()
  }
  for (const j of [12, w - 25]) {
    for (let i = 0; i < 8; i++) b.block(j, 5 + 5 * i, 12, 2, hot)
    for (const v of [j, j + 11]) b.block(v, 5, 2, 42, '#bf6341')
  }
  for (const beam of beams) {
    const u = beam.x - x
    b.block(u, 4, beam.w, 29, ink)
    b.block(u + 2, 7, beam.w - 4, 20, '#903b2e')
    for (let i = 4; i < beam.w - 5; i += 9) {
      b.block(u + i, 8, 6, 16, steel)
      b.block(u + i, 8, 6, 2, rim)
      b.block(u + i + 1, 19, 4, 3, iron)
    }
    chevrons(b, u, 27, beam.w / 6)
    for (const v of [u + 3, u + beam.w - 8]) b.block(v, 22, 5, 3, t % 50 < 31 ? bone : '#ff4a22')
  }
  b.block(0, 0, w, 7, ink)
  b.block(0, 0, w, 2, bone)
  b.block(0, 2, w, 2, '#f97338')
  for (let j = 12; j < w - 12; j += 27) b.block(j, 4, 8, 1, rim)
  b.end()
}
function conductor(b: Ink, x: number, y: number, cycle: number) {
  const on = charged(cycle),
    warm = cycle >= 74
  b.at(x, y)
  b.block(-25, -2, 50, 5, ink)
  for (let j = -21; j < 21; j += 7) b.block(j, 0, 5, 2, warm ? hot : rim)
  for (const side of [-1, 1]) {
    const u = side * 24
    b.block(u - 4, -14, 9, 15, ink)
    for (let j = -12; j < -2; j += 4) b.block(u - 3, j, 7, 2, warm ? '#ef6331' : rim)
    b.block(u - 2, -15, 5, 5, on ? bone : warm ? hot : '#659eb9')
  }
  if (warm && !on) {
    const w = (cycle - 74) * 0.62
    for (const i of [-1, 1]) b.bar(i * 20, -13, i * (20 - w), -12 + sin(cycle) * 3, 2, hot)
  }
  if (on) {
    b.block(-23, -18, 46, 17, '#52faff3b')
    for (let j = 0; j < 2; j++) {
      let v = -12
      for (let u = -24; u < 24; u += 6) {
        const next = u === 18 ? -12 : -10 + Math.round(sin(cycle * 2 + u * 1.7 + j * 3) * 6)
        b.bar(u, v, u + 6, next, 4, '#277dff')
        b.bar(u, v, u + 6, next, 2, j ? cold : bone)
        v = next
      }
    }
  }
  b.end()
}

export function paintViaduct(b: Ink, r: Channel, f: Fleet) {
  const t = r.tick,
    p = r.player,
    left = r.camera
  crossing(b, left + t * 2.7, t, left)
  b.at(-left, 0)
  for (const [i, d] of f.decks.entries()) {
    if (i === canopy) continue
    if (d.x + d.w < left || d.x > left + 480) continue
    const start = i === service ? f.nose : d.x
    if (i === service && f.extension > 0) {
      b.block(d.x, farY, f.extension + 2, 12, ink)
      chevrons(b, d.x, farY + 3, Math.floor(f.extension / 6))
      b.block(d.x, farY, f.extension, 2, cold)
      b.block(d.x, farY - 2, 4, 5, bone)
    }
    const length = d.w - (start - d.x),
      count = Math.round(length / 139),
      w = length / count
    for (let j = 0; j < count; j++) {
      const x = start + j * w
      if (x + w < left || x > left + 480) continue
      b.at(x, d.y)
      car(b, w, !!(i % 2), t, j === count - 1, j === 0)
      b.end()
    }
  }
  carriage(b, left, t)
  for (const [i, c] of coils.entries())
    if (c.x > left - 32 && c.x < left + 512) conductor(b, c.x, c.y, phase(t, i))
  if (f.core.x < left + 550) crane(b, f, t)
  for (const gift of f.boxes) {
    const d = f.decks[gift.car],
      x = d.x + gift.at
    if (!gift.taken && x > left - 20 && x < left + 500) capsule(b, x, d.y - 15, gift.code, t)
  }
  for (const e of r.bots) {
    if (!e.hp || e.kind === 'lock' || e.x < left - 32 || e.x > left + 512) continue
    if (e.kind === 'runner') patrolArt(b, { ...e, timer: 0 }, t)
    else machine(b, e, t)
  }
  impactArt(b, r.impacts, t)
  if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - 16, r.bonus, 85 - r.pickup)
  operator(b, p, t, tint[p.weapon])
  ordnance(b, r, t, {
    spread: (b, x, y, t) => capsule(b, x, y, 'S', t),
    round: roundArt,
    hostile: enemyRound,
  })
  b.end()
}
