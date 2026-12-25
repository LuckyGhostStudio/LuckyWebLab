export type Point = [number, number]
export type Line = { from: Point, to: Point }
export type Cut = Line & {
  normal: Point
  polygons: [Point[], Point[]]
  shares: [number, number] // thousandths of the silhouette
  centers: [Point, Point]
}

export function distance(a: Point, b: Point) {
  return Math.hypot(b[0] - a[0], b[1] - a[1])
}

export function shift([x, y]: Point, [dx, dy]: Point, amount: number): Point {
  return [x + dx * amount, y + dy * amount]
}

export function measure(polygon: Point[]) {
  let sum = 0, x = 0, y = 0
  for (const [i, a] of polygon.entries()) {
    const b = polygon[(i + 1) % polygon.length]
    const cross = a[0] * b[1] - b[0] * a[1]
    sum += cross
    x += (a[0] + b[0]) * cross
    y += (a[1] + b[1]) * cross
  }
  const center: Point = sum ? [x / (3 * sum), y / (3 * sum)] : [0, 0]
  return { area: Math.abs(sum) / 2, center }
}

// The stroke must span the whole silhouette. Consecutive pieces on the same
// side share collinear closing edges, whose signed areas cancel in measure().
export function slice(polygon: Point[], { from, to }: Line, slack = 0): Cut | null {
  const length = distance(from, to)
  if (length < 1e-6) return null
  const dx = (to[0] - from[0]) / length, dy = (to[1] - from[1]) / length
  const signed = ([x, y]: Point) => (x - from[0]) * -dy + (y - from[1]) * dx
  const sides: [Point[], Point[]] = [[], []]
  const hits: number[] = []
  for (const [i, a] of polygon.entries()) {
    const b = polygon[(i + 1) % polygon.length]
    const d = signed(a), e = signed(b)
    if (d <= 0) sides[0].push(a)
    if (d >= 0) sides[1].push(a)
    if ((d < 0) === (e < 0)) continue
    const t = d / (d - e)
    const hit: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    if (d && e) for (const side of sides) side.push(hit)
    hits.push((hit[0] - from[0]) * dx + (hit[1] - from[1]) * dy)
  }
  // Clipping a concave silhouette can leave paired, oppositely directed
  // closing edges between disjoint lobes. A second swipe can ignore those.
  hits.sort((a, b) => a - b)
  const crossings = hits.filter((d, i) => i % 2 ? d - hits[i - 1] > 1e-7 : hits[i + 1] - d > 1e-7)
  const first = Math.min(...crossings), last = Math.max(...crossings)
  if (crossings.length < 2 || first < -slack - 1e-7 || last > length + slack + 1e-7) return null
  const [a, b] = sides.map(measure)
  if (!a.area || !b.area) return null
  const n = Math.round(1000 * a.area / (a.area + b.area))
  if (!n || n === 1000) return null // indistinguishable from grazing the edge at 0.1% precision
  return {
    from, to, normal: [-dy, dx], polygons: sides,
    shares: [n, 1000 - n], centers: [a.center, b.center],
  }
}

// Keep both readouts visible even when one piece is a sliver.
export function labels(cut: Pick<Cut, 'normal' | 'from' | 'centers'>, gap: number, halfWidth: number, halfHeight: number) {
  const [nx, ny] = cut.normal
  const positions: Point[] = []
  for (const [i, center] of cut.centers.entries()) {
    const side = i ? 1 : -1
    let best = center, cost = Infinity
    const depth = ([x, y]: Point) => side * ((x - cut.from[0]) * nx + (y - cut.from[1]) * ny)
    const aim = shift(center, cut.normal, side * (gap + Math.max(0, 48 - depth(center))))
    function consider(p: Point) {
      const [x, y] = p
      if (Math.abs(x) > 194 - halfWidth || Math.abs(y) > 194 - halfHeight) return
      if (positions.some(q => Math.abs(q[0] - x) < 2 * halfWidth && Math.abs(q[1] - y) < 2 * halfHeight)) return
      const penalty = Math.max(0, halfWidth * Math.abs(nx) + halfHeight * Math.abs(ny) - depth(p))
      const score = distance(p, aim) + penalty * 3
      if (cost > score) { best = p; cost = score }
    }
    consider(aim)
    if (cost > 0) {
      for (let x = -190; x <= 190; x += 5)
        for (let y = -190; y <= 190; y += 5) consider([x, y])
    }
    positions.push(best)
  }
  return positions
}
