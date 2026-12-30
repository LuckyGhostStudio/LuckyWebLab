import type { Bot, Bullet, Deck, Run, Vector, Supply } from '../world.ts'

export const labels = { P: '脉冲枪', M: '机枪', S: '散射枪', L: '激光枪', F: '螺旋火球', R: '快速弹' }
export const tint = { P: '#ffbe54', S: '#43ffea', M: '#c0ff60', F: '#ff964b', L: '#baabff', R: '#ffdf55' }
const spec = {
  P: { delay: 7, speed: 6.8, damage: 1 },
  M: { delay: 4, speed: 8.2, damage: 1 },
  S: { delay: 10, speed: 6.8, damage: 1 },
  F: { delay: 12, speed: 6.3, damage: 2 },
  L: { delay: 19, speed: 9.5, damage: 3 },
}
export function volleyFor(p: Run['player'], origin: Vector): Bullet[] {
  const { weapon, rapid } = p
  const { delay, speed, damage } = spec[weapon]
  p.cooldown = delay
  p.flash = 4
  const v = speed * (rapid ? 1.35 : 1)
  return (weapon === 'S' ? [-0.32, -0.16, 0, 0.16, 0.32] : [0]).map((offset) => {
    const a = p.angle + offset
    return {
      ...origin,
      hostile: false,
      weapon,
      damage,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      pierce: weapon === 'L' ? new Set<Bot>() : undefined,
      trail: weapon === 'F' ? [] : undefined,
      distance: 0,
    }
  })
}

// Add a circular offset in the local aim frame. Parameterize it by distance
// so rapid fire keeps the same loop radius. Sweep fast rounds in substeps.
export function advanceRound(b: Bullet, resolve: (q: Bullet) => boolean) {
  const speed = Math.hypot(b.vx, b.vy)
  const steps = b.weapon === 'F' ? 4 : speed > 7 ? 2 : 1
  if (b.trail) {
    b.trail.unshift({ x: b.x, y: b.y })
    if (b.trail.length > 10) b.trail.pop()
  }
  for (let i = 0; i < steps; i++) {
    const d = b.distance ?? 0
    const next = d + speed / steps
    let advance = 1 / steps,
      arc = 0
    if (b.weapon === 'F') {
      advance += (14 * (Math.cos(d * 0.086) - Math.cos(next * 0.086))) / speed
      arc = (14 * (Math.sin(next * 0.086) - Math.sin(d * 0.086))) / speed
    }
    b.x += b.vx * advance - b.vy * arc
    b.y += b.vy * advance + b.vx * arc
    b.distance = next
    if (!resolve(b)) return false
  }
  return true
}

export class Carrier {
  age = 0
  mode: 'waiting' | 'live' | 'falling' | 'landed' | 'gone' = 'waiting'
  x: number
  y: number
  vy = 0
  vx = 0
  support?: Deck
  readonly code: Supply
  readonly kind: 'box' | 'drone'
  readonly home: number
  readonly height: number
  constructor(code: Supply, kind: 'box' | 'drone', home: number, height: number) {
    this.code = code
    this.kind = kind
    this.home = home
    this.height = height
    this.x = home
    this.y = height
  }
  get open() {
    return this.mode === 'live' && (this.kind === 'drone' || (this.age - 1) % 156 < 120)
  }
  hit(q: Vector) {
    if (!this.open || Math.abs(q.x - this.x) > 12 || Math.abs(q.y - this.y) > 10) return false
    this.mode = 'falling'
    this.vy = -3.6
    this.vx = this.kind === 'drone' ? -0.5 : 0.44
    return true
  }
  update(p: Run['player'], decks: Deck[], pickup = 1) {
    if (this.mode === 'gone') return
    if (this.mode === 'waiting') {
      if (this.home - p.x > (this.kind === 'box' ? 344 : 312)) return
      this.mode = 'live'
    }
    if (this.mode === 'live') {
      this.age++
      if (this.kind === 'drone') {
        this.x -= 1.12
        this.y = this.height + Math.sin(this.age * 0.057) * 14
        if (this.x < this.home - 490) this.mode = 'gone'
      }
      return
    }
    if (this.mode === 'falling') {
      const old = this.y
      this.x += this.vx
      this.vy = Math.min(6, this.vy + 0.23)
      this.y += this.vy
      if (this.vy >= 0) {
        for (const d of decks) {
          if (this.x < d.x || this.x > d.x + d.w || old > d.y - 10 + 1 || this.y < d.y - 10) continue
          this.support = d
          this.mode = 'landed'
          break
        }
        if (this.y > 240) this.mode = 'gone'
      }
    }
    if (this.support) this.y = this.support.y - 10
    if (!p.respawn && Math.abs(p.x - this.x) < 14 * pickup && Math.abs(p.y - 13 - this.y) < 17 * pickup) {
      this.mode = 'gone'
      return this.code
    }
  }
}
export function supplies() {
  return [
    new Carrier('M', 'box', 448, 111),
    new Carrier('F', 'box', 1055, 108),
    new Carrier('R', 'drone', 1570, 140),
    new Carrier('L', 'drone', 1950, 90),
    new Carrier('M', 'box', 2493, 104),
    new Carrier('F', 'drone', 3620, 105),
    new Carrier('R', 'box', 4060, 94),
    new Carrier('L', 'box', 4845, 106),
    new Carrier('M', 'drone', 5650, 119),
    new Carrier('R', 'drone', 6680, 140),
  ]
}
