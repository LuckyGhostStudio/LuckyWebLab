import { type Ink, ink, bone, hot, sin } from '../trial/ink.ts'
import { type Carrier, tint } from './arsenal.ts'
import type { Bullet, Supply } from '../world.ts'

// 5x7 stamps stay sharp in the logical 480px view.
const glyphs = {
  M: [17, 27, 31, 21, 17, 17, 17],
  F: [31, 16, 16, 30, 16, 16, 16],
  S: [15, 16, 16, 14, 1, 1, 30],
  R: [30, 17, 17, 30, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
}
const dark = '#081225',
  steel = '#607083'
function letter(b: Ink, code: Supply, y: number) {
  b.block(-6, y - 6, 13, 13, dark)
  b.block(-5, y - 5, 11, 11, tint[code])
  for (let row = 0; row < 7; row++)
    for (let col = 0; col < 5; col++) {
      if (glyphs[code][row] & (16 >> col)) b.block(col - 2, row + y - 3, 1, 1, ink)
    }
}

export function capsule(b: Ink, x: number, y: number, code: Supply, t: number) {
  const color = tint[code]
  b.at(x, y + sin(t * 0.1) * 1.5)
  b.oval(0, 0, 16, 13, color + '33')
  for (const s of [-1, 1]) {
    b.block(s * 8 - 2, -5, 5, 11, dark)
    b.block(s * 8 - 1, -4, 3, 9, steel)
    b.block(s * 8, -3, 1, 6, color)
    b.block(s * 8, -4, 1, 2, bone)
  }
  letter(b, code, 0)
  b.block(-4, -5, 9, 1, bone)
  if (t % 54 < 24) {
    b.block(8, -11, 1, 5, bone)
    b.block(6, -9, 5, 1, bone)
  }
  b.end()
}

// Six small streaks converge on the carrier's new owner, then lift away.
export function pickupArt(b: Ink, x: number, y: number, code: Supply, age: number) {
  b.at(x, y)
  const color = tint[code]
  for (const dir of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const a = age - 2 * Math.abs(i)
      if (a < 0) continue
      const d = dir * (10 + Math.max(0, 10 - a) * 1.55)
      const v = i * 10 - Math.max(0, a - 9) * 1.8
      b.c.globalAlpha = Math.min(1, (20 - age) / 7)
      b.bar(d, v, d + dir * 5, v + i * 2, 2, color)
      b.block(d - 1, v - 1, 2, 2, bone)
    }
  }
  b.end()
}

export function cargo(b: Ink, s: Carrier, t: number) {
  if (s.mode === 'gone' || (s.mode === 'waiting' && s.kind === 'drone')) return
  const color = tint[s.code]
  if (s.mode === 'landed' || s.mode === 'falling') {
    if (s.mode === 'landed') b.oval(s.x, s.y + 7, 12, 2, color + '66')
    else for (const d of [-1, 1]) b.block(s.x + d * 8 - 1, s.y - 11, 2, 10, color + 'af')
    return capsule(b, s.x, s.y, s.code, t)
  }
  b.at(s.x, s.y)
  if (s.kind === 'box') {
    b.block(-15, -10, 31, 25, dark)
    b.block(-13, -9, 27, 22, '#344458')
    b.block(-14, -10, 29, 1, '#b4bec2')
    b.block(-11, -8, 23, 18, ink)
    for (const sign of [-1, 1]) {
      const x = s.open ? sign * 11 : sign * 5
      b.block(x - 4, -7, 9, 16, dark)
      b.block(x - 3, -6, 7, 14, steel)
      b.block(x - 3, -6, 7, 1, '#bcc5c7')
      for (let j = 0; j < 3; j++) b.block(x - 2, -4 + j * 4, 5, 2, '#334158')
      b.block(x - sign * 3, -5, 1, 12, s.open ? color : hot)
    }
    b.block(-10, 11, 21, 3, dark)
    b.block(-8, 12, 17, 1, s.open ? color : '#ac6847')
    if (s.open) letter(b, s.code, 0)
  } else {
    b.block(-13, -6, 27, 6, ink)
    b.block(-10, -5, 21, 2, steel)
    for (const sign of [-1, 1]) {
      const x = sign * 12
      b.block(x - 4, -8, 9, 10, dark)
      b.block(x - 3, -7, 7, 6, steel)
      b.block(x - 3, -6, 7, 2, color)
      b.block(x - 1, -11, 3, 4, ink)
      const span = 4 + Math.abs(sin(t * 0.45)) * 5
      b.block(x - span, -11, 2 * span, 1, bone)
      b.block(x - 1, 2, 3, 2 + (t % 4), color)
    }
    letter(b, s.code, 1)
  }
  b.end()
}

export function roundArt(b: Ink, q: Bullet) {
  const { x, y, weapon } = q
  if (!weapon) return
  const color = tint[weapon]
  if (weapon === 'F') {
    let last = { x, y }
    for (const [j, pt] of (q.trail ?? []).entries()) {
      b.bar(last.x, last.y, pt.x, pt.y, j < 4 ? 3 : 1, j < 3 ? '#ffb323' : j < 6 ? '#ff7614b0' : '#ff7e365c')
      last = pt
    }
    b.oval(x, y, 7, 7, '#ff8b293b')
    b.oval(x, y, 4.5, 4.5, '#c7460b')
    b.oval(x, y, 3.5, 3.5, hot)
    b.oval(x, y, 2.3, 2.3, bone)
    return
  }
  b.at(x, y)
  b.c.rotate(Math.atan2(q.vy, q.vx))
  if (weapon === 'L') {
    const length = Math.min(q.distance ?? 0, 58)
    b.block(-length, -4, length, 9, '#7b50ff4d')
    b.block(-length, -2, length, 5, '#7d49ed')
    b.block(-length, -1, length, 3, color)
    b.block(-length, 0, length, 1, '#fff')
    b.block(-2, -2, 3, 5, '#fff')
  } else {
    const n = weapon === 'M' ? 15 : 10
    b.poly(weapon === 'S' ? '#053747b0' : '#5b3c24bb', [-n - 2, 0, -2, -2, 2, 0, -2, 2])
    b.poly(color, [-n, 0, -2, -1.3, 1, 0, -2, 1.3])
    b.block(-5, 0, 6, 1, bone)
  }
  b.end()
}

// A dark edge against the sunset and a white-hot centre against the steel.
// The short tail shows direction without extending the round's solid shape.
export function enemyRound(b: Ink, q: Bullet) {
  const { x, y, vx, vy } = q
  b.bar(x - vx * 4, y - vy * 4, x, y, 2, '#5e0b3c99')
  b.bar(x - vx * 3.5, y - vy * 3.5, x, y, 1, '#ff4873')
  b.oval(x, y, 6, 6, '#ff165146')
  b.oval(x, y, 4.5, 4.5, '#200e27')
  b.oval(x, y, 3.5, 3.5, '#ff1145')
  b.oval(x, y, 2.15, 2.15, '#ffba93')
  b.oval(x, y, 1.65, 1.65, '#fffef6')
}
