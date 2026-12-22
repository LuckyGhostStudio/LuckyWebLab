import { Round, stages } from '../../../../src/arcade/low-tide/game.ts'

export type Coast = 5 | 7

// Keep V10's inventory in order. For the moving cargo, x is its rightmost point.
const alternate: Record<Coast, [number, number][]> = {
  5: [
    [185, 491], [1170, 477], [446, 573],
    [295, 632], [1028, 1010], [1282, 796],
    [266, 913], [925, 800], [1330, 604],
    [111, 726], [580, 809], [703, 983],
    [654, 592], [963, 510], [431, 784],
    [139, 612], [1120, 672], [735, 729],
    [509, 982], [846, 965], [1242, 988],
  ],
  7: [
    [968, 748], [210, 485], [1057, 463],
    [299, 645], [1294, 529], [326, 787],
    [810, 585], [544, 971], [1115, 766],
    [189, 959], [565, 733], [892, 967],
    [700, 965], [143, 681], [649, 601],
    [1151, 574], [445, 858], [1281, 993],
    [1032, 616], [1079, 934], [1321, 713],
    [706, 801], [317, 511],
  ],
}

export function round(coast: Coast, variant: boolean) {
  const i = coast - 1
  const original = stages[i]
  const start = { cash: stages[i - 1].target, powder: 0 }
  if (!variant) return new Round(i, undefined, start)
  const coords = alternate[coast]
  if (coords.length !== original.pieces.length) throw new Error('Check V10 inventory')
  // This synchronous fixture runs only inside the review. Never change the live level table.
  try {
    stages[i] = { ...original, pieces: original.pieces.map(([kind], k) => [kind, ...coords[k]]) }
    return new Round(i, undefined, start)
  } finally {
    stages[i] = original
  }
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
