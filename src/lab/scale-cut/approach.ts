import { dot, glow, tau } from './art'
import { pose } from './pieces'
import type { Journey } from './journey'

export function ease(t:number,a:number,b:number) {
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

// Keep the selected fragment under the lens as its local view takes over.
export function approach(surface:HTMLCanvasElement,dial:HTMLCanvasElement,
    journey:Journey,still:HTMLCanvasElement,target:CanvasImageSource,
    color:string,paint:(c:CanvasRenderingContext2D,t:number)=>void) {
  const {point,piece,t,reduced,height}=journey
  const c=surface.getContext('2d')!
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
    glow(c,0,0,19,color)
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
  } else paint(c,t)
  c.restore()
}
