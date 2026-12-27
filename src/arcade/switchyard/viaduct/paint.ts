import { type Ink, sheet, random, ink, hot, cold, bone, sin, cos } from '../trial/ink.ts'
import { operator, machine, ordnance } from '../trial/actors.ts'
import { patrolArt } from '../bridge/enemies.ts'
import { impactArt } from '../bridge/feedback.ts'
import { tint } from '../bridge/arsenal.ts'
import { capsule, roundArt, enemyRound, pickupArt } from '../bridge/armory-art.ts'
import type { Channel } from '../bridge/channel.ts'
import { nearY, farY, service, type Fleet } from './fleet.ts'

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
function crossing(b: Ink, scroll: number, t: number) {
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
function crane(b: Ink, f: Fleet, t: number) {
  const e = f.core,
    x = e.x,
    y = e.y,
    lit = e.flash ? bone : '#fb5836'
  b.at(x, y)
  b.block(-26, 9, 92, 7, ink)
  b.block(-22, 10, 79, 2, rim)
  chevrons(b, 12, 11, 7)
  if (e.hp) {
    const rise = sin(t * 0.04) * 3 - (f.warning ? 6 : 0)
    for (const [u, v, a, h] of [
      [42, 4, 31, -53 + rise],
      [31, -53 + rise, -28, -38 + rise],
      [-28, -38 + rise, -35, -24],
    ]) {
      b.bar(u, v, a, h, 15, ink)
      b.bar(u, v, a, h, 10, '#c34c24')
      b.bar(u, v - 2, a, h - 2, 5, hot)
      b.bar(u, v, a, h, 1, bone)
      b.oval(a, h, 8, 8, ink)
      b.oval(a, h, 5, 5, rim)
      b.oval(a, h, 3, 3, iron)
    }
    for (const i of [-1, 1]) {
      b.bar(-35, -24, -35 + 11 * i, -15, 5, ink)
      b.bar(-35 + 11 * i, -15, -35 + 8 * i, -9, 4, steel)
    }
    b.block(19, -35, 39, 44, ink)
    b.block(24, -32, 30, 23, '#9b3931')
    b.block(25, -31, 28, 15, '#236178')
    for (let i = 0; i < 3; i++) b.bar(27 + i * 8, -18, 34 + i * 8, -30, 3, '#80d7c7')
    b.block(20, -16, 38, 4, hot)
    for (let i = 0; i < 5; i++) b.block(24 + i * 6, -9, 3, 14, steel)
    b.block(-20, -19, 41, 32, ink)
    b.block(-18, -17, 37, 28, steel)
    if (f.coupled) {
      b.oval(0, 0, 16, 16, ink)
      for (let i = 0; i < 8; i++) {
        const a = t / 11 + (i * Math.PI) / 4
        b.bar(cos(a) * 8, sin(a) * 8, cos(a + 0.26) * 13, sin(a + 0.26) * 13, 4, lit)
      }
      b.oval(0, 0, 8, 8, lit)
      b.oval(0, 0, 5, 5, bone)
      b.block(-27, -4, 11, 8, ink)
      b.block(-27, -3, 3, 6, hot)
      b.block(-21, -74, 82, 6, ink)
      b.block(-20, -73, (80 * e.hp) / e.max, 4, lit)
    } else {
      for (let i = -15; i < 11; i += 5) b.block(-17, i, 35, 3, rim)
      chevrons(b, -15, -4, 5)
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const j = (t * 1.4 + i * 13) % 70
      b.oval(21 - j * 0.47 + sin(i) * 14, -j, 6 + j / 8, 6 + j / 8, j < 21 ? hot : '#282236bb')
    }
  }
  b.end()
  if (f.warning && e.hp) {
    for (let u = f.decks[service].x + ((100 - f.pulse) % 12); u < x - 16; u += 12)
      b.block(u, farY - 4, 7, 2, t % 6 < 3 ? '#ff3739' : bone)
  }
  if (e.hp && f.roller) {
    const { x: u, y: v } = f.roller
    b.oval(u, v, 7, 7, '#ff3723')
    b.oval(u, v, 5, 5, bone)
    for (let i = 0; i < 5; i++) b.block(u + ((t * 3 + i * 5) % 22), v + sin(i + t) * 4, 4, 1, hot)
  }
}

export function paintViaduct(b: Ink, r: Channel, f: Fleet) {
  const t = r.tick,
    p = r.player,
    left = r.camera
  crossing(b, left + t * 2.7, t)
  b.at(-left, 0)
  for (const [i, d] of f.decks.entries()) {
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
