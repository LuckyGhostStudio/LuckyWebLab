import { dot, glow, path, random } from '../art'
import type { Material, Map2D } from '../materials'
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

async function build(galaxy:boolean):Promise<Material> {
  const source=new Image()
  source.src=galaxy ? galaxyURL : webURL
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

  // Rings become denser near the horizon. A thicker central bulge and
  // shallow outer arms give the second cut a different cross section.
  const xyz:number[]=[], indices:number[]=[]
  const rings=galaxy ? 10 : 12
  const height=(r:number)=>galaxy ? spiralHeight(r) : 53*Math.sqrt(Math.max(0,1-r*r))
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
  return {image,top,section:walls(source,galaxy),grain:galaxy,symmetric:true,
    xyz:Int16Array.from(xyz,n=>Math.round(n*128)),indices:Uint16Array.from(indices)}
}
export const models=()=>Promise.all([build(false),build(true)])
