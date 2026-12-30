import { bot, clamp, deck, type Bot, type Cue, type Supply, type Vector } from '../world.ts'
import type { Channel } from '../bridge/channel.ts'

export const floor = 207,
  room = 3660,
  hub = room + 376,
  axis = 132,
  radius = 62
export const period = 240,
  turn = 300,
  pinHP = 12,
  clutch = { x: hub - 76, y: axis - 36 }
const circle = Math.PI * 2
const ledges = [
  [214, 156, 120],
  [409, 125, 111],
  [630, 151, 134],
  [938, 153, 116],
  [1114, 115, 158],
  [1376, 151, 119],
  [1640, 150, 111],
  [1824, 110, 122],
  [2044, 151, 136],
  [2360, 149, 130],
  [2545, 108, 170],
  [2784, 151, 92],
  [3070, 146, 138],
  [3267, 109, 118],
  [3476, 156, 118],
]
function cache(x: number, y: number, code: Supply) {
  return { x, y: y - 14, code, taken: false }
}
function sentry(x: number, y = floor, air = false) {
  const e = bot(x, y - 12, air ? 'flyer' : 'rover')
  e.timer = air ? 56 : 47
  e.hp = e.max = air ? 3 : 5
  return e
}
function relay(x: number) {
  const e = bot(x, floor - 13, 'turret')
  e.hp = e.max = 6
  return e
}
export type Sweep = { x: number; y: number; warning: boolean; high: boolean }
export class Pilot {
  readonly decks = [
    { ...deck(-10, floor, room + 500), solid: true },
    ...ledges.map(([x, y, w]) => deck(x, y, w)),
  ]
  readonly boxes = [
    cache(278, 156, 'M'),
    cache(690, 151, 'S'),
    cache(1185, 115, 'R'),
    cache(1890, 110, 'L'),
    cache(2418, 149, 'S'),
    cache(3326, 109, 'R'),
  ]
  readonly relays = [relay(888), relay(2280), relay(3040)]
  readonly pins = bot(hub, axis + radius, 'turret')
  readonly bots = [
    sentry(350),
    sentry(490, 125),
    sentry(570),
    sentry(778, 105, true),
    sentry(1016, 153),
    sentry(1130),
    sentry(1294, 93, true),
    sentry(1468),
    sentry(1694, 150),
    sentry(1800),
    sentry(1912, 110),
    sentry(2080),
    sentry(2150, 96, true),
    sentry(2400),
    sentry(2665, 108),
    sentry(2740),
    sentry(2950, 118, true),
    sentry(3180, 146),
    sentry(3398),
    sentry(3588),
    ...this.relays,
    this.pins,
  ]
  readonly vents = [442, 773, 1230, 1580, 1915, 2205, 2584, 2940, 3470].map((x, i) => ({
    x,
    age: -1,
    high: i === 3 || i === 7,
  }))
  engaged = false
  practice = false
  age = 0
  cycle = 0
  broken = 0
  stopped = false
  clearing = 0
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void) {
    this.cue = cue
    this.pins.max = this.pins.hp = 3 * pinHP
  }
  get progress() {
    return 1 - this.pins.hp / this.pins.max
  }
  get phase() {
    return this.age % period
  }
  get high() {
    return this.broken === 1 || (this.broken === 2 && this.cycle % 2 === 1)
  }
  warningStart = 28
  get canStop() {
    return (
      this.broken < 3 &&
      this.engaged &&
      !this.clearing &&
      !this.stopped &&
      this.phase >= this.warningStart &&
      this.phase < 88
    )
  }
  get open() {
    return (
      this.broken < 3 &&
      this.engaged &&
      !this.clearing &&
      this.phase < 229 &&
      (this.phase >= 134 || this.stopped)
    )
  }
  get angle() {
    // Index the next bolt at six o'clock as the steering rack returns.
    const t = this.phase
    const wind = this.stopped || this.clearing ? 0 : Math.min(t / 60, 1, Math.max(0, (134 - t) / 46))
    const settle = this.broken > 0 && this.broken < 3 ? (circle / 3) * Math.max(0, 1 - this.age / 22) ** 2 : 0
    return settle + Math.PI / 2 - (this.broken * circle) / 3 + (this.high ? -1 : 1) * wind * 1.25
  }
  pin(i: number) {
    const a = this.angle + (i * circle) / 3
    return { x: hub + radius * Math.cos(a), y: axis + radius * Math.sin(a) }
  }
  get arm(): Sweep | undefined {
    const t = this.phase
    if (this.broken === 3 || !this.engaged || this.stopped || this.clearing || t < this.warningStart || t >= 164) return
    return {
      x: hub - 57 - Math.max(0, t - 88) * 4.14,
      y: floor - (this.high ? 20 : 6),
      warning: t < 88,
      high: this.high,
    }
  }
  stop(b: Vector) {
    if (!this.canStop || Math.hypot(b.x - clutch.x, b.y - clutch.y) > 11) return false
    this.stopped = true
    this.cue('snap')
    return true
  }
  shielded(b: Vector) {
    if (this.open || this.broken === 3 || b.x < hub - radius - 16) return false
    const socket = this.pin(this.broken)
    return Math.hypot(b.x - socket.x, b.y - socket.y) <= 16
  }
  hit(b: Vector) {
    return this.open && Math.hypot(b.x - this.pins.x, b.y - this.pins.y) <= 14
  }
  damaged(r: Channel) {
    const boundary = (2 - this.broken) * pinHP
    if (this.pins.hp > boundary) return
    this.pins.hp = boundary
    this.broken++
    this.age = this.cycle = 0
    this.stopped = false
    if (boundary) {
      r.shake = 4
      r.impacts.add(r.tick, 'wreck', this.pins, 1.3)
      this.cue('break')
    } else {
      // Finish in the cabin, then turn the view towards open water.
      this.clearing = this.practice ? 60 : turn
      r.bots.length = 0
      r.sights.clear()
      this.cue('clear')
    }
  }
  private engage(r: Channel) {
    this.engaged = true
    r.camera = room
    r.bots = [this.pins]
    r.sights.clear()
    r.bullets = []
    this.cue('snap')
  }
  startPractice(r: Channel) {
    this.practice = true
    Object.assign(r.player, { x: room + 150, y: floor, support: 0 })
    this.engage(r)
  }
  restore(r: Channel) {
    const p = r.player
    const x = this.engaged ? room + 140 : Math.max(55, p.x - 44)
    Object.assign(p, {
      x,
      y: floor,
      dir: 1,
      axis: 0,
      angle: 0,
      vy: 0,
      crouch: false,
      spin: 0,
      buffer: 0,
      grace: 5,
      support: 0,
    })
    r.camera = this.engaged ? room : clamp(Math.round(x - 150), 0, room)
    r.bullets = []
    r.sights.clear()
  }
  limit(r: Channel) {
    const p = r.player
    if (this.engaged) p.x = clamp(p.x, room + 32, hub - 102)
    else for (const e of this.relays) if (e.hp) p.x = Math.min(p.x, e.x - 30)
  }
  private launch(r: Channel, x: number) {
    const e = bot(x, floor - 12, 'runner')
    e.hp = e.max = 2
    e.active = true
    r.bots.push(e)
    this.cue('bolt')
  }
  enemy(r: Channel, e: Bot) {
    if (e.flash) e.flash--
    if (e.kind !== 'runner') return false
    e.x -= 2.15
    if (e.x < r.camera - 12) {
      e.hp = 0
      return false
    }
    const p = r.player
    return Math.abs(e.x - p.x) < 13 * r.rules.target && p.y > floor - 23
  }
  scan(r: Channel) {
    this.warningStart = 28 - r.rules.warningLead
    const p = r.player
    if (!this.engaged && p.x >= room + 150) this.engage(r)
    if (this.engaged) {
      r.camera = room
      this.age++
      const t = this.phase
      if (!t) {
        this.cycle++
        this.stopped = false
        r.bots = r.bots.filter((e) => e.hp)
      }
      if (t === 1) this.launch(r, hub - 42)
      if (t === this.warningStart) this.cue('charge')
      if (t === 88 && !this.stopped) this.cue('snap')
      if (t === 134 && !this.stopped) this.cue('rise')
      if (this.broken === 2 && t === 155) this.launch(r, hub - 35)
      const a = this.arm
      return (
        !!a &&
        !a.warning &&
        Math.abs(a.x - p.x) < 15 * r.rules.target &&
        p.y >= a.y - 5 &&
        p.y - (p.crouch ? 10 : 23) <= a.y + 5
      )
    }
    for (const e of this.relays) {
      if (!e.hp || e.x - p.x > 235) continue
      if (!e.active) {
        e.active = true
        e.timer = 25
      }
      if (--e.timer === 0) {
        this.launch(r, e.x - 23)
        e.timer = 130
      }
    }
    for (const v of this.vents) {
      if (v.age < 0 && v.x - p.x > 172) continue
      v.age = (v.age + 1) % 154
      if (Math.abs(v.x - p.x) > 192) continue
      if (v.age === 6) this.cue('charge')
      if (v.age === 52) this.cue('snap')
      if (v.age >= 52 && v.age < 86 && Math.abs(p.x - v.x) < 24 * r.rules.target) {
        if (v.high ? p.y - (p.crouch ? 10 : 23) < floor - 13 : p.y > floor - 36) return true
      }
    }
    return false
  }
  ending(r: Channel) {
    r.tick++
    r.impacts.expire(r.tick)
    r.sparks = []
    r.player.flash = 0
    r.player.y = Math.min(floor, r.player.y + 4)
    r.bullets = []
    r.shake = 0
    if (!--this.clearing) r.result = 'won'
  }
}
