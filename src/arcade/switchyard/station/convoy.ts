import { type Supply, type Cue, type Run, clamp } from '../world.ts'

export const distance = { freight: 840, tunnel: 770 }
type Passage = keyof typeof distance
type Enemy = 'runner' | 'guard' | 'ram' | 'cannon'
type Kind = Enemy | 'drone' | 'drop'
type Wave = [number, Enemy, number] | [number, 'drone', number, Supply]
// Distances along each stretch. A blocked lane delays new arrivals,
// but existing enemies and projectiles keep moving in real time.
const waves: Record<Passage, Wave[]> = {
  freight: [
    [1, 'runner', -1],
    [18, 'drone', 100, 'M'],
    [60, 'guard', -106],
    [132, 'ram', 0],
    [198, 'runner', 1],
    [248, 'guard', 108],
    [284, 'drone', -100, 'R'],
    [324, 'runner', -1],
    [397, 'ram', 0],
    [445, 'cannon', -95],
    [494, 'runner', 1],
    [548, 'drone', 100, 'S'],
    [581, 'guard', -115],
    [612, 'ram', 0],
    [663, 'runner', -1],
  ],
  tunnel: [
    [1, 'cannon', 100],
    [8, 'guard', -112],
    [53, 'runner', 1],
    [110, 'drone', -90, 'F'],
    [168, 'ram', 0],
    [212, 'guard', 105],
    [274, 'runner', -1],
    [316, 'cannon', -105],
    [380, 'ram', 0],
    [407, 'runner', 1],
    [458, 'guard', -110],
    [470, 'drone', 95, 'L'],
    [533, 'runner', -1],
    [570, 'ram', 0],
    [640, 'cannon', 90],
    [702, 'runner', 1],
  ],
}
const stats = {
  runner: [3, 20],
  guard: [5, 25],
  ram: [7, 31],
  cannon: [11, 34],
  drone: [2, 26],
  drop: [1, 24],
}
export type Actor = {
  kind: Kind
  x: number
  z: number
  h: number
  age: number
  dropSpeed: number
  side: number
  hp: number
  max: number
  radius: number
  aim: number
  flash: number
  code?: Supply
}
export type Obstacle = {
  kind: 'box' | 'press' | 'cable' | 'bolt' | 'shell' | 'ram'
  x: number
  z: number
  vx: number
  speed: number
  h: number
  radius: number
}
type Shot = { x: number; z: number; damage: number }
type Spark = { x: number; z: number; h: number; age: number; size: number }

function create([, kind, x, code]: Wave, player: number): Actor {
  const [hp, radius] = stats[kind]
  const side = Math.sign(x)
  if (kind === 'runner') x = side * 156
  if (kind === 'ram') x = clamp(Math.round(player / 88) * 88, -88, 88)
  return {
    kind,
    code,
    x,
    side,
    z: 330,
    dropSpeed: 0,
    age: 0,
    h: kind === 'drone' ? 70 : 38,
    hp,
    max: hp,
    radius,
    aim: 0,
    flash: 0,
  }
}
// Aim is fixed at the beginning of the warning. Guards expose their
// visors before firing, then withdraw behind steel.
export function charge(a: Actor) {
  const t = a.age
  switch (a.kind) {
    case 'runner':
      return t % 126 >= 45 && t % 126 < 81 ? (t % 126) - 44 : 0
    case 'guard':
      return t % 126 >= 49 && t % 126 < 85 ? (t % 126) - 48 : 0
    case 'cannon':
      return t % 142 >= 31 && t % 142 < 67 ? (t % 142) - 30 : 0
    default:
      return 0
  }
}
export function armored(a: Actor) {
  return a.kind === 'guard' && (a.age % 126 < 22 || a.age % 126 > 100)
}
export class Convoy {
  actors: Actor[] = []
  pickup?: { code: Supply; age: number }
  kills = 0
  private cue: (id: Cue) => void
  constructor(cue: (id: Cue) => void) {
    this.cue = cue
  }

  // Process nearest contacts first. Vertical aim follows the selected lane
  // just like the far signals. Shots cannot travel through closed cover.
  hit(s: Shot, prev: number, bursts: Spark[]) {
    for (const a of this.actors) {
      if (
        !a.hp ||
        a.z <= 0 ||
        (a.kind === 'drone' && a.age > 150) ||
        a.kind === 'drop' ||
        prev >= a.z + 3.2 ||
        s.z < a.z ||
        Math.abs(s.x - a.x) >= a.radius
      )
        continue
      if (armored(a)) {
        this.cue('ricochet')
      } else {
        a.flash = 4
        a.hp = Math.max(0, a.hp - s.damage)
        this.cue(a.hp ? 'hit' : 'break')
      }
      bursts.push({ x: a.x, z: a.z, h: a.h, age: 0, size: a.hp ? 6 : 27 })
      if (!a.hp && a.kind === 'drone') {
        a.kind = 'drop'
        a.dropSpeed = Math.max(2.1, a.z / 90)
        a.age = 0
        a.hp = 1
        this.cue('snap')
      } else if (!a.hp) this.kills++
      return true
    }
    return false
  }
  // Reserve one crossing lane and one emplacement on either side.
  // An occupied slot is never overwritten by the next wave.
  canAdvance(section: Passage, t: number) {
    const pending = waves[section].find((w) => w[0] === t)
    if (!pending) return true
    const [, kind, x] = pending
    if (kind === 'runner') return !this.actors.some((a) => a.kind === 'runner')
    if (kind === 'guard' || kind === 'cannon')
      return !this.actors.some((a) => (a.kind === 'guard' || a.kind === 'cannon') && a.side === Math.sign(x))
    return true
  }
  update(section: Passage, t: number | undefined, x: number, shots: Obstacle[]) {
    if (t !== undefined)
      for (const wave of waves[section]) if (wave[0] === t) this.actors.push(create(wave, x))
    for (const a of this.actors) {
      const tick = ++a.age
      if (a.flash) a.flash--
      switch (a.kind) {
        case 'runner':
          a.z = Math.max(138, a.z - 3.2)
          if (!charge(a)) {
            a.x -= a.side * 2.75
            if (a.x * a.side <= -116) a.side *= -1
          }
          break
        case 'ram':
          a.z -= 2.65
          if (tick < 52) a.x += clamp(x - a.x, -1.35, 1.35)
          break
        case 'guard':
          a.z = Math.max(210, a.z - 3)
          break
        case 'cannon':
          a.z = Math.max(230, a.z - 2.1)
          break
        case 'drone':
          a.z = Math.max(144, a.z - 3)
          a.h = 78 + 5 * Math.sin(tick * 0.1) + Math.pow(Math.max(0, tick - 146), 2) * 0.32
          if (a.h > 335) a.hp = 0
          break
        case 'drop':
          a.h = Math.max(18, a.h - 2.4)
          a.z -= a.dropSpeed
          break
      }
      const lock = charge(a)
      if (lock === 1) a.aim = x
      if (lock === 36) {
        const heavy = a.kind === 'cannon'
        const speed = heavy ? 3 : 3.5
        this.cue(heavy ? 'fireball' : 'bolt')
        shots.push({
          kind: heavy ? 'shell' : 'bolt',
          x: a.x,
          z: a.z,
          h: heavy ? 14 : 32,
          radius: heavy ? 17 : 9,
          speed,
          vx: ((a.aim - a.x) * speed) / a.z,
        })
      }
    }
    this.actors.sort((a, b) => a.z - b.z)
  }
  finish(run: Run, x: number, height: number, shots: Obstacle[]) {
    const p = run.player
    const reach = run.rules.pickup
    for (const a of this.actors) {
      if (!a.hp) continue
      if (a.kind === 'ram' && a.z <= 0 && a.z > -2.65)
        shots.push({ kind: 'ram', x: a.x, z: 1, speed: 1, h: 50, radius: a.radius, vx: 0 })
      if (a.z < 0 || p.respawn || Math.abs(a.x - x) > (a.radius + 9) * reach) continue
      if (a.kind === 'drop' && a.z < 38 * reach && height < 38 * reach && a.code) {
        if (a.code === 'R') p.rapid = true
        else p.weapon = a.code
        this.pickup = { code: a.code, age: 0 }
        this.cue(a.code === 'R' ? 'rapid' : 'pickup')
        a.hp = 0
      }
    }
    run.kills += this.kills
    this.kills = 0
    // After crossing the player's plane, let the sprite leave below
    // the camera without allowing a second impact or a late pickup.
    this.actors = this.actors.filter((a) => a.hp && a.z > -129)
  }
}
