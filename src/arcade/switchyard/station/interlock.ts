import { clamp, type Cue } from '../world.ts'
import type { Obstacle } from './convoy.ts'
import type { Unit } from './rail.ts'

export const eyeHeight = 94
export const hatchTime = 60
export const cycle = 300

// Both shunters lose traction independently. Their wrecks still shield
// the guns until they have physically rolled off the track.
export class Interlock {
  released = new Map<number, number>()
  unlocked = -1
  time = -1
  aim = 0
  warningLead = 0

  get open() {
    return this.time >= 0
  }
  get phase() {
    return this.time < 0 ? -1 : this.time % cycle
  }
  get locking() {
    return this.phase >= 20 - this.warningLead && this.phase < 68
  }

  destroy(x: number, age: number) {
    this.released.set(Math.sign(x), age)
    if (this.released.size === 2) this.unlocked = age
  }

  shunters(age: number, offset: number) {
    return [-1, 1]
      .map((side, i) => {
        const cut = this.released.get(side)
        const t = cut === undefined ? age : cut
        const drift = (age - t) ** 2 * 0.19
        return {
          x: side * (63 + 59 * Math.cos(((t + i * 42) * Math.PI) / 97) + drift),
          z: 208 + i * 48 + offset,
          width: 45,
        }
      })
      .filter((s) => Math.abs(s.x) < 640)
  }

  step(age: number, x: number, eye: Unit, incoming: Obstacle[], cue: (c: Cue) => void) {
    const cable = () => {
      incoming.push({ kind: 'cable', x: 0, z: 330, h: 12, radius: 200, vx: 0, speed: 3 })
      cue('snap')
    }
    if (this.unlocked < 0) {
      if (age % 210 === 55) cable()
      return
    }
    this.time = age - this.unlocked - hatchTime
    if (!this.open) return
    const t = this.phase
    const lap = Math.floor(this.time / cycle)
    const side = lap % 2 ? -1 : 1
    const from = lap === 0 ? 0 : -side * 96
    // The press locks onto the current lane, then the carriage slides
    // to the next firing position while the press is on its way.
    const k = clamp((t - 74) / 66, 0, 1)
    eye.x = from + (side * 96 - from) * k * k * (3 - 2 * k)
    if (t === 0) cue('rise')
    if (t === 20 - this.warningLead) {
      this.aim = x
      cue('laser')
    }
    if (t === 68) {
      incoming.push({ kind: 'press', x: this.aim, z: 324, h: 68, radius: 44, speed: 3.6, vx: 0 })
      cue('fireball')
    }
    if (t === 118) {
      const aim = x
      for (const dx of [-44, 0, 44])
        incoming.push({
          kind: 'bolt',
          x: eye.x,
          z: 330,
          h: 32,
          radius: 9,
          speed: 4.4,
          vx: (aim + dx - eye.x) / 75,
        })
      cue('bolt')
    }
    if (t === 168) cable()
  }
}
