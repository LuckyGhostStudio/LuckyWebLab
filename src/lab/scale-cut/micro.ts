import atomURL from './models/atom.webp?inline'
import { ease } from './approach'
import { dot, glow, random, tau } from './art'
import { texture, type Material } from './materials'
import { bead, crystal, lattice, select } from './quartz'
import { dome } from './space/model'
import { web } from './space/shapes'
import { renderer } from './render'
import type { Chapter } from './main'

type Pen=CanvasRenderingContext2D

// A shallow bevel around the six-sided field of view. All lattice
// positions and the knife use the same projection on the flat face.
function prism(){
  const xyz=[0,0,32],indices:number[]=[]
  for(let i=0;i<6;i++){
    const [x,y]=crystal[i],a=2*i+1,b=2*((i+1)%6)+1
    xyz.push(x*.89,y*.89,32,x,y,0)
    indices.push(0,a,b,a,a+1,b,b,a+1,b+1)
  }
  return {xyz:Int16Array.from(xyz,v=>Math.round(v*128)),indices:Uint16Array.from(indices)}
}

function material(atom?:HTMLImageElement):Material {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=1200
  const c=canvas.getContext('2d')!
  c.setTransform(3,0,0,3,600,600)
  if(atom)c.drawImage(atom,-200,-200,400,400)
  else lattice(c)
  const side=document.createElement('canvas')
  side.width=1200
  side.height=480
  const s=side.getContext('2d')!
  s.setTransform(3,0,0,3,600,240)
  const r=random(635)
  if(atom){
    // Only the original density field has a nucleus. Exposed surfaces
    // contain a thin veil of scattered light, even on an off-centre cut.
    const band=s.createLinearGradient(0,-16,0,16)
    band.addColorStop(0,'#53e8ffb9')
    band.addColorStop(.42,'#3624815c')
    band.addColorStop(1,'#b688ff83')
    s.fillStyle=band
    s.fillRect(-146,-16,292,32)
    for(let i=0;i<3000;i++){
      dot(s,280*(r()-.5),32*(r()-.5),.1+r()**4*.66,i%2?'#b6faffad':'#b984ffc7')
    }
  }else{
    const glass=s.createLinearGradient(0,-32,0,32)
    for(const [i,color] of ['#cbffff','#128fc3','#212062','#11488f','#79f9ff'].entries()){
      glass.addColorStop(i/4,color)
    }
    s.fillStyle=glass
    s.fillRect(-200,-80,400,160)
    for(let i=0;i<210;i++){
      const x=r()*400-200,y=r()*70-35
      s.fillStyle=i%2?'#07133852':'#80fffb55'
      s.beginPath()
      s.moveTo(x,y)
      s.lineTo(x+17*r(),y-32*r())
      s.lineTo(x-5*r(),y+22*r())
      s.fill()
    }
    for(let i=0;i<25;i++){
      bead(s,r()*340-170,46*r()-23,3+r()*6,i%3===0)
    }
  }
  return {image:canvas,top:{...texture(c),emissive:true},section:{...texture(s),emissive:true,radial:!!atom},
    grain:false,symmetric:true,...(atom?dome(false,16):prism())}
}

// Bake the neighbouring windows once. Centre spacing is the sum of
// adjacent vertices, so their edges meet regardless of viewing angle.
function neighbours(target:CanvasImageSource){
  const tile=document.createElement('canvas')
  tile.width=tile.height=1664
  const c=tile.getContext('2d')!
  c.setTransform(.5,0,0,.5,832,832)
  c.imageSmoothingQuality='high'
  for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
    if(!i&&!j)continue
    const [x,y]=[0,1].map(k=>(crystal[0][k]+crystal[1][k])*i+(crystal[1][k]+crystal[2][k])*j)
    if(Math.hypot(x,y)>1790)continue
    c.drawImage(target,x-200,y-200,400,400)
  }
  c.globalCompositeOperation='destination-in'
  const mask=c.createRadialGradient(0,0,220,0,0,1660)
  mask.addColorStop(0,'#fffffffa')
  mask.addColorStop(1,'#ffffff00')
  c.fillStyle=mask
  c.fillRect(-1664,-1664,3328,3328)
  return tile
}

// The surrounding fields open out from the same point that was tapped.
// The central tile is exactly the object used when the camera settles.
function focus(field:HTMLCanvasElement,c:Pen,t:number,target:CanvasImageSource,atom:boolean) {
  const z=ease(t,.17,.96)
  const scale=atom? .06+.94*ease(t,.3,1) : .047*Math.exp(Math.log(1/.047)*z)
  if(!atom){
    c.save()
    c.rotate((1-z)*.37)
    c.scale(scale,scale)
    c.globalAlpha=ease(t,.16,.42)
    const fade=1-ease(t,.62,.94)
    c.save()
    c.globalAlpha*=fade
    glow(c,0,0,1810,'#044b9cda')
    c.drawImage(field,-1664,-1664,3328,3328)
    glow(c,0,0,281,'#70ffffbb')
    c.restore()
    c.drawImage(target,-200,-200,400,400)
    c.restore()
  }else{
    c.save()
    c.globalAlpha=ease(t,.06,.19)*(1-ease(t,.34,.62))
    bead(c,0,0,10+36*ease(t,.12,.53),true)
    c.restore()
    const randomPoint=random(421)
    c.save()
    c.globalAlpha=.68*ease(t,.2,.48)*(1-ease(t,.65,.95))
    c.globalCompositeOperation='lighter'
    for(let i=0;i<940;i++){
      const a=tau*randomPoint()+z*(i%2?1:-1)
      const d=(randomPoint()+.15)*17*Math.exp(z*(2.1+randomPoint()*2))
      dot(c,d*Math.cos(a),d*Math.sin(a),.27+randomPoint()*.94,i%2?'#57cfffbc':'#ffc7f9db')
    }
    c.restore()
    c.globalAlpha=ease(t,.24,.56)
    c.scale(scale,scale)
    c.drawImage(target,-200,-200,400,400)
  }
}

export async function extend(chapter:Chapter,materials:Material[]){
  const atom=new Image()
  atom.src=atomURL
  await atom.decode()
  const grain=chapter.stages.at(-1)!
  grain.locate=(piece,aim,avoid)=>select(piece,aim,avoid,true)
  chapter.stages.push(
    {id:'quartz',title:'石英晶格',subject:'晶格',size:'约 1.6 纳米 · 示意',origin:'金色是硅，蓝色是氧',
      outline:crystal,locate:select,retry:'重切晶格'},
    {id:'atom',title:'硅原子',subject:'电子云',size:'约 0.2 纳米 · 示意',origin:'光点的疏密表现电子云',outline:web,retry:'重切电子云'})
  chapter.renderer=(canvas,surface)=>{
    const quartz=material()
    const field=neighbours(quartz.image)
    return renderer(canvas,surface,[...materials,quartz,material(atom)],focus.bind(null,field))
  }
  return chapter
}
