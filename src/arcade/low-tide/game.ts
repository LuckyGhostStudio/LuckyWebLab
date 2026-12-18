// Logical coordinates follow the 4:3 E concept. Both the sweep and the art
// share this pivot. Distances below are measured to the claw's hinge.
export const width = 1448, height = 1086
export const pivot = { x: 624, y: 178 }
export const rest = 193, reach = 55
const extendSpeed = 1140
const weights = {
  chip:  { radius: 28, points: 65, speed: 735 },
  small: { radius: 44, points: 115, speed: 535 },
  gold:  { radius: 66, points: 200, speed: 368 },
  large: { radius: 118, points: 380, speed: 216 },
  rock:  { radius: 45, points: 10, speed: 207 },
  slab:  { radius: 64, points: 15, speed: 173 },
}
type Kind = keyof typeof weights
export type Piece = {
  x: number; y: number; kind: Kind; rock: boolean
  radius: number; points: number; speed: number
}
type Stage = {
  name: string; target: number; seconds: number; period: number
  pieces: [Kind, number, number][]
}

export const stages: Stage[] = [
  {
    name: '旧栈桥', target: 800, seconds: 30, period: 4.4,
    pieces: [
      ['gold', 207, 482], ['small', 500, 552], ['chip', 691, 678],
      ['small', 779, 672], ['gold', 1145, 476], ['small', 1090, 845],
      ['large', 564, 977], ['chip', 1330, 975], ['chip', 219, 790],
      ['rock', 895, 454], ['rock', 368, 717], ['rock', 1310, 719],
      ['rock', 256, 956], ['rock', 973, 995],
    ],
  },
  {
    name: '碎石滩', target: 900, seconds: 30, period: 4.15,
    pieces: [
      ['small', 155, 557], ['gold', 321, 901], ['chip', 434, 481],
      ['large', 795, 962], ['small', 714, 613], ['chip', 541, 714],
      ['small', 989, 503], ['gold', 1238, 722], ['chip', 1321, 485],
      ['small', 1265, 974], ['chip', 90, 949], ['slab', 301, 651],
      ['rock', 542, 955], ['rock', 649, 775], ['rock', 1081, 695],
      ['rock', 887, 497], ['rock', 1198, 554], ['slab', 1044, 911],
    ],
  },
  {
    name: '落日湾', target: 1240, seconds: 27, period: 4.0,
    pieces: [
      ['large', 232, 932], ['large', 1262, 942], ['gold', 650, 816],
      ['small', 229, 492], ['chip', 382, 660], ['small', 560, 533],
      ['chip', 746, 497], ['small', 909, 612], ['small', 832, 977],
      ['gold', 1270, 486], ['chip', 1060, 821], ['chip', 500, 952],
      ['rock', 347, 533], ['rock', 494, 755], ['slab', 149, 691],
      ['rock', 777, 705], ['rock', 1077, 552], ['slab', 1289, 703],
      ['rock', 607, 992], ['rock', 911, 794],
    ],
  },
]

export type Phase = 'aim' | 'out' | 'grip' | 'reel' | 'reset' | 'won' | 'lost'
export type Cue = 'cast' | 'clink' | 'thud' | 'miss' | 'cash' | 'tick' | 'won' | 'lost' | 'crank'

// Find the first contact along the ray. Even at low refresh rates, a claw
// cannot tunnel through a small target. The middle of the mouth has a small
// catch margin so a visibly grazed nugget doesn't slip through.
export function castPath(pieces: Piece[], angle: number) {
  const dx = Math.sin(angle), dy = Math.cos(angle)
  const side = dx < 0 ? -pivot.x : width - pivot.x
  let distance = Math.min(dx ? side / dx : Infinity, (height - pivot.y) / dy) - reach
  let piece: Piece | undefined
  for (const p of pieces) {
    const rx = p.radius + 12, ry = p.radius * .63 + 10
    const x = (p.x - pivot.x) / rx, y = (p.y - pivot.y) / ry
    const vx = dx / rx, vy = dy / ry
    const a = vx * vx + vy * vy
    const b = x * vx + y * vy
    const d = b * b - a * (x * x + y * y - 1)
    if (d < 0 || b <= 0) continue
    const hit = Math.max(rest, (b - Math.sqrt(d)) / a - reach)
    if (hit < distance) {
      piece = p
      distance = hit
    }
  }
  return { piece, distance }
}

export class Round {
  readonly stage: Stage
  readonly pieces: Piece[]
  phase: Phase = 'aim'
  score = 0
  throws = 0
  landed = 0
  elapsed = 0
  time = 0
  paused = false
  length = rest
  held?: Piece
  reward?: { at: number; points: number; rock: boolean }
  miss?: { at: number; angle: number; distance: number }
  private sweep = .42
  private destination = 0
  private next?: Piece
  private phaseStart = 0
  private crankTime = 0

  constructor(readonly index: number, private cue: (sound: Cue) => void = () => {}) {
    this.stage = stages[index]
    this.pieces = this.stage.pieces.map(([kind, x, y]) => ({
      kind, x, y, rock: kind === 'rock' || kind === 'slab', ...weights[kind],
    }))
  }

  get angle() {
    const t = Math.sin(this.sweep)
    return .05 + 1.12 * (.8 * t + .2 * t ** 3)
  }
  get remaining() { return Math.max(0, this.stage.seconds - this.elapsed) }
  get done() { return this.phase === 'won' || this.phase === 'lost' }
  get age() { return this.time - this.phaseStart }
  get grip() {
    if (this.phase === 'grip') return Math.min(1, this.age / (this.held ? .14 : .08))
    if (this.phase === 'reel') return this.held ? 1 : Math.min(1, (this.length - rest) / 160)
    return 0
  }

  private enter(phase: Phase) {
    this.phase = phase
    this.phaseStart = this.time
  }
  fire() {
    if (this.paused || this.phase !== 'aim') return
    this.throws++
    this.miss = undefined
    const path = castPath(this.pieces, this.angle)
    this.next = path.piece
    this.destination = path.distance
    this.enter('out')
    this.cue('cast')
  }

  advance(seconds: number) {
    if (this.paused || this.done || seconds <= 0) return
    // Bound state transitions to 1/120 s. Wall time, not frame count, drives play.
    while (seconds > 0 && !this.done) {
      const dt = Math.min(seconds, 1 / 120)
      this.step(dt)
      seconds -= dt
    }
  }

  private step(dt: number) {
    this.time += dt
    if (this.throws) {
      const before = Math.ceil(this.remaining)
      this.elapsed += dt
      if (before <= 5 && Math.ceil(this.remaining) < before) this.cue('tick')
    }
    switch (this.phase) {
      case 'aim':
        this.sweep += dt * 2 * Math.PI / this.stage.period
        break
      case 'out':
        this.length = Math.min(this.destination, this.length + dt * extendSpeed)
        if (this.length === this.destination) {
          this.held = this.next
          if (this.held) this.pieces.splice(this.pieces.indexOf(this.held), 1)
          else this.miss = { at: this.time, angle: this.angle, distance: this.length + reach }
          this.enter('grip')
          this.cue(!this.held ? 'miss' : this.held.rock ? 'thud' : 'clink')
        }
        break
      case 'grip':
        if (this.age >= (this.held ? .17 : .08)) {
          this.enter('reel')
          this.crankTime = 0
        }
        break
      case 'reel': {
        const speed = this.held?.speed ?? 1350
        const end = this.held ? 0 : rest
        this.length = Math.max(end, this.length - dt * speed * Math.min(1, .55 + this.age * 3))
        this.crankTime -= dt
        if (this.held && this.crankTime <= 0) {
          this.cue('crank')
          this.crankTime = 54 / speed
        }
        if (this.length === end) {
          if (this.held) {
            this.score += this.held.points
            this.landed++
            this.reward = { at: this.time, points: this.held.points, rock: this.held.rock }
            if (!this.held.rock) this.cue('cash')
            this.held = undefined
            this.enter('reset')
          } else {
            this.enter('aim')
          }
        }
        break
      }
      case 'reset':
        this.length = rest * (1 - (1 - Math.min(1, this.age / .22)) ** 2)
        if (this.length === rest) this.enter('aim')
        break
    }
    // Honor the last shot even if time expires while it is still returning.
    if (this.phase === 'aim' || this.phase === 'reset') {
      if (this.score >= this.stage.target || this.remaining === 0) {
        const result = this.score >= this.stage.target ? 'won' : 'lost'
        this.enter(result)
        this.cue(result)
      }
    }
  }
}
