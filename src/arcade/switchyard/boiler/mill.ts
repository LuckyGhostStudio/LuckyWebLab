import type { Input, Run, Cue, Supply } from '../world.ts'
import { fly, lateral, range, type Burst, type Shot } from '../station/depth.ts'
import { volleyFor } from '../bridge/arsenal.ts'

export const bays = ['feed', 'split', 'run', 'kiln', 'heart'] as const
export const hopperZ = 104,
  ventZ = 212,
  rodH = 64,
  crossing = 76,
  rushTime = 510
export const period = 198,
  warning = 56,
  spray = 22
const furnaceCycle = 202
type Unit = { x: number; hp: number; max: number; flash: number }
type Nozzle = Unit & { offset: number; aim: number; stopped: boolean }
type Incoming = { kind: 'bar' | 'bolt'; x: number; z: number; vx: number; speed: number }
type Gift = { x: number; z: number; code: Supply }
const unit = (x: number, hp: number): Unit => ({ x, hp, max: hp, flash: 0 })
const rodLayouts = [[0], [-102, 102], [], [-102, 0], [0, -92, 92]]
const nozzleLayouts = [[102], [0], [], [108, -110], [-136, 136]]

export class Mill {
  index = 0
  age = 0
  shift = 0
  travel = 0
  x = 0
  height = 0
  jump = 0
  rods: Unit[] = []
  vents: Nozzle[] = []
  shots: Shot[] = []
  bursts: Burst[] = []
  incoming: Incoming[] = []
  gifts: Gift[] = []
  pickup?: { code: Supply; age: number }
  seal = 0
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void, practice = false) {
    this.cue = cue
    this.enter(practice ? 4 : 0)
  }
  get bay() {
    return bays[this.index]
  }
  get boss() {
    return this.bay === 'heart'
  }
  get rush() {
    return this.bay === 'run'
  }
  get progress() {
    const sum = this.rods.reduce((v, r) => v + r.max, 0)
    const done = this.rush
      ? Math.min(1, this.age / rushTime)
      : 1 - this.rods.reduce((v, r) => v + r.hp, 0) / sum
    return (this.index + 0.85 * done + (0.15 * this.shift) / crossing) / bays.length
  }
  get hopper() {
    return this.cartAt(this.age)
  }
  private cartAt(age: number) {
    if (this.rush || this.shift) return undefined
    // First pass meets the first jet. Later passes drift out of sync.
    return 146 * Math.sin((age - 74 + this.index * 23) / 55)
  }
  covered(x: number, ahead = 0) {
    const cart = this.cartAt(this.age + ahead)
    return cart !== undefined && Math.abs(x - cart) <= 46
  }
  pressure(v: Nozzle) {
    return !v.hp || this.shift || this.age < v.offset ? -1 : (this.age + period - v.offset) % period
  }
  beam(v: Nozzle, z: number) {
    return v.aim + ((v.x - v.aim) * z) / ventZ
  }
  get active() {
    return this.rods.find((r) => r.hp)
  }
  get cycle() {
    return this.age % furnaceCycle
  }
  private get relief() {
    return this.vents.filter((v) => !v.hp).length * 22
  }
  get wait() {
    return Math.max(this.seal, (54 - this.relief - this.cycle + furnaceCycle) % furnaceCycle)
  }
  get open() {
    return !this.boss || (!this.seal && this.cycle >= 54 - this.relief && this.cycle < 158 + this.relief)
  }
  private enter(index: number) {
    this.index = index
    this.shift = this.age = this.seal = 0
    this.rods = rodLayouts[index].map((x) => unit(x, [16, 13, 0, 16, 11][index]))
    this.vents = nozzleLayouts[index].map((x, i) => ({
      ...unit(x, this.boss ? 7 : 5),
      offset: 36 + 99 * i,
      aim: 0,
      stopped: false,
    }))
    this.shots = []
    this.incoming = []
    this.gifts = []
  }
  private burst(x: number, z: number, h: number, size: number) {
    this.bursts.push({ x, z, h, size, age: 0 })
  }
  private advance() {
    this.shift = 1
    this.incoming = []
    this.gifts = []
    this.cue(this.boss ? 'clear' : 'pickup')
  }
  private fire(p: Run['player']) {
    this.cue(({ P: 'shoot', S: 'fan', M: 'machine', L: 'laser', F: 'fireball' } as const)[p.weapon])
    const start = this.height + (p.crouch ? 15 : 34)
    for (const b of volleyFor(p, { x: 0, y: 0 }))
      this.shots.push({
        x: this.x,
        z: 0,
        h: start,
        start,
        origin: this.x,
        aimH: rodH,
        aimZ: range,
        gun: p.weapon,
        vx: b.vy * 2.25,
        speed: b.vx * 2.25,
        damage: b.damage!,
      })
  }
  private hit(r: Run, u: Unit, s: Shot, isRod: boolean) {
    u.hp = Math.max(0, u.hp - s.damage)
    u.flash = 5
    this.burst(u.x, isRod ? range : ventZ, isRod ? rodH : 44, u.hp ? 9 : 38)
    this.cue(u.hp ? 'hit' : 'break')
    if (u.hp) return
    r.kills++
    if (!isRod) return
    if (!this.active) this.advance()
    else if (this.boss) this.seal = 30
  }
  private resolve(r: Run, s: Shot) {
    const old = s.z
    fly(s)
    if (this.shift) return s.z < range
    if (old < hopperZ && s.z >= hopperZ && this.covered(s.x) && s.h < 52) {
      this.burst(s.x, hopperZ, s.h, 6)
      if (this.age % 3 === 0) this.cue('ricochet')
      return false
    }
    if (old < ventZ && s.z >= ventZ && s.h < 68) {
      const vent = this.vents.find((v) => v.hp && Math.abs(s.x - v.x) < 24)
      if (vent) {
        this.hit(r, vent, s, false)
        return false
      }
    }
    if (s.z < range) return true
    const rod = this.rods.find((u) => u.hp && Math.abs(s.x - u.x) < 30)
    if (rod) {
      if (this.boss && (this.active !== rod || !this.open)) {
        this.burst(s.x, range, rodH, 6)
        this.cue('ricochet')
      } else this.hit(r, rod, s, true)
    }
    return false
  }
  private hurt(r: Run) {
    const p = r.player
    if (p.respawn || p.invincible || this.shift) return
    p.lives--
    p.rapid = false
    p.weapon = 'P'
    p.respawn = 45
    this.height = this.jump = 0
    this.shots = []
    this.pickup = undefined
    this.burst(this.x, 0, 26, 31)
    this.cue('hurt')
  }
  private steam(r: Run, v: Nozzle) {
    const t = this.pressure(v)
    if (t < 0 || t >= warning + spray) return
    if (t === 0) {
      v.aim = this.x
      v.stopped = false
      this.cue('charge')
    }
    if (t < warning) return
    if (t === warning) this.cue('splash')
    // A bucket intercepting the stream vents the remainder of this pulse upwards.
    if (!v.stopped && this.covered(this.beam(v, hopperZ))) {
      v.stopped = true
      this.burst(this.beam(v, hopperZ), hopperZ, 40, 18)
      this.cue('snap')
    }
    if (!v.stopped && Math.abs(v.aim - this.x) < 24 && this.height < 27) this.hurt(r)
  }
  private hazards(r: Run) {
    const a = this.age
    if (this.rush) {
      if ([28, 213, 389].includes(a)) {
        this.incoming.push({ kind: 'bar', x: 0, z: range, vx: 0, speed: 4 })
        this.cue('snap')
      }
      if (a === 8) this.gifts.push({ x: -100, z: range, code: 'M' })
      if (a === 165) this.gifts.push({ x: 100, z: range, code: 'R' })
      if (a === 325) this.gifts.push({ x: 0, z: range, code: 'S' })
      this.gifts = this.gifts.filter((g) => {
        g.z -= 3
        if (g.z > 0) return true
        if (!r.player.respawn && Math.abs(this.x - g.x) < 36) {
          if (g.code === 'R') r.player.rapid = true
          else r.player.weapon = g.code
          this.pickup = { code: g.code, age: 0 }
          this.cue(g.code === 'R' ? 'rapid' : 'pickup')
        }
        return false
      })
    }
    if (
      (this.rush && [98, 282].includes(a)) ||
      (this.bay === 'split' && a % 220 === 94) ||
      (this.boss && this.cycle === 88)
    ) {
      const x = this.x > 0 ? -120 : 120
      this.incoming.push({ kind: 'bolt', x, z: range, vx: (this.x - x) / 80, speed: range / 80 })
      this.cue('bolt')
    }
    this.incoming = this.incoming.filter((o) => {
      const old = o.z
      o.z -= o.speed
      o.x += o.vx
      const bolt = o.kind === 'bolt'
      if (bolt && old > hopperZ && o.z <= hopperZ && this.covered(o.x)) {
        this.burst(o.x, hopperZ, 34, 16)
        return false
      }
      if (o.z > 0) return true
      if (bolt ? Math.abs(o.x - this.x) < 18 && !r.player.crouch && this.height < 36 : this.height < 19)
        this.hurt(r)
      return false
    })
    for (const v of this.vents) this.steam(r, v)
  }
  step(r: Run, input: Input) {
    if (r.result) return
    const p = r.player
    r.tick++
    this.travel += this.shift ? 7 : this.rush ? 4 : 1.5
    this.bursts = this.bursts.filter((b) => ++b.age < 18)
    if (this.pickup && ++this.pickup.age > 20) this.pickup = undefined
    if (p.invincible) p.invincible--
    if (p.cooldown) p.cooldown--
    if (p.flash) p.flash--
    if (p.respawn) {
      if (!--p.respawn) {
        if (!p.lives) {
          r.result = 'lost'
          return
        }
        p.invincible = 115
        this.x = 0
      }
    } else {
      lateral(this, p, input, this.cue)
      if (!this.shift && input.fire && !p.cooldown) this.fire(p)
    }
    if (this.shift) {
      if (this.boss && this.shift % 7 === 1) {
        this.burst(125 * Math.sin(this.shift), range, 40 + this.shift, 61)
        if (this.shift % 21 === 1) this.cue('break')
      }
      this.shots = this.shots.filter((s) => this.resolve(r, s))
      if (++this.shift >= crossing) {
        if (this.boss) r.result = 'won'
        else this.enter(this.index + 1)
      }
      return
    }
    const wasOpen = this.open
    this.age++
    if (this.seal) this.seal--
    for (const u of [...this.rods, ...this.vents]) if (u.flash) u.flash--
    this.shots = this.shots.filter((s) => this.resolve(r, s))
    if (this.shift) return
    if (this.boss && this.open && !wasOpen) this.cue('snap')
    this.hazards(r)
    if (this.rush && this.age >= rushTime && !p.respawn) this.advance()
  }
}
