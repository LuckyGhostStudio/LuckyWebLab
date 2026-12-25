import { dot, glow, path, random, tau } from './art.ts'
import { type Point, distance } from './geometry.ts'
import { depth, inside, pose, type Piece } from './pieces.ts'

type Pen=CanvasRenderingContext2D
export const crystal:Point[]=Array.from({length:6},(_,i)=>{
  const a=tau*i/6-.32
  return [159*Math.cos(a),153*Math.sin(a)]
})

// A thin projected slice of alpha quartz. Fractional Si/O sites repeat
// around the threefold screw axis, with the basal axes 120 degrees apart.
type Site={si:boolean,p:Point,z:number}
function sites(){
  const result:Site[]=[]
  for(const si of [true,false])for(const flip of (si?[1]:[1,-1])){
    let x=si?.47:flip===1?.413:.413-.267,y=si?0:flip*.267,z=si?0:flip*.119
    for(let turn=0;turn<3;turn++){
      for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)for(let c=-2;c<=2;c++){
        const u=(a+x-(b+y)*.5)*.491, v=(b+y)*.4252, w=(c+z)*.54
        const h=.8*v-.6*w, d=.6*v+.8*w
        const p:Point=[190*(u*.94+h*.34),190*(h*.94-u*.34)]
        if(Math.abs(d)<.24 && Math.hypot(...p)<194)result.push({si,p,z:d})
      }
      const old=x
      x=-y
      y=old-y
      z-=1/3
    }
  }
  return result.sort((a,b)=>a.z-b.z)
}
const nodes=sites()
const silicon=nodes.filter(a=>a.si && inside(crystal,a.p))

// Select in the same projected coordinates as the rendered face. A tiny
// shard with no visible silicon has a deeper layer under the tapped spot.
export function select(piece:Piece,aim?:Point,avoid:Point[]=[],grain=false) {
  const m=pose(piece)
  const at=(p:Point)=>m.project(p,32)
  const target=aim??at(piece.center)
  let point=piece.center, best=Infinity
  if(aim){
    const local=m.local(aim)
    if(inside(piece.polygon,local))point=local
  }
  if(grain && !aim && avoid.length){
    for(const [x,y] of piece.polygon){
      const p:Point=[x*.54+piece.center[0]*.46,y*.54+piece.center[1]*.46]
      if(inside(piece.polygon,p) && avoid.every(q=>distance(at(p),q)>55))return {point:p,mineral:false}
    }
  }
  if(!grain)for(const site of silicon){
    if(!inside(piece.polygon,site.p))continue
    const pos=at(site.p)
    const room=Math.min(...piece.planes.map(plane=>depth(plane,site.p)))
    const hidden=avoid.some(p=>distance(pos,p)<47)
    if(aim && distance(pos,aim)<8)return {point:site.p,mineral:false}
    const score=distance(pos,target)+Math.max(0,12-room)*3-30*site.z+(hidden?110:0)
    if(score<best && (!aim || distance(pos,target)<64)){best=score; point=site.p}
  }
  return {point,mineral:false}
}

export function bead(c:Pen,x:number,y:number,r:number,si:boolean){
  const g=c.createRadialGradient(x-r*.37,y-r*.43,.03*r,x,y,r)
  const palette=si?['#fffffa','#ffedab','#ffad37','#b44212','#521835','#ffd680']
    :['#ffffff','#cdffff','#3ee6fa','#1983c0','#192b77','#69efff']
  ;[0,.16,.43,.68,.87,1].forEach((p,i)=>g.addColorStop(p,palette[i]))
  glow(c,x,y,r*2.25,si?'#ff841397':'#00eaff86')
  dot(c,x,y,r,g)
  dot(c,x-r*.33,y-r*.45,r*.16,'#ffffffdd')
  dot(c,x-r*.13,y-r*.55,r*.065,'#ffffffcc')
}

export function lattice(c:Pen) {
  const r=random(3213)
  c.save()
  c.clip(path(crystal))
  const bg=c.createLinearGradient(-40,-140,40,140)
  bg.addColorStop(0,'#117498')
  bg.addColorStop(.36,'#063052')
  bg.addColorStop(.74,'#121b4a')
  bg.addColorStop(1,'#45317d')
  c.fillStyle=bg
  c.fillRect(-180,-180,360,360)
  for(let i=0;i<5200;i++){
    dot(c,r()*340-170,r()*340-170,.08+r()**4*.69,r()>.12?'#64daff41':'#c6fbff92')
  }
  for(const a of nodes){
    for(const b of nodes){
      if(a.si===b.si || a.z>b.z)continue
      const d=Math.hypot(distance(a.p,b.p)/190,a.z-b.z)
      if(d<.15 || d>.17)continue
      c.globalAlpha=.52+a.z*1.65
      c.beginPath()
      c.moveTo(...a.p)
      c.lineTo(...b.p)
      for(const [n,color] of ['#49dcff45','#76cafa','#ebffff'].entries()){
        c.lineWidth=[6.5,3,1][n]
        c.strokeStyle=color
        c.stroke()
      }
    }
    c.globalAlpha=Math.min(1,.83+a.z*2.1)
    bead(c,...a.p,(a.si?11.7:7.7)*(1+.65*a.z),a.si)
  }
  c.globalAlpha=1
  const inset=crystal.map(([x,y]):Point=>[x*.89,y*.89])
  for(let i=0;i<6;i++){
    const j=(i+1)%6
    c.fillStyle=['#68caff66','#1c1e608a','#856eff66','#a1faff85','#baf8ff59','#01184e8f'][i]
    const edge=path([crystal[i],crystal[j],inset[j],inset[i]])
    c.fill(edge)
    c.strokeStyle='#9df9ffbd'
    c.lineWidth=.85
    c.stroke(edge)
    const [x,y]=inset[i]
    glow(c,x,y,18,'#4adfffcb')
    glow(c,x,y,4,'#ffffff')
  }
  c.lineWidth=3
  c.strokeStyle='#cdfdff'
  c.stroke(path(crystal))
  c.restore()
}
