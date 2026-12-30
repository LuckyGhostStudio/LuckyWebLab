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
export const gapHalf = 44
const castings = [
  { at: 28, x: -102 },
  { at: 213, x: 0 },
  { at: 389, x: 102 },
]
// A launcher loses power with its own side of the machine. Keep that
// association even after the projectile has crossed the centre line.
type Launcher = { x: number; mount: Unit; vent?: Nozzle }
export function powered(gun: Launcher) {
  return gun.mount.hp > 0 && (!gun.vent || gun.vent.hp > 0)
}
type Incoming = { x: number; z: number; vx: number; speed: number } & (
  | { kind: 'bolt'; source: Launcher }
  | { kind: 'bar'; lock: Unit }
)
type Gift = { x: number; z: number; code: Supply }
const unit = (x: number, hp: number): Unit => ({ x, hp, max: hp, flash: 0 })
const rodLayouts = [[0], [-102, 102], [], [-102, 0], [0, -92, 92]]
const nozzleLayouts = [[102], [0], [], [108, -110], [-136, 136]]

// The next machine is visible on approach, but its timers only run after arrival.
export class Bay {
  index: number
  age = 0
  shift = 0
  seal = 0
  rods: Unit[]
  vents: Nozzle[]
  bars: { at: number; lock: Unit }[]
  launchers: Launcher[] = []
  constructor(index: number) {
    this.index = index
    this.bars = this.rush ? castings.map(({ at, x }) => ({ at, lock: unit(x, 3) })) : []
    this.rods = rodLayouts[index].map((x) => unit(x, [16, 13, 0, 16, 11][index]))
    this.vents = nozzleLayouts[index].map((x, i) => ({
      ...unit(x, this.boss ? 7 : 5),
      offset: 36 + 99 * i,
      aim: 0,
      stopped: false,
    }))
    if (this.bay === 'split' || this.rush || this.boss) {
      const mounts = this.rush ? this.bars.map((b) => b.lock) : this.rods
      for (const mount of mounts) {
        if (!mount.x) continue
        const side = Math.sign(mount.x)
        const vent = this.boss ? this.vents.find((v) => Math.sign(v.x) === side) : undefined
        this.launchers.push({ x: 120 * side, mount, vent })
      }
    }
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
  get loaded() {
    return this.bars.find((c) => this.age >= c.at - 85 && this.age <= c.at)
  }
  // After the last bar passes, missed locks return to the press in their
  // original lanes, with the same remaining health. No further bars spawn.
  get waitingForLocks() {
    return this.rush && this.age >= rushTime && this.bars.some((b) => b.lock.hp)
  }
  get hopper() {
    return this.cartAt(this.age)
  }
  private cartAt(age: number) {
    if (this.rush) return undefined
    // First pass meets the first jet. Later passes drift out of sync.
    return 146 * Math.sin((age - 74 + this.index * 23) / 55)
  }
  covered(x: number, ahead = 0) {
    const cart = this.cartAt(this.age + ahead)
    return cart !== undefined && Math.abs(x - cart) <= 46
  }
  warningLead = 0
  get steamStart() {
    return warning + this.warningLead
  }
  pressure(v: Nozzle) {
    const elapsed = this.age - v.offset + this.warningLead
    return !v.hp || this.shift || elapsed < 0 ? -1 : elapsed % period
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
}

export class Mill {
  room: Bay
  next?: Bay
  travel = 0
  x = 0
  height = 0
  jump = 0
  shots: Shot[] = []
  bursts: Burst[] = []
  incoming: Incoming[] = []
  gifts: Gift[] = []
  pickup?: { code: Supply; age: number }
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void, practice = false) {
    this.cue = cue
    this.room = new Bay(practice ? 4 : 0)
  }
  get progress() {
    const targets = this.room.rush ? this.room.bars.map((b) => b.lock) : this.room.rods
    const damage = 1 - targets.reduce((sum, u) => sum + u.hp, 0) / targets.reduce((sum, u) => sum + u.max, 0)
    const done = this.room.rush ? (2 * Math.min(1, this.room.age / rushTime) + damage) / 3 : damage
    return (this.room.index + 0.85 * done + (0.15 * this.room.shift) / crossing) / bays.length
  }
  private burst(x: number, z: number, h: number, size: number) {
    this.bursts.push({ x, z, h, size, age: 0 })
  }
  private advance() {
    if (!this.room.boss) this.next = new Bay(this.room.index + 1)
    this.room.shift = 1
    this.incoming = []
    this.gifts = []
    this.cue(this.room.boss ? 'clear' : 'pickup')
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
    if (!this.room.active) this.advance()
    else if (this.room.boss) this.room.seal = 30
  }
  private strikeLock(r: Run, lock: Unit, x: number, z: number, damage: number) {
    if (!lock.hp || Math.abs(x - lock.x) > 24) return false
    lock.hp = Math.max(0, lock.hp - damage)
    lock.flash = 6
    this.burst(lock.x, z, z === range ? rodH : 44, lock.hp ? 9 : 28)
    this.cue(lock.hp ? 'hit' : 'break')
    if (!lock.hp) r.kills++
    return true
  }
  private resolve(r: Run, s: Shot) {
    const old = s.z
    fly(s)
    if (this.room.shift) return s.z < range
    if (this.room.rush) {
      // Sweep the projectile against the travelling bar. A lock can also
      // be broken at the press before it reaches the belt.
      for (const o of this.incoming) {
        if (o.kind !== 'bar' || old >= o.z || s.z < o.z - o.speed) continue
        const fraction = (o.z - old) / (s.speed + o.speed)
        const x = s.x - s.vx * (1 - fraction)
        if (s.h <= 70 && this.strikeLock(r, o.lock, x, o.z - o.speed * fraction, s.damage)) return false
      }
      if (s.z < range) return true
      const target = this.room.waitingForLocks
        ? this.room.bars.find((b) => Math.abs(b.lock.x - s.x) <= 24)
        : this.room.loaded
      if (target) this.strikeLock(r, target.lock, s.x, range, s.damage)
      return false
    }
    if (old < hopperZ && s.z >= hopperZ && this.room.covered(s.x) && s.h < 52) {
      this.burst(s.x, hopperZ, s.h, 6)
      if (this.room.age % 3 === 0) this.cue('ricochet')
      return false
    }
    if (old < ventZ && s.z >= ventZ && s.h < 68) {
      const vent = this.room.vents.find((v) => v.hp && Math.abs(s.x - v.x) < 24)
      if (vent) {
        this.hit(r, vent, s, false)
        return false
      }
    }
    if (s.z < range) return true
    const rod = this.room.rods.find((u) => u.hp && Math.abs(s.x - u.x) < 30)
    if (rod) {
      if (this.room.boss && (this.room.active !== rod || !this.room.open)) {
        this.burst(s.x, range, rodH, 6)
        this.cue('ricochet')
      } else this.hit(r, rod, s, true)
    }
    return false
  }
  private hurt(r: Run) {
    const p = r.player
    if (p.respawn || p.invincible || this.room.shift) return
    r.loseLife(45)
    this.height = this.jump = 0
    this.shots = []
    this.pickup = undefined
    this.burst(this.x, 0, 26, 31)
    this.cue('hurt')
  }
  private steam(r: Run, v: Nozzle) {
    const t = this.room.pressure(v)
    const start = this.room.steamStart
    if (t < 0 || t >= start + spray) return
    // Pre-warn earlier, then lock the steam lane on the original beat.
    if (t <= this.room.warningLead) v.aim = this.x
    if (t === 0) {
      v.stopped = false
      this.cue('charge')
    }
    if (t < start) return
    if (t === start) this.cue('splash')
    // A bucket intercepting the stream vents the remainder of this pulse upwards.
    if (!v.stopped && this.room.covered(this.room.beam(v, hopperZ))) {
      v.stopped = true
      this.burst(this.room.beam(v, hopperZ), hopperZ, 40, 18)
      this.cue('snap')
    }
    if (!v.stopped && t >= start + r.rules.steamGrace &&
        Math.abs(v.aim - this.x) < 24 * r.rules.target && this.height < 27) this.hurt(r)
  }
  private hazards(r: Run) {
    const a = this.room.age
    if (this.room.rush) {
      const casting = this.room.loaded
      if (casting?.at === a) {
        this.incoming.push({ kind: 'bar', lock: casting.lock, x: 0, z: range, vx: 0, speed: 4 })
        this.cue('snap')
      }
      if (a === 8) this.gifts.push({ x: -100, z: range, code: 'M' })
      if (a === 165) this.gifts.push({ x: 100, z: range, code: 'R' })
      if (a === 325) this.gifts.push({ x: 0, z: range, code: 'S' })
      this.gifts = this.gifts.filter((g) => {
        g.z -= 3
        if (g.z > 0) return true
        if (!r.player.respawn && Math.abs(this.x - g.x) < 36 * r.rules.pickup) {
          if (g.code === 'R') r.player.rapid = true
          else r.player.weapon = g.code
          this.pickup = { code: g.code, age: 0 }
          this.cue(g.code === 'R' ? 'rapid' : 'pickup')
        }
        return false
      })
    }
    if (
      (this.room.rush && [98, 282].includes(a)) ||
      (this.room.bay === 'split' && a % 220 === 94) ||
      (this.room.boss && this.room.cycle === 88)
    ) {
      const side = this.x > 0 ? -1 : 1
      const source = this.room.launchers.find((gun) => Math.sign(gun.x) === side)
      if (source && powered(source)) {
        const x = source.x
        this.incoming.push({ kind: 'bolt', source, x, z: range, vx: (this.x - x) / 80, speed: range / 80 })
        this.cue('bolt')
      }
    }
    this.incoming = this.incoming.filter((o) => {
      if (o.kind === 'bolt' && !powered(o.source)) {
        this.burst(o.x, o.z, 34, 10)
        return false
      }
      const old = o.z
      const bolt = o.kind === 'bolt'
      const speed = bolt ? r.rules.enemySpeed : 1
      o.z -= o.speed * speed
      o.x += o.vx * speed
      if (bolt && old > hopperZ && o.z <= hopperZ && this.room.covered(o.x)) {
        this.burst(o.x, hopperZ, 34, 16)
        return false
      }
      if (o.z > 0) return true
      if (o.kind === 'bar' && !o.lock.hp && Math.abs(o.lock.x - this.x) < gapHalf) return false
      if (bolt ? Math.abs(o.x - this.x) < 18 * r.rules.target && !r.player.crouch && this.height < 36 : this.height < 19)
        this.hurt(r)
      return false
    })
    for (const v of this.room.vents) this.steam(r, v)
  }
  step(r: Run, input: Input) {
    if (r.result) return
    const p = r.player
    r.tick++
    const pace = this.room.rush ? 4 : 1.5
    const t = this.room.shift / crossing
    const arrival = this.next?.rush ? 4 : 1.5
    this.travel += pace + (arrival - pace) * t + 5 * Math.sin(t * Math.PI)
    this.bursts = this.bursts.filter((b) => ++b.age < 18)
    if (this.pickup && ++this.pickup.age > 20) this.pickup = undefined
    if (p.invincible) p.invincible--
    if (p.cooldown) p.cooldown--
    if (p.flash) p.flash--
    if (p.respawn) {
      p.buffer = 0
      if (!--p.respawn) {
        if (!p.lives) {
          r.result = 'lost'
          return
        }
        p.invincible = r.rules.protection || 115
        this.x = 0
      }
    } else {
      lateral(this, p, input, this.cue)
      if (!(this.room.boss && this.room.shift) && input.fire && !p.cooldown) this.fire(p)
    }
    if (this.room.shift) {
      if (this.room.boss && this.room.shift % 7 === 1) {
        this.burst(125 * Math.sin(this.room.shift), range, 40 + this.room.shift, 61)
        if (this.room.shift % 21 === 1) this.cue('break')
      }
      this.shots = this.shots.filter((s) => this.resolve(r, s))
      if (++this.room.shift >= crossing) {
        if (this.room.boss) r.result = 'won'
        else if (this.next) {
          this.room = this.next
          this.next = undefined
        }
      }
      return
    }
    const wasOpen = this.room.open
    this.room.warningLead = this.room.boss ? r.rules.warningLead : 0
    this.room.age++
    if (this.room.seal) this.room.seal--
    for (const bar of this.room.bars) if (bar.lock.flash) bar.lock.flash--
    for (const u of [...this.room.rods, ...this.room.vents]) if (u.flash) u.flash--
    this.shots = this.shots.filter((s) => this.resolve(r, s))
    if (this.room.shift) return
    if (this.room.boss && this.room.open && !wasOpen) this.cue('snap')
    this.hazards(r)
    if (this.room.rush && this.room.age >= rushTime) {
      if (this.room.waitingForLocks) {
        if (this.room.age === rushTime) this.cue('snap')
      } else if (!p.respawn) this.advance()
    }
  }
}
