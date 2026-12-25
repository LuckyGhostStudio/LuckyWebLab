import { distance, type Point } from '../geometry.ts'
import type { Map2D } from '../materials.ts'
import { depth, inside, pose, type Piece } from '../pieces.ts'

// Select actual bright knots in the baked field, not a fixed point in a gap.
export function scan({pixels,width}:Map2D) {
  const knots: Point[]=[]
  const unit=400/width
  const luminosity=(k:number)=>{
    const rgb=pixels[k]
    return (rgb&255)+((rgb>>>8)&255)+(rgb>>>16&255)
  }
  const step=Math.round(9/unit)
  for(let j=step;j<width-step;j+=step) for(let i=step;i<width-step;i+=step){
    let maximum=470, best=0
    for(let y=j;y<j+step;y++) for(let x=i;x<i+step;x++){
      const k=y*width+x
      const light=luminosity(k)*.6+.1*(luminosity(k+3)+luminosity(k-3)+luminosity(k+3*width)+luminosity(k-3*width))
      if (light>maximum) { maximum=light; best=k }
    }
    if (best) knots.push([(best%width+.5)*unit-200,(Math.floor(best/width)+.5)*unit-200])
  }
  return knots
}

export function anchor(piece:Piece, knots:Point[], aim?:Point, avoid:Point[]=[]):Point {
  const m=pose(piece)
  const display=([x,y]:Point)=>m.project([x,y],53*Math.sqrt(Math.max(0,1-(x*x+y*y)/(146*146))))
  const target=aim ?? display(piece.center)
  let result=piece.center, score=Infinity
  for (const point of knots) {
    let room=146-Math.hypot(...point)
    for(const plane of piece.planes)room=Math.min(room,depth(plane,point))
    if(room<2)continue
    const at=display(point)
    const occlusion=avoid.some(([x,y])=>Math.abs(at[0]-x)<48 && Math.abs(at[1]-y)<32)
    const cost=distance(at,target)+Math.max(0,14-room)*2+(occlusion?150:0)
    if(cost<score && inside(piece.polygon,point)) { result=point; score=cost }
  }
  // The web is convex, so even a tiny sliver with no bright knot has a
  // guaranteed interior centroid. Its light is ignited when selected.
  return result
}
