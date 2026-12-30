import { bot, clamp, deck, type Bot, type Cue, type Input, type Supply, type Vector } from '../world.ts'
import type { Channel } from '../bridge/channel.ts'

export const floor = 207,
  room = 4240,
  bow = room + 413
export const warning = 48,
  tension = 27
const berth = (start: number, end: number) => ({
  start,
  end,
  platform: { ...deck(start, floor, 112), solid: true },
  age: 0,
})
const stairs = [
  [238, 154, 112],
  [510, 149, 140],
  [687, 120, 96],
  [1370, 155, 116],
  [1570, 131, 122],
  [1785, 153, 121],
  [2110, 146, 151],
  [2328, 116, 128],
  [3030, 156, 116],
  [3210, 120, 122],
  [3460, 148, 108],
  [3780, 155, 108],
  [3925, 126, 142],
  [4110, 157, 91],
]
function crate(x: number, y: number, code: Supply) {
  return { x, y: y - 14, code, taken: false }
}
function gun(x: number, y = floor, air = false) {
  const e = bot(x, y - 13, air ? 'flyer' : 'rover')
  e.hp = e.max = air ? 3 : 5
  e.timer = air ? 60 : 52
  return e
}
function drum(x: number) {
  const e = bot(x, floor - 14, 'turret')
  e.hp = e.max = 16
  return e
}
export class Anchor {
  readonly carts = [berth(850, 1280), berth(2510, 2940)]
  readonly quays = [
    [-10, 850],
    [1280, 1970],
    [2040, 2510],
    [2940, 3630],
    [3700, room + 490],
  ].map(([a, b]) => ({ ...deck(a, floor, b - a), solid: true }))
  readonly decks = [
    ...this.quays,
    ...this.carts.map((c) => c.platform),
    ...stairs.map(([x, y, w]) => deck(x, y, w)),
  ]
  readonly boxes = [
    crate(284, 154, 'M'),
    crate(737, 120, 'S'),
    crate(1630, 131, 'R'),
    crate(2180, 146, 'L'),
    crate(3270, 120, 'S'),
    crate(3988, 126, 'R'),
  ]
  // A chain starts taking up slack only when the player comes within sight.
  readonly chains = [420, 740, 1510, 1830, 2290, 3150, 3500, 3890, 4140].map((x, i) => ({
    x,
    age: -1,
    high: i === 3 || i === 6,
  }))
  readonly barrier = bot(2810, floor - 18, 'turret')
  readonly drums = [drum(room + 57), drum(bow)]
  readonly bots = [
    gun(332),
    gun(614, 149),
    gun(787),
    gun(1210, 127, true),
    gun(1420),
    gun(1670, 131),
    gun(1903),
    gun(2145),
    gun(2395, 116),
    gun(2460),
    gun(2840, 117, true),
    gun(3040),
    gun(3295, 120),
    gun(3370),
    gun(3580, 115, true),
    gun(3810),
    gun(4020, 126),
    gun(4170),
    this.barrier,
    ...this.drums,
  ]
  engaged = false
  released = false
  age = 0
  checkpoint = 0
  riding = false
  private cue: (c: Cue) => void
  constructor(cue: (c: Cue) => void) {
    this.cue = cue
  }
  // The aft drum descends behind the player once the bow is in view.
  get drop() {
    return 76 * Math.max(0, 1 - this.arrival / 16) ** 2
  }
  arrival = 0
  get single() {
    return this.drums.some((e) => !e.hp)
  }
  get side() {
    return this.single ? this.drums.findIndex((e) => e.hp) : Math.floor(this.age / 112) % 2
  }
  get phase() {
    return this.age % 112
  }
  get raised() {
    return this.single && Math.floor(this.age / 112) % 2 === 1
  }
  warningStart = 16
  pullTicks = tension
  get canRelease() {
    return this.engaged && this.side >= 0 && !this.released && this.phase >= this.warningStart && this.phase < 64
  }
  release(b: Vector) {
    if (!this.canRelease) return false
    const drum = this.drums[this.side]
    if (Math.hypot(b.x - drum.x, b.y - 62) > 12) return false
    this.released = true
    this.cue('snap')
    return true
  }
  get progress() {
    return 1 - this.drums.reduce((n, e) => n + e.hp, 0) / 32
  }
  open(i: number) {
    return this.engaged && i === this.side && this.phase >= 16 && (this.phase < 104 || this.released)
  }
  hit(b: Vector, e: Bot) {
    return this.open(this.drums.indexOf(e)) && Math.hypot(b.x - e.x, b.y - e.y) <= 16
  }
  damaged(r: Channel, e: Bot) {
    if (e.hp) return
    if (this.drums.every((d) => !d.hp)) {
      r.finish = 62
      this.cue('clear')
    } else {
      // The surviving machine takes up its own slack before the next pull.
      this.released = false
      this.age = 0
    }
  }
  startPractice(r: Channel) {
    r.camera = room
    Object.assign(r.player, { x: room + 155, y: floor, support: this.quays.length - 1 })
    this.engage(r)
  }
  private engage(r: Channel) {
    this.engaged = true
    r.bullets = []
    r.sights.clear()
    r.bots = this.drums
    this.cue('snap')
  }
  restore(r: Channel) {
    const p = r.player
    const index = this.engaged ? this.quays.length - 1 : this.checkpoint
    const x = this.engaged
      ? room + 176
      : clamp(p.x, this.quays[index].x + 38, this.quays[index].x + this.quays[index].w - 58)
    Object.assign(p, {
      x,
      y: floor,
      axis: 0,
      vy: 0,
      angle: 0,
      spin: 0,
      dir: 1,
      crouch: false,
      buffer: 0,
      grace: 5,
      support: index,
    })
    r.camera = this.engaged ? room : clamp(Math.round(x - 150), 0, room)
    r.sights.clear()
    r.bullets = []
    for (const c of this.carts)
      if (x < c.start) {
        c.age = 0
        c.platform.x = c.start
      }
    this.riding = false
  }
  travel(r: Channel, input: Input, move: (keys: Input) => void) {
    const p = r.player
    const cart = this.carts.find((c) => c.platform === r.decks[p.support])
    for (const c of this.carts) {
      // Re-dock if the player boarded and immediately jumped back ashore.
      if (c.age && p.x < c.start - 4 && p.support >= 0 && !cart) {
        c.age = 0
        c.platform.x = c.start
      }
      if (c === cart && !c.age) {
        c.age = 1
        this.cue('snap')
      }
      const d = c.platform
      if (c.age && ++c.age > 14 && d.x + d.w < c.end) {
        const dx = Math.min(c.end - d.x - d.w, 2.1)
        d.x += dx
        if (c === cart) p.x += dx
        if (d.x + d.w >= c.end) this.cue('snap')
      }
    }
    move(input)
    // The rail holds a running player aboard. A jump always clears it.
    if (cart && p.vy >= 0 && cart.platform.x + cart.platform.w < cart.end) {
      const d = cart.platform
      p.x = clamp(p.x, d.x + 5, d.x + d.w - 7)
      p.y = floor
      p.vy = 0
      p.support = r.decks.indexOf(d)
    }
    this.riding = this.carts.some((c) => c.platform === r.decks[p.support])
    if (this.engaged) p.x = clamp(p.x, room + 95, bow - 38)
    else if (p.support >= 0 && !this.riding) {
      const quay = this.quays.findIndex((q) => p.x >= q.x - 4 && p.x < q.x + q.w + 4)
      if (quay >= 0) this.checkpoint = quay
    }
  }
  scan(r: Channel) {
    this.warningStart = 16 - r.rules.warningLead
    this.pullTicks = tension - r.rules.cableGrace
    const p = r.player
    if (!this.engaged && p.x >= room + 150) this.engage(r)
    if (this.engaged) {
      r.camera = room
      this.age++
      this.arrival++
      const i = this.side,
        e = this.drums[i]
      const t = this.phase
      // On alternate solo pulls, lift the hub into the jump-shot lane.
      const up = this.raised ? Math.min(1, t / 16, (112 - t) / 12) : 0
      e.y = e.base - 64 * up
      if (t === 0) this.released = false
      if (this.released) return false
      if (t === this.warningStart) this.cue('charge')
      if (t === 64) this.cue('snap')
      return (
        t >= 64 &&
        t < 64 + this.pullTicks &&
        (i === 0 ? p.x <= room + 235 : p.x >= room + 235) &&
        this.touches(r, this.raised ? floor - 18 : floor - 6)
      )
    }
    if (p.y > 253) {
      if (p.invincible) this.restore(r)
      else return true
    }
    if (
      this.barrier.hp &&
      Math.abs(p.x - this.barrier.x) < 17 &&
      p.y - (p.crouch ? 10 : 23) <= this.barrier.y + 5
    )
      return true
    for (const c of this.chains) {
      if (c.age < 0 && p.x < c.x - 155) continue
      c.age = (c.age + 1) % 162
      if (Math.abs(c.x - p.x) > 206) continue
      if (c.age === 0) this.cue('charge')
      if (c.age === warning) this.cue('snap')
      if (
        c.age >= warning &&
        c.age < warning + this.pullTicks &&
        Math.abs(c.x - p.x) < 39 &&
        this.touches(r, floor - (c.high ? 18 : 6))
      )
        return true
    }
    return false
  }
  private touches(r: Channel, y: number) {
    const p = r.player
    return p.y >= y - 2 && p.y - (p.crouch ? 10 : 23) <= y + 2
  }
}
