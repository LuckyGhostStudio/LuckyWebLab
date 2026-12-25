import type { Point } from './geometry'

type Pen = CanvasRenderingContext2D
export const tau = Math.PI * 2
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function path(points: Point[]) {
  const p = new Path2D()
  for (const [x, y] of points) p.lineTo(x, y)
  p.closePath()
  return p
}

export function dot(c: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
}

export function glow(c: Pen, x: number, y: number, size: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  dot(c, x, y, size, g)
}

// Subdivide a hand-drawn coastline once per detail level. The innermost
// beach edge and surf are decoration. The outer sand edge IS the scoring path.
function coastline() {
  const r = random(831)
  let p: Point[] = [
    [-141, 26], [-126, -2], [-102, -10], [-114, -29], [-96, -43],
    [-103, -76], [-85, -103], [-68, -119], [-51, -110], [-29, -133],
    [-9, -131], [8, -91], [39, -83], [60, -86], [77, -59], [63, -39],
    [89, -32], [103, -10], [133, 4], [146, 34], [124, 53], [131, 78],
    [106, 94], [82, 91], [65, 110], [45, 107], [25, 88], [10, 102],
    [-6, 131], [-36, 139], [-62, 121], [-84, 120], [-94, 96],
    [-87, 71], [-120, 64], [-134, 53],
  ]
  for (let j = 0; j < 4; j++) {
    const next: Point[] = []
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]
      const k = (r() - .5) * .43
      next.push(a, [(a[0] + b[0]) / 2 - k * (b[1] - a[1]), (a[1] + b[1]) / 2 + k * (b[0] - a[0])])
    })
    p = next
  }
  return p
}

export const island = coastline()
export const sand: Point[] = [
  [-139, -14], [-111, -78], [-55, -117], [2, -134], [67, -112], [119, -66],
  [141, -5], [128, 50], [88, 99], [15, 133], [-43, 113], [-101, 85], [-136, 41],
]
