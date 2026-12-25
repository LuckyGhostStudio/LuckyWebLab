import { Run, deck, bot, clamp, type Bot, type Cue, type Input, type Vector } from '../world.ts'
import {
  Squad,
  rush,
  dropTicks,
  railHeight,
  railShot,
  railRound,
  hatchPeriod,
  hatchOpen,
  hatchShot,
} from './yard.ts'

// All coordinates are in V1 world units. The camera follows the player, not the falling span.
export const pier = 170,
  edge = 600,
  gap = 56,
  span = edge + gap,
  terrace = pier - 32
export const water = pier + 42,
  surface = water + 7,
  muzzle = edge + 175
export const foot = edge + 180,
  jetty = edge + 242,
  lockX = 1630,
  yardExit = 3580
export const warning = 24,
  volley = 58
export const slope = (x: number) => surface - ((x - foot) / (jetty - foot)) * (surface - pier)

export class Channel extends Run {
  readonly turret = bot(muzzle, surface - 13, 'turret')
  readonly yard: boolean
  readonly squads: Squad[] = []
  readonly platforms = [deck(span, terrace, 96), deck(1032, pier - 47, 114), deck(1280, pier - 55, 111)]
  get gateX() {
    return this.exitX
  }
  protected override exitX = lockX
  protected override floorY = pier
  override decks = [
    deck(-10, pier, edge + 10),
    { ...deck(span + 96, pier, lockX - span + 4), solid: true },
    ...this.platforms,
    deck(edge, pier, gap),
  ]
  override items = [{ x: span + 56, y: terrace - 17 }]
  override bots = [
    bot(312, pier - 11),
    this.turret,
    bot(979, pier - 11),
    bot(1087, 87, 'flyer'),
    bot(1216, pier - 11),
    bot(1341, pier - 66),
    bot(1450, 90, 'flyer'),
    bot(lockX, pier - 16, 'lock'),
  ]
  override scanners = []
  bridge = 0
  mode: 'land' | 'swim' | 'ramp' = 'land'
  wetTicks = 0
  submerged = false
  splashX = 0
  splashTime = 0
  private returnToBank = false

  constructor(cue?: (c: Cue) => void, yard = false) {
    super(cue)
    this.yard = yard
    if (yard) {
      this.exitX = yardExit
      const training = deck(360, pier - 44, 112)
      const high = [
        deck(1848, pier - 44, 115),
        deck(2014, pier - 61, 108),
        deck(2472, pier - 51, 110),
        deck(2708, pier - 43, 99),
        deck(2860, pier - 69, 126),
        deck(3140, pier - 48, 115),
        training,
      ]
      for (const d of [training, this.platforms[1], high[0], high[2], high[4]]) this.squads.push(new Squad(d))
      this.platforms.push(...high)
      this.decks[1].w += yardExit - lockX
      this.decks.splice(-1, 0, ...high)
      this.bots.splice(
        -1,
        1,
        bot(1290, pier - 13, 'hatch'),
        bot(1700, pier - 13, 'guard'),
        bot(2070, pier - 5, 'saw'),
        bot(2366, pier - 13, 'guard'),
        bot(2465, 72, 'flyer'),
        bot(2730, pier - 13, 'hatch'),
        bot(2916, pier - 5, 'saw'),
        bot(3250, pier - 13, 'guard'),
        bot(yardExit, pier - 16, 'lock'),
      )
      for (const e of this.bots) {
        if (e.kind === 'flyer') e.timer = 48
        if (e.kind === 'guard') {
          e.y = e.base - railHeight
          e.timer = 0
        }
      }
    }
    this.player.y = pier
    this.bots[0].timer = 66
    const gate = this.bots.at(-1)!
    gate.max = gate.hp = 14
  }

  get broken() {
    return this.bridge > warning
  }

  get aiming() {
    return this.turret.hp > 0 && this.mode === 'swim' && this.wetTicks >= 13 && this.wetTicks < volley
  }

  get danger() {
    return (
      this.aiming || this.bullets.some((b) => b.hostile && b.y === surface - 13 && b.x >= this.player.x - 7)
    )
  }

  protected override scan() {
    const p = this.player
    if (this.bridge || p.x >= edge - 150) {
      if (++this.bridge === 1) this.cue('hit')
      if (this.bridge === warning + 1) {
        // Only the middle deck disappears. All standing indices stay stable.
        this.decks.pop()
        this.cue('snap')
        this.shake = 6
        for (const x of [edge, span]) this.burst(x, pier, '#ffbf51', 13)
      }
      if (this.bridge === warning + 17) {
        this.cue('splash')
        this.burst(edge + gap / 2, water, '#94edff', 16)
      }
    }
    if (this.mode === 'land' && !p.respawn) {
      for (const squad of this.squads) {
        if (squad.door > jetty && p.x < jetty) continue
        const runner = squad.advance(p.x)
        if (runner) this.bots.push(runner)
      }
    }
    if (this.mode !== 'swim' || p.respawn) return
    if (++this.wetTicks === volley && this.turret.hp) {
      this.cue('bolt')
      this.bullets.push({ x: muzzle, y: surface - 13, vx: -3.15, vy: 0, hostile: true })
    }
  }

  protected override canFire() {
    return this.mode === 'land' || (this.mode === 'swim' && this.player.y <= surface && !this.submerged)
  }

  protected override hits(b: Vector, e: Bot) {
    const dx = Math.abs(b.x - e.x),
      dy = Math.abs(b.y - e.y)
    if (e.kind === 'turret') return dx <= 9 && dy <= 6
    if (e.kind === 'saw') return dx <= 10 && dy <= 5
    if (e.kind === 'guard' || e.kind === 'runner') return dx <= 8 && dy <= 13
    if (e.kind === 'hatch') return hatchOpen(e) && dx <= 11 && dy <= 9
    return super.hits(b, e)
  }

  override gun() {
    const shot = super.gun()
    // The muzzle protrudes 15px. Don't spawn a shot beyond an adjacent gun housing.
    const p = this.player
    if (this.mode === 'swim' && this.turret.hp && p.dir === 1 && p.x <= muzzle && shot.y === this.turret.y)
      shot.x = Math.min(shot.x, muzzle - 7)
    return shot
  }

  protected override tickBot(e: Bot) {
    if (e.kind === 'turret') {
      if (e.flash) e.flash--
      return
    }
    // The far sentry cannot shoot a swimmer or cover the ladder from offscreen.
    if (this.mode !== 'land' || (e.anchor > jetty && this.player.x < span + 46)) return
    if (e.kind === 'hatch') {
      if (e.flash) e.flash--
      if (!e.active && e.x - this.player.x < 310) {
        e.active = true
        e.timer = 0
      }
      if (!e.active || e.x < this.camera + 14 || e.x > this.camera + 465) return
      e.dir = this.player.x > e.x ? 1 : -1
      const phase = ++e.timer % hatchPeriod
      if (phase === hatchShot || phase === hatchShot + 22) {
        this.bullets.push({ x: e.x + 12 * e.dir, y: e.y - 3, vx: e.dir * 2.65, vy: 0, hostile: true })
        this.cue('bolt')
      }
      return
    }
    if (e.kind === 'guard' || e.kind === 'saw' || e.kind === 'runner') {
      this.patrol(e)
      return
    }
    super.tickBot(e)
  }

  private patrol(e: Bot) {
    const p = this.player
    if (e.flash) e.flash--
    if (e.kind === 'runner') {
      rush(e, pier)
      if (e.x < (e.anchor > jetty ? jetty : 0)) {
        e.hp = 0
        return
      }
    } else if (e.kind === 'guard') {
      // The opening round follows the marked diagonal. No tracking after release.
      if (!e.active && e.anchor - p.x < 294) {
        e.active = true
        e.timer = 0
      }
      if (!e.active) return
      e.timer++
      if (e.timer === railShot && e.x <= this.camera + 465 && e.x > p.x) {
        this.bullets.push({ x: e.x - 15, y: e.y + 4, ...railRound, hostile: true })
        this.cue('bolt')
      }
      if (e.timer <= railShot) return
      const age = e.timer - railShot
      e.y = e.base - railHeight * Math.max(0, 1 - (age / dropTicks) ** 2)
      const phase = age % 128
      if (phase <= 50 && e.x > p.x + 52) e.x -= 1.52
      if (phase < 65) e.dir = p.x > e.x ? 1 : -1
      if (
        (phase === 79 || phase === 93) &&
        Math.abs(p.x - e.x) < 320 &&
        e.x > this.camera + 15 &&
        e.x <= this.camera + 465
      ) {
        this.bullets.push({ x: e.x + e.dir * 14, y: e.y - 3, vx: e.dir * 2.65, vy: 0, hostile: true })
        this.cue('bolt')
      }
    } else {
      if (!e.active && e.x - p.x < 246) {
        e.active = true
        e.timer = 38
      }
      if (!e.active) return
      if (e.timer > 0) e.timer--
      else e.x -= 2.25
      if (e.x < jetty + 8) {
        e.hp = 0
        return
      }
    }
    const bottom = e.kind === 'saw' ? e.y + 5 : e.y + 13
    const top = e.kind === 'saw' ? e.y - 5 : e.y - 13
    if (Math.abs(p.x - e.x) < 13 && p.y > top && p.y - (p.crouch ? 10 : 23) < bottom) this.hurt()
  }

  protected override hurt() {
    const p = this.player
    if (p.invincible || this.finish) return
    super.hurt()
    if (this.mode !== 'land' || (p.y > pier && p.x > edge && p.x < jetty)) this.returnToBank = true
  }

  protected override travel(input: Input) {
    const p = this.player
    if (this.splashTime) this.splashTime--
    if (this.returnToBank) {
      this.returnToBank = this.submerged = false
      this.mode = 'land'
      this.wetTicks = 0
      Object.assign(p, {
        x: edge - 82,
        y: pier,
        vy: 0,
        support: 0,
        dir: 1,
        axis: 0,
        angle: 0,
        buffer: 0,
        spin: 0,
        grace: 5,
        crouch: false,
        invincible: 62,
      })
      this.bullets = []
      return
    }
    const landing = this.mode === 'land'
    if (landing) {
      super.travel(input)
      if (p.y < surface) return
      this.mode = 'swim'
      this.wetTicks = 0
      this.splashX = p.x
      this.splashTime = 26
      p.y = surface
      this.burst(p.x, water, '#92e6fc', 14)
      this.cue('splash')
    }
    // Water and ladder inputs consume jump immediately, including on the exit frame.
    const { x, y } = input
    p.buffer = p.grace = p.vy = p.spin = 0
    p.support = -1
    p.crouch = false
    p.axis = x
    if (x) {
      p.dir = x
      p.stride += 0.19
    }
    const speed = landing ? 0 : this.mode === 'ramp' ? 1.75 : 1.34
    p.x = clamp(p.x + x * speed, edge + 7, jetty)
    p.angle = y < 0 ? Math.atan2(-1, x) : p.dir === 1 ? 0 : Math.PI
    if (p.x >= foot) {
      this.mode = 'ramp'
      this.submerged = false
      p.y = Math.max(slope(p.x), p.y - 3.5)
      if (p.x >= jetty && p.y <= pier) {
        this.mode = 'land'
        p.support = 1
        p.grace = 5
      }
      return
    }
    this.mode = 'swim'
    const dive = y > 0
    if (this.submerged !== dive) this.cue(dive ? 'dive' : 'rise')
    this.submerged = dive
    p.y = clamp(p.y + (dive ? 3 : -3), surface, surface + 24)
  }
}
