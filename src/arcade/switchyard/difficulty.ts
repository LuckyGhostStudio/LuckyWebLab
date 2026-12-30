import type { Run } from './world.ts'

// All times are simulation ticks at 60 Hz. A zero protection override
// keeps the original revival timing for each stage.
export const classic = {
  lifeBoxes: false,
  enemySpeed: 1,
  target: 1,
  pickup: 1,
  keepGun: false,
  protection: 0,
  outlineTicks: 0,
  warningLead: 0,
  steamGrace: 0,
  cableGrace: 0,
}

export const relaxed: typeof classic = {
  lifeBoxes: true,
  enemySpeed: 0.85,
  target: 0.85,
  pickup: 1.3,
  keepGun: true,
  protection: 180,
  outlineTicks: 90,
  warningLead: 9,
  steamGrace: 2,
  cableGrace: 4,
}

// Use the simulation countdown so pause, slow frames and a change of view
// never start a new protection period. Keep each view's original blink cadence.
export function revival({ player, rules }: Run, depth = false) {
  const left = player.invincible
  if (player.respawn) return 'hidden'
  if (!left) return 'normal'
  if (left <= rules.outlineTicks) return 'outline'
  return (depth ? left % 8 < 3 : left % 8 >= 4) ? 'hidden' : 'normal'
}
