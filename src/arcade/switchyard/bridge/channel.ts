import { Pilot, floor as cabinFloor, room as cabinRoom } from '../pilot/helm.ts'
import { Anchor, bow, floor, room as anchorRoom } from '../anchor/deck.ts'
import { Well } from '../shaft/well.ts'
import { Street, valveX } from '../street/tide.ts'
import { Fleet, finishX, farY, nearY } from '../viaduct/fleet.ts'
import { Rescue } from './rescue.ts'
import { Impacts } from './impacts.ts'
import { reinforce, sight, warningTicks, type Sight } from './defense.ts'
import { advanceRound, volleyFor, supplies, labels, tint } from './arsenal.ts'
import {
  Run,
  width,
  height,
  type Bullet,
  deck,
  bot,
  clamp,
  type Bot,
  type Cue,
  type Input,
  type Supply,
  type Vector,
} from '../world.ts'
import {
  Winch,
  room,
  stopLine,
  exit,
  spindle,
  coreY,
  departureTicks,
  extension,
  updateTrap,
  trapWarning,
  platformY,
  type Extension,
} from './stage.ts'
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
export const pier = platformY,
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

export { startingLives } from './rescue.ts'

export class Channel extends Run {
  pilot?: Pilot
  anchor?: Anchor
  shaft?: Well
  street?: Street
  fleet?: Fleet
  mill?: import('../boiler/mill.ts').Mill
  rail?: import('../station/rail.ts').Rail
  readonly rescue = new Rescue()
  readonly impacts = new Impacts()
  private lastRicochet = -10
  readonly sights = new Map<Bot, Sight>()
  readonly turret = bot(muzzle, surface - 13, 'turret')
  readonly carriers: ReturnType<typeof supplies> = []
  readonly yard: boolean
  readonly freight?: Extension
  readonly winch?: Winch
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

  constructor(
    cue?: (c: Cue) => void,
    yard: boolean | 'stage' | 'viaduct' | 'street' | 'shaft' | 'anchor' | 'pilot' = false,
  ) {
    super(cue)
    this.yard = !!yard
    if (yard === 'pilot') {
      const pilot = (this.pilot = new Pilot(this.cue))
      this.exitX = cabinRoom + 413
      this.floorY = this.player.y = cabinFloor
      this.decks = pilot.decks
      this.bots = pilot.bots
      this.items = []
      return
    }
    if (yard === 'anchor') {
      const anchor = (this.anchor = new Anchor(this.cue))
      this.exitX = bow
      this.floorY = this.player.y = floor
      this.decks = anchor.decks
      this.bots = anchor.bots
      this.items = []
      return
    }
    if (yard === 'shaft') {
      const shaft = (this.shaft = new Well(this.cue))
      this.exitX = 500
      this.floorY = 270
      this.player.y = shaft.steps[0].y
      this.decks = shaft.decks
      this.bots = shaft.bots
      this.items = []
      return
    }
    if (yard === 'street') {
      const street = (this.street = new Street(this.cue))
      this.exitX = valveX
      this.floorY = 221
      this.player.y = street.decks[0].y
      this.decks = street.decks
      this.bots = street.bots
      this.items = []
      return
    }
    if (yard === 'viaduct') {
      const fleet = (this.fleet = new Fleet(this.cue))
      this.exitX = finishX + 55
      this.floorY = nearY
      this.player.y = nearY
      this.decks = fleet.decks
      this.bots = fleet.bots
      this.items = []
      return
    }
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
      if (yard === 'stage') {
        this.exitX = exit
        this.winch = new Winch()
        this.carriers = supplies()
        const f = (this.freight = extension())
        this.bots.splice(-1, 1, ...f.bots)
        this.decks[1].w += exit - yardExit
        this.decks.splice(-1, 0, ...f.platforms, ...f.lifts, ...f.crates)
        this.platforms.push(...f.platforms)
        this.squads.push(...f.squads)
        this.items.push(...f.items)
      }
      for (const e of this.bots) {
        if (e.kind === 'flyer') e.timer = 48
        if (e.kind === 'guard') {
          e.y = e.base - railHeight
          e.timer = 0
        }
      }
    }
    this.player.y = pier
    if (this.freight) reinforce(this.bots)
    this.bots[0].timer = 66
    const gate = this.bots.at(-1)!
    if (gate.kind === 'lock') gate.max = gate.hp = 14
  }

  get broken() {
    return this.bridge > warning
  }

  get aiming() {
    return (
      this.turret.hp > 0 &&
      this.mode === 'swim' &&
      this.waterPhase >= (this.freight ? 6 : 13) &&
      this.waterPhase < this.waterShot &&
      (!this.freight || this.player.x < muzzle - 35)
    )
  }

  private get waterShot() {
    return this.freight ? 44 : volley
  }

  private get waterPhase() {
    return this.freight ? this.wetTicks % 106 : this.wetTicks
  }

  get danger() {
    return (
      this.aiming || this.bullets.some((b) => b.hostile && b.y === surface - 13 && b.x >= this.player.x - 7)
    )
  }

  override step(input: Input) {
    this.simulate(input)
    if (this.rescue.step(this)) this.cue('pickup')
  }

  private simulate(input: Input) {
    if (this.pilot?.clearing) return this.pilot.ending(this)
    if (this.street && !this.result && !this.finish) this.street.advance(this.tick + 1)
    if (this.mill) return this.mill.step(this, input)
    if (this.rail) return this.rail.step(this, input)
    if (this.fleet && !this.result && !this.finish) this.fleet.advance(this)
    super.step(input)
    // A fatal hit can occur inside the shared bullet filter.
    if ((this.fleet || this.shaft || this.anchor || this.pilot) && this.player.respawn)
      this.bullets.length = 0
    this.impacts.expire(this.tick)
  }

  protected override equip(code: Supply, at: Vector, color: string) {
    if (
      (this.freight || this.fleet || this.street || this.shaft || this.anchor || this.pilot) &&
      (code === 'R' ? this.player.rapid : this.player.weapon === code)
    ) {
      // Picking up the same module never stacks or restarts an upgrade pulse.
      this.burst(at.x, at.y, color, 4)
      return
    }
    super.equip(code, at, color)
  }

  protected override hitFeedback(b: Bullet, e: Bot) {
    if (!this.freight && !this.fleet && !this.street && !this.shaft && !this.anchor && !this.pilot)
      return super.hitFeedback(b, e)
    this.impacts.strike(this.tick, b)
    if (this.pilot && e === this.pilot.pins) this.pilot.damaged(this)
    if (this.anchor?.drums.includes(e)) {
      this.anchor.damaged(this, e)
      if (this.finish) this.exitX = e.x
    }
    if (this.fleet && e === this.fleet.core) this.fleet.damage(this)
    if (this.street && e === this.street.valve) this.street.damaged(this)
    if (this.shaft && e === this.shaft.pump) this.shaft.damaged()
    if (e.hp) return
    if (this.shaft && e === this.shaft.pump) {
      this.exitX = e.x
      this.floorY = e.y + 42
    }
    if (this.fleet && e === this.fleet.core) {
      this.exitX = e.x
      this.floorY = farY
    }
    if (e.kind === 'runner' || e.kind === 'guard')
      this.impacts.add(this.tick, 'fall', e, Math.sign(b.vx) || 1)
    else this.impacts.add(this.tick, 'wreck', e, e.kind === 'saw' ? 0.7 : 1)
  }

  protected override scan() {
    const p = this.player
    const pickup = this.rules.pickup
    if (this.shaft) {
      this.camera = 0
      if (p.respawn) return
      if (this.shaft.scan(this)) this.hurt()
    }
    if (this.street || this.shaft || this.anchor || this.pilot) {
      this.street?.updatePressure(this)
      for (const e of this.sights.keys()) if (!e.hp) this.sights.delete(e)
      if (p.respawn) return
      if (this.street?.hazard(this) || this.anchor?.scan(this) || this.pilot?.scan(this)) this.hurt()
      for (const box of (this.shaft ?? this.pilot ?? this.anchor ?? this.street!).boxes) {
        if (!p.respawn && !box.taken && Math.abs(p.x - box.x) < 14 * pickup && Math.abs(p.y - 13 - box.y) < 17 * pickup) {
          box.taken = true
          this.equip(box.code, box, tint[box.code])
        }
      }
      return
    }
    if (this.fleet) {
      const f = this.fleet
      f.land(this)
      if (p.respawn) return
      if (p.y > 252) {
        // A second fall during respawn protection must still return to a roof.
        if (p.invincible) f.restore(this)
        else this.hurt()
        return
      }
      if (f.shock(this) || f.press?.hits(p.x, p.y, farY)) this.hurt()
      if (f.roller && Math.abs(p.x - f.roller.x) < 13 * this.rules.target && p.y >= f.roller.y - 5 && p.y <= f.roller.y + 25)
        this.hurt()
      if (p.respawn) return
      for (const gift of f.boxes) {
        const d = f.decks[gift.car],
          x = d.x + gift.at
        if (!gift.taken && Math.abs(x - p.x) < 15 * pickup && Math.abs(d.y - p.y) < 18 * pickup) {
          this.equip(gift.code, { x, y: d.y - 14 }, tint[gift.code])
          gift.taken = true
        }
      }
      return
    }
    const w = this.winch
    if (w && (w.engaged || p.x >= room + 150)) {
      this.camera = room
      if (!w.engaged) {
        this.sights.clear()
        this.bullets.length = this.bots.length = 0
        w.resetCycle()
        this.cue('snap')
      }
      const struck = w.advance(p, this.rules.warningLead)
      if (w.age === 0 && (w.phase === 'roll' || w.phase === 'wire')) this.cue('snap')
      if (w.age === 0 && w.phase === 'mark') this.cue('snap')
      if (w.age === 0 && w.phase === 'flight') this.cue('bolt')
      if (w.age === 0 && w.phase === 'blast') {
        this.burst(room + w.target, pier - 6, '#ff7124', 28)
        this.shake = 4
        this.cue('break')
      }
      if (struck) this.hurt()
      if (w.phase === 'depart') {
        if (w.age < 55 && w.age % 8 === 0) {
          this.shake = 4
          this.cue('break')
          // The falling machinery moves to the right as it breaks up.
          const x = spindle + w.slide + Math.sin(w.age) * 34
          const y = coreY + Math.cos(w.age * 0.75) * 34
          this.impacts.add(this.tick, 'wreck', { x, y }, 1.35)
          this.burst(x, y, '#ffae46', 16)
        }
        if (w.age === 92) this.cue('jump')
        if (w.age === 134) this.cue('bolt')
        if (w.age >= departureTicks) this.result = 'won'
      }
      return
    }
    for (const e of this.sights.keys()) if (!e.hp) this.sights.delete(e)
    for (const carrier of this.carriers) {
      const code = carrier.update(p, this.decks, pickup)
      if (code) this.equip(code, carrier, tint[code])
    }
    if (this.freight && !p.respawn)
      for (const t of this.freight.traps) {
        if (updateTrap(t, p)) this.hurt()
        if (t.age === trapWarning) this.cue('snap')
      }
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
    this.wetTicks++
    if (this.waterPhase === this.waterShot && this.turret.hp && (!this.freight || p.x < muzzle - 35)) {
      this.cue('bolt')
      this.bullets.push({ x: muzzle, y: surface - 13, vx: -3.15, vy: 0, hostile: true })
    }
  }

  protected override canFire() {
    if (this.street) return this.mode === 'land' || (!this.submerged && this.player.y <= this.street.line + 7)
    if (this.winch?.phase === 'depart') return false
    return this.mode === 'land' || (this.mode === 'swim' && this.player.y <= surface && !this.submerged)
  }

  override get weaponName() {
    return labels[this.player.weapon]
  }
  protected override shoot() {
    if (!this.freight && !this.fleet && !this.street && !this.shaft && !this.anchor && !this.pilot)
      return super.shoot()
    const p = this.player
    this.cue(({ P: 'shoot', M: 'machine', S: 'fan', L: 'laser', F: 'fireball' } as const)[p.weapon])
    this.bullets.push(...volleyFor(p, this.gun()))
  }
  override get progress() {
    if (this.pilot)
      return this.pilot.engaged ? 0.76 + 0.24 * this.pilot.progress : 0.76 * (this.camera / cabinRoom)
    if (this.anchor)
      return this.anchor.engaged ? 0.84 + this.anchor.progress * 0.16 : 0.84 * (this.camera / anchorRoom)
    return this.mill?.progress ?? this.shaft?.progress
  }
  // Rendering can keep sprites alive beyond the edge. Combat uses the actual
  // viewport, including the intermediate camera positions on the climb.
  private inView(point: Vector) {
    const x = point.x - this.camera
    const y = point.y + (this.shaft?.rise ?? 0)
    return x >= 0 && x < width && y >= 0 && y < height
  }
  protected override shotVisible(b: Bullet) {
    if (this.shaft) return b.x > 0 && this.inView(b)
    return super.shotVisible(b) && (b.hostile || this.inView(b))
  }
  protected override tickShot(b: Bullet) {
    return b.weapon ? advanceRound(b, (q) => this.resolveShot(q)) : super.tickShot(b)
  }
  protected override intercept(b: Bullet) {
    if (this.pilot && !this.pilot.engaged) {
      // Closed bulkheads stop fire from both sides. Only the red socket accepts damage.
      for (const gate of this.pilot.relays) {
        if (!gate.hp || Math.abs(b.x - gate.x) > 9) continue
        if (!b.hostile && !b.pierce?.has(gate) && Math.abs(b.y - gate.y) <= 9) return false
        if (!b.hostile) this.impacts.strike(this.tick, b, true)
        return true
      }
    }
    if (this.pilot?.engaged && !b.hostile) {
      if (this.pilot.stop(b)) {
        this.burst(b.x, b.y, '#5fffea', 18)
        return true
      }
      if (this.pilot.shielded(b)) {
        this.impacts.strike(this.tick, b, true)
        if (this.tick - this.lastRicochet > 14) {
          this.cue('ricochet')
          this.lastRicochet = this.tick
        }
        return true
      }
    }
    if (this.anchor && !b.hostile) {
      if (this.anchor.release(b)) {
        this.burst(b.x, b.y, '#52ffe5', 16)
        return true
      }
      if (
        this.anchor.engaged &&
        this.anchor.drums.some(
          (e, i) => e.hp && !this.anchor!.open(i) && Math.hypot(b.x - e.x, b.y - e.y) < 19,
        )
      ) {
        this.impacts.strike(this.tick, b, true)
        if (this.tick - this.lastRicochet > 12) {
          this.cue('ricochet')
          this.lastRicochet = this.tick
        }
        return true
      }
    }
    if (this.shaft) {
      if (!this.shaft.intercept(b)) return false
      this.burst(b.x, b.y, '#ffdd60', 14)
      return true
    }
    if (this.street) {
      if (!this.street.blocks(b)) return false
      this.burst(b.x, b.y, b.y > this.street.line ? '#94edff' : '#ffbf65', 3)
      return true
    }
    if (this.fleet) {
      if (this.fleet.blocks(b)) {
        this.burst(b.x, b.y, '#ffbf65', 2)
        return true
      }
      if (!b.hostile && this.fleet.shield && super.hits(b, this.fleet.core)) {
        this.impacts.strike(this.tick, b, true)
        if (this.tick - this.lastRicochet > 10) {
          this.cue('ricochet')
          this.lastRicochet = this.tick
        }
        return true
      }
      return false
    }
    if (!this.freight) return false
    for (const d of this.freight.crates) {
      if (b.x >= d.x && b.x <= d.x + d.w && b.y >= d.y && b.y <= pier) {
        this.burst(b.x, b.y, '#ffbf65', 2)
        return true
      }
    }
    if (b.hostile) return false
    for (const carrier of this.carriers) {
      if (!this.inView(carrier) || !carrier.hit(b)) continue
      this.cue('hit')
      this.burst(carrier.x, carrier.y, tint[carrier.code], 12)
      // Supplies never shield an enemy behind them.
    }
    // Include the visible edge of a spiral fireball.
    const contact = this.winch?.impact(b, b.damage, b.weapon === 'F' ? 4 : 0)
    if (!contact) return false
    this.impacts.strike(this.tick, b, contact === 'armor')
    if (contact === 'armor') {
      if (this.tick - this.lastRicochet >= 10) {
        this.cue('ricochet')
        this.lastRicochet = this.tick
      }
    } else this.cue(contact)
    if (contact === 'break' || contact === 'clear') {
      this.impacts.add(this.tick, 'wreck', b, contact === 'clear' ? 1.9 : 1.35)
      this.burst(b.x, b.y, '#ff8531', 20)
      this.shake = 6
    }
    if (contact === 'clear') this.kills++
    return true
  }

  protected override hits(b: Vector, e: Bot) {
    // A hitbox can overlap the screen before its target has entered.
    if (!this.inView(e)) return false
    if (this.shaft) {
      if (e === this.shaft.pump)
        return (
          this.shaft.running &&
          (Math.hypot(b.x - e.x, b.y - e.y) <= 13 ||
            (this.shaft.twin && Math.hypot(b.x - this.shaft.jetX, b.y - e.y) <= 13))
        )
      if (e.kind === 'saw') return Math.hypot(b.x - e.x, b.y - e.y) < 12
    }
    if (this.pilot && e === this.pilot.pins) return this.pilot.hit(b)
    if (this.anchor?.drums.includes(e)) return this.anchor.hit(b, e)
    if (this.street && e === this.street.valve) return Math.hypot(b.x - e.x, b.y - e.y) <= 14
    const dx = Math.abs(b.x - e.x),
      dy = Math.abs(b.y - e.y)
    if (e.kind === 'turret') return dx <= 9 && dy <= (this.pilot ? 9 : 6)
    if (e.kind === 'saw') return dx <= 10 && dy <= 5
    if (e.kind === 'guard' || e.kind === 'runner') return dx <= 8 && dy <= 13
    if (e.kind === 'hatch') return hatchOpen(e) && dx <= 11 && dy <= 9
    return super.hits(b, e)
  }

  override gun() {
    const shot = super.gun()
    // The muzzle protrudes 15px. Don't spawn a shot beyond an adjacent gun housing.
    const p = this.player
    if (
      !this.street &&
      this.mode === 'swim' &&
      this.turret.hp &&
      p.dir === 1 &&
      p.x <= muzzle &&
      shot.y === this.turret.y
    )
      shot.x = Math.min(shot.x, muzzle - 7)
    return shot
  }

  protected override tickBot(e: Bot) {
    if (this.pilot) {
      if (e.kind === 'turret' || e.kind === 'runner') {
        if (this.pilot.enemy(this, e)) this.hurt()
      } else this.sentry(e)
      return
    }
    if (this.anchor) {
      if (this.anchor.drums.includes(e) || e === this.anchor.barrier) {
        if (e.flash) e.flash--
      } else this.sentry(e)
      return
    }
    if (this.shaft) {
      if (this.shaft.enemy(this, e)) this.hurt()
      return
    }
    if (this.street) {
      if (e.kind === 'turret' || e.kind === 'lock') this.street.cannon(this, e)
      else this.sentry(e)
      return
    }
    if (this.fleet) {
      if (this.fleet.enemy(this, e)) this.hurt()
      return
    }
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
      if (!e.active || e.x < this.camera + 14 || e.x > this.camera + 465) {
        this.sights.delete(e)
        if (this.freight) e.timer = 0
        return
      }
      if (!this.sights.has(e)) e.dir = this.player.x > e.x ? 1 : -1
      const phase = ++e.timer % hatchPeriod
      if (phase === hatchShot || phase === hatchShot + warningTicks) {
        if (this.freight && phase !== hatchShot) return this.releaseShot(e)
        if (this.freight) {
          if (this.player.respawn || Math.abs(e.x - this.player.x) < 50 || this.passed(e)) return
          this.acquire(e)
        }
        this.bullets.push({ x: e.x + 12 * e.dir, y: e.y - 3, vx: e.dir * 2.65, vy: 0, hostile: true })
        this.cue('bolt')
      }
      return
    }
    if (e.kind === 'guard' || e.kind === 'saw' || e.kind === 'runner') {
      this.patrol(e)
      return
    }
    if (this.freight && (e.kind === 'rover' || e.kind === 'flyer')) {
      this.sentry(e)
      return
    }
    super.tickBot(e)
  }

  // Do not create a trailing bullet that chases a sprinting player for several screens.
  private passed(e: Bot) {
    return this.player.axis > 0 && this.player.x > e.x
  }
  private acquire(e: Bot) {
    if (!this.passed(e) && Math.abs(this.player.x - e.x) > 65 && !this.player.respawn)
      this.sights.set(e, sight(e, this.player))
  }
  private releaseShot(e: Bot) {
    const shot = this.sights.get(e)
    if (!shot) return
    this.sights.delete(e)
    if (this.player.respawn || Math.hypot(this.player.x - shot.x, this.player.y - 13 - shot.y) < 38) return
    this.bullets.push({ ...shot, hostile: true })
    this.cue('bolt')
  }

  private sentry(e: Bot) {
    const p = this.player,
      air = e.kind === 'flyer'
    if (e.flash) e.flash--
    if (air && !this.sights.has(e)) {
      const x = e.anchor + Math.sin(this.tick / 41) * 28
      const y = e.base + Math.sin((this.tick + e.anchor) / 30) * 20
      e.x += clamp(x - e.x, -1.1, 1.1)
      e.y += clamp(y - e.y, -1.1, 1.1)
    }
    if (!e.active && e.x - p.x < 302) e.active = true
    if (!e.active) return
    if (e.x < this.camera + 14 || e.x > this.camera + 465) {
      this.sights.delete(e)
      e.timer = Math.max(warningTicks + 1, e.timer)
      return
    }
    if (!this.sights.has(e)) e.dir = p.x > e.x ? 1 : -1
    if (Math.abs(p.x - e.x) < 14 * this.rules.target && Math.abs(p.y - (p.crouch ? 5 : 13) - e.y) < (p.crouch ? 12 : 17) * this.rules.target)
      this.hurt()
    if (--e.timer === warningTicks) this.acquire(e)
    if (e.timer === 0) {
      this.releaseShot(e)
      e.timer = air ? 94 : 84
    }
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
        (!this.freight || (!this.passed(e) && Math.abs(p.x - e.x) > 50 && !p.respawn)) &&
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
    if (Math.abs(p.x - e.x) < 13 * this.rules.target && p.y > top && p.y - (p.crouch ? 10 : 23) * this.rules.target < bottom) this.hurt()
  }

  protected override hurt() {
    const p = this.player
    if (p.invincible || this.finish) return
    if (this.freight || this.fleet || this.street || this.shaft || this.anchor || this.pilot)
      this.impacts.add(this.tick, 'hurt', { x: p.x, y: p.y - (p.crouch ? 5 : 13) }, -p.dir)
    super.hurt()
    if (this.shaft) {
      if (p.lives) this.shaft.restore(this)
      return
    }
    if (this.anchor || this.pilot) {
      if (p.lives) (this.pilot ?? this.anchor!).restore(this)
      return
    }
    if (this.street) return
    if (this.fleet) {
      if (p.lives) this.fleet.restore(this)
      return
    }
    if (this.winch?.engaged) {
      this.bullets.length = 0
      if (!p.lives) return
      this.winch.resetCycle()
      Object.assign(p, {
        x: room + 115,
        y: pier,
        dir: 1,
        vy: 0,
        axis: 0,
        spin: 0,
        angle: 0,
        crouch: false,
        support: 1,
      })
    }
    if (this.mode !== 'land' || (p.y > pier && p.x > edge && p.x < jetty)) this.returnToBank = true
  }

  protected override travel(input: Input) {
    if (this.pilot) {
      super.travel(input)
      this.pilot.limit(this)
      return
    }
    if (this.anchor) return this.anchor.travel(this, input, (keys) => super.travel(keys))
    if (this.shaft) return this.shaft.travel(this, input, (keys) => super.travel(keys))
    if (this.street) return this.street.travel(this, input, (keys) => super.travel(keys))
    if (this.fleet) return this.fleet.travel(this.player, input, (keys) => super.travel(keys))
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
        invincible: this.rules.protection || 62,
      })
      this.bullets = []
      return
    }
    const landing = this.mode === 'land'
    if (landing) {
      if (this.winch?.phase === 'depart') {
        this.winch.board(p)
        return
      }
      const oldX = p.x,
        landingSpeed = p.vy
      super.travel(input)
      if (this.winch?.engaged) {
        p.x = clamp(p.x, room + 42, room + stopLine)
        if (oldX === p.x) p.axis = 0
      } else if (this.freight)
        for (const d of this.freight.crates) {
          if (p.y <= d.y) continue
          if (oldX <= d.x - 4 && p.x > d.x - 4) p.x = d.x - 4
          if (oldX >= d.x + d.w + 4 && p.x < d.x + d.w + 4) p.x = d.x + d.w + 4
        }
      if (this.freight && landingSpeed > 3 && p.support >= 0) this.impacts.add(this.tick, 'land', p, p.axis)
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
