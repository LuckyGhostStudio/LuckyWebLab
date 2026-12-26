import { type Ink, sin } from '../trial/ink.ts'

// The same positions and phase offsets drive the visible and audible jets.
export const valves = [2296, 2447, 2598, 2749, 2900, 3051]
export const valveTime = (x: number, tick: number) => (tick + 17 * x) % 154
export const yardEdge = (camera: number) => Math.round(camera * 0.4)

// Every plume is evaluated from the simulation clock. The lobes expand
// and lose contrast as they rise, with neither a particle list nor a timer.
export function plume(b: Ink, x: number, y: number, tick: number, direction: number, exhaust = false) {
  const period = exhaust ? 64 : 154
  b.at(x, y)
  b.c.scale(direction, 1)
  for (let i = 0; i < 8; i++) {
    const a = (tick + period - i * (exhaust ? 8 : 5)) % period
    if (a >= 64) continue
    const u = a / 64
    const dx = exhaust ? a * 0.88 : 27 * (1 - (1 - u) ** 3)
    const dy = exhaust ? -a * 0.33 : -a * (0.08 + 0.48 * u)
    const r = 2 + u * (exhaust ? 9 : 8)
    const cx = dx + sin(i * 13 + a * 0.09) * u * 5,
      cy = dy + sin(i * 7 + a * 0.06) * r * 0.47
    b.c.globalAlpha = (exhaust ? 0.42 : 0.57) * (1 - u) ** 1.4
    const shadow = exhaust ? '#32263e' : '#9bc3c5'
    b.block(cx - r, cy - r * 0.55, r * 2, r * 1.1, shadow)
    b.block(cx - r * 0.6, cy - r, 1.2 * r, 1.82 * r, shadow)
    b.block(cx - r * 0.73, cy - r * 0.65, r * 0.87, r * 0.34, exhaust ? '#754050' : '#f5e3c2')
  }
  b.end()
}
