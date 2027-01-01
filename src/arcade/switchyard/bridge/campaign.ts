import { relaxed, type classic } from '../difficulty.ts'
import type { Loadout } from '../station/rail.ts'
import type { Rescue } from './rescue.ts'

export type Stats = { ticks: number; kills: number; deaths: number }
export type Score = Stats & { continuesUsed: number }

type Progress = {
  previous: Stats
  tick: number
  kills: number
  deaths: number
  rules: typeof classic
  continuesUsed: number
  player: Loadout
  rescue: Pick<Rescue, 'collected' | 'takenHere'>
  result: 'won' | 'lost' | null
}

export function offer(run: Pick<Progress, 'rules' | 'continuesUsed'>) {
  return run.rules === relaxed
    ? { remaining: Infinity, lives: 4 }
    : { remaining: Math.max(0, 2 - run.continuesUsed), lives: 3 }
}

// The stage clock and counters reset on entry, even when continuing.
// Sum only at transitions, never when pausing or repainting a menu.
export function totals(run: Progress): Score {
  const { previous, tick, kills, deaths, continuesUsed } = run
  return {
    ticks: previous.ticks + tick,
    kills: previous.kills + kills,
    deaths: previous.deaths + deaths,
    continuesUsed,
  }
}

// Capture values, never the old world or its live entities. Only the next
// stage opens a new supply window after a successful pickup.
export function passage(run: Progress) {
  const { rules, continuesUsed, rescue, player } = run
  const { collected, takenHere } = rescue
  const previous = totals(run)
  if (run.result === 'won') {
    const { weapon, rapid, lives } = player
    return { previous, rules, continuesUsed, collected, takenHere: false, gear: { weapon, rapid, lives } }
  }
  const { remaining, lives } = offer(run)
  if (run.result !== 'lost' || player.lives !== 0 || !remaining) return
  const gear: Loadout = { weapon: 'P', rapid: false, lives }
  return { previous, rules, continuesUsed: continuesUsed + 1, collected, takenHere, gear }
}
