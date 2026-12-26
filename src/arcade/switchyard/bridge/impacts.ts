import type { Bullet, Vector } from '../world.ts'
import { tint } from './arsenal.ts'

// Cosmetic events use frozen world positions and the simulation clock. No enemy,
// pickup or projectile is retained, and rendering never advances the simulation.
export const life = { strike: 8, armor: 7, wreck: 28, land: 10, fall: 14, hurt: 21 }
type Kind = keyof typeof life
export type Impact = Vector & { kind: Kind; start: number; amount: number; color: string }
export class Impacts {
  readonly events: Impact[] = []
  add(start: number, kind: Kind, point: Vector, amount: number, color = tint.P) {
    if (this.events.length >= 48) this.events.shift()
    this.events.push({ kind, start, x: point.x, y: point.y, amount, color })
  }
  strike(tick: number, q: Bullet, armor = false) {
    this.add(
      tick,
      armor ? 'armor' : 'strike',
      q,
      Math.atan2(q.vy, q.vx),
      armor ? '#9fc7e2' : tint[q.weapon ?? 'P'],
    )
  }
  expire(tick: number) {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const e = this.events[i]
      if (tick - e.start >= life[e.kind]) this.events.splice(i, 1)
    }
  }
}
