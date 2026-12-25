import { dot, glow, path, random } from '../art'
import type { Material, Map2D } from '../materials'
import planetURL from '../models/planet.webp?inline'
import webURL from '../models/web.webp?inline'
import galaxyURL from '../models/spiral.webp?inline'
import { web, spiral, spiralHeight } from './shapes'

function bitmap(ctx:CanvasRenderingContext2D):Map2D {
  const {width,height}=ctx.canvas
  return {width,height,pixels:new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer)}
}

// The two sides of a cut share the same coordinates along the blade and in depth.
function walls(source:HTMLImageElement, galaxy:boolean) {
  const layer=document.createElement('canvas')
  layer.width=1200
  layer.height=480
  const ctx=layer.getContext('2d')!
  ctx.scale(3,3)
  ctx.fillStyle=galaxy ? '#46192c' : '#18204b'
  ctx.fillRect(0,0,400,160)
  ctx.globalCompositeOperation='screen'
  ctx.globalAlpha=.72
  ctx.drawImage(source,370,420,700,600,0,0,400,160)
  ctx.globalAlpha=1
  const rnd=random(242)
  // Strings of hot matter run across the nearly edge-on galactic disc.
  if (galaxy) for (let k=0;k<75;k++) {
    const amp=1+rnd()*6
    ctx.beginPath()
    for(let i=0;i<=400;i++) ctx.lineTo(i,48+k*.84+amp*Math.sin(i*.064)+rnd())
    ctx.strokeStyle=k%6 ? '#ff8a431d' : '#ffd49f80'
    ctx.lineWidth=1+rnd()
    ctx.stroke()
  }
  for(let i=0;i<7000;i++){
    const x=rnd()*400, y=rnd()*160
    if(i%43===0)glow(ctx,x,y,2+rnd()*7,galaxy?'#ff924788':'#86dfff7a')
    dot(ctx,x,y,.12+rnd()**6*.78,i%3 ? '#fcfcffb0':'#ffdb8dcb')
  }
  return bitmap(ctx)
}

// Depth in the compressed sphere runs from -53 to +53. A radial palette
// keeps the hot core concentric on any axis, even after repeated cuts.
function interior():Map2D {
  const layer=document.createElement('canvas')
  layer.width=1200
  layer.height=480
  const ctx=layer.getContext('2d')!
  ctx.setTransform(3,0,0,3*53/146,600,240)
  const colors=ctx.createRadialGradient(0,0,0,0,0,146)
  const stops:[number,string][]=[
    [0,'#fffdeb'],[.24,'#fff5af'],[.26,'#ffdf65'],[.48,'#ff7a14'],[.51,'#ffd56e'],
    [.53,'#97311d'],[.63,'#e85c21'],[.76,'#691d23'],[.84,'#ff9441'],
    [.87,'#873225'],[.947,'#461a24'],[.956,'#ecb786'],[.978,'#492937'],[1,'#78ddea'],
  ]
  for (const [at,color] of stops)colors.addColorStop(at,color)
  ctx.fillStyle=colors
  ctx.fillRect(-200,-220,400,440)
  const r=random(14)
  for(let i=0;i<5000;i++) {
    const d=55+92*r(), a=(r()-.5)*Math.PI
    ctx.lineWidth=.25+r()*2
    ctx.strokeStyle=r()>.52?'#ffe7a02d':'#550b192d'
    ctx.beginPath()
    ctx.arc(0,0,d,a,a+r()*.14)
    ctx.stroke()
  }
  return {...bitmap(ctx),radial:true}
}

async function build(kind:'web'|'galaxy'|'planet'):Promise<Material> {
  const galaxy=kind==='galaxy', planet=kind==='planet'
  const source=new Image()
  source.src=planet ? planetURL : galaxy ? galaxyURL : webURL
  await source.decode()
  const points=galaxy ? spiral : web
  const image=document.createElement('canvas')
  image.width=image.height=source.width
  const c=image.getContext('2d')!
  const s=image.width/400
  c.setTransform(s,0,0,s,image.width/2,image.height/2)
  c.drawImage(source,-200,-200,400,400)
  const top={...bitmap(c),emissive:galaxy}
  if (!galaxy) {
    c.globalCompositeOperation='destination-in'
    c.fill(path(points))
  }

  return {image,top,section:planet ? interior() : walls(source,galaxy),grain:galaxy,symmetric:true,
    ...dome(galaxy,53)}
}

export function dome(galaxy:boolean,depth:number) {
  const points=galaxy ? spiral : web
  // Rings become denser near the horizon. A thicker central bulge and
  // shallow outer arms give the second cut a different cross section.
  const xyz:number[]=[], indices:number[]=[]
  const rings=galaxy ? 10 : 12
  const height=(r:number)=>galaxy ? spiralHeight(r) : depth*Math.sqrt(Math.max(0,1-r*r))
  xyz.push(0,0,height(0))
  let previous=0, count=1
  for(let j=1;j<=rings;j++){
    const r=Math.sin(j/rings*Math.PI/2)
    // Fewer triangles near the core, full scoring resolution at the edge.
    const n=galaxy ? 360 : j===rings ? 720 : j<5 ? 60 : j<9 ? 120 : 240
    const base=xyz.length/3
    for(let i=0;i<n;i++) {
      const [x,y]=points[i*points.length/n]
      xyz.push(x*r,y*r,height(r))
      const inner=previous+Math.floor(i*count/n)
      const next=previous+(Math.floor((i+1)*count/n)%count)
      const outer=base+(i+1)%n
      indices.push(inner,base+i,outer)
      if(inner!==next)indices.push(inner,outer,next)
    }
    previous=base
    count=n
  }
  return {xyz:Int16Array.from(xyz,n=>Math.round(n*128)),indices:Uint16Array.from(indices)}
}
export const models=()=>Promise.all([build('web'),build('galaxy'),build('planet')])
