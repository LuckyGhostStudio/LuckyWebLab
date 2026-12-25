import { distance, measure, shift, slice, type Cut, type Line, type Point } from './geometry.ts'

export type Plane = { normal: Point, offset: number } // inward normal in original plan coordinates
export type Piece = { polygon: Point[], planes: Plane[], center: Point, area: number }
export type Split = { parent: Piece, cut: Cut, pair: [Piece, Piece] }
export type Stroke = { line: Line, splits: Split[], tooSmall?: boolean }
export const gap = 22
// A chip this small is still selectable. Do not subdivide it into dust.
export const minChip = 260

export function whole(polygon: Point[]): Piece {
  return { polygon, planes: [], ...measure(polygon) }
}

export function depth({ normal: [nx, ny], offset }: Plane, [x,y]: Point) {
  return x*nx + y*ny - offset
}

const flat = {a:1, b:0, d:1, tx:0, ty:0, zx:0, zy:0, zz:1}

function resting({planes,center}: Piece, lift: number) {
  if (!planes.length) return flat
  const {normal:[nx,ny],offset} = planes[0]
  if (planes.length===1) {
    const angle = .31 + lift*.095
    const k = Math.cos(angle)-1, s = Math.sin(angle)
    const shift = gap + lift*3 - k*offset
    return {a:1+nx*nx*k, b:nx*ny*k, d:1+ny*ny*k, tx:nx*shift, ty:ny*shift,
      zx:s*nx, zy:s*ny, zz:Math.cos(angle)}
  }
  // All descendants of one half share an expanded coordinate system.
  // Inset each towards its own centroid, so gaps scale with the pieces
  // instead of accumulating an extra translation with every stroke.
  const [cx,cy] = center, [u,v] = planes.at(-1)!.normal
  const x = u + .76*nx, y = v + .76*ny
  const scale = .88 - lift*.035, inset = 1.16 - scale
  // Keep the projected relief within the available margin to each cut.
  // 72 bounds the heights of the peak, quartz and lower cut walls.
  let tilt = (.255 + .07*lift)/Math.hypot(x,y)
  for (const p of planes) {
    const dot = Math.abs(x*p.normal[0] + y*p.normal[1])
    const room = depth(p,center)*inset + (p===planes[0] ? 9 : 0)
    if (dot>.001) tilt = Math.min(tilt,room/(72*dot))
  }
  const zx = x*tilt, zy = y*tilt
  return {a:scale, b:0, d:scale, tx:inset*cx+9*nx, ty:inset*cy+9*ny,
    zx, zy, zz:Math.sqrt(1-zx*zx-zy*zy)}
}

// Only the new children interpolate from their parent's transform.
// The same transform places the mesh, input plane and camera.
export function pose(piece: Piece, open=1, parent?: Piece, progress=1, lift=0) {
  const end = resting(piece,lift)
  const start = parent && progress<1 ? resting(parent,0) : flat
  const mix = (key:keyof typeof flat) => flat[key] + open*(start[key]-flat[key]+progress*(end[key]-start[key]))
  const a=mix('a'), b=mix('b'), d=mix('d'), tx=mix('tx'), ty=mix('ty')
  const zx=mix('zx'), zy=mix('zy'), zz=mix('zz')
  const det = a*d - b*b
  return {
    a, b, d, tx, ty, zx, zy, zz,
    project([u,v]: Point, z=0): Point {
      return [a*u + b*v + tx + z*zx, b*u + d*v + ty + z*zy]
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
  let tooSmall = false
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
    if (parent.planes.length && pair.some(p => {
      const plane = p.planes.at(-1)!
      return p.area<minChip || !p.polygon.some(v=>depth(plane,v)>=7)
    })) { tooSmall = true; continue }
    splits.push({ parent, cut, pair })
  }
  return { line, splits, tooSmall }
}

export function separate(pieces: Piece[], {splits}: Stroke): Piece[] {
  return pieces.flatMap(p => splits.find(s => s.parent === p)?.pair ?? [p])
}
