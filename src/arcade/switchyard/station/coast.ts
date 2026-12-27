import { type Ink, random, sin, sheet } from '../trial/ink.ts'
import type { Section } from './rail.ts'
import { lineside } from './lineside.ts'

const ink = '#0a1223',
  iron = '#19223a',
  glint = '#ffcf79'
const colors = {
  fork: ['#1a2841', '#487993', '#e29979', '#222842'],
  light: ['#172042', '#4b5a8b', '#dc8ba3', '#222342'],
  exit: ['#512d54', '#dc6557', '#ffce75', '#351f38'],
}
type Shore = keyof typeof colors

// Build the distant shore once at the native pixel grid. Its lowest
// strip also supplies the moving, broken reflections below the horizon.
function panorama(section: Shore) {
  const b = sheet(480, 270, 1),
    rand = random(329)
  const [zenith, sky, haze, water] = colors[section]
  const dawn = section === 'exit'
  b.block(0, 0, 480, 114, b.shade(0, 105, zenith, sky, haze))
  const sx = dawn ? 396 : 110,
    sy = dawn ? 64 : 46,
    radius = dawn ? 31 : 15
  if (section !== 'fork') {
    for (let r = radius + 36; r > radius; r -= 6) b.oval(sx, sy, r, r, dawn ? '#ffb34f10' : '#c0e4ff0b')
    for (let y = -radius; y <= radius; y++) {
      const w = Math.round(Math.sqrt(radius * radius - y * y))
      if (dawn && y > 3 && y % 6 === 0) continue
      b.block(sx - w, sy + y, 2 * w, 1, dawn ? (y > 10 ? '#ffdb72' : '#ffefac') : '#f4d6d4')
    }
  }
  for (let i = 0; i < 28; i++) {
    const x = rand() * 520 - 60,
      y = rand() * 78
    const c = y < 42 ? zenith + '9a' : sky + 'b0'
    const w = 17 + rand() * 72
    for (let n = 0; n < 5; n++) b.block(x + rand() * w * 0.6, y - n, rand() * w * 0.56, 2, c)
    b.block(x, y + 1, w * 0.78, 1, haze + '66')
  }
  for (let j = 0; j < 3; j++) {
    let h = 10
    for (let x = 0; x < 480; x += 3) {
      h = Math.max(4, Math.min(21, h + rand() * 5 - 2.5))
      const y = 94 + j * 7 - h * 0.73 + sin(x * 0.035 + j * 2) * 7 + sin(x * 0.076) * 3
      b.block(x, y, 3, 115 - y, [sky + 'bb', zenith + 'a1', iron][j])
    }
  }
  b.block(0, 111, 480, 159, b.shade(111, 129, water, ink))
  if (section === 'fork') {
    // Parallel swing bridge, two counterweight towers and a signal cabin.
    for (const side of [-1, 1]) {
      b.at(side < 0 ? 0 : 480, 0)
      b.c.scale(-side, 1)
      b.block(0, 91, 240, 10, ink)
      b.block(0, 91, 240, 2, '#dc8050')
      for (let i = 0; i < 24; i++) b.block(i * 10, 95, 6, 1, '#536077')
      for (const x of [49, 169]) {
        b.block(x, 99, 21, 18, ink)
        b.block(x, 100, 3, 14, '#4d5166')
      }
      b.block(57, 25, 10, 65, ink)
      b.block(81, 25, 11, 65, ink)
      b.block(53, 22, 43, 9, ink)
      b.block(54, 23, 41, 2, '#b75540')
      for (let i = 0; i < 4; i++) {
        b.bar(65, 30 + i * 14, 84, 43 + i * 14, 3, ink)
        b.bar(84, 30 + i * 14, 65, 43 + i * 14, 3, ink)
      }
      for (let i = 0; i < 15; i++) {
        const x = 92 + i * 10,
          y = 31 + 49 * (1 - (1 - i / 15) ** 2)
        b.bar(x, y, x + 10, y + 6.5 * (1 - i / 15), 3, ink)
        b.block(x, y, 1, 91 - y, iron)
      }
      b.bar(0, 72, 57, 31, 3, ink)
      b.block(45, 60, 56, 18, iron)
      b.block(41, 57, 64, 4, ink)
      for (let i = 0; i < 8; i++) b.block(48 + i * 6, 63, 4, 6, i % 4 ? glint : '#764a40')
      b.block(42, 76, 61, 3, ink)
      b.block(55, 20, 4, 2, glint)
      b.end()
    }
  } else if (section === 'light') {
    // Whitewashed beacon and the station keeper's house.
    for (let i = 0; i < 25; i++) {
      const x = rand() * 158 - 20
      b.block(x, 96 + rand() * 13, 15 + rand() * 27, 13, ink)
    }
    b.block(14, 85, 44, 15, iron)
    b.poly(ink, [9, 85, 22, 77, 45, 77, 62, 85])
    for (let i = 0; i < 5; i++) b.block(17 + i * 8, 88, 4, 6, i % 2 ? glint : '#8b5356')
    for (let i = 0; i < 60; i++) {
      const w = 8 + Math.floor(i / 10)
      b.block(61 - w, 44 + i, 2 * w, 1, ink)
      b.block(63 - w, 44 + i, 2 * w - 5, 1, i % 30 < 13 ? '#a83f47' : '#9b95aa')
      b.block(62, 44 + i, w - 4, 1, '#24233a77')
      b.block(64 - w, 44 + i, 2, 1, '#ffd89a8c')
    }
    b.block(48, 32, 26, 15, ink)
    b.block(45, 43, 32, 4, iron)
    b.poly(ink, [46, 33, 61, 23, 76, 33])
    b.block(60, 17, 2, 10, ink)
    for (let i = 0; i < 3; i++) b.block(52 + i * 7, 36, 5, 6, '#699bb7')
    for (const y of [52, 70, 88]) b.block(59, y, 3, 6, ink)
    // Mooring piles and a moored fishing boat on the opposite bank.
    b.poly(ink, [345, 97, 446, 97, 436, 110, 363, 110])
    b.block(377, 81, 44, 17, iron)
    b.block(374, 79, 53, 4, ink)
    for (let i = 0; i < 6; i++) b.block(379 + i * 7, 84, 5, 6, '#e99c69')
    b.block(397, 45, 3, 36, ink)
    b.block(383, 58, 31, 3, ink)
    b.bar(355, 97, 398, 48, 1, iron)
    b.bar(398, 48, 441, 97, 1, iron)
    b.block(399, 46, 15, 5, '#aa4850')
    b.block(396, 42, 5, 3, glint)
  } else {
    // The railway disappears into a high viaduct behind the boss.
    for (let i = 0; i < 2; i++) {
      const y = 68 + i * 24
      b.block(0, y, 480, 5, iron)
      b.block(0, y, 480, 1, '#ffad64')
      for (let x = -16 + i * 24; x < 480; x += 68) {
        b.block(x, y, 7, 112 - y, iron)
        b.bar(x + 2, y + 21, x + 24, y + 3, 4, iron)
        b.bar(x + 2, y + 21, x - 19, y + 3, 4, iron)
        b.block(x, y - 14, 2, 16, iron)
        b.block(x - 4, y - 12, 12, 2, iron)
        b.block(x - 4, y - 11, 68, 1, iron)
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = 20 + rand() * 65
      b.block(x, 49, 11, 62, iron)
      b.block(x, 41, 6, 57, iron)
      b.block(x, 40, 6, 2, glint)
      for (let j = 0; j < 24; j++)
        b.block(x - j * 3, 37 - j + 3 * sin(j * 0.54), j + 5, 5 + j * 0.22, zenith + '80')
    }
  }
  return b
}

function waves(b: Ink, sky: Ink, t: number, dawn: boolean) {
  const c = b.c
  // Reflect narrow, irregular strips rather than scrolling a second sky.
  for (let i = 0; i < 48; i++) {
    const y = 113 + i * 2
    const drift = Math.round(sin(i * 3.4 + t * 0.036) * (1 + i * 0.084))
    c.globalAlpha = 0.49 - i * 0.009
    c.drawImage(sky.canvas, 7 + drift, 110 - i * 2, 466, 2, 0, y, 480, 2)
  }
  c.globalAlpha = 1
  for (let i = 0; i < 105; i++) {
    const x = (i * 47 + sin(i + t * 0.035) * 6) % 480
    const y = 114 + ((i * 17) % 89)
    b.block(
      x,
      y,
      2 + (i % 12),
      1,
      dawn && Math.abs(x - 396) < (y - 85) * 0.47 ? '#ffc466ab' : i % 4 ? '#65d9e33b' : '#ffb76550',
    )
  }
}

function semaphore(b: Ink, x: number, y: number, side: number, raised: boolean) {
  b.at(x, y)
  b.c.scale(side, 1)
  b.block(-9, -6, 18, 9, ink)
  b.block(-8, -5, 16, 2, '#7a6470')
  b.block(-5, -10, 10, 6, iron)
  b.block(-2, -58, 5, 58, ink)
  b.block(-2, -55, 1, 54, '#8b8a94')
  b.block(-6, -60, 12, 21, ink)
  b.block(-4, -58, 8, 8, raised ? '#78d9ad' : '#574533')
  b.block(-4, -48, 8, 6, raised ? '#554532' : '#f8ad51')
  const dy = raised ? -17 : 0
  b.bar(4, -48, 24, -48 + dy, 5, ink)
  b.bar(4, -48, 24, -48 + dy, 3, '#d96446')
  b.block(21, -50 + dy, 3, 5, '#ffda97')
  b.end()
}

export function coast(harbor: Ink) {
  const shores = { fork: panorama('fork'), light: panorama('light'), exit: panorama('exit') }
  return (b: Ink, s: Section, t: number, travel: number, dark: boolean, branch: number) => {
    if (s === 'tunnel') {
      b.block(0, 0, 480, 270, ink)
      lineside(b, travel, true)
      return
    }
    const sky = s === 'exit' || s === 'light' || s === 'fork' ? shores[s] : harbor
    b.stamp(sky.canvas, 0, 0)
    waves(b, sky, t, s === 'exit')
    if (s === 'fork') {
      const x = ((t * 0.43) % 650) - 140
      for (let i = 0; i < 5; i++) {
        b.block(x + i * 29, 81, 28, 10, iron)
        b.block(x + i * 29, 81, 28, 1, '#bb875f')
        for (let j = 0; j < 4; j++) b.block(x + i * 29 + 3 + j * 6, 84, 4, 3, glint)
      }
      for (const side of [-1, 1]) semaphore(b, 240 + side * 128, 126, side, branch === side)
    }
    if (s === 'light' && !dark) {
      const end = 48 + sin(t * 0.025) * 64
      b.poly('#fde1ad29', [60, 37, 480, end - 32, 480, end + 32, 60, 40])
      b.oval(61, 39, 13, 12, '#ffad6633')
      b.block(53, 36, 17, 6, glint)
      b.block(58, 35, 7, 8, '#fff6db')
    }
    if (s === 'freight' || s === 'locks') lineside(b, travel, false)
    if (s === 'siding') platform(b, travel, t)
  }
}

function platform(b: Ink, travel: number, t: number) {
  for (const side of [-1, 1]) {
    b.at(240, 70)
    b.c.scale(side, 1)
    b.poly('#252639', [34, 3, 242, -46, 242, 137, 34, 18])
    b.poly('#545168', [34, 14, 242, 85, 242, 149, 34, 21])
    b.poly('#15192b', [24, -3, 242, -109, 242, -35, 24, 2])
    b.bar(26, -3, 238, -103, 5, ink)
    b.bar(26, -2, 238, -102, 1, '#eb9853')
    b.bar(32, 17, 240, 126, 5, ink)
    b.bar(32, 17, 240, 126, 2, '#f5b357')
    for (let i = 8; i >= 0; i--) {
      const x = 244 / (1 + i - (travel % 340) / 340)
      if (x > 392) continue
      for (let j = 0; j < 6; j++) {
        const u = x / (1 + ((j / 6) * x) / 244)
        const v = x / (1 + (((j + 0.84) / 6) * x) / 244)
        const pane = (top: number, base: number, fill: string) =>
          b.poly(fill, [v, top * v, u, top * u, u, base * u, v, base * v])
        pane(0.014, 0.2, j === 2 ? '#704551' : '#b46949')
        pane(0.04, 0.114, '#ffca75')
        pane(0.115, 0.133, ink)
        if (u - v > 12) b.block((u + v) / 2, 0.02 * v, 2, 0.18 * v, iron)
      }
      b.bar(0.85 * x, 0.36 * x, 0.65 * x, 0.27 * x, Math.max(1, 0.014 * x), ink)
      b.block(x * 0.85, -x * 0.36, x * 0.08, x * 0.76, ink)
      b.block(x * 0.86, -x * 0.35, x * 0.018, x * 0.72, '#68506a')
      b.bar(0.87 * x, -0.12 * x, 0.68 * x, -0.29 * x, Math.max(1, 0.035 * x), ink)
      b.block(0.71 * x, -0.225 * x, x * 0.14, x * 0.03, glint)
      b.block(0.71 * x, -0.21 * x, x * 0.14, x * 0.014, '#ffdfa4')
      b.poly('#ffad5423', [x * 0.71, -x * 0.21, x * 0.85, -x * 0.21, x, x * 0.42, x * 0.5, x * 0.22])
      b.block(0.85 * x, 0.18 * x, 0.08 * x, 0.05 * x, '#c26842')
    }
    for (let i = 0; i < 12; i++) {
      const p = (t / 100 + i / 12) % 1
      b.oval(170 + sin(i * 3 + p) * 24, 80 - p * 84, 8 + 20 * p, 5 + 10 * p, '#a6c5cf11')
    }
    b.end()
  }
}
