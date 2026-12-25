import { approach } from './approach'
import { hint } from './space/zoom'
import { dot, glow, island, path, random } from './art'
import { shift, type Cut, type Line, type Point } from './geometry'
import { camera, type Journey } from './journey'
import type { Material } from './materials'
import { pose, type Piece, type Stroke } from './pieces'
import { relief } from './relief'

type Pen = CanvasRenderingContext2D

// A static layer for sea glints, drifting dust and fine paper grain.
export function backdrop(canvas: HTMLCanvasElement, grain: boolean,kind:Frame['kind']) {
  const r = random(818)
  const w = canvas.clientWidth, h = canvas.clientHeight
  canvas.width = w * 1.5
  canvas.height = h * 1.5
  const c = canvas.getContext('2d')!
  c.scale(1.5, 1.5)
  const paper = document.createElement('canvas')
  paper.width = paper.height = 240
  const tile = paper.getContext('2d')!
  for (let i = 0; i < 6400; i++) {
    tile.fillStyle = r() < .5 ? '#effffd12' : '#000d251c'
    tile.fillRect(r() * 240, r() * 240, 1, 1)
  }
  c.fillStyle = c.createPattern(paper, 'repeat')!
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h / 1100; i++) {
    const x = r() * w, y = r() * h, s = r() ** 3
    if (kind==='quartz'||kind==='atom') {
      const color=kind==='atom'?'#b682ff':'#53ddff'
      if(s>.78)glow(c,x,y,6+25*r(),color+'18')
      dot(c,x,y,s*1.4+.23,color+'6a')
      continue
    }
    if (grain && s > .86) glow(c, x, y, 16 * s, '#ffb33822')
    dot(c, x, y, s * 1.38 + .28, grain ? '#ffce7561' : '#b7fff860')
    if (s > .84 && !grain) {
      c.save()
      c.translate(x, y)
      c.rotate(-.14)
      c.scale(1, .09)
      dot(c, 0, 0, 7, '#a8fff84d')
      dot(c, 8, 26, 3.4, '#a8fff833')
      c.restore()
    }
  }
}

export function guide(c: Pen, line: Line, old: boolean, valid: boolean) {
  c.save()
  c.strokeStyle = old ? '#fffce4be' : valid ? '#fffde8' : '#fff7ca'
  c.shadowColor = '#052536'
  c.shadowBlur = 5
  c.lineWidth = old ? 1.3 : 2
  if (old || !valid) c.setLineDash([5, 4])
  c.beginPath()
  c.moveTo(...line.from)
  c.lineTo(...line.to)
  c.stroke()
  if (!old) {
    c.shadowColor = valid ? '#ffca56' : '#06313f'
    c.shadowBlur = 10
    c.stroke()
    for (const pt of [line.from, line.to]) {
      dot(c, ...pt, 5.3, '#fffceb')
      dot(c, ...pt, 2.8, valid ? '#d89431' : '#164051')
    }
  }
  c.restore()
}

export type Frame = {
  kind: 'web' | 'galaxy' | 'planet' | 'island' | 'grain' | 'quartz' | 'atom'
  pieces: Piece[]
  first?: Cut
  last?: Stroke
  prior?: Cut
  preview?: Stroke
  focus?: Piece
  open: number
  progress: number
  lift: number
  flash: number
  journey?: Journey
  cue?: {piece:Piece, point:Point, t:number}
}

function surf() {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 1000
  const c = layer.getContext('2d')!
  c.setTransform(2.5,0,0,2.5,500,500)
  const r = random(514)
  c.fillStyle = '#44ebcc21'
  c.fill(path(island.map(([x,y])=>[x*1.062,y*1.062])))
  for (const [x,y] of island) for (let i=0; i<9; i++) {
    const scale = 1 + r()**2*.125
    dot(c,x*scale+r()*2,y*scale+r()*2,.15+r()**3*1.13, r()<.46?'#93ffef85':'#dcfff481')
  }
  // Cut the surf once with its owner. In a long run, clipping a full sea
  // texture by every historical cutting plane on each frame dominates work.
  const coast = new Set(island)
  const tiles = new WeakMap<Piece,{ tile:HTMLCanvasElement, left:number, top:number } | null>()
  return (ctx:Pen,piece:Piece) => {
    if (!piece.planes.length) {
      ctx.drawImage(layer,-200,-200,400,400)
      return
    }
    if (!tiles.has(piece)) {
      const edge = piece.polygon.filter(p=>coast.has(p))
      if (!edge.length) { tiles.set(piece,null); return }
      const xs = edge.map(p=>p[0]), ys = edge.map(p=>p[1])
      const left = Math.floor(Math.min(...xs))-22, top = Math.floor(Math.min(...ys))-22
      const tile = document.createElement('canvas')
      tile.width = Math.ceil((Math.max(...xs)-left+22)*2.5)
      tile.height = Math.ceil((Math.max(...ys)-top+22)*2.5)
      const pen = tile.getContext('2d')!
      pen.setTransform(2.5,0,0,2.5,-left*2.5,-top*2.5)
      for (const {normal:[x,y],offset} of piece.planes) {
        const a: Point = [x*offset+240*y,y*offset-240*x], b: Point = [x*offset-240*y,y*offset+240*x]
        pen.clip(path([a,b,shift(b,[x,y],400),shift(a,[x,y],400)]))
      }
      pen.drawImage(layer,-200,-200,400,400)
      tiles.set(piece,{tile,left,top})
    }
    const data=tiles.get(piece)
    if (data) ctx.drawImage(data.tile,data.left,data.top,data.tile.width/2.5,data.tile.height/2.5)
  }
}

function glimmer(c:Pen, frame:Frame) {
  if (!frame.flash || !frame.last) return
  const r = random(372 + frame.pieces.length)
  const amount = frame.flash
  const atom=frame.kind==='atom',quartz=frame.kind==='quartz'
  const height=atom?0:quartz?24:frame.kind==='grain'?4:-20
  c.save()
  c.globalAlpha = amount
  c.globalCompositeOperation = 'lighter'
  // Sparks stay with the freshly exposed edge, even for a multi-piece stroke.
  for (const {pair,parent,cut} of frame.last.splits) for (const piece of pair) {
    const plane = piece.planes.at(-1)!
    const {project} = pose(piece,frame.open,parent,frame.progress,frame.lift)
    const perfect = cut.shares[0]===500
    const {polygon} = piece
    for (let i=0; i<polygon.length; i++) {
      const a = polygon[i], b = polygon[(i+1)%polygon.length]
      if ([a,b].some(([x,y])=>Math.abs(plane.normal[0]*x+plane.normal[1]*y-plane.offset)>.001)) continue
      const count = Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/6)
      for (let j=0; j<count; j++) {
        const k = r()
        const p:Point = [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
        const [x,y] = project(p,height)
        const color=atom?'#deb4ff7a':quartz?'#a0ffff84':perfect?'#ffedae94':frame.kind==='grain'?'#fff6a63e':'#ff993853'
        glow(c,x,y,(perfect?25:13)+r()*8,color)
        if(atom){
          const [nx,ny]=plane.normal
          for(let n=0;n<6;n++){
            const spread=(1-amount)*(r()-.69)*86,drift=(1-amount)*(r()-.5)*46
            dot(c,x+nx*spread+ny*drift,y+ny*spread-nx*drift,.25+r()**3*1.4,r()<.5?'#85f2ff':'#d396ff')
          }
          continue
        }
        const [u,v] = shift([x,y],plane.normal,(1-amount)*(r()*24-21))
        dot(c,u,v,r()*(frame.kind==='grain' ? 2 : 1.1)+.24,'#ffdf99')
      }
    }
  }
  c.restore()
}

export function renderer(canvas:HTMLCanvasElement, surface:HTMLCanvasElement, materials:Material[],
  detail?:(ctx:Pen,t:number,target:CanvasImageSource,atom:boolean)=>void) {
  const c = canvas.getContext('2d')!
  const travel = camera(surface,canvas,materials)
  const foam = surf()
  const mesh = relief(materials)
  let model=0
  const height=(p:Point)=>mesh.height(p,model)
  const still = document.createElement('canvas')
  const layer = still.getContext('2d')!
  let cached: Piece[] | undefined

  function drawObject(ctx:Pen, frame:Frame, px:number, moving:boolean, flatten=0, fall=0) {
    const {pieces,open,progress,lift,journey} = frame
    const grain=frame.kind==='grain'
    const material = materials[model]
    const movingParts = new Map<Piece,Piece>()
    if (progress<1) for (const split of frame.last?.splits ?? []) {
      for (const child of split.pair) movingParts.set(child,split.parent)
    }
    const transforms = pieces.map(piece=>{
      const chosen = !journey || piece === journey.piece
      const t = chosen ? 1-flatten : 1
      const parent = movingParts.get(piece)
      const m = pose(piece,open*t,parent,parent ? progress : 1,parent ? lift : 0)
      if (!chosen && journey && !journey.reduced) {
        const [x,y] = piece.center
        const k = fall*210/Math.max(20,Math.hypot(x,y))
        m.tx += k*x
        m.ty += k*y
      }
      return m
    })
    if (model===0) pieces.forEach((piece,i)=>{
      const m = transforms[i]
      ctx.save()
      if (journey && piece !== journey.piece) ctx.globalAlpha *= 1-fall
      ctx.transform(m.a,m.b,m.b,m.d,m.tx,m.ty)
      foam(ctx,piece)
      ctx.restore()
    })
    const image = frame.first ? mesh.draw(pieces,model,transforms,px,journey?.piece,fall) : material.image
    ctx.save()
    if (!moving) {
      const unit = ctx.getTransform().a
      ctx.shadowColor = model===3 ? 'transparent' : model===2 ? '#36c5ff90' : grain ? '#5c1c04bf' : '#011b2cbd'
      ctx.shadowBlur = unit*(grain ? 19 : 7)
      ctx.shadowOffsetY = 6*unit
      ctx.shadowOffsetX = 4*unit
    }
    ctx.drawImage(image,-200,-200,400,400)
    ctx.restore()
  }
  function draw(frame: Frame) {
    const {first,prior,preview,journey,pieces} = frame
    model=frame.kind==='atom'?3:frame.kind==='quartz'?2:frame.kind==='grain'?1:0
    if (journey) {
      if(model && detail){
        const target=materials[model+1].image
        approach(surface,canvas,journey,still,target,model===1?'#66faffda':'#ffba4cef',
          (ctx,t)=>detail(ctx,t,target,model===2))
        return
      }
      travel(journey,(ctx,flatten,fall)=>{
        if (journey.reduced) ctx.drawImage(still,-200,-200,400,400)
        else drawObject(ctx,frame,520,true,flatten,fall)
      })
      return
    }
    const px = Math.min(1560,Math.round(canvas.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1)))
    if (canvas.width !== px || still.width !== px) {
      canvas.width = canvas.height = still.width = still.height = px
      cached = undefined
    }
    const scale = px/400
    c.setTransform(scale,0,0,scale,px/2,px/2)
    c.clearRect(-200,-200,400,400)
    const animating = !!(frame.lift || frame.flash || frame.open<1 || frame.progress<1)
    if (cached !== pieces || animating) {
      layer.setTransform(scale,0,0,scale,px/2,px/2)
      layer.clearRect(-200,-200,400,400)
      drawObject(layer,frame,animating ? Math.min(px,520) : Math.min(1440,Math.max(px,940)),animating)
      cached = animating ? undefined : pieces
    }
    c.drawImage(still,-200,-200,400,400)
    glimmer(c,frame)
    if (prior && !first) guide(c,prior,true,true)
    if (frame.focus || preview) {
      const targets = frame.focus ? [frame.focus] : preview!.splits.map(s=>s.parent)
      if (first) for (const parent of targets) {
        const {project} = pose(parent)
        c.strokeStyle = '#ffec9cdb'
        c.lineWidth = frame.focus ? 3 : 1.7
        c.stroke(path(parent.polygon.map(p=>project(p))))
      }
      if (preview) guide(c,preview.line,false,!!preview.splits.length)
    }
    if(frame.cue && !preview && !frame.focus && detail){
      const {point,piece,t}=frame.cue
      const at=pose(piece).project(point,height(point))
      hint(c,materials[model+1].image,at,Math.min(21,Math.sqrt(piece.area)*.26),t)
    }
  }
  return { draw, pick: mesh.pick, height }
}
