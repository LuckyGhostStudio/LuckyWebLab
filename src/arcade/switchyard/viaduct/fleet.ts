import { Press } from './press.ts'
import {
  bot,
  clamp,
  deck,
  type Bot,
  type Cue,
  type Input,
  type Vector,
  type Run,
  type Supply,
} from '../world.ts'

// The simulation uses the orange train as its reference frame. All
// turquoise cars share a single longitudinal displacement and velocity.
export const nearY = 188,
  farY = 139
const layout = [
  [-32, 452],
  [478, 362],
  [905, 410],
  [1390, 337],
  [1805, 390],
  [2276, 380],
  [2736, 2090],
  [4900, 465],
  [5445, 630],
  [6150, 430],
  [6660, 450],
  [7264, 300],
]
export const service = layout.length - 1
export const brakeHP = 42
export const finishX = layout[service][0] + 170
export const freight = 6,
  canopy = layout.length
export const cabin = { x: layout[freight][0] + 192, y: nearY - 48, w: 1686 }
export const beams = [350, 834, 1298].map((at) => ({ x: cabin.x + at, w: 72 }))
export const coils = [
  { x: cabin.x + 494, y: cabin.y, offset: 112 },
  { x: cabin.x + 1180, y: cabin.y, offset: 104 },
  { x: layout[8][0] + 302, y: nearY, offset: 86 },
]
export const phase = (tick: number, index: number) => (tick + coils[index].offset) % 152
export const charged = (cycle: number) => cycle >= 106
export const underBeam = (x: number, pad = 0) => beams.some((b) => x >= b.x - pad && x <= b.x + b.w + pad)
export const offsetAt = (tick: number) => 56 * Math.cos((tick * Math.PI) / 165)
type Mount = { car: number; at: number }
type SupplyBox = Mount & { code: Supply; taken: boolean }
export class Fleet {
  decks = layout.map(([x, w], i) => ({
    ...deck(x + (i % 2 ? offsetAt(0) : 0), i % 2 ? farY : nearY, w),
    solid: true,
  }))
  bots: Bot[] = []
  mounts = new Map<Bot, Mount>()
  boxes: SupplyBox[] = [
    { car: 1, at: 94, code: 'M', taken: false },
    { car: 2, at: 300, code: 'R', taken: false },
    { car: 4, at: 120, code: 'S', taken: false },
    { car: freight, at: 724, code: 'F', taken: false },
    { car: canopy, at: 260, code: 'M', taken: false },
    { car: 8, at: 135, code: 'S', taken: false },
    { car: 10, at: 148, code: 'L', taken: false },
  ]
  core = bot(finishX, farY - 16, 'lock')
  offset = offsetAt(0)
  velocity = 0
  drift = 0
  lastCar = 0
  extension = 0
  coupled = false
  encounter = false
  age = 0
  press?: Press
  shifting = 0
  brake = false
  practice = false
  roller?: { x: number; y: number }
  private cue: (id: Cue) => void
  constructor(cue: (id: Cue) => void) {
    this.cue = cue
    this.decks.push({ ...deck(cabin.x, cabin.y, cabin.w), solid: false })
    const place = (car: number, at: number, kind: 'rover' | 'runner' | 'flyer', hp: number) => {
      const d = this.decks[car]
      const e = bot(d.x + at, d.y - (kind === 'flyer' ? 66 : kind === 'runner' ? 13 : 11), kind)
      e.hp = e.max = hp
      e.timer = kind === 'flyer' ? 67 : 84
      this.bots.push(e)
      this.mounts.set(e, { car, at })
    }
    place(0, 312, 'rover', 5)
    place(1, 180, 'runner', 2)
    place(1, 305, 'rover', 6)
    place(2, 110, 'flyer', 3)
    place(2, 188, 'runner', 2)
    place(2, 350, 'rover', 6)
    place(3, 155, 'rover', 7)
    place(3, 270, 'flyer', 3)
    place(4, 174, 'runner', 3)
    place(4, 326, 'rover', 7)
    place(5, 80, 'flyer', 3)
    place(5, 188, 'runner', 2)
    place(5, 306, 'rover', 7)
    place(freight, 293, 'runner', 3)
    place(freight, 470, 'rover', 8)
    place(freight, 880, 'runner', 3)
    place(freight, 1200, 'rover', 8)
    place(freight, 1370, 'runner', 3)
    place(freight, 1765, 'rover', 9)
    place(canopy, 160, 'rover', 7)
    place(canopy, 384, 'flyer', 4)
    place(canopy, 685, 'runner', 3)
    place(canopy, 841, 'rover', 9)
    place(canopy, 1050, 'flyer', 4)
    place(canopy, 1396, 'runner', 3)
    place(canopy, 1592, 'rover', 8)
    place(7, 137, 'runner', 3)
    place(7, 264, 'flyer', 4)
    place(7, 376, 'rover', 8)
    place(8, 214, 'rover', 7)
    place(8, 239, 'flyer', 4)
    place(8, 424, 'runner', 3)
    place(8, 552, 'rover', 8)
    place(9, 144, 'runner', 3)
    place(9, 312, 'rover', 8)
    place(10, 175, 'rover', 7)
    place(10, 322, 'runner', 2)
    this.core.hp = this.core.max = 84
    this.bots.push(this.core)
  }

  get nose() {
    return layout[service][0] + this.offset
  }
  startPractice(run: Run) {
    this.practice = this.encounter = true
    this.lastCar = service - 1
    const d = this.decks[this.lastCar]
    Object.assign(run.player, { x: d.x + d.w - 222, y: d.y, support: this.lastCar })
    run.camera = run.player.x - 150
    this.bots.splice(0, this.bots.length - 1)
    this.mounts.clear()
    this.boxes = []
  }
  get pulse() {
    return this.age % (this.brake ? 300 : 312)
  }
  warningLead = 0
  get warning() {
    return (
      this.coupled &&
      !this.shifting &&
      !this.roller &&
      this.pulse >= this.launch - 36 - this.warningLead &&
      this.pulse < this.launch
    )
  }
  private get launch() {
    return this.brake ? 191 : 101
  }
  get shield() {
    return (
      !this.coupled ||
      !!this.shifting ||
      (this.brake && !!this.press && this.press.frame < this.press.impact + 12)
    )
  }

  // Break the housing once, even when a laser or several pellets land together.
  damage(run: Run) {
    if (this.brake || this.shifting || this.core.hp > brakeHP) return
    this.core.hp = brakeHP
    this.shifting = 42
    run.shake = 5
    this.cue('break')
  }

  // Move supports before the normal sweep against the new deck positions.
  advance(run: Run) {
    const p = run.player
    const next = this.coupled ? this.offset : offsetAt(run.tick + 1)
    this.velocity = next - this.offset
    this.offset = next
    this.extension = this.coupled ? this.extension : 78 * clamp((20 - this.offset) / 64, 0, 1)
    for (let i = 1; i < this.decks.length; i += 2) {
      const d = this.decks[i]
      const reach = i === service ? this.extension : 0
      d.x = layout[i][0] + this.offset - reach
      d.w = layout[i][1] + reach
    }
    this.core.x = finishX + this.offset
    for (const [e, { car, at }] of this.mounts) {
      const d = this.decks[car]
      e.x = d.x + at
      if (e.kind === 'runner') e.x += Math.sin((run.tick + at) / 44) * 52
      if (e.kind === 'flyer') {
        e.y = e.base + Math.sin((run.tick + at) / 36) * 24
        e.x += Math.cos(run.tick / 48) * 36
      }
    }
    if (p.support >= 0) this.drift = p.support % 2 ? this.velocity : 0
    else this.drift *= 0.966
    p.x += this.drift
  }

  // The canopy is a one-way platform. Down+jump drops to the cargo floor.
  // A low girder requires a prone entry, then keeps the player low until clear.
  travel(p: Run['player'], input: Input, move: (keys: Input) => void) {
    if (this.practice) p.x = Math.max(p.x, this.decks[service - 1].x + 20)
    if (p.support === canopy && (input.jump || p.buffer) && input.y > 0 && underBeam(p.x, 16)) {
      p.buffer = 0
      move({ ...input, jump: false })
      return
    }
    // Keep a diagonal drop or a jump from clipping a girder sideways.
    if (
      p.support < 0 &&
      p.y > cabin.y &&
      p.y <= nearY &&
      !underBeam(p.x, 14) &&
      underBeam(p.x + input.x * 2.48, 14)
    ) {
      move({ ...input, x: 0 })
      return
    }
    if (p.support !== freight || !underBeam(p.x, 22)) {
      move(input)
      return
    }
    const next = p.x + input.x * 2.48
    if (!underBeam(p.x, 14) && underBeam(next, 14) && input.jump) {
      move({ ...input, x: 0 })
      return
    }
    if (underBeam(p.x, 14) || underBeam(next, 14)) {
      p.buffer = 0
      const crawl = underBeam(p.x, 14) || p.crouch || input.y > 0
      move({ ...input, x: 0, y: crawl ? 1 : 0, jump: false })
      if (crawl && input.x) {
        p.x += input.x * 1.32
        p.dir = p.axis = input.x
        p.angle = p.dir > 0 ? 0 : Math.PI
        p.stride += 0.18
      }
      return
    }
    move(input)
  }

  blocks(b: Vector) {
    if (b.x < cabin.x || b.x > cabin.x + cabin.w) return false
    return b.y >= cabin.y && (b.y <= cabin.y + 7 || (b.y <= nearY - 15 && underBeam(b.x)))
  }

  shock(run: Run) {
    const p = run.player
    for (const [i, c] of coils.entries()) {
      const cycle = phase(run.tick, i)
      if (cycle === 74 && Math.abs(c.x - p.x) < 265) this.cue('charge')
      if (charged(cycle) && Math.abs(c.x - p.x) < 27 * run.rules.target && p.y > c.y - 18 && p.y <= c.y + 12) return true
    }
    return false
  }

  land(run: Run) {
    this.warningLead = run.rules.warningLead
    const p = run.player
    if (p.support >= 0) {
      this.lastCar = p.support
      if (p.support === service && !this.coupled) {
        this.coupled = true
        this.cue('snap')
      }
    }
    if (this.coupled) p.x = Math.min(p.x, this.core.x - 28)
    if (!this.encounter && p.x >= finishX - 500) this.encounter = true
    if (!this.coupled || !this.core.hp) return
    // Let a wheel already on the deck or a descending press finish before
    // changing the pattern. No projectile is erased at the phase boundary.
    if (this.shifting) {
      if (this.shifting > 1 || (!this.press && !this.roller)) this.shifting--
      if (!this.shifting) {
        this.brake = true
        this.age = 0
      }
    }
    if (!this.shifting) {
      this.age++
      if (this.pulse === this.launch - 36 - this.warningLead) this.cue('charge')
      if (this.pulse === this.launch) {
        this.roller = { x: this.core.x - 15, y: farY - 5 }
        this.cue('snap')
      }
      if (this.brake ? this.pulse === 1 || this.pulse === 78 : this.pulse === 188) {
        this.press = new Press(p.x, this.brake)
      }
    }
    if (this.press) {
      const a = this.press
      a.advance(clamp(p.x, this.decks[service].x + 4, this.core.x - 30))
      if (a.frame === a.lock) this.cue('ricochet')
      if (a.frame === a.impact) {
        this.cue('snap')
        run.shake = 4
      }
      if (a.done) this.press = undefined
    }
    if (this.roller) {
      this.roller.x -= this.brake ? 3 : 2.4
      if (this.roller.x < this.decks[service].x - 8) this.roller = undefined
    }
  }

  restore(run: Run) {
    const d = this.decks[this.lastCar]
    const p = run.player
    this.drift = 0
    Object.assign(p, {
      support: this.lastCar,
      x: d.x + clamp(p.x - d.x - 40, 36, d.w - 48),
      y: d.y,
      vy: 0,
      spin: 0,
      angle: 0,
      dir: 1,
      axis: 0,
      grace: 5,
      crouch: false,
    })
    if (this.lastCar === freight && underBeam(p.x, 22)) p.x -= 128
    for (const coil of coils) if (d.y === coil.y && Math.abs(coil.x - p.x) < 34) p.x = coil.x - 56
    if (this.coupled) p.x = Math.min(p.x, this.core.x - 70)
    this.roller = undefined
  }

  // No enemy is replaced or removed on a train crossing.
  enemy(run: Run, e: Bot) {
    if (e.flash) e.flash--
    const p = run.player
    if (e.kind === 'lock') {
      if (!this.coupled || p.respawn) return false
      e.active = true
      if (!this.brake && !this.shifting && (this.pulse === 24 || this.pulse === 41)) {
        run.bullets.push({ x: e.x - 13, y: farY - 16, vx: -2.85, vy: 0, hostile: true })
        this.cue('bolt')
      }
      return false
    }
    if (e.x < run.camera - 12 || e.x > run.camera + 465 || p.respawn) return false
    if (Math.abs(e.x - p.x) < 302) e.active = true
    if (!e.active) return false
    e.dir = p.x > e.x ? 1 : -1
    if (--e.timer <= 0) {
      const flyer = e.kind === 'flyer'
      const y = e.y - (e.kind === 'rover' ? 6 : 0)
      const a = flyer ? Math.atan2(p.y - 13 - y, p.x - e.x) : e.dir < 0 ? Math.PI : 0
      run.bullets.push({ x: e.x, y, vx: Math.cos(a) * 2.15, vy: Math.sin(a) * 2.15, hostile: true })
      e.timer = flyer ? 145 : 119
      this.cue('bolt')
    }
    return Math.abs(p.x - e.x) < 13 * run.rules.target && Math.abs(p.y - (p.crouch ? 5 : 13) - e.y) < (p.crouch ? 12 : 17) * run.rules.target
  }
}
