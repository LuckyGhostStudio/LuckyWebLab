import type { Gift, Loadout, Offer } from './supplies'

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
  barrel: { radius: 47, points: 0, speed: 0 },
  wood: { radius: 28, points: 5, speed: 766 },
  bone: { radius: 59, points: 7, speed: 740 },
  boulder: { radius: 123, points: 20, speed: 121 },
}
type Kind = keyof typeof weights
export type Piece = {
  x: number; y: number; kind: Kind; rock: boolean
  radius: number; points: number; speed: number; bag?: Bag; carrier?: Hermit
}
type Stage = {
  name: string; target: number; seconds: number; period: number
  pieces: [Kind, number, number][]
  crabs?: { cargo: number; span: number; period: number; startLeft?: boolean }[]
  trialHelp?: string
  scenery?: number
  parcel?: boolean
}

export const stages: Stage[] = [
  {
    name: '旧栈桥', target: 800, seconds: 30, period: 4.4,
    pieces: [
      ['gold', 207, 482], ['small', 500, 581], ['chip', 691, 678],
      ['small', 779, 672], ['gold', 1145, 476], ['small', 1090, 845],
      ['large', 564, 977], ['chip', 1330, 975], ['chip', 219, 790],
      ['rock', 935, 475], ['rock', 368, 717], ['rock', 1310, 719],
      ['rock', 256, 956], ['rock', 973, 995],
    ],
  },
  {
    name: '碎石滩', target: 1900, seconds: 30, period: 4.15,
    crabs: [{ cargo: 5, span: 88, period: 6.8 }],
    pieces: [
      ['small', 155, 557], ['gold', 321, 901], ['chip', 400, 532],
      ['large', 795, 962], ['small', 714, 613], ['chip', 541, 714],
      ['small', 989, 503], ['gold', 1238, 722], ['chip', 1321, 485],
      ['small', 1265, 974], ['chip', 90, 949], ['slab', 301, 651],
      ['rock', 542, 955], ['rock', 649, 775], ['rock', 1081, 695],
      ['rock', 890, 518], ['rock', 1198, 554], ['slab', 1044, 911],
    ],
  },
  {
    name: '落日湾', target: 3310, seconds: 27, period: 4.0,
    pieces: [
      ['large', 232, 932], ['large', 1262, 942], ['gold', 650, 816],
      ['small', 229, 492], ['chip', 382, 660], ['small', 553, 599],
      ['chip', 776, 573], ['small', 909, 612], ['small', 832, 977],
      ['gold', 1270, 486], ['chip', 1060, 821], ['chip', 500, 952],
      ['rock', 347, 533], ['rock', 494, 755], ['slab', 149, 691],
      ['rock', 777, 705], ['rock', 1077, 552], ['slab', 1289, 703],
      ['rock', 607, 992], ['rock', 911, 794],
    ],
  },
  {
    name: '白石坡', target: 4750, seconds: 27, period: 4.1,
    pieces: [
      ['gold', 290, 460], ['chip', 580, 586], ['bag', 764, 592],
      ['small', 1062, 446], ['gold', 1336, 553], ['small', 384, 677],
      ['large', 718, 934], ['gold', 1038, 765], ['large', 232, 940],
      ['gem', 894, 670], ['gem', 1278, 914], ['small', 442, 861],
      ['slab', 186, 633], ['rock', 484, 591], ['rock', 909, 489],
      ['rock', 640, 663], ['rock', 573, 774], ['slab', 1196, 653],
      ['rock', 945, 966], ['rock', 1130, 949],
    ],
  },
  {
    name: '双子礁', target: 6450, seconds: 26, period: 3.95,
    pieces: [
      ['gold', 185, 525], ['gold', 1154, 466], ['small', 400, 540],
      ['gem', 530, 710], ['gem', 757, 694], ['bag', 1069, 700],
      ['large', 368, 938], ['large', 1032, 947], ['gold', 1337, 748],
      ['chip', 636, 838], ['gold', 131, 802], ['small', 546, 593],
      ['rock', 652, 625], ['rock', 846, 570], ['rock', 450, 633],
      ['slab', 290, 700], ['slab', 935, 717], ['rock', 1108, 578],
      ['rock', 558, 975], ['rock', 788, 951], ['rock', 1338, 991],
    ],
  },
  {
    name: '旧灯塔', target: 8300, seconds: 27, period: 3.95,
    pieces: [
      ['small', 267, 488], ['chip', 447, 546], ['bag', 585, 595],
      ['gem', 952, 450], ['gold', 1236, 568], ['gem', 345, 744],
      ['small', 675, 748], ['gold', 859, 642], ['small', 1142, 812],
      ['large', 167, 955], ['gold', 483, 956], ['large', 780, 964],
      ['gem', 1299, 849], ['rock', 350, 537], ['slab', 146, 642],
      ['rock', 792, 562], ['slab', 1002, 694], ['rock', 494, 746],
      ['rock', 388, 813], ['rock', 1320, 742], ['rock', 1090, 546],
      ['rock', 1003, 965],
    ],
  },
  {
    name: '金砂岬', target: 10300, seconds: 27, period: 3.9,
    crabs: [{ cargo: 0, span: 110, period: 5.1, startLeft: true }],
    pieces: [
      ['gem', 179, 489], ['small', 486, 566], ['small', 835, 540],
      ['bag', 987, 546], ['gem', 1218, 490], ['gold', 389, 661],
      ['gold', 647, 696], ['gold', 945, 830], ['gold', 1320, 707],
      ['large', 274, 950], ['gem', 523, 912], ['large', 1178, 979],
      ['rock', 770, 958], ['slab', 316, 550], ['rock', 658, 606],
      ['rock', 1110, 473], ['slab', 201, 721], ['small', 520, 672],
      ['slab', 825, 711], ['rock', 1136, 664], ['rock', 1325, 868],
      ['rock', 651, 894], ['rock', 404, 802],
    ],
  },
  {
    name: '远帆岛', target: 12500, seconds: 28, period: 3.85,
    pieces: [
      ['gold', 190, 492], ['gem', 350, 501], ['bag', 969, 521],
      ['gem', 924, 796], ['gold', 1327, 525], ['small', 570, 638],
      ['small', 858, 575], ['gold', 275, 756], ['gem', 667, 806],
      ['large', 1092, 774], ['large', 453, 962], ['large', 1289, 963],
      ['gold', 800, 979], ['rock', 335, 616], ['rock', 438, 555],
      ['rock', 166, 659], ['rock', 1151, 553], ['rock', 1271, 702],
      ['slab', 771, 687], ['slab', 456, 779], ['rock', 174, 956],
      ['rock', 953, 942], ['rock', 1086, 920],
    ],
  },
]

// The same shores also have isolated review entrances below.
const blastRadius = 204
const wharf: Stage = {
  trialHelp: '红桶碰到就炸，钩子带回碎木。连着炸的桶会把碎木留在沙里。',
  scenery: 8, name: '废弃码头', seconds: 38, target: 1700, period: 4.1,
  pieces: [
    ['barrel', 340, 568], ['boulder', 465, 696], ['rock', 182, 652],
    ['gem', 420, 925], ['bone', 139, 464], ['bag', 213, 830],
    ['gold', 134, 983], ['small', 281, 965], ['bag', 616, 618],
    ['large', 664, 955], ['bone', 749, 793],
    ['barrel', 824, 573], ['barrel', 983, 680], ['barrel', 1150, 785],
    ['gem', 993, 507], ['gem', 1165, 597], ['gem', 1324, 832],
    ['large', 905, 854], ['gold', 1292, 677], ['bag', 1349, 516],
    ['small', 921, 987],
  ],
}

const wreck: Stage = {
  scenery: 9, name: '沉船滩', seconds: 34, target: 1550, period: 4.1,
  trialHelp: '看准寄居蟹走的方向，提前出钩。背上的钻石和问号袋都能捞。',
  crabs: [
    { cargo: 0, span: 370, period: 6.6, startLeft: true },
    { cargo: 1, span: 424, period: 8.1 },
  ],
  pieces: [
    ['gem', 790, 564], ['bag', 940, 770],
    ['bag', 133, 484], ['rock', 218, 548], ['gold', 178, 692],
    ['bone', 348, 785], ['small', 121, 912], ['gem', 408, 981],
    ['large', 599, 960], ['gold', 872, 977],
    ['small', 926, 534], ['gem', 1194, 603], ['bag', 1342, 486],
    ['slab', 1130, 801], ['bone', 1336, 730], ['large', 1240, 948],
  ],
}
export const dayTwoStart = stages.length
export const dayTwo: Stage[] = [
  {
    scenery: 10, name: '贝壳湾', target: 1050, seconds: 31, period: 4.35,
    pieces: [
      ['gold', 185, 505], ['bone', 392, 612], ['bag', 626, 605],
      ['gem', 936, 529], ['small', 1295, 517], ['rock', 1112, 621],
      ['small', 116, 738], ['bag', 298, 838], ['large', 617, 908],
      ['gold', 830, 754], ['gold', 1162, 917], ['gem', 1357, 788],
      ['chip', 944, 936], ['slab', 434, 958], ['small', 143, 980],
    ],
  },
  { ...wharf, target: 2400 },
  { ...wreck, target: 3950 },
  {
    scenery: 11, parcel: true, name: '水晶洼', target: 5650, seconds: 30, period: 4.05,
    pieces: [
      ['gem', 135, 509], ['gold', 356, 524], ['gem', 566, 574],
      ['gem', 832, 531], ['small', 1031, 561], ['gem', 1281, 495],
      ['gold', 186, 741], ['rock', 436, 739], ['bag', 684, 715],
      ['gem', 951, 768], ['bone', 1185, 723], ['large', 330, 957],
      ['gem', 578, 954], ['small', 836, 959], ['large', 1127, 949],
      ['chip', 1347, 909],
    ],
  },
  {
    scenery: 12, name: '碎船湾', target: 7350, seconds: 36, period: 4.05,
    // A fuse runs across the mouth of the cove. Save the exposed gems first,
    // or clear the stones in one shot and fish behind them.
    pieces: [
      ['gem', 129, 515], ['barrel', 300, 601], ['barrel', 474, 684],
      ['barrel', 662, 657], ['gem', 488, 543], ['gem', 783, 546],
      ['slab', 294, 761], ['slab', 683, 808], ['rock', 478, 817],
      ['large', 203, 952], ['gold', 463, 978], ['gem', 660, 973],
      ['gold', 974, 517], ['bag', 1272, 510], ['bone', 1103, 668],
      ['gold', 1328, 745], ['large', 951, 912], ['small', 1238, 967],
    ],
  },
  {
    scenery: 13, parcel: true, name: '漂流湾', target: 9050, seconds: 32, period: 4.2,
    pieces: [
      ['bag', 222, 471], ['bag', 603, 561], ['bag', 1130, 487],
      ['bone', 401, 592], ['chip', 134, 691], ['small', 263, 773],
      ['large', 431, 932], ['gem', 104, 954], ['gold', 611, 755],
      ['gem', 744, 915], ['gold', 845, 536], ['rock', 947, 701],
      ['large', 1021, 933], ['bone', 1173, 795], ['gem', 1278, 631],
      ['gold', 1314, 957], ['small', 1355, 459],
    ],
  },
  {
    scenery: 14, name: '横行滩', target: 10900, seconds: 35, period: 3.95,
    crabs: [
      { cargo: 0, span: 345, period: 5.7, startLeft: true },
      { cargo: 1, span: 365, period: 6.8 },
      { cargo: 2, span: 424, period: 7.2, startLeft: true },
    ],
    pieces: [
      ['gem', 563, 563], ['gem', 1301, 523], ['bag', 956, 756],
      ['small', 110, 579], ['gold', 716, 545], ['bone', 219, 778],
      ['large', 244, 959], ['gem', 503, 959], ['gold', 717, 963],
      ['small', 943, 971], ['gold', 1125, 736], ['rock', 1322, 750],
      ['large', 1230, 946], ['bag', 375, 765],
    ],
  },
  {
    scenery: 15, parcel: true, name: '月光礁', target: 12800, seconds: 39, period: 4.1,
    crabs: [{ cargo: 0, span: 415, period: 6.4 }],
    pieces: [
      ['gem', 1323, 535], ['barrel', 287, 560], ['boulder', 423, 696],
      ['gem', 450, 510], ['rock', 148, 649], ['bag', 120, 814],
      ['large', 315, 960], ['gem', 516, 921], ['gold', 640, 583],
      ['bag', 733, 743], ['large', 787, 966], ['chip', 935, 853],
      ['gem', 1005, 709], ['bone', 1194, 735], ['gold', 1085, 954],
      ['gem', 1343, 801], ['small', 1325, 974],
    ],
  },
]
export const dayTwoLast = dayTwoStart + dayTwo.length - 1
export const wharfIndex = dayTwoLast + 1
export const wreckIndex = dayTwoLast + 2
export const trials: Record<number, Stage | undefined> = { [wharfIndex]: wharf, [wreckIndex]: wreck }

function stageAt(index: number) {
  return trials[index] ?? dayTwo[index - dayTwoStart] ?? stages[index]
}
export function scenery(index: number) { return stageAt(index).scenery ?? index }

export type Route = 'original' | 'alternate'

// Alternate shores borrow each original piece by index, including the moving cargo.
// The first coordinate of that cargo is the right end of the crab's walk.
function relocate(stage: Stage, coords: [number, number][]): Stage {
  if (coords.length !== stage.pieces.length) throw new Error('Layout inventory mismatch: ' + stage.name)
  return { ...stage, pieces: stage.pieces.map(([kind], i) => [kind, ...coords[i]]) }
}

const alternate = stages.slice()
alternate[4] = relocate(stages[4], [
  [185, 491], [1170, 477], [446, 573],
  [295, 632], [1028, 1010], [1282, 796],
  [266, 913], [925, 800], [1330, 604],
  [111, 726], [580, 809], [703, 983],
  [654, 592], [963, 510], [431, 784],
  [139, 612], [1120, 672], [735, 729],
  [509, 982], [846, 965], [1242, 988],
])
alternate[6] = relocate(stages[6], [
  [968, 748], [210, 485], [1057, 463],
  [299, 645], [1294, 529], [326, 787],
  [810, 585], [544, 971], [1115, 766],
  [189, 959], [565, 733], [892, 967],
  [700, 965], [143, 681], [649, 601],
  [1151, 574], [445, 858], [1281, 993],
  [1032, 616], [1079, 934], [1321, 713],
  [706, 801], [317, 511],
])

// The hook feels the weight first. A discarded bag never rolls a prize.
type Bag = { weight?: .4 | .5 | 1 | 1.5 | 2.5; reward?: number | 'powder' }

// Draw the reward only at landing. A light bag and a heavy one have the same odds.
function shoreReward(draw: number) {
  if (draw < .6) return 5 + Math.floor(draw / .6 * 96)
  if (draw < .85) return 101 + Math.floor((draw - .6) / .25 * 200)
  if (draw < .9) return 301 + Math.floor((draw - .85) / .05 * 200)
  return 'powder'
}

export function shopAfter(index: number, cash: number, powder: number): Offer {
  const next = stageAt(index + 1)
  const gems = next.pieces.some(([kind]) => kind === 'gem')
  return {
    wallet: { cash, powder },
    // Keep the lens on the shelf. Both gifts have targets at these three shores.
    items: next.parcel ? ['powder', 'gear', 'glass', 'parcel']
      : index === 1 ? ['powder', 'gear', 'ore', 'parcel']
      : gems ? ['powder', 'gear', 'ore', 'glass'] : ['powder', 'gear', 'ore'],
  }
}

// A single palette index keeps the music and light paired across retries.
export const daylight = [0, 1, 2, 0, 1, 2, 0, 2, 1, 2, 0, 1, 0, 2, 1, 2] as const
export const gullFlight = { pickup: .63, drop: 1.34, home: 2.07 } as const
export const flightTime = (p: Piece) => .35 + p.radius * .0009

export type Phase = 'aim' | 'out' | 'grip' | 'reel' | 'reset' | 'won' | 'lost'
export type Cue = 'barrel' | 'rattle' | 'cast' | 'clink' | 'thud' | 'miss' | 'cash' | 'tick' | 'crank' | 'blast' | 'goal' | 'gem' | 'bag' | 'drop' | 'fuse' | 'coins' | 'supply' | 'flutter' | 'gull'

// A carrier borrows one existing piece, including its value, shop bonuses and
// winch speed. The shell stays on shore and is never a target on its own.
const tick = 1 / 240
export class Hermit {
  time = 0
  caughtAt?: number
  constructor(readonly home: number, readonly y: number, readonly span: number, readonly period: number, readonly startLeft = false, readonly facesLeft = false) {}
  position(time: number) {
    return this.home + this.span * .5 * (Math.cos(time * 2 * Math.PI / this.period) * (this.startLeft ? -1 : 1) - 1)
  }
  get x() { return this.position(this.time) }

  // The swing freezes at cast time, the crab does not. Sample only the strip
  // crossed by the tip, on the exact simulation ticks used during extension.
  intercept(dx: number, dy: number, limit: number, radius: number) {
    const cy = this.y, ry = radius * .63 + 10, rx = radius + 12
    const start = (cy - ry - pivot.y) / dy - reach
    const end = Math.min(limit, (cy + 81 - pivot.y) / dy - reach)
    const stride = extendSpeed * tick
    for (let i = Math.max(1, Math.ceil((start - rest) / stride)); ; i++) {
      const length = rest + i * stride
      if (length > end) return limit
      const x = pivot.x + dx * (length + reach) - this.position(this.time + i * tick)
      const y = pivot.y + dy * (length + reach) - cy
      // Catch the exposed load or the occupied shell, not the trailing feet.
      if ((x / rx) ** 2 + (y / ry) ** 2 <= 1 ||
        ((x + (this.facesLeft ? -11 : 11)) / 45) ** 2 + ((y - 47) / 34) ** 2 <= 1) return length
    }
  }
}

// Find the first contact along the ray. Even at low refresh rates, a claw
// cannot tunnel through a small target. The middle of the mouth has a small
// catch margin so a visibly grazed nugget doesn't slip through.
export function castPath(pieces: Piece[], angle: number) {
  const dx = Math.sin(angle), dy = Math.cos(angle)
  const side = dx < 0 ? -pivot.x : width - pivot.x
  let distance = Math.min(dx ? side / dx : Infinity, (height - pivot.y) / dy) - reach
  let piece: Piece | undefined
  for (const p of pieces) {
    if (p.carrier) {
      const hit = p.carrier.intercept(dx, dy, distance, p.radius)
      if (hit < distance) { piece = p; distance = hit }
      continue
    }
    const rx = p.radius + 12
    const ry = p.kind === 'barrel' ? 62 : p.kind === 'bone' ? 28 : p.radius * .63 + 10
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
  readonly crabs: { body: Hermit; cargo: Piece }[]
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
  readonly bursts: { piece: Piece; at: number }[] = []
  private holdUntil = 0
  private chain?: { at: number; barrels: Piece[] }
  gift?: Gift
  featherAt?: number
  delivery?: { piece: Piece; at: number; paid: boolean }
  private unopened?: { at: number; piece: Piece }
  private sweep = .42
  private destination = 0
  private next?: Piece
  private phaseStart = 0
  private crankTime = 0
  private fraction = 0

  constructor(readonly index: number, private cue: (sound: Cue, detail?: number) => void = () => {},
    readonly loadout: Loadout = { cash: 0, powder: 0 }, private draw: () => number = () => Math.random(),
    readonly route: Route = 'original') {
    this.stage = route === 'alternate' && index < dayTwoStart ? alternate[index] : stageAt(index)
    this.gift = loadout.gift
    this.score = loadout.cash
    this.powder = loadout.powder
    this.pieces = this.stage.pieces.map(([kind, x, y]) => {
      const rock = kind === 'rock' || kind === 'slab' || kind === 'boulder'
      let { points, speed, radius } = weights[kind]
      if (rock && loadout.ore) points += 95
      if (kind === 'gem' && loadout.glass) points += 135
      if (loadout.gear) speed *= 1.4
      if (kind === 'bag') return { x, y, kind, rock, radius, bag: {}, speed, points }
      return { x, y, kind, rock, points, speed, radius }
    })
    this.crabs = (this.stage.crabs ?? []).map(({ cargo: slot, span, period, startLeft }) => {
      const cargo = this.pieces[slot]
      const body = new Hermit(cargo.x, cargo.y, span, period, startLeft, cargo.kind === 'bag')
      cargo.carrier = body
      cargo.x = body.x
      return { body, cargo }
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
  private get pending() { return !!this.chain || !!this.unopened || !!(this.delivery && !this.delivery.paid) }
  // A final delivery or bag must land before the player sees the result.
  get settling() {
    if (!this.done) return false
    return !!(this.bursts.some(b => this.time < b.at + .66) || (this.reward && this.time < this.reward.at + flightTime(this.reward.piece) + (this.reward.piece.bag ? .72 : .08))
      || (this.delivery && this.time < this.delivery.at + gullFlight.home)
      || (this.blast && this.time < this.blast.at + this.blast.delay + .38))
  }
  get qualified() { return this.score >= this.stage.target }
  get canBlast() {
    return !this.paused && this.time >= this.holdUntil && this.powder > 0 && !!this.held && (this.phase === 'grip' || this.phase === 'reel')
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
    if (this.paused || this.phase !== 'aim' || !this.remaining) return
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
    for (let i = 0; i < ticks && !this.done; i++) this.step(tick)
  }

  private collect(piece: Piece) {
    const met = this.qualified
    this.landed++
    if (piece.bag) {
      const prize = this.draw()
      piece.bag.reward = this.index >= dayTwoStart ? shoreReward(prize)
        : prize < .3 ? 40 : prize < .7 ? 80 : prize < .9 ? 175 : 'powder'
      if (piece.bag.reward === 'powder') {
        this.powder++
        this.cue('supply')
        return
      }
      piece.points = piece.bag.reward
    }
    this.score += piece.points
    if (piece.bag) this.cue('coins')
    if (!met && this.qualified) this.cue('goal')
    else if (!piece.bag) this.cue(piece.rock ? 'drop' : 'cash')
  }

  // Resolve each wave as a set. A barrel reached by two neighbours bursts once.
  // Only the barrel struck by the claw sends its wood straight back on the line.
  private explode(barrels: Piece[], hooked?: Piece) {
    const next: Piece[] = []
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i]
      if (p.kind === 'wood' || !barrels.some(b => Math.hypot(p.x - b.x, p.y - b.y) <= blastRadius)) continue
      if (p.kind === 'barrel' && !barrels.includes(p)) {
        next.push(p)
        continue
      }
      this.pieces.splice(i, 1)
    }
    for (const piece of barrels) {
      this.bursts.push({ piece, at: this.time })
      const wood: Piece = { kind: 'wood', x: piece.x, y: piece.y, rock: false, ...weights.wood }
      if (piece === hooked) this.held = wood
      else this.pieces.push(wood)
    }
    // Keep the wrist still through the final puff (.62s) and leave a beat
    // to see the splinter. The round clock and the other barrels keep running.
    this.holdUntil = this.time + .87
    this.cue('barrel', barrels[0].x / width - .5)
    this.chain = next.length ? { at: this.time + .18, barrels: next } : undefined
  }

  private step(dt: number) {
    const previousTime = this.time
    this.time += dt
    if (this.chain && this.time >= this.chain.at) this.explode(this.chain.barrels)
    for (const { body, cargo } of this.crabs) {
      if (body.caughtAt !== undefined) continue
      body.time = this.time
      cargo.x = body.x
    }
    if (this.delivery && !this.delivery.paid && this.time >= this.delivery.at + gullFlight.drop) {
      this.delivery.paid = true
      this.collect(this.delivery.piece)
    }
    if (this.unopened && this.time >= this.unopened.at) {
      this.collect(this.unopened.piece)
      this.unopened = undefined
    }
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
          if (this.next?.kind === 'barrel') {
            this.explode([this.next], this.next)
            this.enter('grip')
            break
          }
          this.held = this.next
          if (this.held) this.pieces.splice(this.pieces.indexOf(this.held), 1)
          if (this.held?.carrier) this.held.carrier.caughtAt = this.time
          if (this.held?.bag) {
            const mass = this.draw()
            this.held.bag.weight = this.index >= dayTwoStart
              ? mass < .2 ? .4 : mass < .65 ? 1 : mass < .85 ? 1.5 : 2.5
              : mass < .25 ? .5 : mass < .75 ? 1 : 1.5
            this.held.speed /= this.held.bag.weight
          }
          if (this.gift === 'feather' && this.held?.kind === 'large') {
            this.held.speed = weights.small.speed * (this.loadout.gear ? 1.4 : 1)
            this.gift = undefined
            this.featherAt = this.time
            this.cue('flutter')
          } else if (this.gift === 'fish' && !this.held) {
            // Reserve the actual chip now, so the next hook cannot take it
            // while the gull is still flying. A detonation never comes here.
            const chip = this.pieces.filter(p => p.kind === 'chip').sort((a, b) => a.x - b.x)[0]
            if (chip) {
              this.pieces.splice(this.pieces.indexOf(chip), 1)
              this.delivery = { piece: chip, at: this.time, paid: false }
              this.gift = undefined
              this.cue('gull')
            }
          }
          this.enter('grip')
          const kind = this.held?.kind
          this.cue(!this.held ? 'miss' : this.held.rock ? 'thud' :
            kind === 'bone' || kind === 'wood' ? 'rattle' :
            kind === 'gem' || kind === 'bag' ? kind : 'clink')
        }
        break
      case 'grip':
        if (!this.chain && this.time >= this.holdUntil && this.age >= (this.held ? .17 : .08)) {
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
            this.reward = { at: this.time, piece: this.held, angle: this.angle }
            if (this.held.bag) {
              this.unopened = { at: this.time + flightTime(this.held), piece: this.held }
            } else this.collect(this.held)
            this.held = undefined
            this.enter('reset')
          } else if (!this.chain) {
            this.enter('aim')
          }
        }
        break
      }
      case 'reset':
        this.length = rest * (1 - (1 - Math.min(1, this.age / .22)) ** 2)
        if (this.length === rest && !this.chain && (this.remaining || !this.pending)) this.enter('aim')
        break
    }
    // Honor the last shot even if time expires while it is still returning.
    if (this.phase === 'aim' || this.phase === 'reset') {
      if (this.remaining === 0 && !this.pending) {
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
  // Let the load settle below the hinge. The soft bag hangs more freely.
  const close = grip * grip * (3 - 2 * grip)
  const hang = angle * (1 - close * (p.kind === 'bag' ? .8 : .55))
  const wrist = hang + (.18 - hang) * ease + .26 * Math.sin(ease * Math.PI)
  const x = pivot.x + Math.sin(angle) * length
  const y = pivot.y + Math.cos(angle) * length
  const reach = 32 + .47 * p.radius
  return {
    wrist, grip,
    x: p.x + (x + Math.sin(wrist) * reach - p.x) * close,
    y: p.y + (y + Math.cos(wrist) * reach - p.y) * close,
  }
}
type LoadPose = ReturnType<typeof loadPose>
