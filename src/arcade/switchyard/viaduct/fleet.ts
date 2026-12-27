import { bot, clamp, deck, type Bot, type Cue, type Run, type Supply } from '../world.ts'

// The simulation uses the orange train as its reference frame. All
// turquoise cars share a single longitudinal displacement and velocity.
export const nearY = 188,
  farY = 139,
  finishX = 3510
const layout = [
  [-32, 452],
  [478, 362],
  [905, 410],
  [1390, 337],
  [1805, 390],
  [2276, 380],
  [2736, 450],
  [3340, 300],
]
export const service = layout.length - 1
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
    { car: 6, at: 148, code: 'L', taken: false },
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
  roller?: { x: number; y: number }
  private cue: (id: Cue) => void
  constructor(cue: (id: Cue) => void) {
    this.cue = cue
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
    place(6, 175, 'rover', 7)
    place(6, 322, 'runner', 2)
    this.core.hp = this.core.max = 38
    this.bots.push(this.core)
  }

  get nose() {
    return layout[service][0] + this.offset
  }
  get pulse() {
    return this.age % 163
  }
  get warning() {
    return this.coupled && this.pulse >= 65 && this.pulse < 101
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

  land(run: Run) {
    const p = run.player
    if (p.support >= 0) {
      this.lastCar = p.support
      if (p.support === service && !this.coupled) {
        this.coupled = true
        this.cue('snap')
      }
    }
    if (this.coupled) p.x = Math.min(p.x, this.core.x - 28)
    if (!this.encounter && p.x >= 3010) this.encounter = true
    if (!this.coupled || !this.core.hp) return
    this.age++
    if (this.pulse === 65) this.cue('laser')
    if (this.pulse === 101) {
      this.roller = { x: this.core.x - 15, y: farY - 5 }
      this.cue('snap')
    }
    if (this.roller) {
      this.roller.x -= 2.4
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
      if (this.pulse === 24 || this.pulse === 41) {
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
    return Math.abs(p.x - e.x) < 13 && Math.abs(p.y - (p.crouch ? 5 : 13) - e.y) < (p.crouch ? 12 : 17)
  }
}
