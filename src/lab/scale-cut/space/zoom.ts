import { dot, glow, random, tau } from '../art'
import type { Point } from '../geometry'
import { pose } from '../pieces'
import type { Journey } from '../journey'

type Pen=CanvasRenderingContext2D
const ramp=(t:number,a:number,b:number)=> {
  const u=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return u*u*(3-2*u)
}

export function hint(c:Pen,image:CanvasImageSource,at:Point,r:number,t:number) {
  const k=Math.sin(Math.PI*t)**2
  c.save()
  c.translate(...at)
  c.rotate((t-.96)*.65)
  c.globalAlpha=k
  glow(c,0,0,r*1.65,'#080b21f9')
  const w=r*(.54+.86*k)
  c.drawImage(image,-w,-w,2*w,2*w)
  glow(c,0,0,4,'#ffe8a9dc')
  c.restore()
}

export function dive(surface:HTMLCanvasElement,dial:HTMLCanvasElement,galaxy:CanvasImageSource) {
  const ctx=surface.getContext('2d')!
  const rnd=random(849)
  const field=Array.from({length:840},(_,i)=>{
    const angle=rnd()*tau, d=i<135 ? 19+114*rnd() : 14+420*rnd()
    return {x:d*Math.cos(angle),y:d*Math.sin(angle),z:rnd(),
      angle:rnd()*tau,size:.3+rnd()**5, galaxy:i<135 && d>25, variant:i%5}
  })
  // Reserve the bright spiral for the selected object. Surround it with
  // several dimmer kinds of neighbours at different inclinations.
  const satellites=Array.from({length:5},(_,i)=>{
    const tile=document.createElement('canvas')
    tile.width=tile.height=96
    const pen=tile.getContext('2d')!
    pen.translate(48,48)
    if(i<2) {
      pen.scale(i===0?-1:1,1)
      pen.drawImage(galaxy,-48,-48,96,96)
    }else{
      const hue=i===2 ? '#f2a16cba' : i===3 ? '#a2c4ff9b' : '#ffc785b8'
      glow(pen,0,0,46,hue)
      glow(pen,0,0,21,'#fff4cea3')
      glow(pen,0,0,11,'#fffee7ff')
      if (i===3) {
        pen.fillStyle='#3320308a'
        pen.fillRect(-35,2,70,4)
      }
      for(let k=0;k<280;k++) {
        const d=rnd()**2*38,angle=rnd()*tau
        dot(pen,d*Math.cos(angle),d*Math.sin(angle),.4+rnd(),hue)
      }
    }
    return tile
  })

  return function travel({piece,point,height,t,reduced}:Journey,still:HTMLCanvasElement) {
    const w=surface.clientWidth,h=surface.clientHeight
    const px=Math.min(2,devicePixelRatio||1,2100/Math.max(1,w,h))
    if(surface.width!==Math.round(w*px) || surface.height!==Math.round(h*px)){
      surface.width=Math.round(w*px)
      surface.height=Math.round(h*px)
    }
    const box=dial.getBoundingClientRect(), screen=surface.getBoundingClientRect()
    const ratio=box.width/400
    const x=box.left+box.width/2-screen.left, y=box.top+box.height/2-screen.top
    const [u,v]=pose(piece).project(point,height)
    const pan=reduced?0:ramp(t,.095,.53)
    const dive=reduced?0:ramp(t,.13,.84)
    const behind=reduced ? ramp(t,.42,.7) : ramp(t,.29,.58)
    const s=px*ratio
    ctx.resetTransform()
    ctx.clearRect(0,0,surface.width,surface.height)
    ctx.save()
    ctx.setTransform(s,0,0,s,px*x,px*y)
    ctx.translate(u*(1-pan),v*(1-pan))
    // Keep the very same knot under the lens as the surrounding web recedes.
    if(behind<1){
      ctx.save()
      const k=Math.exp(4.6*dive)
      ctx.scale(k,k)
      ctx.globalAlpha=1-behind
      ctx.drawImage(still,-u-200,-v-200,400,400)
      ctx.restore()
    }
    if(reduced) {
      ctx.globalAlpha=1-behind
      glow(ctx,0,0,15,'#ffe69adb')
      dot(ctx,0,0,3,'#fff8dc')
      ctx.globalAlpha=ramp(t,.56,.98)
      const field=dial.parentElement!.getBoundingClientRect()
      ctx.setTransform(px,0,0,px,0,0)
      ctx.drawImage(galaxy,field.left-screen.left,field.top-screen.top,field.width,field.height)
    } else {
      // Let the source flare before it travels, including off-centre taps.
      const pulse=1-ramp(t,.105,.31)
      ctx.globalAlpha=pulse*.46
      ctx.fillStyle='#060917'
      ctx.fillRect(-w/ratio-200,-h/ratio-200,2*w/ratio+400,2*h/ratio+400)
      ctx.globalAlpha=pulse
      glow(ctx,0,0,22,'#ffdb83ec')
      dot(ctx,0,0,2.8,'#fffcee')
      ctx.strokeStyle='#fff5d7'
      ctx.lineWidth=.95
      ctx.beginPath()
      ctx.moveTo(0,-13); ctx.lineTo(0,13)
      ctx.moveTo(-13,0); ctx.lineTo(13,0)
      ctx.stroke()
      const mid=ramp(t,.16,.41)*(1-ramp(t,.59,.93))
      ctx.globalAlpha=mid
      glow(ctx,0,0,490,'#34478fb3')
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      for(const a of field) {
        const z=Math.exp((.8+2.75*a.z)*dive)
        const dx=a.x*z,dy=a.y*z
        if(Math.abs(dx)>w/ratio+66 || Math.abs(dy)>h/ratio+66)continue
        ctx.globalAlpha=mid*(.22+.69*a.z)
        if(a.galaxy) {
          ctx.save()
          ctx.translate(dx,dy)
          ctx.rotate(a.angle)
          ctx.scale(1,a.variant===3 ? .28 : .34+.61*a.z)
          const width=Math.min(87,(1+5*a.size)*z)
          ctx.drawImage(satellites[a.variant],-width,-width,width*2,width*2)
          ctx.restore()
        }else{
          ctx.strokeStyle=a.z>.6?'#ffdda4':'#a5d6ff'
          ctx.lineWidth=a.size
          const tail=1-.032*mid*a.z
          ctx.beginPath()
          ctx.moveTo(dx*tail,dy*tail)
          ctx.lineTo(dx,dy)
          ctx.stroke()
        }
      }
      ctx.restore()
      const reveal=ramp(t,.025,.175)
      const arrive=ramp(t,.45,.985)
      const radius=5+25*ramp(t,.01,.52)+170*arrive
      ctx.globalAlpha=reveal
      ctx.rotate(-.52*(1-ramp(t,.11,.96)))
      ctx.drawImage(galaxy,-radius,-radius,radius*2,radius*2)
      ctx.globalAlpha=(1-arrive)*ramp(t,0,.075)
      glow(ctx,0,0,17+mid*22,'#ffd98e9f')
      dot(ctx,0,0,2+3*mid,'#fff8dd')
    }
    ctx.restore()
  }
}
