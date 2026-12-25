import { island } from './art.ts'
import { distance, type Point } from './geometry.ts'
import { inside, depth, type Piece } from './pieces.ts'
export const inland: Point[] = island.map(([x, y]) => [x * .897, y * .897])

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

export function beachPoint(piece: Piece, aim?: Point): Point {
  // For the shortcut and percentage buttons, aim outward from the centroid.
  const [x, y] = piece.center
  const target: Point = aim ?? [x * 2, y * 2]
  let best: Point | undefined, cost = Infinity
  for (const { point, room } of shore) {
    const depthOnSide = Math.min(...piece.planes.map(p => depth(p,point)))
    if (depthOnSide < .23) continue
    const clearance = Math.min(room, depthOnSide)
    const penalty = 12 * Math.max(0, 10 - depthOnSide) + 25 * Math.max(0, 4 - clearance)
    const score = distance(target, point) + penalty + Math.max(0, 1 - clearance) * 1000
    if (score < cost) { best = point; cost = score }
  }
  if (best) return best
  // Very narrow tips between two cuts may miss all sampling rows.
  // Select an actual edge of this piece on the outer shoreline.
  let tip = piece.polygon[0], clearance = -Infinity
  for (const point of piece.polygon) {
    if (edgeDistance(island,point) > .01) continue
    const room = Math.min(...piece.planes.map(p => depth(p,point)))
    if (room > clearance) { tip = point; clearance = room }
  }
  return tip
}
