import { spiralHeight, spiralRadius } from './shapes.ts'
import { distance, type Point } from '../geometry.ts'
import type { Map2D } from '../materials.ts'
import { depth, inside, pose, type Piece } from '../pieces.ts'

// Select actual bright knots in the baked field, not a fixed point in a gap.
export function scan({pixels,width}:Map2D,water=false) {
  const knots: Point[]=[]
  const unit=400/width
  const luminosity=(k:number)=>{
    const rgb=pixels[k]
    const red=rgb&255,green=rgb>>>8&255,blue=rgb>>>16&255
    if(water) return 4*(blue-red)+2*(green-red)
    return (red+green+blue)*(rgb>>>24)/255
  }
  const step=Math.round(9/unit)
  for(let j=step;j<width-step;j+=step) for(let i=step;i<width-step;i+=step){
    let maximum=water?230:470, best=0
    for(let y=j;y<j+step;y++) for(let x=i;x<i+step;x++){
      const k=y*width+x
      const light=luminosity(k)*.6+.1*(luminosity(k+3)+luminosity(k-3)+luminosity(k+3*width)+luminosity(k-3*width))
      if (light>maximum) { maximum=light; best=k }
    }
    if (best) knots.push([(best%width+.5)*unit-200,(Math.floor(best/width)+.5)*unit-200])
  }
  return knots
}

// A narrow piece of the spiral can be concave or include two disjoint
// sections. Find an actual interior span rather than assuming its centre fits.
function interior(piece:Piece,aim:Point):Point {
  if(inside(piece.polygon,aim))return aim
  const poly=piece.polygon, ys=poly.map(p=>p[1])
  const lo=Math.min(...ys),hi=Math.max(...ys)
  let best=piece.center,cost=Infinity
  for(let i=0;i<32;i++) {
    const y=lo+(i+.5)*(hi-lo)/32
    const xs:number[]=[]
    for(let j=0;j<poly.length;j++) {
      const a=poly[j],b=poly[(j+1)%poly.length]
      if((a[1]>y)!==(b[1]>y))xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]))
    }
    xs.sort((a,b)=>a-b)
    for(let j=1;j<xs.length;j+=2){
      const margin=Math.min(6,(xs[j]-xs[j-1])/2)
      const point:Point=[Math.max(xs[j-1]+margin,Math.min(aim[0],xs[j]-margin)),y]
      const score=distance(point,aim)-margin
      if(score<cost && inside(poly,point)){ best=point; cost=score }
    }
  }
  return best
}

export function anchor(piece:Piece, knots:Point[], aim?:Point, avoid:Point[]=[],galaxy=false):Point {
  const m=pose(piece)
  const display=([x,y]:Point)=>m.project([x,y],galaxy ? spiralHeight(spiralRadius(x,y)) : 53*Math.sqrt(Math.max(0,1-(x*x+y*y)/(146*146))))
  const target=aim ?? display(piece.center)
  let result=piece.center, score=Infinity
  for (const point of knots) {
    let room=galaxy ? 126*(1-spiralRadius(...point)) : 146-Math.hypot(...point)
    for(const plane of piece.planes)room=Math.min(room,depth(plane,point))
    if(room<2)continue
    const at=display(point)
    const occlusion=avoid.some(([x,y])=>Math.abs(at[0]-x)<48 && Math.abs(at[1]-y)<32)
    const cost=distance(at,target)+Math.max(0,14-room)*2+(occlusion?150:0)
    if(cost<score && (!aim || distance(at,aim)<68) && inside(piece.polygon,point)) { result=point; score=cost }
  }
  if(score<Infinity)return result
  // A cloud bank or a dark, isolated arm may contain no suitable knots.
  // Start near the tap even then, including taps on an exposed cut wall.
  return interior(piece,aim ? m.local(aim) : piece.center)
}
