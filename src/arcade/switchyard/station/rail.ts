import { clamp, type Cue, type Input, type Run, type Weapon } from '../world.ts'
import { Interlock, eyeHeight } from './interlock.ts'
import { Convoy, distance, type Obstacle } from './convoy.ts'
import { volleyFor } from '../bridge/arsenal.ts'

// Lateral distance on the deck and forward distance down the track are
// independent of the perspective projection. The player is always at z=0.
export const range = 340
export const crossing = 102
const stations = ['arrival', 'freight', 'locks', 'fork', 'siding', 'light', 'tunnel', 'exit'] as const
export type Section = (typeof stations)[number]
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
    case 'freight':
    case 'tunnel':
      return []
    case 'locks':
      return [unit('signal', -101, 16), unit('gun', 0, 10, 120, 23), unit('signal', 101, 16)]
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
      return [unit('signal', 0, 68), unit('gun', -114, 18, 150, 67), unit('gun', 114, 18, 150, 0)]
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
  aimZ: number
  aimH: number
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
  approach?: { section: Section; units: Unit[] }
  incoming: Obstacle[] = []
  shots: Shot[] = []
  bursts: Burst[] = []
  interlock = new Interlock()
  convoy: Convoy
  private cue: (id: Cue) => void
  constructor(cue: (id: Cue) => void, practice = false) {
    if (practice) {
      this.section = 'exit'
      this.units = formation('exit', false)
    }
    this.cue = cue
    this.convoy = new Convoy(cue)
  }

  get progress() {
    const i = stations.indexOf(this.section)
    const span = this.section === 'fork' && this.branch < 0 ? 2 : 1
    const fraction = this.passage
      ? (this.age + this.shift) / (distance[this.passage] + crossing)
      : this.shift / crossing
    return (i + span * fraction) / stations.length
  }
  get passage() {
    return this.section === 'freight' || this.section === 'tunnel' ? this.section : undefined
  }

  // Two shunters run across different tracks in front of the signal.
  // A centered shot has a window when both noses pull back.
  get screens() {
    if (this.section !== 'exit' || this.shift) return []
    return this.interlock.shunters(this.age, 0)
  }
  charge(u: Unit) {
    return !u.period || !u.hp || this.shift
      ? 0
      : Math.max(0, ((this.age + u.offset) % u.period) - u.period + 43)
  }
  private schedule() {
    const moving =
      !this.passage ||
      (this.age < distance[this.passage] && this.convoy.canAdvance(this.passage, this.age + 1))
    if (moving) this.age++
    const t = this.age
    const box = (x: number, speed: number) =>
      this.incoming.push({ kind: 'box', x, z: range - 15, h: 64, radius: 40, vx: 0, speed })
    if (this.section === 'arrival') {
      if (t === 1) box(0, 2.25)
      if (t % 245 === 200) box(this.x < 0 ? -100 : 100, 2.6)
    } else if (this.passage) {
      this.convoy.update(this.passage, moving ? t : undefined, this.x, this.incoming)
      if (moving && this.passage === 'tunnel' && [220, 675].includes(t)) {
        this.incoming.push({ kind: 'cable', x: 0, z: 330, h: 12, radius: 200, vx: 0, speed: 3 })
        this.cue('snap')
      }
    } else if (this.section === 'locks') {
      if (t % 218 === 50) box(this.x < 0 ? -100 : 100, 2.5)
    } else if (this.section === 'fork') {
      if (t % 209 === 38) box(t % 418 < 209 ? -100 : 100, 2.6)
    } else if (this.section === 'siding') {
      if (t % 221 === 50) box(0, 2.8)
    } else if (this.section === 'exit') {
      this.interlock.step(t, this.x, this.units[0], this.incoming, this.cue)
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
    if (this.section === 'locks' && this.units.some((v) => v.kind === 'signal' && v.hp)) return
    if (this.section === 'fork') this.branch = Math.sign(u.x)
    for (const o of this.incoming)
      this.bursts.push({ x: o.x, z: o.z, h: o.h, age: 0, size: o.kind === 'box' ? 35 : 12 })
    this.incoming = []
    this.cue(this.section === 'exit' ? 'clear' : 'pickup')
    this.cross()
  }
  private cross() {
    this.shift = 1
    if (this.section === 'exit') return
    const section =
      this.section === 'fork' && this.branch < 0 ? 'light' : stations[stations.indexOf(this.section) + 1]
    this.approach = { section, units: formation(section, this.dark) }
  }
  private advance(run: Run) {
    if (++this.shift < crossing) return
    if (this.section === 'exit') {
      run.result = 'won'
      return
    }
    this.section = this.approach!.section
    this.units = this.approach!.units
    this.approach = undefined
    this.shift = 0
    this.age = 0
    this.shots = []
  }

  private fire(p: Run['player']) {
    this.cue(({ P: 'shoot', S: 'fan', L: 'laser', M: 'machine', F: 'fireball' } as const)[p.weapon])
    const start = this.height + (p.crouch ? 15 : 34)
    for (const b of volleyFor(p, { x: 0, y: 0 })) {
      const target = this.convoy.actors.find(
        (a) =>
          a.z > 0 &&
          a.kind !== 'drop' &&
          !(a.kind === 'drone' && a.age > 150) &&
          Math.abs(a.x - this.x - (a.z * b.vy) / b.vx) < a.radius,
      )
      this.shots.push({
        aimZ: target?.z ?? range,
        aimH: target?.h ?? (this.section === 'exit' ? eyeHeight : 42),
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
    const prev = s.z
    s.z += s.speed
    s.x += s.vx
    const fraction = Math.min(1, s.z / range)
    s.h = s.start + (s.aimH - s.start) * Math.min(1, s.z / Math.max(1, s.aimZ))
    if (s.gun === 'F') {
      const arc = fraction * Math.PI * 6
      s.x = s.origin + 11 * Math.sin(arc)
      s.h += 10 * (1 - Math.cos(arc))
    }
    if (this.shift) return s.z < range
    if (this.passage && this.convoy.hit(s, prev, this.bursts)) return false
    const impact = (size: number) => this.bursts.push({ x: s.x, z: s.z, h: s.h, age: 0, size })
    for (const o of this.incoming) {
      if (
        (o.kind === 'box' || o.kind === 'press') &&
        o.z > 0 &&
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
    if (this.section === 'exit' && hit.kind === 'signal' && !this.interlock.open) {
      impact(6)
      this.cue('ricochet')
      return false
    }
    hit.flash = 5
    hit.hp = Math.max(0, hit.hp - s.damage)
    impact(hit.hp ? 8 : 34)
    this.cue(hit.hp ? 'hit' : 'break')
    if (!hit.hp) {
      if (this.section === 'exit' && hit.kind === 'gun') this.interlock.destroy(hit.x, this.age)
      if (hit.kind === 'lamp') this.dark = true
      if (hit.kind === 'signal') this.open(hit)
    }
    return false
  }

  step(run: Run, input: Input) {
    if (run.result) return
    const p = run.player
    run.tick++
    this.travel += this.shift ? 6 : this.passage ? 3 : 2
    const gift = this.convoy.pickup
    if (gift && ++gift.age > 20) this.convoy.pickup = undefined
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
    if (this.shift) {
      if (this.section === 'exit' && this.shift < 61 && this.shift % 8 === 1) {
        const x = 175 * Math.sin(this.shift * 1.3)
        this.bursts.push({ x, z: range, h: 50 + this.shift * 2, age: 0, size: 49 })
        if (this.shift % 24 === 1) this.cue('break')
      }
      // Remaining rounds fly on toward the horizon during the approach.
      this.shots = this.shots.filter((s) => this.resolve(s))
      this.advance(run)
    } else {
      this.schedule()
      const alive = this.units.filter((u) => u.hp).length
      this.shots = this.shots.filter((s) => this.resolve(s))
      run.kills += alive - this.units.filter((u) => u.hp).length
      if (this.passage) this.convoy.finish(run, this.x, this.height, this.incoming)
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
        return o.z > 0 || (o.kind === 'press' && o.z > -133)
      })
      if (
        this.passage &&
        this.age === distance[this.passage] &&
        !this.convoy.actors.length &&
        !this.incoming.length &&
        !p.respawn
      )
        this.cross()
    }
    // The cabinet reads longitudinal progress from the same field as stage one.
    p.x = 68 + this.progress * 1000
  }
}
