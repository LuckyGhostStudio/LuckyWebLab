import { clamp, type Cue, type Input, type Run, type Weapon } from '../world.ts'
import { volleyFor } from '../bridge/arsenal.ts'

// Lateral distance on the deck and forward distance down the track are
// independent of the perspective projection. The player is always at z=0.
export const range = 340
export const crossing = 102
export type Section = 'arrival' | 'fork' | 'siding' | 'light' | 'exit'
type Kind = 'signal' | 'lamp' | 'gun'
export type Unit = {
  kind: Kind
  x: number
  hp: number
  max: number
  flash: number
  period: number
  offset: number
  aim: number
}
function unit(kind: Kind, x: number, hp: number, period = 0, offset = 0): Unit {
  return { kind, x, hp, max: hp, flash: 0, period, offset, aim: 0 }
}
function formation(section: Section, dark: boolean): Unit[] {
  switch (section) {
    case 'arrival':
      return [unit('signal', 0, 16), unit('gun', 104, 5, 165, 0)]
    case 'fork':
      return [unit('signal', -100, 16), unit('gun', 0, 8, 124, 25), unit('signal', 100, 16)]
    case 'siding':
      return [unit('signal', -98, 15), unit('lamp', 90, 7, 165, 5)]
    case 'light':
      return [
        unit('signal', 92, 21),
        unit('gun', -104, 7, 123, 15),
        ...(dark ? [] : [unit('lamp', 0, 10, 145, 75)]),
      ]
    case 'exit':
      return [unit('signal', 0, 30), unit('gun', -117, 12, 150, 67), unit('gun', 117, 12, 150, 0)]
  }
}
type Shot = {
  origin: number
  x: number
  z: number
  h: number
  vx: number
  speed: number
  damage: number
  gun: Weapon
  start: number
}
type Obstacle = {
  kind: 'box' | 'cable' | 'bolt'
  x: number
  z: number
  vx: number
  speed: number
  h: number
  radius: number
}
type Burst = { x: number; z: number; h: number; age: number; size: number }
export type Loadout = Pick<Run['player'], 'weapon' | 'lives' | 'rapid'>
export class Rail {
  section: Section = 'arrival'
  age = 0
  travel = 0
  shift = 0
  x = 0
  height = 0
  jump = 0
  branch = 0
  dark = false
  units = formation('arrival', false)
  incoming: Obstacle[] = []
  shots: Shot[] = []
  bursts: Burst[] = []
  private cue: (id: Cue) => void
  constructor(cue: (id: Cue) => void) {
    this.cue = cue
  }

  get progress() {
    const current = { arrival: 0, fork: 1, siding: 2, light: 3, exit: 4 }[this.section]
    const distance = this.section === 'fork' && this.branch < 0 ? 2 : 1
    return (current + (distance * this.shift) / crossing) / 5
  }

  // Two shunters run across different tracks in front of the signal.
  // A centered shot has a window when both noses pull back.
  get screens() {
    if (this.section !== 'exit' || this.shift) return []
    return [-1, 1].map((side, i) => ({
      x: side * (63 + 59 * Math.cos(((this.age + i * 42) * Math.PI) / 97)),
      z: 208 + i * 48,
      width: 45,
    }))
  }
  charge(u: Unit) {
    return !u.period || !u.hp || this.shift
      ? 0
      : Math.max(0, ((this.age + u.offset) % u.period) - u.period + 43)
  }
  private schedule() {
    const t = this.age
    const box = (x: number, speed: number) =>
      this.incoming.push({ kind: 'box', x, z: range - 15, h: 64, radius: 40, vx: 0, speed })
    if (this.section === 'arrival') {
      if (t === 1) box(0, 2.25)
      if (t % 245 === 200) box(this.x < 0 ? -100 : 100, 2.6)
    } else if (this.section === 'fork') {
      if (t % 209 === 38) box(t % 418 < 209 ? -100 : 100, 2.6)
    } else if (this.section === 'siding') {
      if (t % 221 === 50) box(0, 2.8)
    } else if (t % 210 === 55) {
      this.incoming.push({ kind: 'cable', x: 0, z: range - 10, h: 12, radius: 200, vx: 0, speed: 3 })
      this.cue('snap')
    }
    for (const u of this.units) {
      if (u.flash) u.flash--
      const charge = this.charge(u)
      if (charge === 1) {
        u.aim = this.x
        if (u.kind === 'lamp') this.cue('laser')
      }
      if (charge !== 42) continue
      this.cue('bolt')
      const speed = u.kind === 'lamp' ? 5 : 4.2
      for (const dx of u.kind === 'lamp' ? [-36, 0, 36] : [0]) {
        this.incoming.push({
          kind: 'bolt',
          x: u.x,
          z: range,
          h: 32,
          radius: 9,
          speed,
          vx: ((u.aim + dx - u.x) * speed) / range,
        })
      }
    }
  }

  private open(u: Unit) {
    if (this.section === 'fork') this.branch = Math.sign(u.x)
    this.shift = 1
    this.incoming = []
    this.cue(this.section === 'exit' ? 'clear' : 'pickup')
  }
  private advance(run: Run) {
    if (++this.shift < crossing) return
    if (this.section === 'exit') {
      run.result = 'won'
      return
    }
    this.section = (
      { arrival: 'fork', fork: this.branch > 0 ? 'siding' : 'light', siding: 'light', light: 'exit' } as const
    )[this.section]
    this.units = formation(this.section, this.dark)
    this.shift = 0
    this.age = 0
    this.shots = []
  }

  private fire(p: Run['player']) {
    this.cue(({ P: 'shoot', S: 'fan', L: 'laser', M: 'machine', F: 'fireball' } as const)[p.weapon])
    const start = this.height + (p.crouch ? 15 : 34)
    for (const b of volleyFor(p, { x: 0, y: 0 })) {
      this.shots.push({
        origin: this.x,
        x: this.x,
        z: 0,
        start,
        h: start,
        gun: p.weapon,
        vx: b.vy * 2.25,
        speed: b.vx * 2.25,
        damage: b.damage!,
      })
    }
  }

  private resolve(s: Shot) {
    if (this.shift) return false
    const prev = s.z
    s.z += s.speed
    s.x += s.vx
    const fraction = Math.min(1, s.z / range)
    s.h = s.start + (42 - s.start) * fraction
    if (s.gun === 'F') {
      const arc = fraction * Math.PI * 6
      s.x = s.origin + 11 * Math.sin(arc)
      s.h += 10 * (1 - Math.cos(arc))
    }
    const impact = (size: number) => this.bursts.push({ x: s.x, z: s.z, h: s.h, age: 0, size })
    for (const o of this.incoming) {
      if (
        o.kind === 'box' &&
        prev <= o.z + o.speed &&
        s.z >= o.z &&
        Math.abs(s.x - o.x) < o.radius &&
        s.h < o.h
      ) {
        impact(4)
        return false
      }
    }
    for (const screen of this.screens) {
      if (prev < screen.z && s.z >= screen.z && Math.abs(s.x - screen.x) < screen.width) {
        impact(5)
        if (this.age % 3 === 0) this.cue('ricochet')
        return false
      }
    }
    if (s.z < range) return true
    const hit = this.units.find((u) => u.hp && Math.abs(s.x - u.x) < (u.kind === 'signal' ? 32 : 25))
    if (!hit) return false
    hit.flash = 5
    hit.hp = Math.max(0, hit.hp - s.damage)
    impact(hit.hp ? 8 : 34)
    this.cue(hit.hp ? 'hit' : 'break')
    if (!hit.hp) {
      if (hit.kind === 'lamp') this.dark = true
      if (hit.kind === 'signal') this.open(hit)
    }
    return false
  }

  step(run: Run, input: Input) {
    if (run.result) return
    const p = run.player
    run.tick++
    this.travel += this.shift ? 6 : 2
    this.bursts = this.bursts.filter((b) => ++b.age < 18)
    if (p.invincible) p.invincible--
    if (p.cooldown) p.cooldown--
    if (p.flash) p.flash--
    if (p.respawn) {
      if (!--p.respawn) {
        if (!p.lives) {
          run.result = 'lost'
          return
        }
        p.invincible = 115
        this.x = 0
      }
    } else {
      p.axis = input.x
      p.crouch = input.y > 0 && !this.jump
      this.x = clamp(this.x + input.x * (p.crouch ? 2.1 : 3.8), -134, 134)
      if (input.jump && !this.jump) {
        this.jump = 46
        p.crouch = false
        this.cue('jump')
      }
      if (this.jump) this.jump--
      this.height = (56 * this.jump * (46 - this.jump)) / 529
      if (!this.shift && input.fire && !p.cooldown) this.fire(p)
    }
    if (this.shift) this.advance(run)
    else {
      this.age++
      this.schedule()
      const alive = this.units.filter((u) => u.hp).length
      this.shots = this.shots.filter((s) => this.resolve(s))
      run.kills += alive - this.units.filter((u) => u.hp).length
      this.incoming = this.incoming.filter((o) => {
        const before = o.z
        o.z -= o.speed
        o.x += o.vx
        if (
          before > 0 &&
          o.z <= 0 &&
          !p.invincible &&
          !p.respawn &&
          Math.abs(o.x - this.x) < o.radius + 9 &&
          this.height < o.h + 4 &&
          !(p.crouch && o.kind === 'bolt')
        ) {
          p.lives--
          p.weapon = 'P'
          p.rapid = false
          p.respawn = 45
          this.jump = this.height = 0
          this.shots = []
          this.bursts.push({ x: this.x, z: 0, h: 24, age: 0, size: 26 })
          this.cue('hurt')
        }
        return o.z > 0
      })
    }
    // The cabinet reads longitudinal progress from the same field as stage one.
    p.x = 68 + this.progress * 1000
  }
}
