import type { Channel } from '../bridge/channel.ts'
import { capsule, enemyRound, pickupArt, roundArt } from '../bridge/armory-art.ts'
import { tint } from '../bridge/arsenal.ts'
import { defenseArt, gunpost } from '../bridge/enemies.ts'
import { impactArt } from '../bridge/feedback.ts'
import { warningTicks } from '../bridge/defense.ts'
import { type Ink, ink, bone, sin, cos, hot, sheet, random } from '../trial/ink.ts'
import { machine, operator, ordnance } from '../trial/actors.ts'
import { heat, jetHeight, nets, releaseAt, relief, seals, vents, valveX, waveHeight, type Street } from './tide.ts'

const dark = '#10162a',
  steel = '#5c7088',
  foam = '#abffed'
const ammunition = {
  spread: (b: Ink, x: number, y: number, t: number) => capsule(b, x, y, 'S', t),
  round: roundArt,
  hostile: enemyRound,
}

// Two repeatable depth planes keep the far bank cheap even while the tide rises.
function city(scale: number, near: boolean) {
  const b = sheet(720, 236, scale)
  const rng = random(near ? 813 : 167)
  const heights = Array.from({ length: 12 }, () => (near ? 99 : 75) + Math.floor(rng() * 58))
  const wall = near ? '#313351' : '#785772'
  for (let i = 0; i < 12; i++) {
    const x = i * 60
    const y = heights[i]
    b.block(x, y, 58, 235 - y, wall)
    b.block(x + 4, y - 5, 32, 6, wall)
    b.block(x + 11, y - 17, 1, 18, wall)
    b.block(x + 3, y - 12, 17, 1, wall)
    b.block(x, y, 58, 1, near ? '#b86566' : '#db886c')
    b.block(x + 44, y + 1, 14, 138, near ? '#272c48' : '#624e6b')
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 6; k++) {
        b.block(
          x + 4 + k * 7,
          y + 6 + j * 11,
          4,
          6,
          rng() < 0.24 ? (near ? '#b87060' : '#ea9c6c') : near ? '#232b48' : '#5f516c',
        )
      }
    if (i % 4 === 1) {
      b.block(x + 17, y - 53, 4, 55, wall)
      b.bar(x + 3, y - 20, x + 19, y - 53, 2, wall)
      b.bar(x + 35, y - 20, x + 19, y - 53, 2, wall)
      b.block(x + 8, y - 41, 23, 13, wall)
      b.block(x + 20, y - 56, 2, 3, '#ff9370')
    }
    if (near) {
      const h = y - 11
      const slope = (heights[(i + 1) % 12] - y) / 60
      for (let j = 0; j < 60; j++) b.block(x + j, h + j * slope + sin((j / 60) * Math.PI) * 8, 1, 1, dark)
      b.block(x, h - 3, 2, 27, dark)
      b.block(x + 17, y - 2, 21, 24, '#252640')
      b.block(x + 18, y, 19, 2, '#da7365')
      for (let j = 0; j < 5; j++) b.block(x + 20 + j * 3, y + 5, 1, 12, '#87606a')
    }
  }
  return b.canvas
}
let skyline: HTMLCanvasElement[] | undefined
function dusk(b: Ink, x: number, t: number) {
  if (!skyline || skyline[0].width !== 720 * b.scale) skyline = [city(b.scale, false), city(b.scale, true)]
  b.block(-8, -8, 496, 286, b.shade(0, 142, '#242a56', '#78527b', '#f18a70', '#ffc076'))
  const sun = 366 - x * 0.022
  b.oval(sun, 83, 45, 45, '#ff9a6033')
  b.oval(sun, 83, 32, 32, '#ffac673e')
  b.oval(sun, 83, 25, 25, '#ffdd97')
  for (let i = 0; i < 22; i++) {
    const u = 560 - ((i * 119 + t * 0.03 + x * 0.04) % 700),
      y = 16 + ((i * 17) % 89)
    b.block(u, y, 30 + (i % 7) * 14, 2 + (i % 3), '#ff957344')
    b.block(u - 7, y + 3, 43, 1, '#ffcd9a5e')
  }
  skyline.forEach((layer, i) => {
    const offset = (x * (i ? 0.49 : 0.19) + 10) % 720
    b.stamp(layer, -offset, 0)
    b.stamp(layer, 720 - offset, 0)
  })
  for (let i = 0; i < 5; i++) {
    const u = 490 - ((x * 0.12 + t * 0.19 + 72 * i) % 530)
    for (const d of [-1, 1]) b.bar(u, 50 + i * 4, u + d * 4, 49 + i * 4 + sin(t * 0.23 + i) * 2, 1, dark)
  }
}
function roofs(b: Ink, s: Street, x: number) {
  for (const d of s.decks) {
    if (d.x + d.w < x - 8 || d.x > x + 490) continue
    const floating = s.pontoons.includes(d)
    b.at(d.x, d.y)
    if (!floating) {
      for (let j = 8; j < d.w; j += 58) {
        b.block(j, 3, 6, 224 - d.y, dark)
        b.block(j + 1, 4, 1, 222 - d.y, '#6a5164')
        b.bar(j + 3, 30, j + 22, 8, 3, dark)
        for (let v = 16; v < 220 - d.y; v += 14) b.block(j - 1, v, 8, 2, '#21233b')
      }
      b.block(2, 7, d.w - 4, 8, '#202035')
      for (let j = 5; j < d.w - 6; j += 9) b.block(j, 9, 5, 4, j % 4 ? '#613743' : '#b65a46')
    }
    b.block(0, 0, d.w, 9, dark)
    b.block(1, 0, d.w - 2, 2, floating ? foam : '#ffd188')
    b.block(2, 2, d.w - 4, 4, floating ? '#148b9a' : '#b04b34')
    for (let j = 4; j < d.w - 6; j += 12) b.bar(j, 5, j + 3, 2, 2, floating ? '#76d9cc' : '#f38243')
    for (const j of [0, d.w - 8]) {
      b.block(j, 0, 8, 9, dark)
      b.block(j + 1, 1, 6, 2, steel)
      b.block(j + 3, 4, 2, 2, bone)
    }
    b.end()
  }
}
function burners(b: Ink, x: number, t: number) {
  for (const [u, y, offset] of vents) {
    if (u < x - 18 || u > x + 496) continue
    const state = heat(y, offset, t)
    b.at(u, y)
    b.block(-5, 1, 10, 210 - y, dark)
    b.block(-3, 4, 2, 210 - y, '#865355')
    b.block(-10, -4, 20, 8, dark)
    for (let i = -8; i < 9; i += 4) b.block(i, -2, 2, 4, state === 'cold' ? steel : hot)
    if (state === 'spark') {
      for (let i = 0; i < 9; i++) {
        const v = (i * 17 + t) % 23
        b.block(5 * sin(i + v), -4 - v, 2, 2, i % 2 ? bone : '#ff7220')
      }
    }
    if (state === 'fire') {
      for (let i = 0; i < 12; i++) {
        const z = -i * 4 - 5,
          wobble = (sin(i - t * 0.44) * i) / 4
        const w = 10 - i * 0.6 + cos(t + i) * 1.5
        b.block(wobble - w, z, 2 * w, 6, '#ff421b')
        b.block(wobble - w * 0.65, z, 1.3 * w, 5, '#ffb51d')
        if (i < 9) b.block(wobble - 2, z, 4, 6, bone)
      }
    }
    b.end()
  }
}
function pressureArt(b: Ink, s: Street, t: number) {
  const a = s.pressure
  if (s.vented) {
    const age = 26 - s.vented
    for (let i = 0; i < 14; i++) {
      const dx = sin(i * 23) * (age + 6)
      b.block(relief.x + dx, relief.y - age * (1 + (i % 3) / 2), 3, 3, i % 2 ? foam : hot)
    }
  }
  if (!a) return
  const jet = a.kind === 'jet'
  if (s.covered) {
    const locked = s.exposed
    const glow = locked ? '#ff632e' : hot
    // The brass valve turns at the end of a separate pipe, above the float.
    b.at(relief.x, relief.y)
    b.block(-5, 1, 10, s.shieldTop - relief.y, ink)
    b.block(-2, 2, 4, s.shieldTop - relief.y, steel)
    if (!locked) {
      b.oval(0, 0, 14, 14, ink)
      b.oval(0, 0, 11, 11, steel)
      b.oval(0, 0, 8, 8, dark)
      b.bar(-6, 0, 6, 0, 3, hot)
    } else {
      b.oval(0, 0, 18, 18, '#ffd52944')
      b.oval(0, 0, 15, 15, ink)
      b.oval(0, 0, relief.radius, relief.radius, hot)
      b.oval(0, 0, 9, 9, '#8c3822')
      for (let i = 0; i < 4; i++) {
        const angle = t * 0.09 + i * Math.PI / 2
        b.bar(0, 0, 10 * cos(angle), 10 * sin(angle), 3, hot)
      }
      b.oval(0, 0, 5, 5, t % 10 < 5 ? bone : '#ffdc46')
    }
    for (let i = 0; i < 6; i++) {
      b.block(-17 + i * 6, -22, 6, 6, ink)
      b.block(-16 + i * 6, -21, 4, 4, a.age * 6 >= i * releaseAt ? glow : steel)
    }
    b.end()
    b.at(a.x, 150)
    if (jet) {
      b.block(-17, -3, 34, 6, ink)
      b.block(-16, -2, 32, 3, glow)
      for (const x of [-16, 16]) {
        for (let y = -jetHeight; y < -4; y += 8) b.block(x, y, 2, 5, glow)
      }
      for (let i = 0; i < 11; i++) {
        const y = (i * 11 + t) % (locked ? 37 : 14)
        b.block(sin(i * 17) * 13, -y - 4, 2, 3, foam)
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const x = -((i * 30 + t * 2) % 222)
        b.bar(x, -14, x - 6, -9, 3, glow)
        b.bar(x, -4, x - 6, -9, 3, glow)
      }
      const h = 5 + (a.age * 17) / releaseAt
      b.block(-9, -h, 12, h, '#13749f')
      for (let i = 0; i < 8; i++) {
        const dx = sin(i * 23 + t * 0.1) * 6
        b.block(dx - 4, -((i * 7 + t) % h), 3, 3, '#4ed9ed')
        b.block(dx - 4, -h + sin(t + i) * 2, 3, 3, foam)
      }
    }
    b.end()
    return
  }
  // The white edge and the hit test share the same height and moving origin.
  b.at(a.x, 150)
  const height = jet ? jetHeight : waveHeight
  for (let i = 0; i < height; i += 2) {
    const u = i / height
    const left = jet ? -14 + sin(i * 0.4 + t) * 2 : -12 + 8 * sin(u * 4)
    const right = jet ? 14 + cos(i * 0.31 - t) * 2 : 26 - 22 * u
    b.block(left, -i - 2, right - left, 2, '#096391')
    b.block(left, -i - 2, (right - left) * 0.73, 2, '#1daacf')
    b.block(left, -i - 2, 3, 2, foam)
  }
  for (let i = 0; i < 9; i++) {
    const h = (i * 11 + t * 3) % (height - 4)
    const x = jet ? sin(i * 13) * 9 : 18 - h
    b.bar(x, -h, x - (jet ? 0 : 4), -h - 4, 2, i % 2 ? '#59d7e8' : foam)
  }
  for (let i = 0; i < 20; i++) {
    const u = sin(i * 13 + t * 0.2)
    b.block((jet ? 16 : 10) * u - (jet ? 0 : 6), -height - (i * 7 + t) % 5, 4, 3, i % 2 ? bone : foam)
    const age = (t + i * 7) % 15
    const dx = jet ? (i % 2 ? -1 : 1) * (9 + age) : -7 - age
    b.block(dx, -height + 0.19 * age * (age - 13), 2, 2, foam)
  }
  b.end()
}

function pump(b: Ink, s: Street, t: number) {
  const e = s.valve
  b.at(valveX, 0)
  b.block(-24, 37, 100, 210, dark)
  b.block(-19, 39, 90, 205, '#764255')
  for (let i = 0; i < 7; i++) {
    b.block(-20, 41 + i * 24, 94, 19, '#392e44')
    b.block(-18, 41 + i * 24, 92, 1, '#cc7253')
    b.block(29, 44 + i * 24, 26, 12, ink)
    for (let j = 0; j < 4; j++) b.block(32 + j * 6, 46 + i * 24, 3, 8, '#774258')
  }
  for (const j of [-14, 14]) {
    b.block(j - 5, 54, 10, 163, dark)
    b.block(j - 3, 54, 4, 163, steel)
    b.block(j - 4, 54, 1, 163, bone)
  }
  // The side gauge stays below the mobile menu and clear of the sliding hub.
  b.block(29, 55, 21, 94, dark)
  b.block(31, 57, 17, 90, steel)
  b.block(33, 59, 13, 86, ink)
  b.block(35, 61, 9, 82, '#582c40')
  if (e.hp) {
    const h = Math.ceil((82 * e.hp) / e.max)
    b.block(35, 143 - h, 9, h, '#ff5931')
    b.block(35, 143 - h, 2, h, hot)
    b.block(35, 143 - h, 9, 1, bone)
  }
  for (let i = 1; i < 8; i++) b.block(35, 61 + i * 10.25, i === 4 ? 9 : 3, 1, ink)
  for (const hp of seals) {
    const y = 143 - (82 * hp) / e.max
    b.block(32, y - 1, 15, 3, ink)
    b.block(32, y, 15, 1, e.hp > hp ? hot : steel)
  }
  for (let i = 0; i < 7; i++) b.block(-9, 68 + i * 11, 18, 3, steel)
  b.at(0, e.y)
  for (const x of [-14, 14]) {
    b.block(x - 7, -18, 14, 36, ink)
    b.block(x - 5, -17, 10, 34, steel)
    for (const y of [-16, 13]) b.block(x - 4, y, 8, 3, s.moving ? foam : hot)
  }
  b.oval(0, 0, 25, 25, ink)
  b.oval(0, 0, 22, 22, steel)
  b.oval(0, 0, 19, 19, dark)
  if (s.covered) {
    for (let i = -2; i <= 2; i++) {
      const w = 16 - Math.abs(i) * 3
      b.block(-w, i * 6 - 2, w * 2, 5, steel)
      b.block(-w, i * 6 - 2, w * 2, 1, '#acb6bb')
      b.block(-4, i * 6 - 2, 8, 5, ink)
      b.bar(-3, i * 6 + 1, 1, i * 6 - 1, 2, hot)
    }
  } else if (e.hp) {
    b.oval(0, 0, 14, 14, e.flash ? bone : '#c32b24')
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4 + t / 43
      b.bar(6 * cos(angle), 6 * sin(angle), 13 * cos(angle), 13 * sin(angle), 3, hot)
    }
    b.oval(0, 0, 6, 6, bone)
    if (e.timer <= warningTicks) {
      b.oval(-18, 0, 6, 6, '#ff421b')
      b.oval(-18, 0, 4 + sin(t), 4, bone)
      if (s.raised) {
        for (let i = 30; i < 302; i += 12) {
          b.block(-i, -1, 7, 3, '#591c37')
          b.block(-i, 0, 6, 1, hot)
        }
      }
    }
  }
  b.end()
  b.at(-46, s.shieldTop)
  b.block(-1, 0, 24, 72, ink)
  b.block(1, 2, 20, 66, steel)
  b.block(3, 4, 16, 60, '#303445')
  for (let j = 0; j < 6; j++) b.bar(4, 12 + j * 9, 16, 6 + j * 9, 3, '#d99854')
  b.block(0, 0, 22, 2, foam)
  b.end()
  b.end()
}
function sea(b: Ink, x: number, line: number, t: number) {
  b.block(x - 6, line, 492, 280 - line, b.shade(line, 76, '#238599dd', '#164269f2', '#081932'))
  // Submerged shop fronts and drain mouths are visible below the swimming lane.
  for (let j = Math.floor(x / 126); j <= Math.floor((x + 490) / 126); j++) {
    b.at(j * 126, 249 + (j % 3) * 5)
    b.block(-12, 0, 122, 30, '#0a1c35aa')
    b.block(-10, 0, 118, 2, '#25527388')
    for (let k = 0; k < 7; k++) b.block(-6 + k * 16, 5, 11, 21, '#071932ab')
    b.block(17, -12, 46, 12, '#0a203b99')
    for (let k = 0; k < 4; k++) b.block(21 + k * 10, -9, 6, 5, '#34779166')
    b.end()
  }
  const rng = random(812)
  for (let i = 0; i < 180; i++) {
    const v = Math.floor(rng() ** 2 * 84)
    const u = x + ((rng() * 498 + t * 0.11 + sin(i + t * 0.042) * 3) % 498) - 8
    b.block(
      u,
      line + v,
      3 + (i % 13),
      1,
      v < 25 && i % 4 === 0 ? '#ffb87599' : v < 18 ? '#6cc2c7aa' : '#47a1bb55',
    )
  }
  const glow = x + 366 - x * 0.022
  for (let j = 0; j < 26; j++) {
    const w = 3 + rng() * 22
    b.block(
      glow - w / 2 + sin(t * 0.042 + j) * 16,
      line + 1 + j * 1.3,
      w,
      1,
      j < 11 ? '#ffe09e88' : '#ffb87544',
    )
  }
  b.block(x - 6, line, 492, 1, foam)
  for (const u of nets) {
    if (u < x - 18 || u > x + 498) continue
    b.at(u, line)
    b.block(-4, -5, 8, 93, dark)
    for (let i = 1; i < 9; i++) {
      const v = i * 9
      b.bar(0, v - 9, sin(t * 0.29 + i * 4) * 6, v, 2, foam)
    }
    b.block(-11, -8, 22, 12, ink)
    b.block(-9, -6, 18, 7, '#bc3e34')
    for (let i = -7; i < 8; i += 6) b.bar(i, -1, i + 3, -6, 2, hot)
    b.end()
  }
}
export function paintStreet(b: Ink, r: Channel, s: Street, swimmer: (b: Ink, r: Channel, t: number) => void) {
  const t = r.tick,
    x = r.camera,
    p = r.player
  b.at(sin(t * 7) * r.shake * 0.4, cos(t * 9) * r.shake * 0.4)
  dusk(b, x, t)
  b.at(-x, 0)
  roofs(b, s, x)
  burners(b, x, t)
  if (x > valveX - 540) pump(b, s, t)
  sea(b, x, s.line, t)
  const gift = s.divingCache
  if (!gift.taken && gift.x > x - 26 && gift.x < x + 506) {
    b.block(gift.x - 1, s.line, 2, 14, foam)
    b.block(gift.x - 8, s.line - 4, 16, 6, ink)
    b.block(gift.x - 6, s.line - 3, 12, 3, tint.R)
    for (let i = 0; i < 5; i++) {
      const age = (t + i * 11) % 55
      b.block(gift.x + (i % 2 ? 15 : -15) + sin(age / 6) * 3, gift.y + 15 - age * 0.6, 2, 2, foam)
    }
  }
  for (const box of s.boxes)
    if (!box.taken && box.x > x - 20 && box.x < x + 500)
      capsule(b, box.x, box.y + sin(t / 16) * 2, box.code, t)
  for (const e of s.bots) {
    if (e.x < x - 26 || e.x > x + 510 || e === s.valve) continue
    if (e.kind === 'turret') gunpost(b, e, e.timer <= warningTicks, t)
    else if (e.hp) {
      machine(b, e, t)
      defenseArt(b, e, r.sights.get(e), t, [])
    }
  }
  pressureArt(b, s, t)
  impactArt(b, r.impacts, t)
  if (r.mode === 'swim') swimmer(b, r, t)
  else operator(b, p, t, tint[p.weapon])
  if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - 13, r.bonus, 85 - r.pickup)
  if (r.splashTime) {
    const age = 22 - r.splashTime
    for (let i = 0; i < 12; i++) {
      const y = age * (0.15 * age - 1.7 - (i % 4) * 0.4)
      if (y < 0) b.block(r.splashX + sin(i * 7) * (age + 2), s.line + y, 2, 2, foam)
    }
  }
  ordnance(b, r, t, ammunition)
  b.end()
  b.end()
}
