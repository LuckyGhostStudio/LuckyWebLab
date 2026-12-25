// Orthographic mesh renderer. Clip the actual terrain triangles in model
// space, then seal their exposed edges. The lit surfaces are baked in Blender.
import type { Material, Map2D } from './materials'
import type { Piece, Plane, pose } from './pieces'
import type { Point } from './geometry'

type Vertex = { x:number, y:number, z:number, u:number, v:number, sx:number, sy:number, depth:number }
type Face = { a:Vertex, b:Vertex, c:Vertex, map:Map2D, offset2?:number }
type Transform = ReturnType<typeof pose>
const vertex = (x:number, y:number, z:number, u=x+200, v=y+200): Vertex => ({ x,y,z,u,v,sx:0,sy:0,depth:0 })
const level = (v:Vertex, p:Plane) => v.x*p.normal[0] + v.y*p.normal[1] - p.offset

function clip(points:Vertex[], plane:Plane) {
  const out:Vertex[] = []
  for (let i=0; i<points.length; i++) {
    const a = points[i], b = points[(i+1)%points.length]
    const da = level(a,plane), db = level(b,plane)
    if (da >= 0) out.push(a)
    if ((da<0)===(db<0)) continue
    const t = da/(da-db)
    out.push(vertex(a.x + (b.x-a.x)*t, a.y + (b.y-a.y)*t, a.z + (b.z-a.z)*t))
  }
  return out
}

function prepare(material:Material) {
  const { xyz, indices, top } = material
  const vertices:Vertex[] = []
  const faces:Face[] = []
  const coast = new Map<number, [number,number]>()
  const count = xyz.length/3
  for (let i=0; i<xyz.length; i+=3) vertices.push(vertex(xyz[i]/128,xyz[i+1]/128,xyz[i+2]/128))
  // Boundary edges occur just once in the original mesh.
  for (let i=0; i<indices.length; i+=3) {
    faces.push({a:vertices[indices[i]], b:vertices[indices[i+1]], c:vertices[indices[i+2]], map:top})
    for (let j=0; j<3; j++) {
      const a = indices[i+j], b = indices[i+(j+1)%3]
      const key = Math.min(a,b)*count + Math.max(a,b)
      if (!coast.delete(key)) coast.set(key,[a,b])
    }
  }
  return { material, vertices, faces, coast }
}

function build(piece:Piece, base:ReturnType<typeof prepare>) {
  const { top, section, grain, symmetric } = base.material
  // Shared vertices are projected and drawn one piece at a time.
  const faces:Face[] = []

  function wall(a:Vertex,b:Vertex,plane?:Plane) {
    // Matching coordinates on the opposing faces of the same cut.
    const sign = plane && (plane.normal[0] || plane.normal[1]) < 0 ? -1 : 1
    const uv = (p:Vertex, z:number) => {
      const u = plane ? sign*(p.x*plane.normal[1]-p.y*plane.normal[0]) : p.x*.65+p.y*.58
      const v = symmetric || plane ? 80-z : grain ? 74-z : 111-z*.28
      return vertex(p.x,p.y,z,u+200,v)
    }
    const low = (p:Vertex) => symmetric ? -p.z : grain ? -14 - p.z*.58 : -44
    const c = uv(a,a.z), d = uv(b,b.z), e = uv(a,low(a)), f = uv(b,low(b))
    const offset2=section.radial && plane ? plane.offset**2 : undefined
    faces.push({a:c,b:d,c:e,map:section,offset2},{a:e,b:d,c:f,map:section,offset2})
  }

  triangles: for (const face of base.faces) {
    const {a,b,c} = face
    let boundary = false
    for (const p of piece.planes) {
      const da = level(a,p), db = level(b,p), dc = level(c,p)
      if (da<0 && db<0 && dc<0) continue triangles
      if (da<=0 || db<=0 || dc<=0) boundary = true
    }
    if (!boundary) { faces.push(face); continue }
    let points = [a,b,c]
    for (const p of piece.planes) {
      if (points.every(v=>level(v,p)>=0)) continue
      points = clip(points,p)
      if (!points.length) break
    }
    if (points.length < 3) continue
    for (let j=1; j<points.length-1; j++) faces.push({a:points[0],b:points[j],c:points[j+1],map:top})
    for (let j=0; j<points.length; j++) {
      const a = points[j], b = points[(j+1)%points.length]
      for (const plane of piece.planes) {
        if (Math.abs(level(a,plane)) < .00001 && Math.abs(level(b,plane)) < .00001) wall(a,b,plane)
      }
    }
  }
  for (const [i,j] of base.coast.values()) {
    let a = base.vertices[i], b = base.vertices[j]
    for (const p of piece.planes) {
      const da = level(a,p), db = level(b,p)
      if (da<0 && db<0) { a=b; break }
      if ((da<0)===(db<0)) continue
      const t = da/(da-db)
      const hit = vertex(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t)
      if (da<0) a=hit
      else b=hit
    }
    if (a!==b) wall(a,b)
  }
  // Project only vertices that survived the cuts, even in a large mosaic.
  const vertices = new Set<Vertex>()
  for (const {a,b,c} of faces) vertices.add(a).add(b).add(c)
  return { vertices:[...vertices], faces }
}

// Track an inland grain on the sloping surface as it moves back to plan view.
function heightAt(faces: Face[], [x,y]: Point) {
  for (const {a,b,c} of faces) {
    const dx=b.x-a.x, dy=b.y-a.y, ex=c.x-a.x, ey=c.y-a.y
    const det=dx*ey-dy*ex
    if (!det) continue
    const u=((x-a.x)*ey-(y-a.y)*ex)/det, v=(dx*(y-a.y)-dy*(x-a.x))/det
    if (u>=0 && v>=0 && u+v<=1) return a.z+u*(b.z-a.z)+v*(c.z-a.z)
  }
  return 0
}

// Scan one visible span at a time. Orthographic UVs and depth are affine.
// A CPU buffer also works in browsers with hardware acceleration disabled.
function triangle(face:Face, size:number, pixels:Uint32Array, z:Float32Array, ids:Uint16Array, id:number, alpha:number) {
  let { a,b,c } = face
  if (a.sy>b.sy) [a,b]=[b,a]
  if (b.sy>c.sy) [b,c]=[c,b]
  if (a.sy>b.sy) [a,b]=[b,a]
  const x1 = b.sx-a.sx, y1 = b.sy-a.sy, x2 = c.sx-a.sx, y2 = c.sy-a.sy
  const det = x1*y2-x2*y1
  if (Math.abs(det)<.00001) return
  const { width, height, pixels:tex } = face.map
  const dx = (u:number,v:number,w:number) => ((v-u)*y2-(w-u)*y1)/det
  const du = dx(a.u,b.u,c.u), dv = dx(a.v,b.v,c.v), dz = dx(a.depth,b.depth,c.depth)
  const end = Math.min(size,Math.ceil(c.sy))
  for (let y=Math.max(0,Math.ceil(a.sy)); y<end; y++) {
    const t = (y-a.sy)/y2
    const xA = a.sx+x2*t
    const xB = y<b.sy ? a.sx+x1*(y-a.sy)/y1 : b.sx+(c.sx-b.sx)*(y-b.sy)/(c.sy-b.sy)
    const start = Math.max(0,Math.ceil(Math.min(xA,xB))), stop = Math.min(size,Math.ceil(Math.max(xA,xB)))
    const d = start-xA
    let u = a.u+(c.u-a.u)*t+du*d, v = a.v+(c.v-a.v)*t+dv*d
    let depth = a.depth+(c.depth-a.depth)*t+dz*d
    for (let i=y*size+start, last=y*size+stop; i<last; i++, depth+=dz, u+=du, v+=dv) {
      if (depth < z[i]) continue
      z[i] = depth
      // A planet's cross-section depends on the distance of the actual cut
      // from its centre. Sample the radius in the plane before adding depth.
      const column=face.offset2===undefined ? u : 200+Math.sqrt((u-200)**2+face.offset2)
      const color = tex[Math.min(height-1,(v*width/400)|0)*width + ((column*width/400)|0)]
      ids[i] = id
      // Space textures carry real alpha, including empty interstellar space.
      const lit = color>>>24 || face.map.emissive ? color : 0xff8fceee
      pixels[i] = alpha === 255 ? lit : (lit & 0xffffff) | (alpha << 24)
    }
  }
}

export function relief(materials:Material[]) {
  const models = materials.map(prepare)
  const cache = new WeakMap<Piece, ReturnType<typeof build>>()
  const layer = document.createElement('canvas')
  const ctx = layer.getContext('2d')!
  let depth:Float32Array, buffer:ImageData, ids:Uint16Array
  // Pick the frontmost visible piece, including ridges and the exposed walls.
  function pick(pieces:Piece[], [x,y]:Point) {
    if (!ids || x < -200 || y < -200 || x >= 200 || y >= 200) return
    const n = layer.width
    return pieces[ids[Math.floor((y+200)*n/400)*n + Math.floor((x+200)*n/400)]-1]
  }
  function draw(pieces:Piece[], model:number, transforms:Transform[], size:number, focus?:Piece, fade=0) {
    if (!buffer || layer.width!==size) {
      layer.width = layer.height = size
      buffer = ctx.createImageData(size,size)
      depth = new Float32Array(size*size)
      ids = new Uint16Array(size*size)
    }
    const pixels = new Uint32Array(buffer.data.buffer)
    pixels.fill(0)
    depth.fill(-Infinity)
    ids.fill(0)
    for (let i=0; i<pieces.length; i++) {
      const piece = pieces[i]
      const alpha = focus && piece!==focus ? Math.round((1-fade)*255) : 255
      if (!alpha) continue
      let mesh = cache.get(piece)
      if (!mesh) { mesh=build(piece,models[model]); cache.set(piece,mesh) }
      const m = transforms[i]
      for (const p of mesh.vertices) {
        p.sx = (m.a*p.x+m.b*p.y+m.zx*p.z+m.tx+200)*size/400-.5
        p.sy = (m.b*p.x+m.d*p.y+m.zy*p.z+m.ty+200)*size/400-.5
        p.depth = -m.zx*p.x-m.zy*p.y+m.zz*p.z
      }
      for (const face of mesh.faces) triangle(face,size,pixels,depth,ids,i+1,alpha)
    }
    ctx.putImageData(buffer,0,0)
    return layer
  }
  return { draw, pick, height:(p:Point,model=0)=>heightAt(models[model].faces,p) }
}
