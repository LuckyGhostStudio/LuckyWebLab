import { dot, glow, island, path, random, tau } from './art'
import type { Point } from './geometry'
import { pose, type Piece } from './pieces'
import { inland } from './shore'
import type { Material } from './materials'

type Pen = CanvasRenderingContext2D
export type Journey = { piece: Piece, point: Point, mineral: boolean, height: number, t: number, reduced: boolean }
const ease = (n: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, n)))) / 2

// Cache the neighbouring grains. The centre is reserved for the playable one.
function grains(mineral=false) {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 1200
  const c = layer.getContext('2d')!
  c.translate(600, 600)
  c.scale(50, 50)
  c.fillStyle = mineral ? '#483332' : '#bb7138'
  c.fillRect(-12, -12, 24, 24)
  const r = random(213)
  const colors = mineral
    ? ['#85624b','#d58f4b','#68535a','#bc7951','#eaba7c','#79676b','#66443e','#928785','#cf946e']
    : ['#f8b95d','#d99349','#ffdc84','#ffe5a3','#fac47c','#eab460','#d07d41','#ffecc4','#f9d4a2']
  for (let j = -35; j <= 35; j++) for (let i = -33; i <= 33; i++) {
    if (!i && !j) continue
    const x = (i + (j % 2) * .42 + .5 * (r() - .5)) * .36
    const y = (j + .46 * (r() - .5)) * .34
    if (x*x + y*y > 146) continue
    const radius = .10 + .135 * r(), angle = r() * tau
    const rock = new Path2D()
    const sides = mineral ? 5 : 8
    for (let k = 0; k < sides; k++) {
      const t = k * tau / sides + angle, s = radius * (.69 + .35 * r()) * (mineral ? 1.42 : 1)
      rock.lineTo(x + s * Math.cos(t), y + s * Math.sin(t))
    }
    rock.closePath()
    c.save()
    c.translate(.02, .05)
    c.fillStyle = '#743715aa'
    c.fill(rock)
    c.restore()
    c.fillStyle = mineral && Math.abs(y-.38*x-.21*Math.sin(2*x))<.4 ? '#ffce79' : colors[Math.floor(r() * colors.length)]
    c.fill(rock)
    c.save()
    c.clip(rock)
    dot(c, x - radius * .6, y - radius * .67, radius * .82, '#fff9d84d')
    dot(c, x + radius * .7, y + radius * .64, radius * .79, '#9c491f47')
    c.restore()
  }
  const mask = c.createRadialGradient(0, 0, 5, 0, 0, 12)
  mask.addColorStop(0, 'black')
  mask.addColorStop(1, 'transparent')
  c.globalCompositeOperation = 'destination-in'
  c.fillStyle = mask
  c.fillRect(-12, -12, 24, 24)
  return layer
}

// Under an inland patch, expose broken rock and a quartz vein. The vein
// follows the same slope as the golden grains in the next magnification.
function outcrop() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const c = tile.getContext('2d')!
  c.translate(256,256)
  const r = random(582)
  const ring = (size:number):Point[] => Array.from({length:22}, (_,i)=>{
    const a = tau*i/22, radius = size*(.69+.31*r())
    return [radius*Math.cos(a),radius*.79*Math.sin(a)]
  })
  const rim = ring(235)
  c.shadowColor='#1e0f06cb'
  c.shadowBlur=24
  c.shadowOffsetY=14
  c.fillStyle='#3e3028'
  c.fill(path(rim))
  c.shadowBlur=c.shadowOffsetY=0
  const colors=['#534139','#817067','#625856','#93664d','#b48662','#75533d','#5f4c43']
  let outer=rim
  for (const size of [160,110,62,0]) {
    const inner=ring(size)
    for (const [i,a] of outer.entries()) {
      const j=(i+1)%outer.length
      for (const face of [[a,outer[j],inner[i]],[inner[i],outer[j],inner[j]]]) {
        c.fillStyle=colors[Math.floor(r()*colors.length)]
        c.fill(path(face))
      }
    }
    outer=inner
  }
  c.clip(path(rim))
  for (let i=0;i<2800;i++) {
    c.fillStyle = r()>.5 ? '#ffddb430' : '#1a0f1f38'
    c.fillRect(r()*450-225,r()*400-200,r()*4,r()*5)
  }
  c.beginPath()
  for (let x=-220; x<=220; x+=10) {
    const y=x ? x*.38+7*Math.sin(x*.12)+r()*17-9 : 0
    c.lineTo(x,y)
    if (r()<.14) {
      c.lineTo(x+26,y-28)
      c.lineTo(x+31,y-46)
      c.moveTo(x,y)
    }
  }
  c.shadowColor='#ff9d21'
  c.shadowBlur=22
  c.strokeStyle='#e38630'
  c.lineWidth=14
  c.stroke()
  c.strokeStyle='#fff4b3'
  c.lineWidth=4
  c.stroke()
  return tile
}

function marker(c: Pen, x: number, y: number, t: number, zoom: number) {
  c.save()
  c.globalAlpha = 1 - ease((t - .56) / .15)
  glow(c, x, y, 17, '#fff391dd')
  dot(c, x, y, 2.3, '#fffde3')
  c.strokeStyle = '#6c340ac9'
  c.lineWidth = 3.5
  c.beginPath()
  c.arc(x, y, 7 + 5 * ease(t / .15) + zoom * .12, 0, tau)
  c.stroke()
  c.lineWidth = 1.5
  c.strokeStyle = '#fffce4'
  c.stroke()
  c.restore()
}

export function camera(surface: HTMLCanvasElement, dial: HTMLCanvasElement, materials: Material[]) {
  const [base, crystal] = materials.map(m=>m.image)
  const c = surface.getContext('2d')!
  const layer = grains()
  const rock = outcrop()
  let ore: HTMLCanvasElement | undefined
  const beach = path(island)
  beach.addPath(path(inland))
  return ({ piece, point: focus, height, mineral, t, reduced }: Journey, drawOpening: (ctx:Pen, flatten:number, fall:number) => void) => {
    // Extend to the viewport while keeping the pivot aligned to the playfield,
    // including the off-centre landscape layout and mid-flight resizes.
    const rect = surface.getBoundingClientRect(), field = dial.getBoundingClientRect()
    const px = Math.min(devicePixelRatio, 2, 1920 / Math.max(rect.width, rect.height))
    const w = Math.round(rect.width * px), h = Math.round(rect.height * px)
    if (surface.width !== w || surface.height !== h) {
      surface.width = w
      surface.height = h
    }
    c.resetTransform()
    c.clearRect(0, 0, w, h)
    c.scale(px, px)
    c.translate(field.left - rect.left + field.width / 2, field.top - rect.top + field.height / 2)
    c.scale(field.width / 400, field.width / 400)

    const flatten = reduced ? 0 : ease(t / .28)
    const [px0, py0] = pose(piece,1-flatten).project(focus,height)
    const lock = reduced ? 0 : ease((t - .09) / .39)
    const [startX,startY] = pose(piece).project(focus,height)
    const x = startX * (1 - lock), y = startY * (1 - lock)
    const zoom = reduced ? 1 : 900 ** ease((t - .15) / .85)
    const fall = ease((t - .02) / .26)
    const dusk = ease((t - .6) / .29)
    c.save()
    c.translate(x, y)
    c.scale(zoom, zoom)
    c.translate(-px0, -py0)
    if (flatten < 1) {
      if (reduced) c.globalAlpha = 1 - dusk
      drawOpening(c, flatten, fall)
    } else if (dusk < 1) {
      c.clip(path(piece.polygon))
      c.globalAlpha = 1 - dusk
      c.drawImage(base, -200, -200, 400, 400)
      if (mineral) {
        c.save()
        c.globalAlpha *= ease((t-.275)/.105)
        c.drawImage(rock,focus[0]-16,focus[1]-16,32,32)
        c.restore()
      }
      if (zoom > 5) {
        if (!mineral) c.clip(beach, 'evenodd')
        c.globalAlpha *= ease((Math.log(zoom) - 1.61) / 1.86)
        c.drawImage(mineral ? ore ??= grains(true) : layer, focus[0] - 12, focus[1] - 12, 24, 24)
      }
    }
    c.restore()
    if (reduced) {
      c.save()
      c.globalAlpha = 1 - dusk
      c.drawImage(crystal, x - 16, y - 16, 32, 32)
      c.globalAlpha = dusk
      const destination=dial.parentElement!.getBoundingClientRect()
      c.setTransform(px,0,0,px,0,0)
      c.drawImage(crystal,destination.left-rect.left,destination.top-rect.top,destination.width,destination.height)
      c.restore()
    } else {
      const size = 200 * zoom / 900
      c.save()
      c.globalAlpha = 1 - dusk
      glow(c, x, y, 8 + size * 1.5, '#ffc242aa')
      c.restore()
      c.drawImage(crystal, x - size, y - size, size * 2, size * 2)
    }
    marker(c, x, y, t, zoom)
  }
}
