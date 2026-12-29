// The arcade stick has eight directions. Keep an intended horizontal run
// through small thumb jitter, but still allow both 45-degree diagonals.
export function stickAxes(x: number, y: number, assisted: boolean, previousY: number) {
  if (Math.hypot(x, y) < 0.095) return { x: 0, y: 0 }
  if (assisted && Math.abs(y) <= Math.abs(x) * (previousY ? 0.5 : 0.625)) {
    return { x: Math.sign(x), y: 0 }
  }
  const angle = (Math.round((Math.atan2(y, x) * 4) / Math.PI) * Math.PI) / 4
  return { x: Math.round(Math.cos(angle)) || 0, y: Math.round(Math.sin(angle)) || 0 }
}
