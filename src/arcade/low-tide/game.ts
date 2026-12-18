import type { Loadout, Offer } from './supplies'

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
  gem:   { radius: 31, points: 285, speed: 645 },
  bag:   { radius: 36, points: 0, speed: 395 },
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
    name: '碎石滩', target: 1900, seconds: 30, period: 4.15,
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
    name: '落日湾', target: 3310, seconds: 27, period: 4.0,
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
  {
    name: '白石坡', target: 4590, seconds: 27, period: 4.1,
    pieces: [
      ['gold', 290, 460], ['chip', 550, 427], ['bag', 725, 520],
      ['small', 1062, 446], ['gold', 1336, 553], ['small', 384, 677],
      ['large', 718, 934], ['gold', 1038, 765], ['large', 232, 940],
      ['gem', 894, 670], ['gem', 1278, 914], ['small', 442, 861],
      ['slab', 186, 633], ['rock', 484, 591], ['rock', 851, 448],
      ['rock', 640, 663], ['rock', 573, 774], ['slab', 1196, 653],
      ['rock', 945, 966], ['rock', 1130, 949],
    ],
  },
  {
    name: '双子礁', target: 6020, seconds: 26, period: 3.95,
    pieces: [
      ['gold', 185, 525], ['gold', 1154, 466], ['small', 400, 540],
      ['gem', 530, 710], ['gem', 757, 694], ['bag', 1069, 700],
      ['large', 368, 938], ['large', 981, 959], ['gold', 1337, 748],
      ['chip', 636, 838], ['gold', 131, 802], ['small', 1204, 944],
      ['rock', 636, 459], ['rock', 846, 570], ['rock', 473, 532],
      ['slab', 290, 700], ['slab', 935, 717], ['rock', 1108, 578],
      ['rock', 558, 975], ['rock', 788, 951], ['rock', 1338, 991],
    ],
  },
  {
    name: '旧灯塔', target: 7480, seconds: 27, period: 3.95,
    pieces: [
      ['small', 267, 488], ['chip', 447, 546], ['bag', 581, 542],
      ['gem', 952, 450], ['gold', 1236, 568], ['gem', 301, 711],
      ['small', 675, 748], ['gold', 859, 642], ['small', 1142, 812],
      ['large', 167, 955], ['gold', 483, 956], ['large', 780, 964],
      ['gem', 1314, 970], ['rock', 376, 434], ['slab', 146, 642],
      ['rock', 747, 439], ['slab', 1002, 694], ['rock', 494, 746],
      ['rock', 388, 813], ['rock', 1320, 742], ['rock', 1090, 546],
      ['rock', 1003, 965],
    ],
  },
  {
    name: '金砂岬', target: 9030, seconds: 27, period: 3.9,
    pieces: [
      ['gem', 179, 489], ['small', 539, 426], ['small', 785, 472],
      ['bag', 987, 546], ['gem', 1218, 490], ['gold', 408, 652],
      ['gold', 647, 696], ['gold', 945, 830], ['gold', 1320, 707],
      ['large', 274, 950], ['gem', 523, 912], ['large', 1178, 979],
      ['small', 770, 958], ['slab', 316, 550], ['rock', 660, 540],
      ['rock', 1110, 473], ['slab', 201, 721], ['rock', 517, 638],
      ['slab', 825, 711], ['rock', 1136, 664], ['rock', 1325, 868],
      ['rock', 651, 894], ['rock', 404, 802],
    ],
  },
  {
    name: '远帆岛', target: 10680, seconds: 28, period: 3.85,
    pieces: [
      ['gold', 190, 492], ['gem', 394, 490], ['bag', 673, 478],
      ['gem', 995, 441], ['gold', 1327, 525], ['small', 570, 638],
      ['small', 849, 554], ['gold', 275, 756], ['gem', 679, 807],
      ['large', 1043, 752], ['large', 453, 962], ['large', 1289, 963],
      ['gold', 800, 979], ['rock', 335, 616], ['rock', 500, 447],
      ['rock', 166, 659], ['rock', 1151, 553], ['rock', 1227, 709],
      ['slab', 771, 687], ['slab', 456, 779], ['rock', 174, 956],
      ['rock', 953, 942], ['rock', 1086, 939],
    ],
  },
]

export function shopAfter(index: number, cash: number, powder: number): Offer {
  const next = stages[index + 1]
  const gems = next.pieces.some(([kind]) => kind === 'gem')
  return {
    wallet: { cash, powder },
    items: gems ? ['powder', 'gear', 'ore', 'glass'] : ['powder', 'gear', 'ore'],
  }
}

// A single palette index keeps the music and light paired across retries.
export const daylight = [0, 1, 2, 0, 1, 2, 0, 2] as const
export const flightTime = (p: Piece) => .35 + p.radius * .0009

export type Phase = 'aim' | 'out' | 'grip' | 'reel' | 'reset' | 'won' | 'lost'
export type Cue = 'cast' | 'clink' | 'thud' | 'miss' | 'cash' | 'tick' | 'crank' | 'blast' | 'goal' | 'gem' | 'bag' | 'drop' | 'fuse'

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
  score: number
  powder: number
  throws = 0
  landed = 0
  elapsed = 0
  time = 0
  paused = false
  length = rest
  held?: Piece
  reward?: { at: number; piece: Piece; angle: number }
  blast?: { at: number; delay: number; pose: LoadPose; piece: Piece; angle: number; length: number }
  private sweep = .42
  private destination = 0
  private next?: Piece
  private phaseStart = 0
  private crankTime = 0
  private fraction = 0

  constructor(readonly index: number, private cue: (sound: Cue, detail?: number) => void = () => {},
    readonly loadout: Loadout = { cash: 0, powder: 0 }) {
    this.stage = stages[index]
    this.score = loadout.cash
    this.powder = loadout.powder
    this.pieces = this.stage.pieces.map(([kind, x, y]) => {
      const rock = kind === 'rock' || kind === 'slab'
      let { points, speed, radius } = weights[kind]
      if (rock && loadout.ore) points += 95
      if (kind === 'gem' && loadout.glass) points += 135
      if (kind === 'bag') points = [85, 175, 245][(x + y + index) % 3]
      if (loadout.gear) speed *= 1.4
      return { x, y, kind, rock, points, speed, radius }
    })
  }

  get angle() {
    const t = Math.sin(this.sweep)
    return .05 + 1.12 * (.8 * t + .2 * t ** 3)
  }
  get remaining() {
    const left = this.stage.seconds - this.elapsed
    return left < 1e-8 ? 0 : left
  }
  get done() { return this.phase === 'won' || this.phase === 'lost' }
  // Resolution is immediate. The UI can paint the remaining fraction of the
  // last throw before pinning a results card, without advancing the round.
  get settling() {
    if (!this.done) return false
    return !!((this.reward && this.time < this.reward.at + flightTime(this.reward.piece) + .08)
      || (this.blast && this.time < this.blast.at + this.blast.delay + .38))
  }
  get qualified() { return this.score >= this.stage.target }
  get canBlast() {
    return !this.paused && this.powder > 0 && !!this.held && (this.phase === 'grip' || this.phase === 'reel')
  }
  get age() { return this.time - this.phaseStart }
  get grip() {
    if (this.phase === 'grip') return Math.min(1, this.age / (this.held ? .14 : .08))
    if (this.phase === 'reel') {
      if (this.held) return 1
      if (this.blast?.at === this.phaseStart) return 0
      return Math.max(0, Math.min(1, (this.length - rest) / 160))
    }
    return 0
  }

  private enter(phase: Phase) {
    this.phase = phase
    this.phaseStart = this.time
  }
  fire() {
    if (this.paused || this.phase !== 'aim') return
    this.throws++
    const path = castPath(this.pieces, this.angle)
    this.next = path.piece
    this.destination = path.distance
    this.enter('out')
    this.cue('cast')
  }

  detonate() {
    if (!this.canBlast) return
    const piece = this.held!
    const pose = loadPose(piece, this.length, this.angle, this.grip)
    // The empty line starts winding immediately. Shorten the fuse near the
    // dock so the visual release never delays a subsequent shot.
    const delay = Math.max(0, Math.min(.19, (this.length - rest) / 2350))
    this.powder--
    this.blast = { at: this.time, pose, delay, piece, angle: this.angle, length: this.length }
    this.cue(delay ? 'fuse' : 'blast', delay)
    this.held = undefined
    this.enter('reel')
  }

  advance(seconds: number) {
    if (this.paused || this.done || seconds <= 0) return
    // Carry sub-frame time over so identical casts resolve the same way
    // at 30 Hz and 120 Hz, even across a grip or reel transition.
    this.fraction += seconds * 240
    const ticks = Math.floor(this.fraction + 1e-9)
    this.fraction -= ticks
    for (let i = 0; i < ticks && !this.done; i++) this.step(1 / 240)
  }

  private step(dt: number) {
    const previousTime = this.time
    this.time += dt
    if (this.blast && this.blast.delay) {
      const hit = this.blast.at + this.blast.delay
      if (this.time >= hit && previousTime < hit) this.cue('blast')
    }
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
          this.enter('grip')
          const kind = this.held?.kind
          this.cue(!this.held ? 'miss' : this.held.rock ? 'thud' :
            kind === 'gem' || kind === 'bag' ? kind : 'clink')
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
          if (this.length / speed > .17) this.cue('crank', speed)
          this.crankTime = Math.max(.23, Math.min(.44, 105 / speed))
        }
        if (this.length === end) {
          if (this.held) {
            const met = this.qualified
            this.score += this.held.points
            this.landed++
            this.reward = { at: this.time, piece: this.held, angle: this.angle }
            if (!met && this.qualified) this.cue('goal')
            else this.cue(this.held.rock ? 'drop' : 'cash')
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
      if (this.remaining === 0) {
        this.enter(this.qualified ? 'won' : 'lost')
      }
    }
  }
}

// Shared by the renderer and detonation snapshot. The hinge rolls forward
// for the throw, independently of the trajectory used for collision tests.
export function loadPose(p: Piece, length: number, angle: number, grip: number) {
  const wind = Math.max(0, 1 - length / Math.min(140, p.speed * .34))
  const ease = wind * wind * (3 - 2 * wind)
  const wrist = angle + (.18 - angle) * ease + .26 * Math.sin(ease * Math.PI)
  const x = pivot.x + Math.sin(angle) * length
  const y = pivot.y + Math.cos(angle) * length
  const reach = 32 + .47 * p.radius
  const close = grip * grip * (3 - 2 * grip)
  return {
    wrist, grip,
    x: p.x + (x + Math.sin(wrist) * reach - p.x) * close,
    y: p.y + (y + Math.cos(wrist) * reach - p.y) * close,
  }
}
type LoadPose = ReturnType<typeof loadPose>
