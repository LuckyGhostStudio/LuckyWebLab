import type { Bot, Run, Vector } from '../world.ts'

// Only the full stage equips these units. The first sentry gives the player time to try firing.
export function reinforce(bots: Bot[]) {
  const armor = { rover: 6, flyer: 3, hatch: 7, guard: 4, turret: 6, saw: 2 }
  for (const e of bots) {
    if (e.kind === 'runner' || e.kind === 'lock') continue
    e.max = e.hp = armor[e.kind]
    if (e.kind === 'rover') e.timer = 32
    if (e.kind === 'flyer') e.timer = 38
  }
  bots[0].max = bots[0].hp = 4
}

export type Sight = Vector & { vx: number; vy: number }
export const warningTicks = 22

// Ground guns cover the standing lane or angle towards a different deck.
// Air units aim ahead of a moving player. No homing after lock.
export function sight(e: Bot, p: Run['player']): Sight {
  const air = e.kind === 'flyer',
    hatch = e.kind === 'hatch'
  const x = e.x + (air ? 0 : hatch ? 12 : 14) * e.dir
  const y = e.y + (air ? 6 : hatch ? -3 : -6)
  const dx = p.x - x,
    dy = p.y - 16 - y
  const lead = air ? p.axis * Math.min(55, Math.abs(dx) * 0.4) : 0
  const angle = Math.atan2(!air && Math.abs(dy) < 28 ? 0 : dy, dx + lead)
  const speed = air ? 2.48 : 2.8
  return { x, y, vx: speed * Math.cos(angle), vy: speed * Math.sin(angle) }
}
