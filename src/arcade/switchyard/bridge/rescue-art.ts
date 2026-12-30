import { px, py, scale } from '../station/paint.ts'
import { type Ink, sheet, sin, cos } from '../trial/ink.ts'
import { clamp } from '../world.ts'
import type { Channel } from './channel.ts'
import { flashTicks } from './rescue.ts'

const navy = '#081325', mint = '#42f5d3', ivory = '#fff5d4', coral = '#ff594d'

// Same 12 × 11 silhouette as the life counter.
function heart(b: Ink, x: number, y: number, shine = false, color = coral) {
  b.at(x, y)
  b.block(2, 0, 3, 2, color)
  b.block(7, 0, 3, 2, color)
  b.block(0, 2, 12, 4, color)
  b.block(2, 6, 8, 2, color)
  const shade = shine ? '#d82f45' : color
  b.block(4, 8, 4, 2, shade)
  b.block(5, 10, 2, 1, shade)
  if (shine) {
    b.block(2, 7, 8, 1, shade)
    b.block(2, 2, 2, 2, '#ffeacc')
    b.block(4, 1, 1, 1, '#ffbb99')
  }
  b.end()
}

function crate(color: string) {
  const b = sheet(24, 20, 1)
  b.block(8, 0, 8, 4, navy)
  b.block(9, 1, 6, 2, mint)
  b.block(10, 2, 4, 2, '#205469')
  b.block(2, 3, 20, 17, navy)
  b.block(0, 5, 24, 13, navy)
  b.block(1, 4, 22, 15, navy)
  b.block(2, 5, 20, 13, '#205469')
  b.block(3, 4, 18, 14, '#11928d')
  b.block(3, 4, 18, 1, '#b2fff3')
  b.block(2, 5, 20, 4, mint)
  b.block(2, 9, 20, 2, '#0b1f31')
  b.block(3, 15, 18, 2, mint)
  for (const x of [1, 20]) {
    b.block(x, 7, 3, 9, navy)
    b.block(x + 1, 8, 1, 6, '#ffd26d')
    b.block(x + 1, 8, 1, 2, '#fffadd')
    b.block(x + 1, 14, 1, 1, '#d66327')
  }
  b.block(4, 4, 16, 15, '#0b1f31')
  b.block(5, 5, 14, 13, ivory)
  b.block(5, 5, 14, 1, '#ffffff')
  b.block(5, 17, 14, 1, '#a2cacc')
  heart(b, 6, 6, true, color)
  return b.canvas
}
const sprite = crate(coral)
const bright = crate('#ff9682')

// Keep the marker above the parachute and clear of the landing shadow.
function marker(b: Ink, y: number, t: number) {
  b.at(0, y + sin(t / 6) * 1.5)
  for (const side of [-1, 1]) {
    b.bar(0, 0, side * 5, -4, 5, navy)
  }
  for (const side of [-1, 1]) {
    b.bar(0, 0, side * 5, -4, 3, mint)
    b.bar(0, -1, side * 5, -5, 1, ivory)
  }
  b.end()
}

function sparkle(b: Ink, x: number, y: number, size: number, color: string) {
  b.block(x - size, y, 2 * size + 1, 1, color)
  b.block(x, y - size, 1, 2 * size + 1, color)
}

function chute(b: Ink, t: number) {
  const lift = Math.round(sin(t / 9) * 2)
  for (const d of [-1, 1]) b.bar(d * 15, -23 + lift, d * 7, -7, 1, ivory)
  for (let i = -17; i <= 17; i++) {
    const h = Math.round(11 * Math.sqrt(1 - (i * i) / 289))
    const stripe = Math.abs(i) < 6 || Math.abs(i) > 13
    const top = -22 - h + lift
    b.block(i, top, 1, h + 2, navy)
    if (h > 1) b.block(i, top + 1, 1, h - 1, stripe ? mint : ivory)
    if (h > 4) b.block(i, -24 + lift, 1, 2, stripe ? '#11928d' : '#de8e54')
  }
}

export function rescueArt(b: Ink, r: Channel) {
  const { box, flash } = r.rescue
  const rise = r.shaft?.rise ?? 0
  const t = r.tick
  if (box) {
    const bob = sin(t / 12) * 1.5
    const x = box.kind === 'lane' ? px(box.x, box.z) : box.x - r.camera
    const y = box.kind === 'lane' ? py(19 + bob, box.z) : box.y + rise + bob
    const floor = box.kind === 'lane' ? py(0, box.z) : box.floor + rise
    const size = box.kind === 'lane' ? Math.max(0.75, scale(box.z) * 1.38) : 1
    b.oval(x, floor - 1, 12 * size, 1.6 * size, '#08132588')
    b.at(x, y)
    const falling = box.kind === 'air' && box.y < box.floor - 13
    if (falling) chute(b, t)
    marker(b, falling ? -40 : -10 * size - 6, t)
    b.oval(0, 0, 18 * size, 15 * size, '#63ffd838')
    b.c.imageSmoothingEnabled = false
    b.c.drawImage(t % 36 < 12 ? bright : sprite, -12 * size, -10 * size, 24 * size, 20 * size)
    if (t % 46 < 31) sparkle(b, 14 * size, -8 * size - sin(t / 10) * 2, t % 46 < 15 ? 2 : 1, ivory)
    if ((t + 22) % 46 < 28) sparkle(b, -14 * size, 2 * size, 1, mint)
    b.end()
  }
  if (!flash) return
  const lane = r.rail ?? r.mill
  const x = lane ? 240 + lane.x : r.player.x - r.camera
  const y = lane ? 166 - lane.height : r.player.y + rise - 36
  const q = 1 - flash / flashTicks
  b.at(clamp(x, 17, 463), Math.max(40, y - 21 * q))
  b.c.globalAlpha = Math.min(1, 4 * (1 - q))
  if (q < 0.75) {
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5, d = 8 + 26 * q
      sparkle(b, d * cos(angle), 14 + d * sin(angle), q < 0.4 ? 1 : 0, i % 2 ? mint : ivory)
    }
  }
  b.block(-15, -9, 31, 16, navy)
  heart(b, -13, -7)
  b.block(1, -2, 6, 2, ivory)
  b.block(3, -4, 2, 6, ivory)
  b.block(10, -6, 2, 10, ivory)
  b.block(8, -4, 2, 2, ivory)
  b.block(8, 2, 6, 2, ivory)
  b.end()
}
