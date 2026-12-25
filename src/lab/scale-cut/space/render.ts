import { dot, glow, path, random } from '../art'
import { distance, shift, type Point } from '../geometry'
import type { Material } from '../materials'
import { depth, pose, type Piece } from '../pieces'
import { guide, type Frame } from '../render'
import { relief } from '../relief'
import { passage } from './passage'
import { dive, hint } from './zoom'
import { spiralHeight, spiralRadius } from './shapes'

type Pen=CanvasRenderingContext2D
type Matrix=ReturnType<typeof pose>
export function backdrop(canvas:HTMLCanvasElement, galaxy:boolean) {
  const r=random(galaxy ? 589 : 923)
  const w=canvas.clientWidth,h=canvas.clientHeight
  canvas.width=w*1.5
  canvas.height=h*1.5
  const c=canvas.getContext('2d')!
  c.scale(1.5,1.5)
  for (let i=0;i<w*h/315;i++) {
    const x=r()*w,y=r()*h, s=r()**5
    c.globalAlpha=.09+r()**2*.56
    if (s>.96) glow(c,x,y,6,'#aabfff49')
    dot(c,x,y,.25+s*.82,r()<.85?'#b5d7ff':'#ffe3b8')
  }
}

// Trace just the actual cut edges. The end points and clipping planes are
// in the original XY plane. Project the lip at its local height on the dome.
function rims(c:Pen,p:Piece,m:Matrix,kind:Frame['kind'],flash:number,open:number) {
  const galaxy=kind==='galaxy', planet=kind==='planet'
  if(!p.planes.length || !open)return
  const r=random(129+p.polygon.length)
  const pts=p.polygon
  c.save()
  c.globalCompositeOperation='lighter'
  for (let i=0;i<pts.length;i++) {
    const a=pts[i],b=pts[(i+1)%pts.length]
    const plane=p.planes.find(s=>Math.abs(depth(s,a))<.001 && Math.abs(depth(s,b))<.001)
    if (!plane)continue
    const n=Math.max(1,Math.ceil(distance(a,b)/2.1))
    const hot=plane===p.planes.at(-1) ? flash : 0
    const rim=new Path2D()
    for(let k=0;k<=n;k++){
      const f=k/n
      const x=a[0]+(b[0]-a[0])*f, y=a[1]+(b[1]-a[1])*f
      const d=(x*x+y*y)/(146*146)
      const z=galaxy ? spiralHeight(spiralRadius(x,y)) : 53*Math.sqrt(Math.max(0,1-d))
      const tip=m.project([x,y],z)
      rim.lineTo(...tip)
      if(hot) {
        // Short filaments recoil into the two receding edges as dust escapes.
        c.globalAlpha=hot
        const normal=plane.normal
        if(kind==='web' && r()>.78) {
          const reach=(6+r()*20)*hot
          const tail=shift(tip,normal,-reach)
          c.beginPath()
          c.moveTo(...tip)
          c.quadraticCurveTo(tail[0]+(r()-.5)*7,tail[1]+(r()-.5)*7,...tail)
          c.strokeStyle='#96c8ff8c'
          c.lineWidth=.45+r()*.65
          c.stroke()
          glow(c,...tip,4+r()*8,'#aad8ffa4')
        }
        for(let j=0;j<(galaxy ? 5 : 3);j++){
          const speed=(1-hot)*(galaxy?48:33)
          const [u,v]=shift(tip,normal,(r()-.74)*speed)
          const twist=(r()-.5)*speed*(galaxy?1.1:.48)
          dot(c,u+normal[1]*twist,v-normal[0]*twist,.25+r()**3*1.48,
            r()>.45 ? '#ffd595' : planet ? '#ff8742' : '#cce8ff')
        }
      }
    }
    c.globalAlpha=Math.min(1,.53+hot)*open
    if(galaxy) {
      const u=m.project(a,spiralHeight(spiralRadius(...a)))
      const v=m.project(b,spiralHeight(spiralRadius(...b)))
      const gradient=c.createLinearGradient(...u,...v)
      const fade=Math.min(.45,17/distance(u,v))
      gradient.addColorStop(0,spiralRadius(...a)>.95 ? '#ffa96500':'#ffa965')
      gradient.addColorStop(fade,'#ffa965')
      gradient.addColorStop(1-fade,'#ffa965')
      gradient.addColorStop(1,spiralRadius(...b)>.95 ? '#ffa96500':'#ffa965')
      c.strokeStyle=gradient
    } else c.strokeStyle=planet?'#ffb36a':'#8abeff'
    c.lineWidth=.94+hot*3
    c.stroke(rim)
    if(hot){
      c.globalAlpha=hot*.33
      c.lineWidth=9
      c.stroke(rim)
    }
  }
  c.restore()
}

export function renderer(canvas:HTMLCanvasElement,surface:HTMLCanvasElement,models:Material[],island:CanvasImageSource) {
  const mesh=relief(models)
  const c=canvas.getContext('2d')!
  const still=document.createElement('canvas')
  const ctx=still.getContext('2d')!
  const travel=dive(surface,canvas,models[1].image)
  const approach=passage(surface,canvas,models[2].image,island)
  let cached:Piece[]|undefined, model=0
  const height=(p:Point)=>mesh.height(p,model)
  function draw(frame:Frame) {
    const {pieces,kind,first,last,lift,progress,open,focus,journey,preview,cue}=frame
    const galaxy=kind==='galaxy',planet=kind==='planet'
    model=planet?2:galaxy?1:0
    if(journey) {
      if(kind==='web')travel(journey,still)
      else approach(journey,still,planet)
      return
    }
    const px=Math.max(1,Math.min(1500,Math.round(canvas.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1))))
    if (still.width!==px || canvas.width!==px) {
      canvas.width=canvas.height=still.width=still.height=px
      cached=undefined
    }
    const scale=px/400
    c.setTransform(scale,0,0,scale,px/2,px/2)
    c.clearRect(-200,-200,400,400)
    const moving=progress<1 || open<1 || frame.flash>0
    if(cached!==pieces || moving){
      ctx.setTransform(scale,0,0,scale,px/2,px/2)
      ctx.clearRect(-200,-200,400,400)
      const parents=new Map<Piece,Piece>()
      if(moving && last)for (const split of last.splits) for(const child of split.pair)parents.set(child,split.parent)
      const matrices=pieces.map(p=>pose(p,open,parents.get(p),progress,parents.has(p)?lift:0))
      const size=moving ? Math.min(530,px) : Math.min(1440,Math.max(960,px))
      const image=first ? mesh.draw(pieces,model,matrices,size) : models[model].image
      ctx.save()
      if (!galaxy) {
        ctx.shadowColor=planet?'#3baafb9e':'#6b9cff90'
        ctx.shadowBlur=scale*(first ? 6 : 15)
      }
      ctx.drawImage(image,-200,-200,400,400)
      ctx.restore()
      if(first) pieces.forEach((p,i)=>rims(ctx,p,matrices[i],kind,parents.has(p)?frame.flash:0,open))
      cached=moving ? undefined : pieces
    }
    c.drawImage(still,-200,-200,400,400)
    if(frame.prior && !first)guide(c,frame.prior,true,true)
    if(preview || focus) {
      if(first)for(const piece of focus ? [focus] : preview!.splits.map(s=>s.parent)){
        const m=pose(piece)
        c.strokeStyle='#ffebac'
        c.lineWidth=focus?3:1.5
        c.stroke(path(piece.polygon.map(p=>m.project(p))))
      }
      if(preview)guide(c,preview.line,false,!!preview.splits.length)
    }else if(cue){
      const at=pose(cue.piece).project(cue.point,height(cue.point))
      const span=Math.min(20,Math.sqrt(cue.piece.area)*.26)
      hint(c,planet?island:models[model+1].image,at,span,cue.t)
    }
  }
  return {draw,pick:mesh.pick,height}
}
