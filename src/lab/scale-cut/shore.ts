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
    if (dx===0 && dy===0) continue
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

export function locate(piece: Piece, aim?: Point): { point:Point, mineral:boolean } {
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
  if (best) return {point:best, mineral:false}
  // A piece enclosed by cuts may have no shoreline. Look for quartz in
  // this piece, with enough clearance for the first grain to stay visible.
  let focus = piece.center, clearance = -Infinity
  function consider(p:Point) {
    if (!inside(piece.polygon,p)) return
    const room = edgeDistance(piece.polygon,p)
    const score = Math.min(12,room) - (aim ? distance(aim,p)*.05 : 0)
    if (score>clearance) { focus=p; clearance=score }
  }
  consider(focus)
  if (aim) consider(aim)
  // Scan actual spans, including disconnected lobes of a concave coast.
  const ys = piece.polygon.map(p=>p[1])
  const low = Math.min(...ys), high = Math.max(...ys)
  for (let i=0; i<16; i++) {
    const h = low+(high-low)*(i+.5)/16, xs:number[] = []
    for (const [j,a] of piece.polygon.entries()) {
      const b=piece.polygon[(j+1)%piece.polygon.length]
      if ((a[1]>h)!==(b[1]>h)) xs.push(a[0]+(b[0]-a[0])*(h-a[1])/(b[1]-a[1]))
    }
    xs.sort((a,b)=>a-b)
    for (let j=1;j<xs.length;j+=2) consider([(xs[j]+xs[j-1])/2,h])
  }
  return {point:focus,mineral:true}
}
