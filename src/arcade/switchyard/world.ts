import { classic } from './difficulty.ts'

// One unit is one pixel in a 480 × 270 viewport. Physics always runs at 60 Hz.
export const width = 480,
  height = 270,
  ground = 221,
  end = 4780
export const hz = 60
// Count the current tick as well as nine more ticks (150 ms) of touch leniency.
export const touchJumpTicks = 1 + Math.round(hz * 0.15)
export type Input = { x: number; y: number; jump: boolean; fire: boolean; touch?: boolean }
export type Cue =
  | 'shoot'
  | 'fan'
  | 'machine'
  | 'laser'
  | 'charge'
  | 'fireball'
  | 'jump'
  | 'hit'
  | 'break'
  | 'pickup'
  | 'rapid'
  | 'ricochet'
  | 'hurt'
  | 'clear'
  | 'bolt'
  | 'splash'
  | 'snap'
  | 'dive'
  | 'rise'
export type Vector = { x: number; y: number }
export type Deck = Vector & { w: number; lift: boolean; base: number; solid?: boolean }
type BotKind = 'rover' | 'flyer' | 'lock' | 'turret' | 'guard' | 'saw' | 'runner' | 'hatch'
export type Bot = Vector & {
  kind: BotKind
  anchor: number
  base: number
  hp: number
  max: number
  flash: number
  timer: number
  dir: number
  active: boolean
}
export type Weapon = 'P' | 'S' | 'M' | 'L' | 'F'
export type Supply = Exclude<Weapon, 'P'> | 'R'
export type Bullet = Vector & {
  vx: number
  vy: number
  hostile: boolean
  weapon?: Weapon
  damage?: number
  pierce?: Set<Bot>
  distance?: number
  trail?: Vector[]
}
type Spark = Vector & { vx: number; vy: number; color: string; life: number }
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))
export function deck(x: number, y: number, w: number, lift = false): Deck {
  return { x, y, w, base: y, lift }
}
const health: Record<BotKind, number> = {
  rover: 3,
  flyer: 2,
  lock: 26,
  turret: 3,
  guard: 2,
  saw: 1,
  runner: 1,
  hatch: 2,
}
export function bot(x: number, y: number, kind: BotKind = 'rover'): Bot {
  const hp = health[kind]
  return { x, y, kind, anchor: x, base: y, hp, max: hp, timer: 90, flash: 0, dir: -1, active: false }
}
export const lockX = end - 67
export class Run {
  player = {
    x: 68,
    y: ground,
    vy: 0,
    dir: 1,
    axis: 0,
    angle: 0,
    stride: 0,
    spin: 0,
    crouch: false,
    support: 0,
    grace: 6,
    buffer: 0,
    cooldown: 0,
    lives: 3,
    invincible: 0,
    respawn: 0,
    weapon: 'P' as Weapon,
    rapid: false,
    get spread() {
      return this.weapon === 'S'
    },
    set spread(enabled: boolean) {
      this.weapon = enabled ? 'S' : 'P'
    },
    flash: 0,
  }
  decks = [
    deck(-15, ground, end + 35),
    deck(179, 167, 107),
    deck(329, 130, 88, true),
    deck(459, 109, 162),
    deck(663, 157, 89),
    deck(881, 167, 128),
    deck(1034, 124, 104),
    deck(1178, 94, 117),
    deck(1340, 151, 145),
    deck(1585, 161, 105),
    deck(1723, 125, 86, true),
    deck(1874, 107, 181),
    deck(2103, 159, 83),
    deck(2398, 159, 178),
    deck(2619, 116, 89),
    deck(2761, 133, 92, true),
    deck(2883, 97, 161),
    deck(3113, 153, 113),
    deck(3322, 168, 98),
    deck(3451, 121, 130),
    deck(3644, 129, 95, true),
    deck(3782, 159, 157),
    deck(3988, 122, 102),
    deck(4155, 168, 121),
    deck(4422, 163, 116),
    deck(4584, 124, 65),
  ]
  bots = [
    bot(384, ground - 11),
    bot(540, 80, 'flyer'),
    bot(683, ground - 11),
    bot(940, 156),
    bot(1067, ground - 11),
    bot(1275, 58, 'flyer'),
    bot(1456, ground - 11),
    bot(1564, 96, 'flyer'),
    bot(1800, ground - 11),
    bot(1965, 96),
    bot(2085, 146, 'flyer'),
    bot(2308, ground - 11),
    bot(2550, 148),
    bot(2640, ground - 11),
    bot(2795, 91, 'flyer'),
    bot(3001, ground - 11),
    bot(3149, 142),
    bot(3339, 101, 'flyer'),
    bot(3510, ground - 11),
    bot(3692, 88, 'flyer'),
    bot(3923, 148),
    bot(4011, ground - 11),
    bot(4175, 101, 'flyer'),
    bot(4308, ground - 11),
    bot(lockX, ground - 16, 'lock'),
  ]
  items = [
    { x: 519, y: 92 },
    { x: 1231, y: 77 },
    { x: 1942, y: 90 },
    { x: 2950, y: 80 },
    { x: 3512, y: 104 },
    { x: 4210, y: 151 },
  ]
  // Cargo scanners sweep across the lower lane. The sight line is harmless.
  scanners = [1260, 2510, 3890].map((x) => ({ x, timer: -1 }))
  bullets: Bullet[] = []
  sparks: Spark[] = []
  tick = 0
  camera = 0
  kills = 0
  deaths = 0
  shake = 0
  rules = classic
  pickup = 0
  bonus?: Supply
  finish = 0
  result: 'won' | 'lost' | null = null
  protected exitX = lockX
  protected floorY = ground
  protected cue: (name: Cue) => void
  constructor(cue: (name: Cue) => void = () => {}) {
    this.cue = cue
  }

  protected burst(x: number, y: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      const a = (this.tick + i * 7) * 2.4,
        speed = 0.6 + (i % 6) * 0.47
      this.sparks.push({
        x,
        y,
        color: i % 3 ? color : '#fff9ca',
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 0.6,
        life: 8 + (i % 11),
      })
    }
  }

  private move(input: Input) {
    const p = this.player
    if (p.invincible) p.invincible--
    if (p.cooldown) p.cooldown--
    if (p.flash) p.flash--
    if (p.respawn) {
      if (!--p.respawn && !p.lives) this.result = 'lost'
      return
    }
    this.travel(input)
    if (input.fire && !p.cooldown && this.canFire()) this.shoot()
    this.camera = clamp(Math.round(p.x - 150), 0, this.exitX + 67 - width)
    for (const i of this.items) {
      if (Math.abs(i.x - p.x) < 15 * this.rules.pickup && Math.abs(i.y - (p.y - 13)) < 21 * this.rules.pickup) {
        this.equip('S', i, '#38ffe5')
        i.x = -500
      }
    }
  }

  protected equip(code: Supply, at: Vector, color: string) {
    if (code === 'R') this.player.rapid = true
    else this.player.weapon = code
    this.pickup = 85
    this.bonus = code
    this.cue(code === 'R' ? 'rapid' : 'pickup')
    this.burst(at.x, at.y, color, 18)
  }
  protected travel(input: Input) {
    const p = this.player
    const { x, y } = input
    const surface = this.decks[p.support]
    if (surface) {
      p.y = surface.y
      p.grace = input.touch ? touchJumpTicks : 5
    } else if (p.grace) p.grace--
    if (input.jump) p.buffer = input.touch ? touchJumpTicks : 6
    if (p.buffer && p.grace) {
      if (y > 0 && surface && !surface.solid && p.support > 0) {
        p.y += 5
        p.vy = 1
      } else {
        p.vy = -6.9
        this.cue('jump')
      }
      p.support = -1
      p.buffer = p.grace = 0
    } else if (p.buffer) p.buffer--
    p.axis = x
    if (x) {
      p.dir = x
      p.stride += 0.32
    }
    p.x = clamp(p.x + x * 2.48, 10, this.exitX - 31)
    const before = p.y
    p.vy = Math.min(7, p.vy + 0.29)
    p.y += p.vy
    const old = p.support
    p.support = -1
    for (let i = 0; i < this.decks.length; i++) {
      const d = this.decks[i]
      if (
        p.vy >= 0 &&
        before <= d.y + (d.lift ? 1.2 : 0) &&
        p.y >= d.y &&
        p.x + 4 > d.x &&
        p.x - 4 < d.x + d.w
      ) {
        p.support = i
        p.y = d.y
        p.vy = 0
        if (old === -1) this.burst(p.x, p.y - 1, '#8db5b9', 4)
        break
      }
    }
    p.spin = p.support === -1 ? p.spin + 0.15 : 0
    p.crouch = p.support !== -1 && y === 1 && !x
    p.angle = y && !p.crouch ? Math.atan2(y, x) : p.dir === 1 ? 0 : Math.PI
  }

  protected canFire() {
    return true
  }

  get weaponName(): string {
    return this.player.spread ? '散射枪' : '脉冲枪'
  }

  protected shoot() {
    const p = this.player
    p.cooldown = p.spread ? 10 : 7
    p.flash = 4
    this.cue(p.spread ? 'fan' : 'shoot')
    const origin = this.gun()
    for (const delta of p.spread ? [-0.32, 0, 0.32] : [0]) {
      const a = p.angle + delta
      this.bullets.push({ ...origin, vx: Math.cos(a) * 6.8, vy: Math.sin(a) * 6.8, hostile: false })
    }
  }

  gun() {
    const p = this.player
    return { x: p.x + Math.cos(p.angle) * 15, y: p.y - (p.crouch ? 5 : 13) + Math.sin(p.angle) * 15 }
  }

  loseLife(respawn: number) {
    const p = this.player
    this.deaths++
    p.lives--
    p.respawn = respawn
    if (!this.rules.keepGun) p.weapon = 'P'
    p.rapid = false
    p.buffer = 0
  }

  protected hurt() {
    const p = this.player
    if (p.invincible || this.finish) return
    this.burst(p.x, p.y - 10, '#ff7855', 19)
    this.loseLife(29)
    // Side-view invulnerability starts at impact, before control returns.
    p.invincible = this.rules.protection ? p.respawn + this.rules.protection : 146
    this.bonus = undefined
    this.pickup = 0
    this.shake = 7
    this.cue('hurt')
  }

  protected tickBot(e: Bot) {
    const p = this.player
    if (e.flash) e.flash--
    if (e.kind === 'flyer') {
      e.y = e.base + Math.sin((this.tick + e.anchor) / 30) * 20
      e.x = e.anchor + Math.sin(this.tick / 41) * 28
    }
    if (!e.active && e.x - p.x < 290) e.active = true
    if (!e.active || e.x < this.camera - 14 || e.x > this.camera + width - 10) return
    e.dir = p.x > e.x ? 1 : -1
    const lock = e.kind === 'lock'
    const target = p.y - (p.crouch ? 5 : 13)
    if (Math.abs(p.x - e.x) < 14 && Math.abs(target - e.y) < (p.crouch ? 12 : 17)) this.hurt()
    if (--e.timer > 0) return
    const y = e.y - (e.kind === 'rover' ? 6 : 0)
    const aim = Math.atan2(target - y, p.x - e.x)
    const angles = lock
      ? [Math.PI, Math.PI + 0.28, Math.PI + 0.61]
      : e.kind === 'flyer'
        ? [aim]
        : [e.dir === 1 ? 0 : Math.PI]
    for (const a of angles) {
      this.bullets.push({ x: e.x, y, vx: 2.02 * Math.cos(a), vy: 2.02 * Math.sin(a), hostile: true })
    }
    e.timer = lock ? 93 : 120
    this.cue('bolt')
  }

  protected hits(b: Vector, e: Bot) {
    const size = e.kind === 'lock' ? 19 : 11
    return Math.abs(b.x - e.x) <= size && Math.abs(b.y - e.y) <= size
  }

  protected intercept(_b: Bullet) {
    return false
  }

  protected tickShot(b: Bullet) {
    const speed = b.hostile ? this.rules.enemySpeed : 1
    b.x += b.vx * speed
    b.y += b.vy * speed
    return this.resolveShot(b)
  }

  protected hitFeedback(b: Bullet, _e: Bot) {
    this.burst(b.x, b.y, '#feac55', 4)
  }

  get progress(): number | undefined {
    return undefined
  }
  protected shotVisible(b: Bullet) {
    return b.x >= this.camera - 22 && b.x <= this.camera + width + 12 && b.y >= 0 && b.y <= ground + 3
  }
  protected resolveShot(b: Bullet) {
    const p = this.player
    if (!this.shotVisible(b)) return false
    if (this.intercept(b)) return false
    if (b.hostile) {
      // Descending enemy rounds stop at the pier. The water gun fires horizontally below it.
      if (b.vy > 0 && b.y > this.floorY + 3) return false
      const height = p.crouch ? 10 : 23
      const inset = (height + 1) * (1 - this.rules.target) / 2
      if (
        Math.abs(b.x - p.x) < (p.crouch ? 10 : 6) * this.rules.target &&
        b.y > p.y - height + inset && b.y < p.y + 1 - inset
      ) {
        this.hurt()
        return false
      }
    } else {
      for (const e of this.bots) {
        if (!e.hp || e.x > this.camera + width + 10 || b.pierce?.has(e)) continue
        if (!this.hits(b, e)) continue
        e.flash = 4
        e.hp = Math.max(0, e.hp - (b.damage ?? 1))
        this.hitFeedback(b, e)
        if (e.hp === 0) {
          this.kills++
          this.burst(e.x, e.y, '#ff8551', 20)
          this.shake = 3
          this.cue('break')
          if (e.kind === 'lock') {
            this.finish = 62
            this.cue('clear')
          }
        } else this.cue('hit')
        if (!b.pierce) return false
        b.pierce.add(e)
      }
    }
    return true
  }

  protected scan() {
    for (const scanner of this.scanners) {
      const distance = scanner.x - this.player.x
      if (distance < 0 || distance > 299) continue
      if (scanner.timer < 0) scanner.timer = 73
      if (scanner.timer > 0 && --scanner.timer === 0) {
        this.bullets.push({ x: scanner.x, y: ground - 18, vx: -3.25, vy: 0, hostile: true })
        this.cue('bolt')
      }
    }
  }

  step(input: Input) {
    if (this.result) return
    this.tick++
    if (this.shake) this.shake--
    if (this.pickup) this.pickup--
    for (const s of this.sparks) {
      s.x += s.vx
      s.y += s.vy
      s.vy += 0.16
      s.life--
    }
    this.sparks = this.sparks.filter((s) => s.life > 0)
    if (this.finish) {
      if (this.finish % 7 === 0) this.burst(this.exitX, this.floorY - 15 - this.finish, '#ff8e4a', 12)
      if (--this.finish === 0) this.result = 'won'
      return
    }
    for (const d of this.decks) if (d.lift) d.y = d.base + Math.sin(this.tick / 53) * 35
    this.move(input)
    if (this.result || !this.player.lives) return
    this.scan()
    for (const e of this.bots) if (e.hp) this.tickBot(e)
    this.bullets = this.bullets.filter((b) => this.tickShot(b))
  }
}
