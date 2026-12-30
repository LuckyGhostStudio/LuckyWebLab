import { bot, deck, clamp, type Bot, type Bullet, type Cue, type Input, type Supply } from '../world.ts'
import type { Channel } from '../bridge/channel.ts'
import { warningTicks } from '../bridge/defense.ts'

export const valveX = 5030
const upperStop = 67,
  lowerStop = 137,
  floatHeight = 54
export const relief = { x: valveX - 42, y: 67, radius: 12 }
export const lockAt = 24,
  releaseAt = 96,
  jetHeight = 42,
  waveHeight = 24
export const seals = [23, 11]
export const tidePeriod = 426
export const waterline = (tick: number) => 192 + 22 * Math.cos((tick * 2 * Math.PI) / tidePeriod)
function hubHeight(shieldTop: number) {
  // The float lifts the core out of cover, into the horizontal jump-shot lane.
  const lift = clamp((lowerStop - shieldTop) / 9, 0, 1)
  return lowerStop - (lowerStop - upperStop) * lift
}
export const vents = [
  [582, 150, 48],
  [1030, 188, 77],
  [1410, 119, 45],
  [1740, 150, 94],
  [2050, 188, 22],
  [2460, 150, 84],
  [2540, 150, 124],
  [3010, 188, 55],
  [3440, 110, 42],
  [3780, 150, 18],
  [3870, 150, 96],
  [4120, 188, 32],
  [4610, 150, 82],
]
// A flooded vent always starts its warning cycle from cold as the tide recedes.
export function heat(y: number, offset: number, tick: number) {
  const phase = (tick + offset) % 154
  if (y === 188 && (waterline(tick) <= y || (phase < 94 && waterline(tick - phase) <= y))) return 'cold'
  return phase < 36 ? 'spark' : phase < 94 ? 'fire' : 'cold'
}
export const nets = [845, 1890, 2770, 3650, 4440]
const floats = [375, 931, 1525, 2142, 2682, 3110, 3565, 4000, 4345, 4678]
function cache(x: number, y: number, code: Supply) {
  return { x, y, code, taken: false }
}
function gun(x: number, y: number, kind: Bot['kind'] = 'rover', delay = 0) {
  const e = bot(x, y, kind)
  e.max = e.hp = kind === 'flyer' ? 3 : kind === 'turret' ? 5 : 6
  e.timer = (kind === 'flyer' ? 52 : 43) + delay
  return e
}

export class Street {
  line = waterline(0)
  readonly valve = bot(valveX, lowerStop, 'lock')
  readonly pontoons = floats.map((x) => deck(x, this.line - 9, 66))
  readonly decks = [
    deck(-10, 150, 316),
    deck(170, 106, 98),
    deck(433, 150, 232),
    deck(720, 122, 155),
    deck(818, 84, 90),
    deck(1040, 150, 220),
    deck(1320, 119, 138),
    deck(1580, 150, 251),
    deck(1880, 105, 165),
    deck(2200, 150, 140),
    deck(2380, 150, 230),
    deck(2480, 96, 96),
    deck(2785, 116, 156),
    deck(3160, 150, 132),
    deck(3350, 110, 160),
    deck(3650, 150, 296),
    deck(3790, 99, 116),
    deck(4100, 130, 168),
    deck(4420, 150, 254),
    deck(4500, 98, 96),
    deck(4750, 150, 305),
    ...this.pontoons,
  ]
  readonly divingCache = cache(2340, 0, 'R')
  readonly boxes = [
    this.divingCache,
    cache(219, 91, 'M'),
    cache(869, 69, 'S'),
    cache(1170, 135, 'R'),
    cache(1944, 90, 'L'),
    cache(2520, 81, 'F'),
    cache(3390, 95, 'S'),
    cache(3856, 84, 'R'),
    cache(4556, 83, 'M'),
  ]
  readonly bots = [
    gun(286, 139),
    gun(640, 139, 'rover', 32),
    gun(702, 68, 'flyer', 20),
    gun(768, 111, 'rover', 27),
    gun(690, 0, 'turret'),
    gun(1120, 139),
    gun(1230, 139),
    gun(1294, 70, 'flyer'),
    gun(1450, 108),
    gun(1610, 0, 'turret'),
    gun(1662, 139),
    gun(1745, 67, 'flyer'),
    gun(2018, 94, 'rover', 35),
    gun(2220, 0, 'turret', 38),
    gun(2310, 139),
    gun(2432, 139),
    gun(2560, 85, 'rover', 18),
    gun(2680, 60, 'flyer', 20),
    gun(2888, 105, 'rover', 30),
    gun(2960, 0, 'turret'),
    gun(3090, 79, 'flyer'),
    gun(3260, 139),
    gun(3460, 99, 'rover', 18),
    gun(3540, 0, 'turret'),
    gun(3710, 139),
    gun(3840, 88),
    gun(4010, 72, 'flyer'),
    gun(4210, 119, 'rover', 22),
    gun(4310, 0, 'turret'),
    gun(4528, 139),
    gun(4580, 87),
    gun(4730, 68, 'flyer'),
    this.valve,
  ]
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void) {
    this.cue = cue
    this.valve.hp = this.valve.max = 34
    this.valve.timer = 64
    this.advance(0)
  }

  practice = false
  startPractice(run: Channel) {
    this.practice = true
    this.bots.splice(0, this.bots.length - 1)
    const support = this.decks.findIndex((d) => d.x === 4750)
    Object.assign(run.player, { x: valveX - 200, y: this.decks[support].y, support })
    run.camera = valveX + 67 - 480
  }

  stage = 0
  pressure?: { kind: 'jet' | 'wave'; age: number; x: number }
  vented = 0
  get exposed() {
    return !!this.pressure && this.pressure.age >= lockAt && this.covered
  }
  get covered() {
    return !!this.pressure && this.pressure.age < releaseAt
  }
  // A crossing hit keeps all its damage. The two diversions replace regular volleys.
  damaged(run: Channel) {
    if (!this.valve.hp) {
      this.pressure = undefined
      return
    }
    if (this.stage >= seals.length || this.valve.hp > seals[this.stage]) return
    const kind = this.stage++ === 0 ? 'jet' : 'wave'
    this.pressure = { kind, age: -run.rules.warningLead, x: kind === 'jet' ? this.drain(run) : valveX - 48 }
    this.valve.timer = 62
    this.cue('charge')
  }
  private drain(run: Channel) {
    return clamp(run.player.x, 4768, valveX - 64)
  }
  updatePressure(run: Channel) {
    if (this.vented) this.vented--
    const a = this.pressure
    if (!a) return
    a.age++
    if (a.kind === 'jet' && a.age <= lockAt) a.x = this.drain(run)
    if (a.age === lockAt) this.cue('snap')
    if (a.age === releaseAt) {
      run.shake = 3
      this.cue('splash')
    }
    if (a.age < releaseAt) return
    if (a.kind === 'wave') a.x -= 2.65
    if (a.kind === 'jet' ? a.age >= releaseAt + 16 : a.x < 4750) this.pressure = undefined
  }
  private pressureHit(r: Channel) {
    const a = this.pressure
    if (!a || a.age < releaseAt) return false
    const p = r.player
    const jet = a.kind === 'jet'
    return (
      Math.abs(p.x - a.x) < (jet ? 17 : 14) * r.rules.target &&
      p.y > 150 - (jet ? jetHeight : waveHeight) &&
      p.y - (p.crouch ? 10 : 22) < 150
    )
  }
  private shutter(b: Bullet) {
    if (!this.covered || b.hostile) return false
    if (this.exposed && Math.hypot(b.x - relief.x, b.y - relief.y) <= relief.radius) {
      this.pressure = undefined
      this.vented = 26
      this.valve.timer = 90
      this.cue('rise')
      return true
    }
    return Math.hypot(b.x - valveX, b.y - this.valve.y) <= 20
  }

  get shieldTop() {
    return this.line - floatHeight
  }
  get raised() {
    return this.valve.y === upperStop
  }
  get moving() {
    return !this.raised && this.valve.y !== this.valve.base
  }
  advance(tick: number) {
    this.line = waterline(tick)
    this.divingCache.y = this.line + 19
    this.valve.y = hubHeight(this.shieldTop)
    for (const d of this.pontoons) d.y = this.line - 9
    for (const e of this.bots) if (e.kind === 'turret') e.y = this.line - 6
  }

  travel(r: Channel, input: Input, walk: (input: Input) => void) {
    const p = r.player
    if (r.splashTime) r.splashTime--
    const surface = this.line + 7
    const swimming = r.mode === 'swim'
    // Reuse the same jump arc, coyote time and one-way landings as the roofs.
    if (swimming && input.jump) {
      p.y = surface
      p.grace = 5
      r.mode = 'land'
      r.submerged = false
      this.cue('rise')
    }
    if (r.mode === 'land') {
      walk(input)
      p.x = clamp(p.x, this.practice ? 4750 : 10, valveX - 64)
      if (p.y < surface || p.vy < 0) return
      this.cue('splash')
      r.splashX = p.x
      r.splashTime = 22
      p.y = surface
      r.mode = 'swim'
    }
    const { x, y } = input
    p.buffer = p.grace = p.vy = p.spin = 0
    p.support = -1
    p.crouch = false
    p.axis = x
    if (x) p.dir = x
    if (swimming) p.x = clamp(p.x + x * 1.56, this.practice ? 4750 : 10, valveX - 64)
    p.angle = y < 0 ? Math.atan2(-1, x) : p.dir === 1 ? 0 : Math.PI
    if (r.submerged !== y > 0) this.cue(y > 0 ? 'dive' : 'rise')
    r.submerged = y > 0
    p.y = clamp(p.y + (r.submerged ? 3 : -3), surface, surface + 24)
  }

  hazard(r: Channel) {
    const p = r.player
    if (this.pressureHit(r)) return true
    if (nets.some((x) => Math.abs(x - p.x) < 10 && p.y > this.line - 6)) return true
    for (const [x, y, offset] of vents) {
      if (x < r.camera - 12 || x > r.camera + 492 || heat(y, offset, r.tick) !== 'fire') continue
      if (Math.abs(p.x - x) < 10 * r.rules.target && p.y > y - 52 && p.y - (p.crouch ? 10 : 22) < y) return true
    }
    return false
  }

  blocks(b: Bullet) {
    if (this.shutter(b)) return true
    if (b.hostile && b.y > this.line + 1) return true
    return b.x >= valveX - 46 && b.x <= valveX - 24 && b.y >= this.shieldTop
  }

  // Swimmers can dive beneath the floating guns. The shore battery fires a widening fan.
  cannon(r: Channel, e: Bot) {
    if (e.flash) e.flash--
    const p = r.player,
      dx = e.x - p.x
    const final = e === this.valve
    if (final && (this.pressure || this.vented)) return
    // Don't begin a warning that would be cut short by a change of height.
    const shifting =
      final &&
      (this.moving ||
        (e.timer === warningTicks + 1 &&
          hubHeight(waterline(r.tick + warningTicks) - floatHeight) !== e.y))
    if (dx < 30 || dx > 303 || p.respawn || shifting) {
      e.timer = Math.max(e.timer, warningTicks + 1)
      return
    }
    if (--e.timer > 0) return
    const shots =
      !final || this.raised
        ? [0]
        : e.hp > 17
          ? [-0.35, 0, 0.35]
          : [-0.51, -0.22, 0, 0.29, 0.58]
    for (const slope of shots) {
      r.bullets.push({ x: e.x - 12, y: e.y, vx: -2.7, vy: 2.7 * slope, hostile: true })
    }
    e.timer = final ? (e.hp > 17 ? 93 : 68) : 85
    this.cue('bolt')
  }
}
