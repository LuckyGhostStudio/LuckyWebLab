import { clamp, touchJumpTicks, type Cue, type Input, type Run, type Weapon } from '../world.ts'

export const range = 340
export type Pose = { x: number; jump: number; height: number }
export type Shot = {
  origin: number
  x: number
  z: number
  h: number
  vx: number
  speed: number
  damage: number
  gun: Weapon
  start: number
  aimZ: number
  aimH: number
}
export type Burst = { x: number; z: number; h: number; age: number; size: number }

export function lateral(r: Pose, p: Run['player'], input: Input, cue: (id: Cue) => void) {
  p.axis = input.x
  p.crouch = input.y > 0 && !r.jump
  r.x = clamp(r.x + input.x * (p.crouch ? 2.1 : 3.8), -134, 134)
  // Station and boiler use a countdown instead of platform collisions.
  if (input.touch && input.jump) p.buffer = touchJumpTicks
  if (!r.jump && (input.jump || p.buffer)) {
    p.buffer = 0
    r.jump = 46
    p.crouch = false
    cue('jump')
  } else if (p.buffer) p.buffer--
  if (r.jump) r.jump--
  r.height = (56 * r.jump * (46 - r.jump)) / 529
}

export function fly(s: Shot) {
  s.z += s.speed
  s.x += s.vx
  const fraction = Math.min(1, s.z / range)
  s.h = s.start + (s.aimH - s.start) * Math.min(1, s.z / Math.max(1, s.aimZ))
  if (s.gun === 'F') {
    const arc = fraction * Math.PI * 6
    s.x = s.origin + 11 * Math.sin(arc)
    s.h += 10 * (1 - Math.cos(arc))
  }
}
