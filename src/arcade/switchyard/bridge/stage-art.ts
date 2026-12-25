import { type Ink, ink, bone, hot, cold, sin, cos, PI, random } from '../trial/ink.ts'
import { girder } from '../trial/harbor.ts'
import {
  type Extension,
  type Winch,
  carX,
  room,
  platformY,
  wireY,
  rollerY,
  rollingX,
  trapWarning,
  pinHP,
  tensionTicks,
  windTicks,
  wireTicks,
  rollTicks,
  launcher,
  stopLine,
} from './stage.ts'

const dark = '#0a1324',
  steel = '#465067',
  edge = '#a5b1b7',
  red = '#ff4028',
  rust = '#ab4529',
  ember = '#fc8241'

function stripes(b: Ink, x: number, y: number, n: number) {
  b.block(x, y, n * 10, 6, dark)
  for (let i = 0; i < n; i++) b.bar(x + i * 10 + 2, y + 4, x + i * 10 + 5, y + 1, 3, hot)
}

// All stationary structures share the cached pier. Distant rigging has no bright walkable lip.
export function freightScenery(b: Ink, f: Extension) {
  for (const d of f.lifts) {
    b.at(d.x, 0)
    b.block(-22, 0, d.w + 44, 23, ink)
    b.block(-22, 6, d.w + 44, 11, '#63383b')
    for (let j = -21; j < d.w + 14; j += 11) b.bar(j, 15, j + 9, 7, 2, '#9a5541')
    for (const x of [5, d.w - 6]) {
      b.block(x - 11, 19, 22, 15, dark)
      b.block(x - 9, 21, 18, 11, rust)
      b.oval(x, 28, 7, 7, ink)
      b.oval(x, 28, 4, 4, ember)
      b.block(x - 1, 26, 3, 4, steel)
    }
    b.end()
  }
  // Enter the winch house through a bank of tall sunset windows.
  b.at(room - 27, 0)
  b.block(0, 0, 524, 170, b.shade(0, 170, '#151a2e', '#3c3747', '#694044', '#181a30'))
  const dice = random(1649)
  for (let x = 0; x < 500; x += 80) {
    b.block(x + 7, 20, 75, 111, dark)
    b.block(x + 10, 24, 69, 104, b.shade(24, 104, '#352d46', '#98514a', '#d4784b', '#503744', '#1d2235'))
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) {
        b.block(x + 10 + j * 17, 25 + k * 26, 17, 25, dice() > 0.67 ? '#0e1b323b' : '#39243c28')
      }
    for (let j = 0; j < 7; j++) {
      const h = 6 + dice() * 25
      b.block(x + 11 + j * 10, 128 - h, 11, h, '#2c2639')
      b.block(x + 13 + j * 10, 133 - h, 3, 1, '#996356')
    }
    for (let j = 1; j < 4; j++) {
      b.block(x + 10 + j * 17, 24, 2, 106, '#392735')
      b.block(x + 9, 24 + j * 26, 70, 2, '#362538')
    }
    b.block(x, 0, 10, 170, ink)
    b.block(x + 1, 0, 2, 170, '#844642')
    b.bar(x + 9, 70, x + 48, 20, 5, ink)
    b.bar(x + 9, 68, x + 47, 19, 1, '#75403e')
    for (let k = 0; k < 6; k++) b.block(x - 1, 18 + k * 27, 12, 3, steel)
    b.block(x + 13, 21, 22, 6, ink)
    b.block(x + 15, 26, 18, 1, '#e9955b')
  }
  b.block(0, 0, 524, 19, dark)
  for (let y = 132; y < 157; y += 8) {
    b.block(0, y, 524, 7, ink)
    b.block(0, y, 524, 1, '#905147')
    b.block(0, y + 1, 524, 2, '#533947')
    for (let x = 15; x < 520; x += 51) b.block(x, y - 1, 4, 9, steel)
  }
  for (let i = 0; i < 4; i++) {
    b.block(459 + i * 14, 0, 13, 169, ink)
    b.block(460 + i * 14, 0, 6, 165, '#70353b')
    b.block(461 + i * 14, 0, 1, 161, ember)
    for (let j = 0; j < 5; j++) b.block(458 + i * 14, 18 + j * 28, 15, 4, steel)
  }
  // Cable loops, inspection tags and a stencilled bay number.
  for (const [x, y, w] of [
    [20, 11, 130],
    [70, 6, 85],
    [170, 12, 130],
    [198, 14, 110],
    [321, 16, 94],
  ]) {
    for (let u = 0; u < w; u++) {
      const v = y + sin((PI * u) / w) * (w * 0.28)
      b.block(x + u, v, 1, 2, ink)
      if (u % 23 === 11) b.block(x + u - 1, v, 3, 4, steel)
    }
  }
  for (let i = 0; i < 115; i++) {
    const x = dice() * 285,
      y = 58 + dice() * 65
    b.block(x, y, 1, dice() * 4, '#ff9a562e')
  }
  b.block(90, 0, 5, 73, ink)
  b.block(116, 0, 4, 73, ink)
  b.block(82, 64, 47, 35, dark)
  b.block(84, 66, 43, 31, '#73403a')
  b.block(85, 67, 41, 29, '#432d36')
  b.block(84, 65, 43, 1, '#cc8051')
  b.c.fillStyle = '#dc9960'
  b.c.font = 'bold 21px monospace'
  b.c.fillText('01', 92, 88)
  for (let i = 0; i < 9; i++) b.bar(88 + i * 4, 94, 90 + i * 4, 92, 1, '#ad6544')
  for (const x of [17, 269]) {
    b.block(x, 0, 2, 66, dark)
    b.block(x - 6, 64, 15, 6, ink)
    b.block(x - 4, 69, 11, 2, bone)
    b.poly('#ffce680f', [x - 5, 71, x + 6, 71, x + 39, 164, x - 39, 164])
  }
  b.end()
}

function crates(b: Ink, f: Extension, camera: number) {
  for (const d of f.crates) {
    if (d.x + d.w < camera || d.x > camera + 480) continue
    const h = platformY - d.y
    b.at(d.x, d.y)
    b.block(0, 0, d.w, h, dark)
    b.block(2, 2, d.w - 4, h - 5, rust)
    for (let x = 5; x < d.w - 5; x += 6) {
      b.block(x, 6, 4, h - 11, '#582a2c')
      b.block(x + 3, 6, 1, h - 11, ember)
    }
    b.block(0, 0, d.w, 2, bone)
    b.block(1, 2, d.w - 2, 2, hot)
    stripes(b, 4, 5, Math.floor((d.w - 8) / 10))
    for (const x of [0, d.w - 4]) {
      b.block(x, 4, 4, h - 4, ink)
      b.block(x + 1, 5, 2, h - 7, edge)
      b.block(x + 1, 11, 2, 3, steel)
    }
    b.block(9, h - 17, 15, 10, '#d8ad7e')
    for (let k = 0; k < 4; k++) b.block(11 + k * 3, h - 15, 1, 5 + (k % 2), dark)
    b.end()
  }
}

// The dashed guide is harmless. The bright core follows the actual hit coordinates.
function hazard(b: Ink, wire: boolean, x: number, span: number, age: number, warning: number) {
  const y = wire ? wireY : rollerY
  const remaining = warning - age
  if (remaining > 0) {
    const blink = age % (remaining < 15 ? 4 : 12) < (remaining < 15 ? 2 : 6)
    b.block(x - span, y - 1, span, 3, '#3d0a21a8')
    for (let j = 0; j < span - 9; j += 14) b.block(x - j - 8, y, 8, 1, blink ? '#ffb074' : red)
    b.block(x - 5, y - 10, 10, 12, dark)
    b.block(x - 4, y - 9, 8, 10, blink ? red : rust)
    b.block(x - 1, y - 8, 2, 5, bone)
    b.block(x - 1, y - 2, 2, 2, bone)
    // Shrinking fuse over the launcher.
    b.block(x - 19, y - 15, 38, 4, dark)
    b.block(x - 18, y - 14, (36 * remaining) / warning, 2, remaining < 16 ? bone : hot)
  } else if (wire) {
    b.block(x - span, y - 4, span, 9, '#ff2c2157')
    b.block(x - span, y - 2, span, 5, '#731632')
    b.block(x - span, y - 1, span, 3, red)
    b.block(x - span, y, span, 1, bone)
    for (let j = age % 8; j < span - 4; j += 8) b.bar(x - j - 3, y + 1, x - j, y - 1, 1, hot)
  } else {
    const u = rollingX(x, -remaining)
    b.block(u, y - 2, 23, 4, '#ff4d1c99')
    b.oval(u, y, 9, 9, dark)
    b.oval(u, y, 8, 8, red)
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3 + age * 0.29
      b.block(u + cos(a) * 7 - 1, y + sin(a) * 7 - 1, 3, 3, bone)
    }
    b.oval(u, y, 5, 5, ink)
    b.oval(u, y, 3, 3, hot)
    b.block(u - 1, y - 1, 3, 3, bone)
  }
}

export function freightArt(b: Ink, f: Extension, camera: number) {
  for (const d of f.lifts) {
    if (d.x + d.w < camera || d.x > camera + 480) continue
    b.at(d.x, d.y)
    for (const x of [5, d.w - 6]) {
      b.block(x - 1, 32 - d.y, 3, d.y - 39, ink)
      b.block(x, 32 - d.y, 1, d.y - 39, '#ba8a63')
    }
    girder(b, d.w, false, true, d.x)
    b.block(2, 0, d.w - 4, 2, cold)
    for (const x of [4, d.w - 10]) b.block(x, 4, 6, 2, cold)
    b.end()
  }
  crates(b, f, camera)
  for (const t of f.traps) {
    if (t.x < camera - 10 || t.x > camera + 840) continue
    const wire = t.type === 'wire'
    b.at(t.x, platformY)
    b.block(-8, -26, 16, 26, ink)
    b.block(-6, -24, 12, 23, steel)
    b.block(-5, -26, 10, 2, t.age === 0 ? hot : edge)
    b.block(-8, wire ? -20 : -10, 11, 9, dark)
    b.block(-8, wire ? -18 : -8, 7, 4, t.age >= trapWarning ? steel : ember)
    b.end()
    if (t.age > 0 && t.age < trapWarning + (wire ? wireTicks : rollTicks))
      hazard(b, wire, t.x, wire ? 271 : 348, t.age, trapWarning)
  }
}

// A cable drum, layered hub, tension guides and a three-pin shear plate.
function drum(b: Ink, angle: number, smoke: boolean) {
  b.at(367, 92)
  for (const s of [-1, 1]) {
    b.bar(34 * s, 4, 60 * s, 71, 13, dark)
    b.bar(34 * s, 4, 60 * s, 71, 7, steel)
    b.bar(34 * s, 4, 60 * s, 71, 2, '#7c7172')
    b.block(s * 56 - 11, 68, 23, 9, ink)
  }
  for (let k = 0; k < 24; k++) {
    const a = (k * PI) / 12 + angle
    const x = cos(a) * 52,
      y = sin(a) * 52
    b.block(x - 5, y - 5, 10, 10, dark)
    b.block(x - 4, y - 4, 8, 7, steel)
    b.block(x - 4, y - 4, 8, 1, edge)
  }
  b.oval(0, 0, 54, 54, dark)
  b.oval(0, -1, 51, 51, smoke ? steel : ember)
  b.oval(0, 0, 50, 50, smoke ? '#353243' : rust)
  b.oval(0, 0, 44, 44, dark)
  for (let j = 0; j < 5; j++) {
    const r = 42 - j * 3
    b.oval(0, 0, r, r, '#735654')
    b.oval(0, 1, r - 1, r - 1, '#201f30')
  }
  for (let k = 0; k < 8; k++) {
    const a = (k * PI) / 4 + angle,
      x = cos(a),
      y = sin(a)
    b.bar(14 * x, 14 * y, 43 * x, 43 * y, 10, ink)
    b.bar(14 * x, 14 * y, 43 * x, 43 * y, 6, smoke ? steel : '#b85b36')
    b.bar(15 * x, 15 * y - 2, 43 * x, 43 * y - 2, 1, smoke ? steel : hot)
    b.block(47 * x - 2, 47 * y - 2, 5, 5, dark)
    b.block(47 * x - 1, 47 * y - 1, 3, 2, edge)
  }
  for (let i = 0; i < 5; i++) {
    const r = 24 - i * 4
    b.oval(0, 0, r, r, [ink, steel, '#86818a', dark, smoke ? steel : ember][i])
  }
  b.block(-6, -3, 13, 6, dark)
  b.block(-5, -2, 11, 4, smoke ? ink : hot)
  b.end()
}

function carriage(b: Ink, age: number) {
  b.at(carX(age), platformY)
  for (const x of [-54, -40, 27, 42]) {
    b.oval(x, -6, 7, 7, dark)
    b.oval(x, -6, 5, 5, edge)
    b.oval(x, -6, 3, 3, ink)
  }
  b.block(-69, -18, 132, 11, dark)
  b.block(-68, -18, 131, 2, bone)
  b.block(-67, -15, 127, 5, rust)
  stripes(b, -62, -15, 5)
  b.block(17, -50, 39, 37, ink)
  b.block(19, -48, 34, 32, ember)
  b.block(21, -46, 30, 19, ink)
  b.block(23, -44, 12, 15, '#258490')
  b.block(38, -44, 11, 15, cold)
  b.bar(24, -37, 30, -43, 2, '#83e4e1')
  b.block(15, -52, 41, 4, dark)
  b.block(16, -52, 39, 1, hot)
  b.block(49, -28, 15, 16, dark)
  b.block(50, -26, 10, 12, rust)
  b.block(60, -25, 5, 6, bone)
  b.poly('#ffea8a55', [65, -25, 116, -38, 116, -10, 65, -19])
  b.block(24, -24, 12, 3, ink)
  b.block(-61, -28, 4, 11, steel)
  b.block(-62, -30, 6, 4, cold)
  for (let i = 0; i < 12; i++) {
    const k = (age + i * 3) % 31
    b.block(-68 - k * 1.5, -5 - k * 0.21 + sin(i) * 2, 4, 1, i % 2 ? hot : ember)
  }
  b.end()
}

export function winchArt(b: Ink, w: Winch, t: number) {
  b.at(room, 0)
  const { phase, age } = w
  const depart = phase === 'depart',
    open = phase === 'open'
  const moving = phase === 'wire' || phase === 'roll'
  const angle = phase === 'idle' ? t * 0.004 : depart ? Math.min(age, 40) * 0.08 : w.rotation
  drum(b, angle, depart)
  if (!depart) {
    stripes(b, stopLine + 6, platformY + 2, 9)
    for (const x of [stopLine + 8, stopLine + 86]) {
      b.block(x - 2, platformY - 4, 5, 4, dark)
      b.block(x - 1, platformY - 4, 3, 2, hot)
    }
  }
  // Port guide and rails.
  b.block(305, 144, 47, 25, dark)
  b.block(307, 146, 28, 22, steel)
  for (const y of [wireY, rollerY]) {
    b.block(301, y - 4, 32, 8, dark)
    b.block(301, y - 3, 26, 3, y === (phase === 'roll' ? rollerY : wireY) && moving ? hot : '#98725a')
    b.block(301, y - 3, 3, 6, edge)
  }
  b.block(333, 131, 69, 39, dark)
  b.block(336, 133, 63, 36, steel)
  b.block(340, 137, 55, 32, ink)
  if (open) {
    b.oval(367, wireY, 28, 22, '#ff3b2944')
    b.block(350, 141, 34, 26, '#901f2d')
    b.block(352, 143, 30, 22, w.flash ? bone : red)
    b.oval(367, wireY, 10, 10, '#b71e23')
    b.oval(367, wireY, 8, 8, w.flash ? bone : hot)
    b.block(362, wireY - 2, 11, 5, bone)
    for (const s of [-1, 1]) {
      const x = 367 + s * (25 + sin(age * 0.24) * 2)
      b.bar(x, wireY - 4, x - s * 4, wireY, 2, bone)
      b.bar(x, wireY + 4, x - s * 4, wireY, 2, bone)
    }
  } else if (!depart) {
    for (let i = 0; i < 4; i++) {
      const y = 138 + i * 8
      b.block(341, y, 53, 7, '#646071')
      b.block(341, y, 53, 1, edge)
      b.block(341, y + 4, 53, 3, '#37384b')
    }
    stripes(b, 342, 151, 5)
  }
  // Each group records eight hits, even across missed windows and lost lives.
  b.block(330, 119, 75, 13, dark)
  for (let i = 0; i < 3; i++) {
    const x = 334 + i * 23
    b.block(x, 122, 20, 6, i < w.broken ? '#403442' : '#711c2a')
    if (i >= w.broken) {
      const n = i === w.broken ? w.hp : pinHP
      b.block(x, 122, (n / pinHP) * 20, 6, open && i === w.broken ? red : ember)
      b.block(x, 122, (n / pinHP) * 20, 1, bone)
    }
  }
  if (phase === 'tension' || phase === 'wire')
    hazard(b, true, launcher, launcher, age, phase === 'tension' ? tensionTicks : 0)
  if (phase === 'wind' || phase === 'roll')
    hazard(b, false, launcher, launcher, age, phase === 'wind' ? windTicks : 0)
  if (depart) {
    for (let j = 0; j < 16; j++) {
      const s = (age + 5 * j) % 80
      if (s > age) continue
      b.oval(
        367 + sin(j * 7) * 26 + s * 0.25,
        147 - s * 1.6,
        6 + s * 0.14,
        8 + s * 0.1,
        j % 2 ? '#251e2fbb' : '#66505b99',
      )
    }
    carriage(b, age)
  }
  b.end()
}
