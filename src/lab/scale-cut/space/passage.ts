import cloudsURL from '../models/clouds.webp?inline'
import { dot, glow, random, tau } from '../art'
import { pose } from '../pieces'
import type { Journey } from '../journey'

type Pen=CanvasRenderingContext2D
function ease(t:number,a:number,b:number) {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

const planetColors=['#b49a88','#eca554','#64a8f7','#e97743','#f0bc81','#95c9ca']
function system(c:Pen,t:number,image:CanvasImageSource) {
  const reveal=ease(t,.15,.4), follow=ease(t,.47,.82)
  const advance=ease(t,.50,1)
  const size=.1+.90*reveal+follow*2.68
  const turn=.64-(t-.28)*1.24
  const side=118*Math.cos(turn),alt=56*Math.sin(turn)
  const offsetX=side*size*(1-follow),offsetY=alt*size*(1-follow)
  c.save()
  c.rotate(-.27)
  c.translate(-side*size*follow,-alt*size*follow)
  c.scale(size,size)
  c.globalAlpha=ease(t,.07,.22)*(1-ease(t,.65,.86))
  for(let i=5;i>=0;i--){
    const r=[47,77,118,161,234,306][i]
    c.beginPath()
    c.ellipse(0,0,r,r*56/118,0,0,tau)
    c.lineWidth=i===2?.85:.55
    c.strokeStyle=i===2?'#87d2ff94':'#ffe2ae49'
    c.stroke()
    if(i===2)continue
    const a=1.4+i*2.21-1.65*t*Math.pow(97/r,1.5)
    const x=r*Math.cos(a),y=r*56/118*Math.sin(a),radius=[2.4,4.1,0,3,11,7][i]
    const grad=c.createRadialGradient(x-radius*.4,y-radius*.4,0,x,y,radius)
    grad.addColorStop(0,'#fff5d1')
    grad.addColorStop(.53,planetColors[i])
    grad.addColorStop(1,'#18182a')
    dot(c,x,y,radius,grad)
    if(i===5){
      c.beginPath()
      c.ellipse(x,y,14,4,.25,0,tau)
      c.strokeStyle='#99dbf0af'
      c.stroke()
    }
  }
  c.globalAlpha=1-ease(t,.69,.82)
  c.globalCompositeOperation='lighter'
  glow(c,0,0,115,'#ff6e1c69')
  glow(c,0,0,54,'#ff9d28c2')
  for(let i=0;i<120;i++) {
    const a=i*tau/120
    const r=16+2*Math.sin(i*4+t*18)+3*Math.sin(i*7+t*5)
    glow(c,r*Math.cos(a),r*Math.sin(a),7,'#ff5c133d')
  }
  dot(c,0,0,16,'#ffdf6d')
  glow(c,0,0,22,'#fffac1ff')
  c.restore()
  c.save()
  c.rotate(-.27)
  c.translate(offsetX,offsetY)
  c.rotate(.27)
  const radius=7*reveal+193*advance**1.5
  c.globalAlpha=ease(t,.22,.39)
  glow(c,0,0,17+radius*.86,'#45caff94')
  c.drawImage(image,-radius,-radius,2*radius,2*radius)
  c.restore()
}

function descent(c:Pen,t:number,image:CanvasImageSource,cloud:HTMLImageElement) {
  const ocean=ease(t,.25,.55), through=ease(t,.26,.95)
  const radius=3+21*ease(t,.25,.6)+176*ease(t,.53,1)
  c.save()
  c.globalAlpha=ocean*(1-ease(t,.74,1))
  const water=c.createRadialGradient(0,0,0,0,0,510)
  water.addColorStop(0,'#26bcb0')
  water.addColorStop(.32,'#095e79')
  water.addColorStop(1,'#06182c')
  c.fillStyle=water
  c.fillRect(-1400,-1400,2800,2800)
  const r=random(12)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<1000;i++){
    const a=r()*tau, d=(8+r()*298)*(1+through*6)
    c.fillStyle=i%4?'#78eff72a':'#d5ffffa7'
    c.fillRect(Math.cos(a)*d,Math.sin(a)*d,.5+through*3,.64)
  }
  c.restore()
  c.save()
  c.globalAlpha=ease(t,.18,.38)
  glow(c,0,0,1.04*radius,'#51dfbc66')
  c.drawImage(image,-radius,-radius,2*radius,2*radius)
  c.restore()
  // Two moving layers pass either side of the selected shoreline. Keep
  // the target in the clear gap between the banks throughout the descent.
  const wind=ease(t,.2,.46)*(1-ease(t,.66,.91))
  if(!wind || !cloud.naturalWidth)return
  for(let k=0;k<6;k++){
    c.save()
    const near=k>=3
    const side=k%2===0?1:-1
    const size=(near?200:153)*(1+through*1.65)
    const d=(near?.31:.43)*size+through**2*(near?630:340)
    c.rotate(-.26+.34*Math.sin(k*6.9))
    c.translate(size*.61*Math.cos(k*2.4),side*d)
    c.globalAlpha=wind*(near?.92:.65)
    c.drawImage(cloud,-size,-size*.5,size*2,size)
    c.restore()
  }
}

export function passage(surface:HTMLCanvasElement,dial:HTMLCanvasElement,planet:CanvasImageSource,island:CanvasImageSource) {
  const c=surface.getContext('2d')!
  const cloud=new Image()
  cloud.src=cloudsURL
  const rand=random(419)
  const stars=Array.from({length:720},()=>({a:rand()*tau,r:14+rand()*360,s:rand()}))
  return (journey:Journey,still:HTMLCanvasElement,toSea:boolean)=>{
    const {point,piece,t,reduced,height}=journey
    const target=toSea?island:planet
    const frame=surface.getBoundingClientRect(),field=dial.getBoundingClientRect()
    const px=Math.min(2,devicePixelRatio||1,2100/Math.max(frame.width,frame.height))
    const w=Math.round(frame.width*px),h=Math.round(frame.height*px)
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
    c.resetTransform()
    c.clearRect(0,0,w,h)
    const s=px*field.width/400
    const [x,y]=pose(piece).project(point,height)
    const hold=reduced ? 1 : 1-ease(t,.085,.42)
    const alpha=reduced ? 1-ease(t,.44,.72) : 1-ease(t,.24,.49)
    c.save()
    c.setTransform(s,0,0,s,px*(field.left-frame.left+field.width/2)+s*x*hold,
      px*(field.top-frame.top+field.height/2)+s*y*hold)
    if(alpha>0) {
      c.save()
      c.globalAlpha=alpha
      const zoom=reduced ? 1 : Math.exp(3.05*ease(t,.13,.62))
      c.scale(zoom,zoom)
      c.drawImage(still,-200-x,-200-y,400,400)
      c.restore()
      c.save()
      c.globalAlpha=alpha
      c.fillStyle='#020a1d66'
      c.fillRect(-1400,-1400,2800,2800)
      glow(c,0,0,19,toSea?'#7dffeedb':'#ffc567e3')
      dot(c,0,0,3,'#fffde2')
      c.strokeStyle='#fff8cc'
      c.lineWidth=.84
      c.beginPath()
      c.arc(0,0,7+(reduced?0:6*ease(t,.04,.24)),0,tau)
      c.stroke()
      c.restore()
    }
    if(reduced){
      const box=dial.parentElement!.getBoundingClientRect()
      c.setTransform(px,0,0,px,0,0)
      c.globalAlpha=ease(t,.54,1)
      c.drawImage(target,box.left-frame.left,box.top-frame.top,box.width,box.height)
    } else if(toSea) {
      descent(c,t,target,cloud)
    } else {
      c.save()
      c.globalAlpha=ease(t,.11,.36)*(1-ease(t,.6,.91))
      for(const star of stars){
        const d=star.r*Math.exp(ease(t,.16,.89)*(1+star.s*2.3))
        dot(c,d*Math.cos(star.a),d*Math.sin(star.a),.24+star.s*.81,star.s>.81?'#ffe6bc':'#bcdbff82')
      }
      c.restore()
      system(c,t,planet)
    }
    c.restore()
  }
}
