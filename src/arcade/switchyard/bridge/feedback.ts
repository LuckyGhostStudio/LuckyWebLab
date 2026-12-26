import { type Ink, ink, bone, hot, sin, cos } from '../trial/ink.ts'
import { life, type Impact, type Impacts } from './impacts.ts'

function chips(b: Ink, e: Impact, age: number) {
  const steel = e.kind === 'armor'
  if (age < 3) {
    b.block(-3, 0, 7, 1, bone)
    b.block(0, -3, 1, 7, bone)
    if (!steel) b.block(-1, -1, 3, 3, '#fff')
  }
  // Armor throws a small cold spray backwards. Damaging hits take the gun's color.
  for (let i = -1; i <= 1; i++) {
    const angle = e.amount + Math.PI + i * 0.93 + sin(e.start + i) * 0.37
    const r = 2 + age * (i ? 1.65 : 1.16),
      len = (steel ? 3 : 6) * (1 - age / 8)
    const x = cos(angle),
      y = sin(angle),
      drop = age * age * 0.07
    b.bar(x * r, y * r + drop, x * (r + len), y * (r + len) + drop, 1, age < 2 ? bone : e.color)
  }
}

// Plates tumble on short ballistic arcs. The flame contracts before the metal lands.
function wreck(b: Ink, age: number, size: number) {
  for (let j = 0; j < 4; j++) {
    const a = age - j * 2
    if (a < 0) continue
    const x = size * (j - 1.5) * 5 + sin(j * 9 + a * 0.14) * 3,
      y = -a * 0.71 - (j % 2) * 4
    const r = size * (3 + Math.min(a, 10) * 0.48)
    b.c.globalAlpha = (1 - age / life.wreck) * 0.9
    b.oval(x, y, r, r * 0.9, '#252234')
    b.block(x - r * 0.6, y - r * 0.8, r, 0.9, '#a07b72')
  }
  b.c.globalAlpha = 1
  if (age < 14) {
    const r = size * (age < 3 ? 6 + age * 4 : 14 - (age - 3) * 1.15)
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      const x = r * 0.64 * cos(a),
        y = r * 0.64 * sin(a) - age * 0.38
      b.oval(x, y, r * 0.52, r * 0.56, '#cb4126')
      b.oval(x, y, r * 0.37, r * 0.42, '#ff962f')
    }
    b.oval(0, -age * 0.4, r * 0.74, r * 0.78, age < 6 ? '#fff4ca' : hot)
    if (age < 4) b.block(-r * 1.5, -1, r * 3, 2, bone)
  }
  b.c.globalAlpha = Math.min(1, (life.wreck - age) / 8)
  for (let j = 0; j < 5; j++) {
    const v = (j - 2) * 0.87,
      up = 1.55 + ((j * 7) % 5) * 0.48
    b.at(v * age * size, age * (age * 0.115 - up))
    b.c.rotate(v * age * 0.29 + j)
    b.block(-3, -1, 6, 3, ink)
    b.block(-2, -1, 4, 2, j % 2 ? '#9da9ac' : '#965039')
    b.block(-2, -1, 3, 1, age < 8 ? hot : '#dec3a1')
    b.end()
  }
}

function recoil(b: Ink, age: number, dir: number, player: boolean) {
  const limit = player ? life.hurt : life.fall
  b.c.globalAlpha = Math.min(1, (limit - age) / 8)
  b.at(dir * age * 0.91, age * (age * 0.108 - 1.93))
  b.c.scale(dir, 1)
  b.c.rotate(Math.min(1.32, age * 0.106))
  const cloth = age < 3 ? bone : player ? '#ed702e' : '#994454'
  for (const side of [-1, 1]) {
    b.bar(0, 1, side * 5, 9, 4, ink)
    b.bar(0, 1, side * 5, 9, 2, '#647289')
    b.bar(0, -5, side * 7, -3 - age * 0.27, 3, ink)
    b.bar(0, -5, side * 7, -3 - age * 0.27, 1, cloth)
  }
  b.block(-4, -7, 8, 10, ink)
  b.block(-3, -6, 6, 7, cloth)
  b.block(-3, -12, 6, 6, ink)
  b.block(-3, -10, 4, 2, player ? bone : '#e0b0a4')
  b.end()
}

export function impactArt(b: Ink, impacts: Impacts, tick: number) {
  for (const e of impacts.events) {
    const age = tick - e.start
    b.at(e.x, e.y)
    switch (e.kind) {
      case 'armor':
      case 'strike':
        chips(b, e, age)
        break
      case 'wreck':
        wreck(b, age, e.amount)
        break
      case 'land':
        b.c.globalAlpha = (1 - age / life.land) * 0.85
        for (const d of [-1, 1])
          for (let i = 0; i < 3; i++)
            b.block(
              d * (4 + age * (1 + i * 0.42)) - age * e.amount * 0.55,
              -2 - i * age * 0.29,
              5 - i,
              1 + (i % 2),
              i === 0 ? bone : '#a6a2a0',
            )
        break
      case 'hurt':
      case 'fall':
        recoil(b, age, e.amount, e.kind === 'hurt')
        break
    }
    b.end()
  }
}

export function damagedPlate(b: Ink, x: number, y: number, t: number, bad: boolean) {
  b.at(x, y)
  b.bar(-3, -3, 1, 0, 2, ink)
  b.bar(1, 0, -1, 3, 2, ink)
  b.block(-2, -2, 2, 1, bad ? '#ff7836' : '#b2b3ad')
  if (bad) {
    for (let j = 0; j < 3; j++) {
      const a = (t + 8 * j) % 24
      b.block(sin(a * 0.27) * 2 + a * 0.18, -a * 0.85 - 1, 2 + a * 0.12, 3, '#352d3b99')
    }
    if (t % 18 < 6) b.block(-1, 0, 2, 1, hot)
  }
  b.end()
}
