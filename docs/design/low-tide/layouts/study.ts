import { Round, stages } from '../../../../src/arcade/low-tide/game.ts'

export type Coast = 5 | 7

// Replay the shipped layouts directly so the comparison catches any drift.
export function round(coast: Coast, variant: boolean) {
  const i = coast - 1
  const start = { cash: stages[i - 1].target, powder: 0 }
  return new Round(i, undefined, start, undefined, variant ? 'alternate' : 'original')
}

// Wait in 1/240 s ticks after control returns. Only fire() and advance() drive a replay.
export const examples = [
  { coast: 5, variant: false, waits: [449, 398, 72, 158, 324, 64, 70, 170], hits: [11, 3, 4, 1, 6, 2, 0, 10] },
  { coast: 5, variant: true, waits: [343, 608, 123, 112, 203, 82, 80], hits: [7, 4, 1, 8, 10, 3, 0] },
  { coast: 7, variant: false, waits: [579, 490, 363, 344, 111, 296, 127, 58], hits: [0, 4, 5, 17, 2, 11, 10, 9] },
  { coast: 7, variant: true, waits: [344, 585, 442, 58, 85, 344, 141, 117, 188], hits: [6, 0, 10, 5, 1, 11, 4, 2, 7] },
] as const

export function shoot(r: Round, wait: number) {
  r.advance(wait / 240)
  if (r.done || r.paused) throw new Error('Cast outside aiming window')
  r.fire()
  while (r.phase === 'out') r.advance(1 / 240)
  const caught = r.held
  while (!r.done && r.phase !== 'aim') r.advance(1 / 240)
  return caught
}
