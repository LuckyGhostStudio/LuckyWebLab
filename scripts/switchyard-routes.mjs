// Input edges at 60 Hz. Both runs hold fire and go right except during the listed crouches.
export const tourJumps = [107, 205, 369, 427, 600, 700]
export const bridgeRoute = {
  jumps: [205, 383, 427, 593, 861, 1008, 1220, 1538, 1717, 1802, 1980, 2364, 2485, 2587, 2756],
  ducks: [
    [1385, 1415],
    [2133, 2203],
  ],
  arrival: 2968,
  release: 478,
}
export const waterRoute = {
  dive: [267, 311],
  jumps: [
    434, 483, 663, 810, 917, 1064, 1152, 1274, 1594, 1773, 1858, 1927, 2036, 2420, 2541, 2643, 2729, 2812,
  ],
  ducks: [
    [1441, 1471],
    [2189, 2259],
  ],
  arrival: 3024,
  release: 916,
}

// React to telegraphs, independently of weapon damage and break times.
// Keep firing, briefly sidestep the locked blast, then turn back to the right.
export function fight(r, lastJump) {
  const { phase, age } = r.winch
  const input = { x: 1, y: 0, jump: false, fire: true }
  if (phase === 'mark' && age > 15 && age < 42) return { ...input, x: -1 }
  if ((phase === 'mark' && age >= 45) || phase === 'flight' || phase === 'blast') return { ...input, x: 0 }
  if (phase === 'tension' || phase === 'wire') return { ...input, x: 0, y: 1 }
  if (phase === 'wind' && age > 20) return input
  input.jump = r.player.support >= 0 && r.tick - lastJump >= 54 && (phase !== 'roll' || age >= 7)
  return input
}
