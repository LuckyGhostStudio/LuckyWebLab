import { type Ink, bone, cold, hot, ink, random, cos, sin, sheet, PI } from '../trial/ink.ts'
import { operator, ordnance, machine } from '../trial/actors.ts'
import { pickupArt, capsule } from '../bridge/armory-art.ts'
import { impactArt } from '../bridge/feedback.ts'
import { defenseArt } from '../bridge/enemies.ts'
import { tint } from '../bridge/arsenal.ts'
import { clamp, type Bot } from '../world.ts'
import type { Channel } from '../bridge/channel.ts'
import { type Pilot, axis, hub, room, clutch, floor, turn, pinHP } from './helm.ts'

const deep = '#090e23',
  black = '#070c1a',
  blue = '#192944',
  steel = '#39516b',
  edge = '#7089a0',
  bronze = '#a85434',
  brass = '#e38a39',
  red = '#ff5138',
  teal = '#157b89'
const ease = (f: number) => {
  const u = clamp(f, 0, 1)
  return u * u * (3 - 2 * u)
}
function ring(b: Ink, x: number, y: number, r: number, color: string) {
  b.oval(x, y, r, r, color)
}
function coast(scale: number) {
  const s = sheet(1000, 174, scale),
    rand = random(815)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 86; i++) {
      const x = i * 10 + rand() * 14,
        h = (9 + j * 5 + rand() * 42) * (1 - ease((x - 695) / 145))
      const color = ['#914969', '#563662', '#2e274f'][j]
      s.block(x, 151 - h, 10 + rand() * 16, h + 1, color)
      if (i % 4 === 0) s.block(x + 4, 143 - h, 2, 10, color)
      for (let k = 0; k < Math.floor(h / 6); k++)
        if (rand() < 0.63)
          s.block(x + 1 + (k % 3) * 3, 147 - k * 5, 2, 2, rand() < 0.6 ? '#f79569' : '#799cb8')
    }
  for (const x of [18, 214, 412, 612]) {
    s.bar(x, 151, x + 18, 86, 6, blue)
    s.bar(x + 38, 151, x + 18, 86, 6, blue)
    s.bar(x - 10, 99, x + 87, 61, 5, blue)
    s.bar(x + 17, 67, x + 84, 60, 1, blue)
    s.bar(x + 17, 67, x - 9, 98, 1, blue)
    s.block(x + 15, 65, 4, 34, blue)
    s.block(x + 15, 62, 4, 3, red)
    s.block(x + 75, 66, 1, 41, blue)
    s.block(x + 71, 107, 8, 5, blue)
    s.block(x - 10, 95, 32, 16, blue)
    for (let k = 0; k < 4; k++) s.block(x - 6 + k * 6, 98, 4, 4, hot)
  }
  for (let i = 0; i < 12; i++) {
    const x = 50 + i * 61
    s.bar(x, 148, x + 38, 148, 6, ink)
    s.block(x + 13, 138, 12, 9, ink)
    s.block(x + 15, 139, 6, 2, hot)
    s.block(x + 16, 127, 1, 14, ink)
  }
  return s.canvas
}
const ports = new Map<number, HTMLCanvasElement>()
function outside(b: Ink, x: number, t: number, f: number) {
  const slide = ease((f - 32) / 211)
  const offset = x * 0.105 + slide * 520
  if (!ports.has(b.scale)) ports.set(b.scale, coast(b.scale))
  b.block(0, 0, 480, 270, b.shade(0, 153, '#111737', '#343969', '#985483', '#fa7964', '#ffcc7b'))
  for (let i = 0; i < 43; i++)
    b.block(485 - ((i * 173 + offset * 0.13) % 500), 8 + ((i * 17) % 72), 1, 1, i % 2 ? bone : edge)
  const sx = 345 - x * 0.047 + slide * 117
  ring(b, sx, 112, 51, '#ff987d40')
  ring(b, sx, 112, 42, '#ffb26d')
  ring(b, sx, 112, 38, '#ffefb7')
  for (let j = 0; j < 5; j++) b.block(sx - 41, 114 + j * 6, 82, 1 + j * 0.5, '#fc8b69')
  for (let i = 0; i < 31; i++) {
    const u = 490 - ((i * 83 + t * 0.073 + offset * 0.36) % 600),
      y = 25 + ((i * 11) % 98)
    b.block(u, y, 20 + ((i * 7) % 87), 2, '#ffd0b54d')
    b.block(u + 8, y - 3, 8 + ((i * 7) % 66), 3, '#ffbeae30')
  }
  for (let i = 0; i < 15; i++) {
    const u = 530 - ((i * 92 + offset * 0.6) % 710)
    b.poly('#854766', [u - 94, 153, u, 122 + ((i * 7) % 29), u + 51, 142, u + 80, 151])
  }
  b.stamp(ports.get(b.scale)!, -offset, 0)
  b.block(0, 151, 480, 119, b.shade(151, 112, '#674572', '#3d4272', '#143956', '#0b203b'))
  for (let j = 0; j < 120; j++) {
    const y = (j * 19) % 112
    const u = 510 - ((j * 147 + offset + t * (0.21 + y * 0.007)) % 557)
    b.block(
      u,
      153 + y,
      3 + ((j * 13) % 42),
      1 + (j % 2),
      Math.abs(u - sx + 8) < 28 + y * 0.27 ? '#ffab6c' : '#858ac055',
    )
  }
  for (let j = 0; j < 35; j++)
    b.block(sx - 18 + sin(t / 17 + j) * 16, 153 + j * 2, 5 + (j % 17), 1, '#ffdc8f')
  for (const point of [235, 650]) {
    const lx = point - offset
    if (lx < -175 || lx > 655) continue
    b.at(lx, 0)
    b.poly('#ffec9966', [0, 77, 175 * cos(t / 82), 54, 176 * cos(t / 82), 88])
    b.poly(deep, [-31, 157, -22, 148, -12, 147, -6, 82, 6, 82, 12, 147, 25, 150, 38, 157])
    b.poly('#ffc08c', [-8, 145, -4, 87, 2, 87, 6, 145])
    for (let i = 0; i < 3; i++) b.block(-6 - i, 96 + i * 18, 12 + i * 2, 8, '#b34042')
    b.block(-12, 81, 24, 5, ink)
    b.block(-7, 69, 14, 12, ink)
    b.block(-5, 71, 10, 9, bone)
    b.poly(ink, [-12, 69, 0, 61, 12, 69])
    b.block(0, 53, 1, 13, ink)
    ring(b, 0, 76, 10, '#ffd97355')
    b.end()
  }
  for (let i = 0; i < 7; i++) {
    const u = 501 - ((t * 0.41 + i * 21 + offset * 0.34) % 580),
      v = 71 + sin(t / 51 + i) * 15
    for (const d of [-1, 1]) b.bar(u, v, u + d * 5, v - 2 + sin(i + t / 7) * 3, 1, slide > 0.3 ? bone : blue)
  }
}
function windowFrame(b: Ink, x: number, opening: number) {
  const gap = opening * 320
  for (let i = 0; i < 4; i++) {
    const u = i * 208 - (x % 208)
    b.at(u + (u < 243 ? -gap : gap), 0)
    b.block(-10, 0, 20, 210, deep)
    b.block(-6, 0, 5, 172, steel)
    b.block(3, 0, 4, 183, blue)
    b.bar(7, 73, 48, 25, 9, deep)
    b.bar(-8, 119, -43, 171, 8, deep)
    b.block(-2, 82, 4, 20, teal)
    b.block(-2, 82, 4, 11, cold)
    for (let j = 0; j < 3; j++) b.bar(28 + j * 6, 36, 8 + j * 6, 65, 2, '#ffefde24')
    b.end()
  }
  b.at(0, -opening * 63)
  b.block(0, 0, 480, 31, black)
  b.block(0, 28, 480, 3, steel)
  for (let u = -(x % 80); u < 480; u += 80) {
    b.block(u, 22, 69, 6, blue)
    b.block(u + 6, 30, 42, 5, teal)
    b.block(u + 8, 30, 38, 3, '#a4edec')
    b.bar(u + 66, 29, u + 74, 37, 4, ink)
  }
  b.end()
}
function consoleArt(b: Ink, x: number, t: number) {
  b.block(0, 169, 480, 38, deep)
  b.block(0, 168, 480, 2, edge)
  for (let u = -(x % 122); u < 480; u += 122) {
    b.block(u + 2, 171, 116, 33, blue)
    b.block(u + 8, 176, 48, 24, black)
    for (let i = 0; i < 9; i++) {
      const h = 3 + Math.round(11 * Math.abs(sin(t * 0.048 + i)))
      b.block(u + 11 + i * 5, 197 - h, 3, h, i % 3 ? teal : '#28b5b1')
    }
    b.block(u + 61, 179, 24, 16, deep)
    for (let j = 0; j < 3; j++) b.block(u + 64, 181 + j * 5, 16 - j * 4, 2, j === 0 ? brass : steel)
    ring(b, u + 101, 187, 13, deep)
    ring(b, u + 101, 187, 10, teal)
    ring(b, u + 101, 187, 9, ink)
    b.bar(u + 101, 187, u + 101 + 8 * cos(t * 0.04), 187 + 8 * sin(t * 0.04), 1, cold)
  }
}
function walkway(b: Ink, x: number) {
  b.block(0, floor, 480, 63, black)
  b.block(0, floor, 480, 2, bone)
  b.block(0, 209, 480, 4, bronze)
  b.block(0, 215, 480, 3, edge)
  for (let u = -(x % 60); u < 480; u += 60) {
    b.block(u + 2, 219, 56, 51, blue)
    b.block(u + 5, 222, 50, 44, deep)
    b.bar(u + 7, 260, u + 52, 225, 7, steel)
    b.bar(u + 5, 259, u + 50, 224, 4, blue)
    b.block(u + 6, 226, 18, 6, ink)
    for (let i = 0; i < 4; i++) b.block(u + 7 + i * 4, 227, 2, 3, i % 2 ? brass : bronze)
    b.block(u + 5, 215, 2, 2, ink)
  }
  b.block(0, 255, 480, 10, black)
  b.block(0, 256, 480, 2, steel)
  for (let u = -(x % 40); u < 480; u += 40) b.block(u, 260, 27, 2, teal)
}
function striped(b: Ink, x: number, y: number, w: number) {
  b.block(x, y, w, 9, deep)
  for (let j = 0; j < w - 6; j += 10) b.bar(x + 2 + j, y + 7, x + 6 + j, y + 1, 3, hot)
}
function ledge(b: Ink, x: number, y: number, w: number) {
  b.block(x, y, w, 13, black)
  b.block(x, y, w, 2, '#b1fff0')
  b.block(x + 2, y + 2, w - 4, 3, teal)
  for (let j = 6; j < w - 8; j += 14) b.block(x + j, y + 7, 9, 2, steel)
  for (const u of [x, x + w - 18]) striped(b, u, y + 1, 18)
}
function door(b: Ink, e: Bot, t: number) {
  b.at(e.x, 0)
  const y = e.hp ? 207 : 53
  b.block(-14, 0, 28, y, deep)
  b.block(-11, 0, 22, y - 3, steel)
  for (let j = 30; j < y - 20; j += 13) {
    b.block(-9, j, 18, 11, ink)
    b.block(-8, j, 16, 2, bronze)
    b.block(-6, j + 4, 12, 3, blue)
  }
  striped(b, -18, y - 32, 36)
  if (e.hp) {
    b.block(-17, 181, 34, 26, black)
    ring(b, 0, e.y, 12, bronze)
    ring(b, 0, e.y, 9, e.flash ? bone : red)
    ring(b, 0, e.y, 5, bone)
    for (let j = 0; j < e.hp; j++) b.block(-8, 164 - j * 7, 16, 4, hot)
    if (e.active && e.timer < 24) b.block(-13, 89, 26, 8, t % 8 < 4 ? red : hot)
  } else b.block(-9, 45, 18, 4, cold)
  b.end()
}
function vents(b: Ink, h: Pilot, x: number, t: number) {
  for (const v of h.vents) {
    if (Math.abs(v.x - x - 240) > 276) continue
    const hotNow = v.age >= 52 && v.age < 86,
      lit = v.age >= 6 && v.age < 52
    const dir = v.high ? 1 : -1
    b.at(v.x, v.high ? 32 : floor)
    b.c.scale(1, -dir)
    b.block(-21, -3, 42, 14, deep)
    striped(b, -19, 0, 38)
    for (const d of [-1, 1]) b.block(d * 17 - 3, -6, 6, 7, hotNow ? red : lit ? hot : steel)
    if (lit || hotNow) {
      const length = v.high ? 162 : 36
      for (const d of [-1, 1])
        for (let i = 0; i < length; i += 9) b.block(d * 17, -i - 5, 1, 4, hotNow ? red : hot)
      for (let j = 0; j < 4; j++) b.block(-11 + j * 6, -6, 4, 3, j * 11 < v.age - 6 ? hot : ink)
      if (hotNow) {
        b.block(-15, -length, 30, length, '#ff48285c')
        for (let j = -1; j <= 1; j++) {
          const u = j * 9
          for (let k = 0; k < length; k += 5) {
            const n = sin(k * 0.29 + t + j) * 3
            b.bar(u + n, -k, u + sin((k + 5) * 0.29 + t + j) * 3, -k - 5, 5, red)
            b.block(u + n - 1, -k - 3, 2, 5, bone)
          }
        }
      }
    }
    b.end()
  }
}
function scout(b: Ink, e: Bot, t: number) {
  b.at(e.x, e.y)
  for (const d of [-1, 1]) {
    b.bar(d * 3, 2, d * 9, 9, 4, black)
    b.block(d * 8 - 4, 7 + sin(t * 0.48 + d) * 2, 8, 4, edge)
  }
  b.block(-11, -8, 22, 14, deep)
  b.block(-9, -10, 17, 4, steel)
  b.block(-9, -6, 18, 9, e.flash ? bone : brass)
  b.block(-11, -4, 13, 6, black)
  b.block(-10, -3, 8, 3, red)
  b.block(4, -4, 3, 4, bronze)
  b.end()
}
function steering(b: Ink, h: Pilot, t: number) {
  const done = h.broken === 3
  for (const d of [-1, 1]) {
    b.bar(hub + d * 56, 207, hub + d * 16, 123, 18, deep)
    b.bar(hub + d * 56, 207, hub + d * 16, 123, 8, steel)
  }
  b.at(hub, axis)
  for (let j = 0; j < 12; j++) {
    const a = h.angle + ((j + 0.5) * PI) / 6
    const x = cos(a),
      y = sin(a)
    for (const [l, w, c] of [
      [85, 10, deep],
      [82, 6, bronze],
      [80, 3, hot],
    ] as const)
      b.bar(0, 0, x * l, y * l, w, c)
    ring(b, x * 82, y * 82, 5, black)
    ring(b, x * 82, y * 82, 3, brass)
  }
  for (const [r, c] of [
    [73, black],
    [70, bronze],
    [68, hot],
    [66, brass],
    [64, bronze],
    [62, deep],
    [57, steel],
    [54, blue],
    [48, black],
    [46, teal],
    [45, deep],
  ] as const)
    ring(b, 0, 0, r, c)
  for (let j = 0; j < 48; j++) {
    const a = h.angle + (j * PI) / 24
    const x = cos(a),
      y = sin(a)
    b.bar(44 * x, 44 * y, (j % 4 ? 41 : 37) * x, (j % 4 ? 41 : 37) * y, 2, j % 4 ? steel : cold)
    if (j % 4 === 2) {
      ring(b, 60 * x, 60 * y, 4, black)
      ring(b, 60 * x, 60 * y, 2, hot)
    }
  }
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4 + h.angle,
      x = cos(a),
      y = sin(a),
      l = j % 2 ? 22 : 36
    b.poly(j % 2 ? steel : cold, [0, 0, -7 * y, 7 * x, x * l, y * l])
    b.poly(j % 2 ? blue : teal, [0, 0, 7 * y, -7 * x, x * l, y * l])
  }
  ring(b, 0, 0, 12, black)
  ring(b, 0, 0, 9, brass)
  ring(b, 0, 0, 6, deep)
  ring(b, 0, 0, 3, done ? cold : hot)
  b.end()
  for (let i = 0; i < 3; i++) {
    const { x, y } = h.pin(i),
      active = i === h.broken,
      opened = active && h.open
    ring(b, x, y, 17, black)
    ring(b, x, y, 14, i < h.broken ? teal : active ? hot : edge)
    ring(b, x, y, 12, deep)
    if (i < h.broken) {
      b.bar(x - 5, y, x - 1, y + 4, 2, cold)
      b.bar(x - 1, y + 4, x + 6, y - 5, 2, cold)
    } else if (opened) {
      ring(b, x, y, 20, '#ff482c55')
      ring(b, x, y, 11, red)
      ring(b, x, y, 6 + sin(t * 0.28) * 2, h.pins.flash ? bone : hot)
      ring(b, x, y, 3, bone)
      for (const d of [-1, 1]) b.bar(x - 20, y, x - 26, y + d * 5, 3, bone)
    } else {
      for (const d of [-1, 1]) b.block(x - 8, y + (d < 0 ? -9 : 2), 16, 7, active ? brass : steel)
      b.block(x - 6, y - 1, 12, 2, active ? red : edge)
    }
  }
  b.at(clutch.x, clutch.y)
  const glow = h.canStop
  ring(b, 0, 0, 16, deep)
  ring(b, 0, 0, 13, glow ? bone : h.stopped ? cold : steel)
  ring(b, 0, 0, 11, glow ? '#ffcd24' : blue)
  if (glow) ring(b, 0, 0, 19 + sin(t * 0.35) * 3, '#ffd42944')
  for (const d of [-1, 1]) b.bar(-5, d * 5, 5, -d * 5, 4, glow ? bronze : h.stopped ? cold : edge)
  b.end()
  if (!h.engaged || done) return
  b.block(hub - 54, 33, 108, 12, black)
  for (let j = 0; j < pinHP; j++)
    b.block(hub - 52 + j * 9, 36, 6, 6, j >= h.pins.hp - (2 - h.broken) * pinHP ? blue : h.open ? red : hot)
  const a = h.arm
  if (!a) return
  const { x, y } = a
  if (a.warning) {
    for (let u = room + 4; u < x; u += 12) b.block(u, y - 1, 8, 2, t % 12 < 6 ? red : hot)
    for (let j = 0; j < 5; j++) b.block(x - 43 + j * 8, y - 4, 6, 8, h.phase >= h.warningStart + j * (88 - h.warningStart) / 5 ? red : steel)
    const sign = a.high ? 1 : -1
    for (const d of [-1, 1])
      for (let j = 0; j < 2; j++)
        b.bar(x - 63 + d * 7, y - 18 + j * 8 - sign * 5, x - 63, y - 18 + j * 8, 3, bone)
  } else {
    b.bar(x, y, hub - 22, y, 8, deep)
    b.bar(x, y, hub - 22, y, 3, edge)
    for (let u = x + 21; u < hub - 22; u += 21) b.block(u, y - 4, 5, 8, steel)
  }
  b.block(x - 7, y - 7, 17, 14, deep)
  b.block(x - 5, y - 5, 13, 10, red)
  b.poly(a.warning ? hot : bone, [x - 12, y, x, y - 6, x, y + 6])
}
function prow(b: Ink, f: number, t: number) {
  b.at(240, 184 + 100 * (1 - ease((f - 80) / 90)) + 2 * sin(t * 0.07))
  b.poly(black, [-126, 100, -7, 0, 7, 0, 126, 100])
  b.poly(steel, [-111, 99, -3, 5, 3, 5, 111, 99])
  b.poly(blue, [-92, 100, 0, 9, 92, 100])
  for (const d of [-1, 1]) {
    b.bar(4 * d, 3, 126 * d, 101, 3, hot)
    b.bar(0, -7, 126 * d, 74, 2, deep)
    for (let i = 1; i < 7; i++) b.bar(i * 18 * d, i * 11.5 - 7, i * 18 * d, i * 14, 2, deep)
    b.bar(3 * d, 25, 39 * d, 96, 4, teal)
    for (let j = 0; j < 30; j++) {
      const k = (t * 0.025 + j * 0.19) % 1
      const x = d * (39 + 180 * k + (j % 6) * 6),
        y = 18 + k * 73
      b.bar(x, y, x + d * 16, y + 5, 1 + (j % 3), j % 3 ? '#7ce2eeaa' : bone)
    }
  }
  b.block(-2, -27, 4, 42, black)
  ring(b, 0, -27, 3, hot)
  b.poly(red, [1, -25, 29, -20 + sin(t / 6) * 3, 1, -13])
  b.end()
}
export function paintPilot(b: Ink, r: Channel, h: Pilot, ammo: Parameters<typeof ordnance>[3]) {
  const x = r.camera,
    t = r.tick,
    p = r.player
  const f = h.broken === 3 && !h.practice ? turn - h.clearing : 0
  const open = ease((f - 18) / 100)
  outside(b, x, t, f)
  if (f > 80) prow(b, f, t)
  windowFrame(b, x, open)
  b.at(0, open * 117)
  consoleArt(b, x, t)
  walkway(b, x)
  b.at(-x, 0)
  for (const d of h.decks) if (!d.solid && d.x + d.w >= x && d.x < x + 480) ledge(b, d.x, d.y, d.w)
  vents(b, h, x, t)
  for (const e of h.relays) if (Math.abs(e.x - x - 240) < 272) door(b, e, t)
  if (x >= room - 460) {
    b.at(open * 240, 0)
    steering(b, h, t)
    b.end()
  }
  for (const box of h.boxes)
    if (!box.taken && Math.abs(box.x - x - 240) < 264) capsule(b, box.x, box.y + sin(t / 14) * 2, box.code, t)
  for (const e of r.bots) {
    if (!e.hp || Math.abs(e.x - x - 240) > 272 || e.kind === 'turret') continue
    if (e.kind === 'runner') scout(b, e, t)
    else {
      machine(b, e, t)
      defenseArt(b, e, r.sights.get(e), t, [])
    }
  }
  impactArt(b, r.impacts, t)
  operator(b, p, t, tint[p.weapon])
  if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - 13, r.bonus, 85 - r.pickup)
  ordnance(b, r, t, ammo)
  b.end()
  b.end()
  if (open) {
    b.block(0, 0, 480, open * 25, black)
    b.block(0, 270 - open * 25, 480, open * 25, black)
  }
}
