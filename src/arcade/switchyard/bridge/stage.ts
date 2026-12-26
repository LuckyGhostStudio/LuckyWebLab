import { bot, deck, clamp, type Vector, type Run } from '../world.ts'
import { Squad } from './yard.ts'

// Geometry is shared by the simulation and the pixel art. All timers count 60 Hz ticks.
export const room = 7030
export const exit = room + 413
export const spindle = room + 384
export const coreY = 84,
  coreHP = 48
export const mortarHP = 20,
  cableHP = 22
export const mortarX = 280,
  mortarY = 117,
  cableX = 290
export const blastRadius = 35
export const aimTicks = 42,
  flightTicks = 30
export const stopLine = 200
const closeRange = stopLine - 50,
  frontTarget = stopLine - 18
export const launcher = 305
export const tensionTicks = 54,
  windTicks = 72,
  wireTicks = 51,
  rollTicks = 80
export const platformY = 170
export const wireY = platformY - 16
export const rollerY = platformY - 6
export const tracks = [
  { x: 4390, type: 'roll' },
  { x: 5450, type: 'wire' },
  { x: 6380, type: 'roll' },
] as const

export function extension() {
  const crates = [
    deck(3850, platformY - 36, 70),
    deck(4940, platformY - 43, 72),
    deck(6030, platformY - 36, 62),
  ]
  for (const d of crates) d.solid = true
  const lifts = [deck(3670, 107, 117, true), deck(5110, 108, 110, true), deck(6210, 103, 113, true)]
  const bays = [
    deck(3510, 126, 115),
    deck(4220, 107, 110),
    deck(4770, 121, 116),
    deck(5580, 116, 120),
    deck(6440, 112, 110),
    deck(6830, 123, 112),
  ]
  const platforms = [
    ...bays,
    deck(3820, 86, 172),
    deck(4024, 109, 126),
    deck(4380, 116, 122),
    deck(4900, 89, 175),
    deck(5240, 94, 108),
    deck(5400, 107, 118),
    deck(5780, 103, 110),
    deck(5940, 120, 96),
    deck(6070, 88, 86),
    deck(6620, 118, 107),
  ]
  return {
    platforms,
    lifts,
    crates,
    squads: bays.map((d) => new Squad(d)),
    items: [
      { x: 3905, y: 69 },
      { x: 6114, y: 71 },
    ],
    bots: [
      bot(3650, 159),
      bot(3800, 66, 'flyer'),
      bot(4110, 159),
      bot(4175, 65, 'flyer'),
      bot(4620, 157, 'guard'),
      bot(4760, 165, 'saw'),
      bot(4970, 78),
      bot(5220, 159),
      bot(5430, 96),
      bot(5670, 72, 'flyer'),
      bot(5840, 157, 'hatch'),
      bot(6300, 159),
      bot(6310, 72, 'flyer'),
      bot(6570, 165, 'saw'),
      bot(6810, 157, 'guard'),
    ],
    traps: tracks.map((t) => ({ ...t, age: 0 })),
  }
}
export type Extension = ReturnType<typeof extension>
export type Trap = Extension['traps'][number]

export const trapWarning = 68
export const rollingX = (source: number, age: number) => source - 4.35 * age
export const rollerHits = (p: Run['player'], x: number) => Math.abs(p.x - x) < 15 && p.y > rollerY - 9
export const wireHits = (p: Run['player']) => !p.crouch && p.y > wireY - 3

export function updateTrap(t: Trap, p: Run['player']) {
  if (!t.age && (p.x < t.x - 306 || p.x > t.x)) return false
  if (t.age >= trapWarning + rollTicks) return false
  const elapsed = ++t.age - trapWarning
  if (elapsed < 0 || elapsed >= rollTicks) return false
  if (t.type === 'wire') return elapsed < wireTicks && p.x >= t.x - 271 && p.x <= t.x && wireHits(p)
  return rollerHits(p, rollingX(t.x, elapsed))
}

// The two guns are optional targets. A shot already in flight survives a gun kill.
// Named transitions keep cancellation and normal expiry on the same path.
const attacks = {
  ready: [48, 'tension'],
  tension: [tensionTicks, 'wire'],
  wire: [wireTicks, 'mark'],
  mark: [aimTicks, 'flight'],
  flight: [flightTicks, 'blast'],
  blast: [20, 'cool'],
  cool: [30, 'wind'],
  wind: [windTicks, 'roll'],
  roll: [rollTicks, 'recover'],
  recover: [48, 'tension'],
} as const
type Phase = keyof typeof attacks | 'idle' | 'depart'
export const departureTicks = 202
export const carX = (age: number) => 326 + Math.max(0, 72 - age) * 2.5 + Math.max(0, age - 143) ** 2 * 0.051

export class Winch {
  phase: Phase = 'idle'
  age = 0
  hp = coreHP
  mortar = mortarHP
  cable = cableHP
  flash = 0
  mortarFlash = 0
  cableFlash = 0
  rotation = 0
  target = 0
  private coveredFront = false
  private frontShot = false

  get coveringFront() {
    return this.frontShot && (this.phase === 'mark' || this.phase === 'flight' || this.phase === 'blast')
  }

  get engaged() {
    return this.phase !== 'idle'
  }
  get rolling() {
    return rollingX(room + launcher, this.age)
  }
  resetCycle() {
    this.phase = 'ready'
    this.age = this.flash = this.mortarFlash = this.cableFlash = 0
  }
  private enter(phase: keyof typeof attacks, p: Run['player']) {
    if (phase === 'tension' && !this.cable) phase = 'mark'
    if (phase === 'mark' && !this.mortar) phase = 'wind'
    this.phase = phase
    this.age = 0
    if (phase === 'mark') {
      // Cover the striped firing position once per fight, including across respawns.
      // Commit the point before showing the warning. Later shots aim normally.
      const x = p.x - room
      this.frontShot = !this.cable && !this.coveredFront && x >= closeRange
      if (this.frontShot) this.coveredFront = true
      this.target = this.frontShot ? frontTarget : Math.round(x)
    }
  }
  advance(p: Run['player']) {
    if (p.respawn || !p.lives || this.phase === 'idle') return false
    if (this.flash) this.flash--
    if (this.mortarFlash) this.mortarFlash--
    if (this.cableFlash) this.cableFlash--
    this.rotation +=
      this.phase === 'roll' || this.phase === 'wire' ? 0.073 : this.phase === 'wind' ? 0.034 : 0.011
    this.age++
    if (this.phase === 'depart') return false
    const [duration, next] = attacks[this.phase]
    if (this.phase === 'mark' && !this.mortar) this.enter('cool', p)
    else if (this.phase === 'tension' && !this.cable) this.enter('mark', p)
    else if (this.age >= duration) this.enter(next, p)
    if (this.phase === 'blast') return Math.abs(p.x - room - this.target) <= blastRadius
    if (this.phase === 'wire') return wireHits(p)
    if (this.phase === 'roll') return rollerHits(p, this.rolling)
    return false
  }
  impact(b: Vector, damage = 1, radius = 0) {
    if (!this.engaged || this.phase === 'depart') return
    const x = b.x - room,
      y = b.y
    // The angled breech can also be hit by firing up-right from the striped stop line.
    const breech = Math.abs(x - (mortarX - 26)) <= 7 + radius && Math.abs(y - (mortarY - 8)) <= 4 + radius
    if (
      this.mortar &&
      (breech || (Math.abs(x - mortarX) <= 19 + radius && Math.abs(y - mortarY) <= 12 + radius))
    ) {
      this.mortarFlash = 4
      this.mortar = Math.max(0, this.mortar - damage)
      return this.mortar ? 'hit' : 'break'
    }
    if (this.cable && Math.abs(x - cableX) <= 20 + radius && Math.abs(y - wireY) <= 13 + radius) {
      this.cableFlash = 4
      this.cable = Math.max(0, this.cable - damage)
      return this.cable ? 'hit' : 'break'
    }
    if (x < 333 || x > 450 || y < 28 || y > platformY + radius) return
    if (Math.abs(y - coreY) > 21 + radius) return 'armor'
    if (b.x < spindle - 22 - radius) return
    if (b.x > spindle + 22 + radius) return 'armor'
    this.flash = 4
    this.hp = Math.max(0, this.hp - damage)
    if (this.hp) return 'hit'
    this.phase = 'depart'
    this.age = 0
    return 'clear'
  }
  // Run to the car, jump onto its deck and ride away, independent of held inputs.
  board(p: Run['player']) {
    const t = this.age
    p.dir = 1
    p.axis = 0
    p.crouch = false
    p.angle = p.spin = p.flash = p.invincible = 0
    if (p.y < platformY && t < 91) {
      p.vy = Math.min(7, p.vy + 0.29)
      p.y = Math.min(platformY, p.y + p.vy)
      p.support = p.y < platformY ? -1 : 1
    } else {
      p.support = 1
      p.vy = 0
      p.y = platformY
    }
    const takeoff = room + 247
    if (t < 91) {
      if (t >= 21 && p.x < takeoff) {
        p.x = Math.min(takeoff, p.x + 3.1)
        p.stride += 0.35
        p.axis = 1
      }
      return
    }
    const s = clamp((t - 91) / 41, 0, 1)
    p.x = takeoff + (room + carX(t) - takeoff) * s
    p.y = platformY - 18 * s - 4 * 52 * s * (1 - s)
    if (s < 1) {
      p.support = -1
      p.spin = 3.9 * s
    }
  }
}

export function stageMessage(w: Winch) {
  switch (w.phase) {
    case 'ready':
      return '碎港机　·　跳射红芯'
    case 'mark':
    case 'flight':
    case 'blast':
      return w.coveringFront ? '近身炮击　·　向左撤' : '重炮落点　·　离开红区'
    case 'wire':
    case 'tension':
      return '钢缆横扫　·　按住 ↓ 趴下'
    case 'wind':
      return '贴地缆头　·　靠近时跳'
    case 'roll':
      return '跳过缆头，瞄准红芯'
    case 'cool':
    case 'recover':
      return w.mortar || w.cable ? '可拆炮台，或跳射红芯' : '跳射红芯'
    case 'depart':
      return w.age < 85 ? '碎港机已毁' : '登上运料车'
    default:
      return ''
  }
}
