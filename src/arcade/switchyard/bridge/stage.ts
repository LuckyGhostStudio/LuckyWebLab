import { bot, deck, clamp, type Vector, type Run } from '../world.ts'
import { Squad } from './yard.ts'

// Geometry is shared by the simulation and the pixel art. All timers count 60 Hz ticks.
export const room = 7030
export const exit = room + 413
export const spindle = room + 367
export const pinHP = 8
export const stopLine = 200
export const launcher = 305
export const tensionTicks = 84,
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

// One vulnerable locking pin per cycle. A missed window repeats the pattern.
const high = [
  ['tension', tensionTicks],
  ['wire', 55],
] as const
const low = [
  ['wind', windTicks],
  ['roll', 83],
] as const
const rest = [
  ['brake', 19],
  ['open', 156],
] as const
const patterns = [
  [...high, ...rest],
  [...low, ...rest],
  [...high, ...low, ...rest],
] as const

type Phase = (typeof patterns)[number][number][0] | 'idle' | 'ready' | 'snap' | 'depart'
export const departureTicks = 202
export const carX = (age: number) => 326 + Math.max(0, 72 - age) * 2.5 + Math.max(0, age - 143) ** 2 * 0.051

export class Winch {
  phase: Phase = 'idle'
  age = 0
  broken = 0
  hp = pinHP
  flash = 0
  rotation = 0
  private index = 0
  get engaged() {
    return this.phase !== 'idle'
  }
  get rolling() {
    return rollingX(room + launcher, this.age)
  }
  resetCycle() {
    this.phase = 'ready'
    this.flash = this.age = this.index = 0
  }
  advance(p: Run['player']) {
    if (p.respawn || !p.lives) return false
    if (this.flash) this.flash--
    if (this.phase === 'wire' || this.phase === 'roll') this.rotation -= 0.09
    if (this.phase === 'tension' || this.phase === 'wind') this.rotation += 0.022
    this.age++
    if (this.phase === 'depart' || this.phase === 'idle') return false
    const list = patterns[this.broken]
    if (this.phase === 'ready' || this.phase === 'snap') {
      if (this.age < 45) return false
      this.index = 0
      this.phase = list[0][0]
      this.age = 0
    } else if (this.age >= list[this.index][1]) {
      this.index = (this.index + 1) % list.length
      this.phase = list[this.index][0]
      this.age = 0
    }
    if (this.phase === 'wire') return wireHits(p)
    if (this.phase === 'roll') return rollerHits(p, this.rolling)
    return false
  }
  // The steel shutter intercepts shots even outside a damage window.
  impact(b: Vector, damage = 1, radius = 0) {
    if (
      !this.engaged ||
      this.phase === 'depart' ||
      b.x < spindle - 27 ||
      b.x > spindle + 34 ||
      b.y > platformY + radius ||
      b.y < 53
    )
      return
    if (this.phase !== 'open' || Math.abs(b.y - wireY) > 14 + radius) return 'armor'
    this.flash = 4
    this.hp = Math.max(0, this.hp - damage)
    if (this.hp) return 'hit'
    this.broken++
    this.age = 0
    if (this.broken === 3) {
      this.phase = 'depart'
      return 'clear'
    }
    this.hp = pinHP
    this.phase = 'snap'
    return 'break'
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
      return '系船绞盘　·　击破三枚锁销'
    case 'tension':
    case 'wire':
      return '钢缆横扫　·　按住 ↓ 趴下'
    case 'wind':
      return '贴地缆头　·　发射时跳'
    case 'roll':
      return '跳过缆头'
    case 'brake':
      return '锁销即将露出'
    case 'open':
      return '射击红色锁销'
    case 'snap':
      return '锁销已断　·　还剩 ' + (3 - w.broken) + ' 枚'
    case 'depart':
      return w.age < 85 ? '钢缆已断' : '登上运料车'
    default:
      return ''
  }
}
