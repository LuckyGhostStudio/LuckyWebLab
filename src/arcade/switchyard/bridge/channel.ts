import { Run, deck, bot, clamp, type Bot, type Cue, type Input } from '../world.ts'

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
  lockX = 1630
export const warning = 24,
  volley = 58
export const slope = (x: number) => surface - ((x - foot) / (jetty - foot)) * (surface - pier)

export class Channel extends Run {
  protected override exitX = lockX
  protected override floorY = pier
  override decks = [
    deck(-10, pier, edge + 10),
    { ...deck(span + 96, pier, lockX - span + 4), solid: true },
    deck(span, terrace, 96),
    deck(1032, pier - 47, 114),
    deck(1280, pier - 55, 111),
    deck(edge, pier, gap),
  ]
  override items = [{ x: span + 56, y: terrace - 17 }]
  override bots = [
    bot(312, pier - 11),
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

  constructor(cue?: (c: Cue) => void) {
    super(cue)
    this.player.y = pier
    this.bots[0].timer = 66
    const gate = this.bots.at(-1)!
    gate.max = gate.hp = 14
  }

  get broken() {
    return this.bridge > warning
  }

  get aiming() {
    return this.mode === 'swim' && this.wetTicks >= 13 && this.wetTicks < volley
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
    if (this.mode !== 'swim' || p.respawn) return
    if (++this.wetTicks === volley) {
      this.cue('bolt')
      this.bullets.push({ x: muzzle, y: surface - 13, vx: -3.15, vy: 0, hostile: true })
    }
  }

  protected override canFire() {
    return this.mode === 'land' || (this.mode === 'swim' && this.player.y <= surface && !this.submerged)
  }

  protected override tickBot(e: Bot) {
    // The far sentry cannot shoot a swimmer or cover the ladder from offscreen.
    if (this.mode !== 'land' || (e.anchor > jetty && this.player.x < span + 46)) return
    super.tickBot(e)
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
