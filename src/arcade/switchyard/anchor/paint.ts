import { type Ink, ink, bone, cold, hot, sin, cos, random, sheet } from '../trial/ink.ts'
import { machine, operator, ordnance } from '../trial/actors.ts'
import { capsule, pickupArt } from '../bridge/armory-art.ts'
import { tint } from '../bridge/arsenal.ts'
import { impactArt } from '../bridge/feedback.ts'
import { defenseArt } from '../bridge/enemies.ts'
import type { Channel } from '../bridge/channel.ts'
import { type Anchor, floor, room, warning } from './deck.ts'

const dark = '#0c172c',
  slate = '#243350',
  steel = '#486181',
  silver = '#96b0bd',
  rust = '#a33f32',
  red = '#ff5740',
  gold = '#ed862b'
function wheel(b: Ink, x: number, y: number, r: number, angle: number) {
  b.oval(x, y, r + 2, r + 2, dark)
  b.oval(x, y, r, r, steel)
  b.oval(x, y, r - 2, r - 2, ink)
  for (let j = 0; j < 6; j++) {
    const a = angle + (j * Math.PI) / 3
    b.bar(x, y, x + cos(a) * (r - 2), y + sin(a) * (r - 2), 2, steel)
  }
  b.oval(x, y, r / 3, r / 3, gold)
  b.block(x - 1, y - 1, 2, 2, bone)
}
function skyline(scale: number) {
  const b = sheet(640, 270, scale),
    rand = random(701)
  b.block(0, 0, 640, 270, b.shade(0, 174, '#132754', '#376987', '#63afb5', '#ffc182', '#fb8662'))
  b.oval(334, 114, 53, 53, '#ffcd7866')
  b.oval(334, 114, 46, 46, '#fff0ac')
  for (let i = 0; i < 8; i++) b.block(284, 108 + i * 6, 100, 1 + Math.floor(i / 3), '#ffa06e')
  for (let j = 0; j < 64; j++) {
    const x = rand() * 660 - 30,
      y = 15 + rand() * 114
    for (let i = 0; i < 4; i++)
      b.block(x + i * 9, y - i * 2, 10 + rand() * 65, 1 + rand() * 3, y > 87 ? '#fff2b375' : '#93d6df36')
  }
  for (let i = 0; i < 55; i++) {
    const x = rand() * 640,
      y = 127 + rand() * 35
    b.block(x, y, 12 + rand() * 32, 56, '#8a6a78')
    b.block(x + 5, y - 7, 3, 9, '#8a6a78')
  }
  for (let i = 0; i < 7; i++) {
    const x = i * 104,
      y = 89 + rand() * 37
    b.bar(x - 12, 175, x + 6, y, 5, '#525172')
    b.bar(x + 22, 175, x + 6, y, 5, '#525172')
    b.bar(x - 16, y + 10, x + 72, y - 18, 4, '#525172')
    b.bar(x - 16, y + 10, x + 3, y - 16, 1, '#525172')
    b.bar(x + 3, y - 16, x + 63, y - 16, 1, '#525172')
    b.block(x + 55, y - 12, 1, 29, '#525172')
    b.block(x - 14, y + 5, 23, 12, '#525172')
    b.block(x - 11, y + 7, 12, 2, '#ffbc67')
  }
  b.block(0, 167, 640, 103, b.shade(167, 103, '#688497', '#225675', '#142c50', '#0b1d36'))
  for (let i = 0; i < 650; i++) {
    const y = rand() * 100,
      x = rand() * 640
    b.block(
      x,
      167 + y,
      2 + rand() * 26,
      1 + rand() * 2,
      Math.abs(x - 325) < 25 + y * 0.45 ? '#ffcd83a8' : '#83d5d944',
    )
  }
  return b.canvas
}
function harbor(scale: number) {
  const b = sheet(700, 230, scale),
    rand = random(731)
  for (let i = 0; i < 2; i++) {
    b.at(i * 364, 0)
    b.poly('#252e50', [0, 163, 325, 163, 304, 186, 30, 186])
    b.block(22, 168, 288, 3, '#a24b46')
    for (let j = 0; j < 9; j++)
      for (let h = 0; h < 2 + Math.round(rand() * 2); h++) {
        const x = 84 + j * 24,
          y = 153 - h * 10
        b.block(x, y, 23, 10, ['#333d61', '#794656', '#395771'][Math.floor(rand() * 3)])
        b.block(x, y, 23, 1, '#aa7b7799')
        for (let k = 0; k < 5; k++) b.block(x + 2 + k * 4, y + 2, 2, 7, '#191e3a55')
      }
    for (let j = 0; j < 3; j++) {
      b.block(26 + j * 3, 126 + j * 12, 54 - j * 6, 12, '#343a59')
      b.block(24 + j * 3, 125 + j * 12, 58 - j * 6, 2, '#a88a89')
      for (let h = 0; h < 5; h++)
        b.block(29 + j * 3 + h * 8, 129 + j * 12, 5, 3, h % 2 ? '#efb57a' : '#222742')
    }
    b.block(42, 99, 4, 28, slate)
    b.block(32, 108, 27, 2, slate)
    b.block(58, 115, 13, 11, rust)
    b.end()
  }
  return b.canvas
}
function gantry(scale: number) {
  const b = sheet(600, 270, scale)
  b.bar(14, 2, 286, 97, 3, slate)
  b.bar(16, 2, 273, 100, 1, silver)
  b.bar(72, 34, 303, 104, 8, slate)
  b.bar(75, 33, 301, 101, 2, rust)
  for (let i = 0; i < 7; i++) {
    b.bar(82 + 30 * i, 37 + i * 9, 104 + 30 * i, 28 + i * 9, 3, slate)
    b.bar(104 + 30 * i, 28 + i * 9, 112 + 30 * i, 46 + i * 9, 3, slate)
  }
  b.bar(96, 24, 302, 87, 4, slate)
  b.bar(296, 88, 296, 123, 2, slate)
  b.block(291, 118, 12, 9, gold)
  b.bar(31, 0, 6, 211, 20, dark)
  b.bar(42, 0, 111, 211, 24, dark)
  b.bar(45, 0, 113, 211, 13, rust)
  b.bar(50, 0, 118, 211, 3, gold)
  for (let j = 0; j < 4; j++) {
    b.bar(30 - j * 5, 42 + j * 39, 66 + j * 12, 80 + j * 39, 7, slate)
    b.bar(23 - j * 5, 80 + j * 39, 53 + j * 12, 42 + j * 39, 7, slate)
  }
  b.block(7, 53, 88, 26, slate)
  b.block(7, 52, 88, 4, red)
  for (let i = 0; i < 8; i++) b.block(10 + i * 10, 60, 7, 9, i % 3 ? '#387482' : hot)
  b.block(3, 77, 95, 5, dark)
  return b.canvas
}
const layers = new Map<number, HTMLCanvasElement[]>()
function sky(b: Ink, x: number, t: number) {
  if (!layers.has(b.scale)) layers.set(b.scale, [skyline(b.scale), harbor(b.scale), gantry(b.scale)])
  const [sky, ships, crane] = layers.get(b.scale)!
  b.stamp(sky, -x * 0.027, 0)
  for (const dx of [0, 700]) b.stamp(ships, dx - ((x * 0.16 + 38) % 700), sin(t / 59) * 2)
  for (let i = 0; i < 44; i++)
    b.block(490 - ((i * 127 + x * 0.4 + t * 0.58) % 540), 189 + ((i * 13) % 78), 8 + (i % 19), 1, '#88f2f366')
  for (let i = 0; i < 6; i++) {
    const u = 490 - ((x * 0.07 + t * 0.29 + i * 27) % 538),
      v = 53 + sin(i * 5 + t * 0.022) * 13
    for (const d of [-1, 1]) b.bar(u, v, u + d * 5, v - 2 + sin(t / 8 + i) * 2, 1, slate)
  }
  for (const dx of [0, 600]) b.stamp(crane, dx - ((x * 0.51 + 120) % 600), 0)
}
function platform(b: Ink, x: number, y: number, w: number, main: boolean, cart = false) {
  b.at(x, y)
  if (main) {
    for (let i = 0; i < w - 12; i += 40) {
      b.block(i, -22, 3, 22, slate)
      b.block(i, -22, Math.min(40, w - i), 2, steel)
      b.block(i, -15, Math.min(40, w - i), 1, slate)
    }
    b.block(0, 0, w, 77, dark)
    for (let i = 0; i < w - 45; i += 48) {
      b.block(i + 3, 23, 43, 38, slate)
      b.block(i + 4, 26, 39, 31, ink)
      b.bar(i + 4, 54, i + 42, 26, 6, steel)
      b.bar(i + 4, 52, i + 42, 24, 2, slate)
      for (let j = 0; j < 3; j++) b.block(i + 7 + j * 5, 29, 3, 2, j === 0 ? gold : rust)
    }
    b.block(0, 54, w, 3, steel)
    b.block(0, 58, w, 3, rust)
  }
  b.block(0, 0, w, main ? 21 : 13, dark)
  b.block(0, 0, w, 2, cart ? cold : bone)
  b.block(0, 2, w, 4, cart ? '#189c9d' : main ? rust : gold)
  b.block(0, 7, w, 3, steel)
  for (let i = 3; i < w - 4; i += 15) b.block(i, 8, 2, 2, silver)
  if (main) {
    b.block(0, 12, w, 6, slate)
    for (let i = 3; i < w - 9; i += 24) b.bar(i, 16, i + 5, 12, 3, steel)
  }
  for (const u of [0, w - 22]) {
    b.block(u, 1, 22, 9, dark)
    for (let j = 0; j < 3; j++) b.bar(u + 2 + 6 * j, 8, u + 6 + 6 * j, 2, 3, cart ? cold : hot)
  }
  b.end()
}
function cable(b: Ink, x: number, end: number, high: boolean, age: number, t: number, duration: number, lead = warning) {
  const active = age >= lead && age < lead + duration
  const lit = age >= 0 && age < lead
  const y = floor - (high ? 18 : 6)
  const color = active ? red : lit ? hot : steel
  for (const u of [x, end]) {
    b.block(u - 5, y - 6, 11, floor - y + 6, dark)
    b.block(u - 3, y - 4, 7, 8, color)
    b.block(u - 2, y - 3, 4, 3, lit && t % 10 < 6 ? bone : ink)
  }
  if (active) {
    b.block(x, y - 4, end - x, 9, '#ff3a3066')
    b.block(x, y - 2, end - x, 5, red)
    b.block(x, y, end - x, 1, bone)
    for (let i = 0; i < 7; i++) b.block(x + ((i * 35 + t * 3) % (end - x)), y - 3 - (i % 4), 2, 2, hot)
  } else {
    const sag = lit ? 1 - age / lead : 1
    for (let i = 0; i < end - x; i += 5) {
      const v = y + sin((i * Math.PI) / (end - x)) * sag * (high ? 16 : 7)
      b.block(x + i, v - 1, 5, 3, dark)
      b.block(x + i, v - 1, 4, 2, color)
    }
    if (lit) {
      for (let j = 0; j < 5; j++)
        b.block((x + end) / 2 - 14 + j * 6, y - 12, 5, 3, (j * lead) / 5 <= age ? hot : slate)
      for (const d of [-1, 1]) {
        const u = (x + end) / 2 + d * (23 + 4 * sin(t / 5))
        for (const k of [-1, 1]) b.bar(u, y - 10, u + 4 * d, y - 10 + k * 4, 2, bone)
      }
    }
  }
}
function hangingAnchor(b: Ink, x: number, y: number, t: number) {
  b.at(x + sin(t / 10) * 1.5, y)
  for (const color of [dark, silver]) {
    const w = color === dark ? 6 : 3
    b.bar(0, 0, 0, 25, w, color)
    b.bar(-8, 9, 8, 9, w, color)
    for (const d of [-1, 1]) {
      b.bar(0, 25, d * 12, 20, w, color)
      b.bar(d * 12, 20, d * 16, 13, w, color)
      b.bar(d * 10, 15, d * 16, 13, w, color)
    }
  }
  b.oval(0, 3, 5, 5, hot)
  b.oval(0, 3, 2, 2, dark)
  b.end()
}
function engines(b: Ink, a: Anchor, t: number) {
  for (const [i, e] of a.drums.entries()) {
    const active = a.engaged && a.side === i && !!e.hp,
      dir = i ? -1 : 1
    b.at(e.x, 0)
    b.block(-35, 0, 70, 207, dark)
    b.block(-26, 0, 52, 205, slate)
    for (const d of [-1, 1]) {
      b.block(30 * d - 4, 0, 8, 200, rust)
      b.block(30 * d - 3, 0, 2, 200, red)
      for (let j = 0; j < 20; j++) b.block(d * 18 - 3, j * 11 + (e.hp ? t % 11 : 0), 6, 8, steel)
    }
    wheel(b, 0, 62, 29, e.hp ? dir * t * 0.035 : 0)
    if (active && (a.canRelease || a.released)) {
      b.oval(0, 62, 12, 12, ink)
      b.oval(0, 62, 10, 10, a.released ? cold : hot)
      b.block(-6, 60, 12, 4, dark)
      if (!a.released) {
        b.block(-2, 56, 4, 12, dark)
        for (const d of [-1, 1]) b.block(d * (14 + 2 * sin(t / 4)) - 1, 60, 3, 5, bone)
      }
    }
    b.block(-42, 89, 85, 13, ink)
    for (let j = -38; j < 38; j += 10) b.bar(j, 98, j + 5, 92, 4, hot)
    if (e.hp) {
      b.at(0, e.y - (i === 0 ? a.drop : 0))
      b.block(-35, -33, 70, 63, ink)
      b.block(-33, -30, 66, 58, rust)
      wheel(b, 0, 0, 30, active ? t * 0.075 : 0)
      for (let j = 0; j < 16; j++) {
        const angle = (j * Math.PI) / 8
        b.block(cos(angle) * 26 - 2, sin(angle) * 26 - 2, 4, 4, j < e.hp ? hot : slate)
      }
      if (a.open(i)) {
        b.oval(0, 0, 19, 19, dark)
        b.oval(0, 0, 16, 16, e.flash ? bone : red)
        b.oval(0, 0, 11, 11, rust)
        b.oval(0, 0, 8 + sin(t * 0.3), 8 + sin(t * 0.3), e.flash ? red : hot)
        b.block(-4, -4, 8, 8, bone)
      } else {
        b.oval(0, 0, 18, 18, steel)
        for (let j = -2; j <= 2; j++) b.block(-13, j * 5, 26, 3, slate)
        b.block(-5, -2, 10, 3, active ? hot : ink)
      }
      b.end()
    } else {
      b.block(-33, 170, 66, 37, dark)
      b.bar(-30, 180, 22, 203, 8, steel)
      b.block(-8, 183, 16, 3, cold)
    }
    b.end()
    if (active && !a.released)
      cable(
        b,
        i ? room + 235 : e.x + 34,
        i ? e.x - 34 : room + 235,
        a.raised,
        a.phase - a.warningStart,
        t,
        a.pullTicks,
        64 - a.warningStart,
      )
  }
}
export function paintAnchor(b: Ink, r: Channel, a: Anchor, ammo: Parameters<typeof ordnance>[3]) {
  const x = r.camera,
    t = r.tick,
    p = r.player
  sky(b, x, t)
  b.at(-x + sin(t) * r.shake * 0.35, cos(t) * r.shake * 0.35)
  for (const c of a.carts) {
    if (c.start > x + 490 || c.end < x) continue
    const d = c.platform
    for (const y of [225, 236]) {
      b.block(c.start, y, c.end - c.start, 4, ink)
      b.block(c.start, y, c.end - c.start, 1, silver)
    }
    for (let u = c.start + 12; u < c.end; u += 34) b.block(u, 224, 4, 18, slate)
    hangingAnchor(b, d.x + d.w / 2, d.y + 29, t)
    platform(b, d.x, d.y, d.w, false, true)
    b.block(d.x + 7, d.y + 11, d.w - 14, 18, dark)
    b.block(d.x + 10, d.y + 12, d.w - 20, 11, '#1b838b')
    for (let i = 0; i < 3; i++)
      for (const k of [-1, 1])
        b.bar(d.x + 45 + i * 9, d.y + 13 + (k + 1) * 4, d.x + 49 + i * 9, d.y + 17, 2, cold)
    for (const dx of [18, 94]) wheel(b, d.x + dx, d.y + 20, 10, d.x * 0.12)
  }
  for (const d of a.decks) {
    if (d.x > x + 480 || d.x + d.w < x || a.carts.some((c) => c.platform === d)) continue
    platform(b, d.x, d.y, d.w, !!d.solid)
  }
  for (const c of a.chains) if (c.x > x - 50 && c.x < x + 530) cable(b, c.x - 35, c.x + 35, c.high, c.age, t, a.pullTicks)
  const gate = a.barrier
  if (Math.abs(gate.x - x - 240) < 274) {
    b.at(gate.x, 0)
    for (const d of [-1, 1]) {
      b.block(10 * d - 4, 0, 8, gate.hp ? 183 : 58, dark)
      b.block(10 * d - 2, 0, 3, gate.hp ? 183 : 58, steel)
    }
    if (gate.hp) {
      b.block(-17, 133, 34, 61, dark)
      b.block(-14, 136, 28, 51, rust)
      for (let j = 0; j < 4; j++) b.bar(-14 + j * 7, 143, -9 + j * 7, 136, 3, hot)
      for (let j = 0; j < gate.hp; j++) b.block(-10 + j * 7, 150, 5, 9, bone)
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) b.bar(d * 8, 163 + i * 6, 0, 167 + i * 6, 2, hot)
      b.block(-12, 184, 24, 9, gate.flash ? bone : red)
      b.block(-6, 187, 12, 3, bone)
    }
    b.end()
  }
  if (x >= room - 460) engines(b, a, t)
  for (const box of a.boxes)
    if (!box.taken && Math.abs(box.x - x - 240) < 264) capsule(b, box.x, box.y + sin(t / 14) * 2, box.code, t)
  for (const e of r.bots) {
    if (!e.hp || Math.abs(e.x - x - 240) > 272 || a.drums.includes(e) || e === gate) continue
    machine(b, e, t)
    defenseArt(b, e, r.sights.get(e), t, [])
  }
  impactArt(b, r.impacts, t)
  operator(b, r, t, tint[p.weapon])
  if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - 13, r.bonus, 85 - r.pickup)
  ordnance(b, r, t, ammo)
  b.end()
}
