import { bot, clamp, deck, type Bot, type Bullet, type Cue, type Input, type Supply } from '../world.ts'
import type { Channel } from '../bridge/channel.ts'
import { sight, warningTicks } from '../bridge/defense.ts'

// World Y stays fixed as the camera climbs. Only a landing can advance the view.
export const centers = [
  68, 140, 190, 135, 189, 135, 195, 285, 348, 288, 350, 290, 305, 195, 132, 190, 130, 186, 186, 285, 347, 289,
  350, 287, 240,
]
export const summit = centers.length - 1
export const levelY = (i: number) => 220 - 56 * i
export const lip = levelY(summit)
export const curtains = [6, 12, 18]
export const flow = (row: number, t: number) => (t + row * 17) % 180
export const pumpPeriod = 144
const secondPulse = 93
export const returnTime = 16
const rail = (x: number, start: number, phase: number) => ({
  platform: deck(x - 32, levelY(start), 64),
  start,
  phase,
  previous: levelY(start),
})
function supply(i: number, code: Supply) {
  return { x: centers[i], y: levelY(i) - 14, code, taken: false }
}
function unit(x: number, row: number, kind: Bot['kind']) {
  const e = bot(x, levelY(row) - 11, kind)
  e.timer = kind === 'saw' ? 44 : 76
  e.hp = e.max = kind === 'saw' ? 1 : 3
  return e
}
export class Well {
  readonly lifts = [rail(61, 2, 76), rail(419, 8, 22), rail(61, 14, 114), rail(419, 20, 42)]
  readonly steps = centers.map((x, i) => {
    if (!i) return deck(18, levelY(i), 444)
    if (i === summit) return { ...deck(107, lip, 266), solid: true }
    const w = i % 6 === 0 || i % 6 === 1 ? 108 : 86
    return deck(x - w / 2, levelY(i), w)
  })
  readonly decks = [...this.steps, ...this.lifts.map((l) => l.platform)]
  readonly boxes = [supply(2, 'M'), supply(7, 'S'), supply(11, 'R'), supply(15, 'L'), supply(20, 'S')]
  readonly pump = bot(200, lip - 104, 'lock')
  readonly bots = [
    unit(354, 2, 'rover'),
    unit(315, 5, 'flyer'),
    unit(137, 6, 'saw'),
    unit(91, 8, 'rover'),
    unit(344, 11, 'saw'),
    unit(145, 11, 'flyer'),
    unit(384, 14, 'rover'),
    unit(188, 16, 'saw'),
    unit(308, 17, 'flyer'),
    unit(82, 20, 'rover'),
    unit(341, 23, 'saw'),
    unit(160, 22, 'flyer'),
    this.pump,
  ]
  rise = 0
  highest = 0
  private anchor = 0
  private target = 0
  private scroll = 0
  age = 0
  rings = 3
  vent = 0
  diverted = false
  rebound?: { x: number; y: number; ticks: number }
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void) {
    this.cue = cue
    this.pump.hp = this.pump.max = 27
    this.lift(0)
  }
  get progress() {
    return (this.highest + (1 - this.pump.hp / this.pump.max) * 3) / (summit + 3)
  }
  get jetX() {
    return this.pump.x === 200 ? 280 : 200
  }
  get phase() {
    return (this.age - 1) % pumpPeriod
  }
  startPractice(r: Channel) {
    this.anchor = this.highest = summit
    this.restore(r)
    r.player.invincible = 0
    this.scan(r)
  }
  get running() {
    return this.age > 0 && !this.vent && this.pump.hp > 0
  }
  get valveX() {
    return this.jetX < 240 ? 162 : 318
  }
  warningLead = 0
  get jetStart() {
    return (this.rings === 1 ? 80 : 55) + this.warningLead
  }
  get warning() {
    return (
      this.running &&
      !this.diverted &&
      (this.phase < this.jetStart || (this.rings === 2 && this.phase >= 77 && this.phase < secondPulse + this.warningLead))
    )
  }
  get blasting() {
    return this.running && !this.diverted && !this.warning && this.phase < 116
  }
  // Only the lit attachment is shootable. The normal orange hub stays open throughout.
  get attachment() {
    if (!this.running || this.diverted) return
    if (this.rings === 2 && this.phase < 116) return { kind: 'valve', x: this.valveX, y: lip - 53 }
    if (this.rings === 1 && this.phase < this.jetStart) {
      const travel = Math.min(1, this.phase / 24, (this.jetStart - this.phase) / 20)
      return {
        kind: 'cell',
        x: this.jetX + (240 - this.jetX) * travel,
        y: lip - 55 + 4 * Math.sin(this.phase / 8),
      }
    }
  }
  intercept(b: Bullet) {
    if (b.hostile) return false
    const part = this.attachment
    // The spiral's centre can pass beside the valve while its solid flame touches it.
    const radius = b.weapon === 'F' ? 4 : 0
    if (!part || Math.hypot(b.x - part.x, b.y - part.y) > 11 + radius) return false
    this.diverted = true
    if (part.kind === 'cell') this.rebound = { x: part.x, y: part.y, ticks: returnTime }
    this.cue('ricochet')
    return true
  }
  get twin() {
    return this.running && this.rings === 2 && this.diverted
  }
  private advancePump(r: Channel) {
    if (!this.running) return false
    if (this.phase === 0) {
      this.diverted = false
      this.pump.x = Math.floor((this.age - 1) / pumpPeriod) % 2 ? 280 : 200
      this.cue('charge')
    }
    if (this.rebound && !--this.rebound.ticks) {
      // Use normal shot resolution so the returned cell can finish the fight exactly once.
      this.rebound = undefined
      r.bullets.push({ x: this.pump.x, y: this.pump.y, vx: 0, vy: 0, hostile: false, damage: 5 })
      this.cue('break')
    }
    if (this.blasting && (this.phase === this.jetStart || (this.rings === 2 && this.phase === secondPulse + this.warningLead)))
      this.cue('splash')
    const p = r.player
    return this.blasting && Math.abs(p.x - this.jetX) < 16 * r.rules.target && p.y >= lip - 84 && p.y <= lip + 14
  }
  damaged() {
    if (this.pump.hp > (this.rings - 1) * 9) return
    this.diverted = false
    this.rebound = undefined
    if (--this.rings) {
      this.vent = 30
      this.cue('break')
    }
  }
  private lift(t: number) {
    for (const l of this.lifts) {
      l.previous = l.platform.y
      l.platform.y = levelY(l.start + 1) + 56 * Math.cos(((t - l.phase) * Math.PI) / 96)
    }
  }
  travel(r: Channel, keys: Input, walk: (keys: Input) => void) {
    const p = r.player
    const before = p.y,
      from = p.x
    this.lift(r.tick)
    walk(keys)
    p.x = clamp(p.x, 26, 454)
    // Swept landing when a basket rises across the player's feet in one tick.
    for (const [i, l] of this.lifts.entries()) {
      const d = l.platform
      if (
        p.support < 0 &&
        p.vy >= 0 &&
        before <= l.previous &&
        p.y >= d.y &&
        p.x + 4 > d.x &&
        p.x - 4 < d.x + d.w
      ) {
        p.support = this.steps.length + i
        p.vy = 0
        p.y = d.y
      }
    }
    for (const row of curtains) {
      const y = levelY(row)
      if (flow(row, r.tick) >= 67 || p.y > y + 8 || p.y < y - 111) continue
      const near = row === 12 ? -1 : 1
      if ((from - 240) * near < 0 && (p.x - 240) * near > -14 && (p.x - from) * near > 0) {
        if (Math.abs(from - 240) > 14) this.cue('splash')
        p.x = 240 - near * 14
      }
    }
  }
  scan(r: Channel) {
    this.warningLead = r.rules.warningLead
    const p = r.player
    if (this.vent) {
      if (!--this.vent) this.age += pumpPeriod - this.phase
    } else if (this.age) this.age++
    if (p.support >= 0) {
      const d = this.decks[p.support]
      const fixed = p.support < this.steps.length
      const row = fixed ? p.support : (220 - d.y) / 56
      if (fixed) this.anchor = p.support
      this.highest = Math.max(this.highest, row)
      // Keep the previous step visible, even on a descending basket.
      this.target = Math.max(0, 173 - d.y)
      if (p.support === summit && !this.age) {
        this.age = 1
        r.sights.clear()
        for (const e of this.bots) if (e !== this.pump) e.hp = 0
        r.bullets = r.bullets.filter((b) => !b.hostile)
        this.cue('snap')
      }
    }
    // Ease into and out of each landing without tracking the jump arc.
    const gap = this.target - this.rise
    const speed = clamp(gap * 0.22, -3, 3)
    this.scroll += clamp(speed - this.scroll, -0.75, 0.75)
    if (Math.abs(gap) <= Math.max(0.5, Math.abs(this.scroll))) {
      this.rise = this.target
      this.scroll = 0
    } else this.rise += this.scroll
    if (p.y + this.rise > 277) {
      this.cue('splash')
      this.restore(r)
    }
    return this.advancePump(r)
  }
  restore(r: Channel) {
    const p = r.player
    const d = this.steps[this.anchor]
    Object.assign(p, {
      x: this.anchor ? centers[this.anchor] : 68,
      y: d.y,
      support: this.anchor,
      vy: 0,
      grace: 5,
      buffer: 0,
      spin: 0,
      axis: 0,
      angle: 0,
      dir: 1,
      crouch: false,
    })
    this.scroll = 0
    this.target = this.rise = Math.max(0, 173 - d.y)
    p.invincible = Math.max(72, p.invincible)
    r.sights.clear()
    r.bullets.length = 0
  }
  enemy(r: Channel, e: Bot) {
    if (e.flash) e.flash--
    if (e === this.pump) return false
    const p = r.player
    const screen = e.y + this.rise
    if (this.age || screen < 28 || screen > 258 || p.respawn) {
      r.sights.delete(e)
      return false
    }
    e.active = true
    if (e.kind === 'saw') {
      if (e.timer > 0) {
        if (--e.timer === 22) this.cue('bolt')
        return false
      }
      e.y += Math.min(4.5, 1.1 + (e.y - e.base) * 0.036)
      if (e.y + this.rise > 256) e.hp = 0
      return Math.abs(p.x - e.x) < 13 * r.rules.target && Math.abs(p.y - 12 - e.y) < 18 * r.rules.target
    }
    if (!r.sights.has(e)) {
      e.dir = p.x > e.x ? 1 : -1
      if (e.kind === 'flyer') {
        e.x = e.anchor + 22 * Math.sin(r.tick / 39)
        e.y = e.base + 11 * Math.sin(r.tick / 25)
      }
    }
    if (--e.timer === warningTicks) r.sights.set(e, sight(e, p))
    if (e.timer === 0) {
      const aim = r.sights.get(e)
      if (aim) {
        r.bullets.push({ ...aim, hostile: true })
        this.cue('bolt')
      }
      r.sights.delete(e)
      e.timer = 116
    }
    return false
  }
}
