import { island } from './art.ts'
import { distance, shift, type Cut, type Point } from './geometry.ts'

export const gap = 11
export const inland: Point[] = island.map(([x, y]) => [x * .897, y * .897])

export function inside(polygon: Point[], [x, y]: Point) {
  let odd = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i], [bx, by] = polygon[j]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) odd = !odd
  }
  return odd
}

function depth({ from, normal }: Cut, p: Point) {
  return (p[0] - from[0]) * normal[0] + (p[1] - from[1]) * normal[1]
}

// Undo the displacement before testing the irregular outline. Neither the
// gap nor the decorative surf belongs to a selectable piece.
export function hitIsland(cut: Cut, p: Point) {
  const d = depth(cut, p)
  if (Math.abs(d) <= gap) return
  const point = shift(p, cut.normal, d > 0 ? -gap : gap)
  if (inside(island, point)) return { side: Math.sign(d), point }
}

// The coastline folds back in places. Measure actual room for the grain
// rather than assuming a radial offset is perpendicular to the water.
function edgeDistance(polygon: Point[], [x, y]: Point) {
  let min = Infinity
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = polygon[j], dx = polygon[i][0] - a, dy = polygon[i][1] - b
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)))
    min = Math.min(min, (x - a - t * dx) ** 2 + (y - b - t * dy) ** 2)
  }
  return Math.sqrt(min)
}

// Precompute a strip of dry sand, including the narrow tips of the island.
const shore: { point: Point, room: number }[] = []
for (const inset of [.053, .026, .012, .006]) {
  for (const [x, y] of island) {
    const point: Point = [x * (1 - inset), y * (1 - inset)]
    const [u, v] = point
    // The eastern bank of the river bends west near the sea.
    if (v > 90 && u > -70 && u < -29 - Math.max(0, v - 120) * .64) continue
    if (!inside(island, point) || inside(inland, point)) continue
    const room = Math.min(edgeDistance(island, point), edgeDistance(inland, point))
    if (room >= .23) shore.push({ point, room })
  }
}

export function beachPoint(cut: Cut, side: number, aim?: Point): Point {
  // For the shortcut and percentage buttons, aim outward from the centroid.
  const [x, y] = cut.centers[side > 0 ? 1 : 0]
  const target: Point = aim ?? [x * 2, y * 2]
  let best: Point | undefined, cost = Infinity
  for (const { point, room } of shore) {
    const depthOnSide = side * depth(cut, point)
    if (depthOnSide < .23) continue
    const clearance = Math.min(room, depthOnSide)
    const penalty = 12 * Math.max(0, 10 - depthOnSide) + 25 * Math.max(0, 4 - clearance)
    const score = distance(target, point) + penalty + Math.max(0, 1 - clearance) * 1000
    if (score < cost) { best = point; cost = score }
  }
  // A future coastline may have a sliver narrower than our sampling strip.
  // In that case stay on the chosen edge rather than crossing the cut.
  return best ?? island.reduce((a, b) => side * (depth(cut, b) - depth(cut, a)) > 0 ? b : a)
}
