// Distances are fractions of the pad diameter. Only the outer band shifts
// the base. The centre stays put for the rest of this contact.
export const padReach = 0.65
export function padOffset(x: number, y: number, clearance: number) {
  const distance = Math.hypot(x, y)
  if (distance <= 0.38 || clearance <= 0) return { x: 0, y: 0 }
  const scale = Math.min(distance - 0.38, 0.13, clearance) / distance
  return { x: x * scale, y: y * scale }
}

type Axes = { x: number; y: number }
const neutral = { x: 0, y: 0 }
export function stickAxes(x: number, y: number, assisted: boolean, previous: Axes = neutral) {
  const distance = Math.hypot(x, y)
  if (assisted) {
    // Different engage/release thresholds prevent tiny finger movements
    // from repeatedly stopping the player or breaking a crouch.
    if (distance < 0.035) return neutral
    if (distance < 0.065) return previous
    if (Math.abs(y) <= Math.abs(x) * (previous.y ? 0.5 : 0.625)) return { x: Math.sign(x), y: 0 }
    const down = previous.y === 1 && previous.x === 0
    // tan(35°) to enter, tan(40°) to hold. A 45° diagonal always wins.
    if (y > 0 && Math.abs(x) <= y * (down ? 0.84 : 0.70)) return { x: 0, y: 1 }
  } else if (distance < 0.095) return neutral

  const angle = (Math.round((Math.atan2(y, x) * 4) / Math.PI) * Math.PI) / 4
  return { x: Math.round(Math.cos(angle)) || 0, y: Math.round(Math.sin(angle)) || 0 }
}
