import { distance, measure, shift, slice, type Cut, type Line, type Point } from './geometry.ts'

export type Plane = { normal: Point, offset: number } // inward normal in original plan coordinates
export type Piece = { polygon: Point[], planes: Plane[], center: Point, area: number }
export type Split = { parent: Piece, cut: Cut, pair: [Piece, Piece] }
export type Stroke = { line: Line, splits: Split[] }
export const gap = 22

export function whole(polygon: Point[]): Piece {
  return { polygon, planes: [], ...measure(polygon) }
}

export function depth({ normal: [nx, ny], offset }: Plane, [x,y]: Point) {
  return x*nx + y*ny - offset
}

// Orthographic rotation around the cut tangent. Simultaneous open cuts
// tilt a piece towards their combined normal. Area is always measured before
// projection. The same transform places the mesh, input plane and camera.
export function pose(piece: Piece, first = 1, second = 1, lift = 0) {
  let tx = 0, ty = 0, x = 0, y = 0, offset = 0
  for (const [i, p] of piece.planes.entries()) {
    const t = i ? second : first
    const extra = i === piece.planes.length - 1 ? lift : 0
    const roll = i ? .23 : piece.planes.length > 1 ? .31 - .11 * second : .31
    const angle = t * (roll + .095 * extra)
    const push = t * ((i ? 16 : gap) + 3 * extra)
    x += p.normal[0] * angle
    y += p.normal[1] * angle
    offset += p.offset * angle
    tx += p.normal[0] * push
    ty += p.normal[1] * push
  }
  const angle = Math.hypot(x,y)
  const k = angle ? (Math.cos(angle) - 1) / (angle * angle) : 0
  const s = angle ? Math.sin(angle) / angle : 0
  const a = 1 + x*x*k, b = x*y*k, d = 1 + y*y*k
  tx -= k * offset * x
  ty -= k * offset * y
  const det = a*d - b*b
  return {
    a, b, d, tx, ty, zx: s*x, zy: s*y, zz: Math.cos(angle),
    project([u,v]: Point, z=0): Point {
      return [a*u + b*v + tx + z*s*x, b*u + d*v + ty + z*s*y]
    },
    local([u,v]: Point): Point {
      return [(d*(u-tx)-b*(v-ty))/det, (a*(v-ty)-b*(u-tx))/det]
    },
  }
}

export function inside(polygon: Point[], [x,y]: Point) {
  let odd = false
  for (let i=0,j=polygon.length-1; i<polygon.length; j=i++) {
    const [ax,ay] = polygon[i], [bx,by] = polygon[j]
    if ((ay > y) !== (by > y) && x < ax + (y-ay)*(bx-ax)/(by-ay)) odd = !odd
  }
  return odd
}

export function hit(pieces: Piece[], point: Point) {
  return pieces.find(piece => inside(piece.polygon,pose(piece).local(point)))
}

export function stroke(pieces: Piece[], line: Line, slack: number, start?: Piece): Stroke {
  const splits: Split[] = []
  const len = distance(line.from,line.to)
  if (len < 18) return { line, splits }
  for (const parent of pieces) {
    const { local } = pose(parent)
    let from = local(line.from)
    const to = local(line.to)
    // A swipe that starts on a result (even its label) may exit that piece.
    // Do not extend the blade backwards into an untouched neighbour.
    if (parent === start && parent.planes.length && inside(parent.polygon, from)) {
      from = shift(from,[from[0]-to[0],from[1]-to[1]],500/len)
    }
    const cut = slice(parent.polygon, { from, to }, slack)
    if (!cut) continue
    const child = (i: number): Piece => {
      const normal = shift([0,0],cut.normal,i ? 1 : -1)
      const offset = from[0]*normal[0] + from[1]*normal[1]
      const polygon = cut.polygons[i]
      return { polygon, planes: [...parent.planes,{normal,offset}], ...measure(polygon) }
    }
    const pair: [Piece,Piece] = [child(0),child(1)]
    if (pair.every(p => p.area >= 1)) splits.push({ parent, cut, pair })
  }
  return { line, splits }
}

export function separate(pieces: Piece[], {splits}: Stroke): Piece[] {
  return pieces.flatMap(p => splits.find(s => s.parent === p)?.pair ?? [p])
}
