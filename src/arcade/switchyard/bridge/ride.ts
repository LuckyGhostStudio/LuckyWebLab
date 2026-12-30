import { type Ink, ink, bone, hot, sin } from '../trial/ink.ts'
import { operator } from '../trial/actors.ts'
import type { Run } from '../world.ts'
import { carriage } from './stage-art.ts'
import { tint } from './arsenal.ts'

// A tracking shot after the final simulation tick. Only the scenery and
// wheels advance. Use the actual weapon and pose from the departure.
export function ride(b: Ink, sky: HTMLCanvasElement, docks: HTMLCanvasElement, run: Run, t: number) {
  const p = run.player
  const c = b.c
  b.at(480, 0)
  c.scale(-1, 1)
  b.stamp(sky, -4, 0)
  b.end()
  b.at(0, 0)
  c.globalAlpha = 0.38
  const quay = (t * 0.22) % 640
  b.stamp(docks, -quay, 67)
  b.stamp(docks, 640 - quay, 67)
  b.end()
  for (let i = 0; i < 5; i++) {
    const u = 490 - ((t * 0.28 + i * 107) % 510)
    const v = 42 + sin(t * 0.018 + i) * 8 + (i % 3) * 19
    for (const d of [-1, 1]) b.bar(u, v, u + 4 * d, v - 1 + sin(t * 0.22 + i) * 2, 1, bone)
  }
  const distance = t * 3
  b.block(0, 197, 480, 73, '#09283f77')
  for (let i = 0; i < 90; i++) {
    const x = 480 - ((t * 0.36 + 91 * i) % 490)
    b.block(x, 197 + ((i * 19) % 71), 3 + (i % 11), 1, i % 4 ? '#fff0cd66' : '#fd8a49')
  }
  for (let x = -(distance % 84); x <= 480; x += 84) {
    b.block(x, 186, 3, 27, ink)
    b.block(x, 186, 84, 2, ink)
    b.block(x, 185, 84, 1, hot)
    b.block(x, 198, 84, 2, ink)
    b.bar(x, 220, x + 42, 266, 6, ink)
    b.bar(x + 42, 266, x + 84, 220, 6, ink)
    b.block(x - 4, 222, 8, 50, ink)
    b.block(x, 212, 84, 13, ink)
    b.block(x, 214, 84, 2, '#bd603b')
    b.block(x + 1, 218, 13, 3, '#86412e')
    b.block(x + 24, 218, 54, 3, '#38405a')
  }
  b.block(0, 211, 480, 1, bone)
  b.at(355 + sin(t * 0.017) * 5, 211)
  c.scale(1.5, 1.5)
  carriage(b, t, distance / 1.5, false)
  operator(b, run, t, tint[p.weapon], { ...p, x: 0, y: -18 })
  b.end()
  for (let x = -((t * 5) % 174); x <= 480; x += 174) {
    b.block(x, 248, 174, 5, '#0b1022')
    b.block(x, 248, 174, 1, '#985647')
    b.block(x, 240, 9, 30, '#0b1022')
    b.block(x, 240, 9, 2, '#e5844d')
  }
}
