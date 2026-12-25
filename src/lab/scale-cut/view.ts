import type { Line, Point } from './geometry.ts'

type View = { k:number, x:number, y:number }
const home:View = { k:1, x:0, y:0 }
const clamp=(v:number,low:number,high:number)=>Math.max(low,Math.min(high,v))

// Work in the field's 400 units. The cursor is fixed in the field while the
// point underneath it moves with the scaled canvas, even after a resize.
export function zoomAt(view:View, [x,y]:Point, pixels:number):View {
  const k=clamp(view.k*Math.exp(-clamp(pixels,-300,300)*.0019),.6,3)
  if(Math.abs(k-1)<.00001)return home
  const ratio=k/view.k
  const reach=Math.abs(k-1)*180
  return { k, x:clamp(x+(view.x-x)*ratio,-reach,reach),
    y:clamp(y+(view.y-y)*ratio,-reach,reach) }
}

export function inspection(root:HTMLElement,canvas:HTMLCanvasElement,button:HTMLButtonElement,
  motion:MediaQueryList,ready:()=>boolean,position:()=>void,paint:()=>void,signal:AbortSignal) {
  const field=canvas.parentElement!
  const readout=button.querySelector('span')!
  let view=home, goal=home, animation=0
  function transform(v:View) {
    canvas.style.transform=v.k===1 ? '' : 'translate('+v.x/4+'%,'+v.y/4+'%) scale('+v.k+')'
  }
  function apply(v:View) {
    view=v
    transform(v)
    button.hidden=v.k===1
    root.classList.toggle('inspecting',v.k>1.18)
    root.classList.toggle('scaled',v.k!==1)
    readout.textContent=Number(v.k.toFixed(2))+'×'
    position()
  }
  function stop() {
    cancelAnimationFrame(animation)
    animation=0
    goal=view
  }
  function reset() {
    stop()
    goal=home
    apply(home)
  }
  function tick() {
    const {k,x,y}=view
    if(motion.matches || Math.max(Math.abs(goal.k-k)*200,Math.abs(goal.x-x),Math.abs(goal.y-y))<.25) {
      animation=0
      apply(goal)
      // Resample only at rest. Keep a large mesh out of the wheel event loop.
      paint()
      return
    }
    const mix=(a:number,b:number)=>a+(b-a)*.42
    apply({k:mix(k,goal.k),x:mix(x,goal.x),y:mix(y,goal.y)})
    animation=requestAnimationFrame(tick)
  }
  root.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || !e.deltaY ||
      (e.target as Element).closest('button:not(.share)'))return
    if(!ready())return
    e.preventDefault()
    const box=field.getBoundingClientRect()
    const cursor:Point=[(e.clientX-box.left)*400/box.width-200,(e.clientY-box.top)*400/box.height-200]
    const pixels=e.deltaY*(e.deltaMode===1 ? 18 : e.deltaMode===2 ? box.height : 1)
    const next=zoomAt(goal,cursor,pixels)
    if(next.k===goal.k)return
    goal=next
    if(!animation)tick()
  },{signal,passive:false})
  button.addEventListener('click',()=>{
    if(!ready())return
    goal=home
    if(!animation)tick()
    canvas.focus({preventScroll:true})
  },{signal})
  signal.addEventListener('abort',stop,{once:true})
  return {
    stop,reset,
    project:([x,y]:Point):Point=>[view.x+view.k*x,view.y+view.k*y],
    // The opening frame must coincide with the magnified selection. Ease
    // back to the regular field as the scene camera takes over.
    travel(t:number) {
      if(view.k===1)return
      const q=clamp((t-.27)/.56,0,1)
      const weight=1-q*q*(3-2*q)
      transform({k:1+(view.k-1)*weight,x:view.x*weight,y:view.y*weight})
    },
    // If a zoomed object extends offscreen, dragging to the viewport edge
    // can still span it. Do not extend ordinary short strokes or taps.
    span(line:Line):Line {
      if(view.k<=1)return line
      const box=canvas.getBoundingClientRect(), frame=root.getBoundingClientRect()
      const dx=line.to[0]-line.from[0],dy=line.to[1]-line.from[1]
      const len=Math.hypot(dx,dy)
      if(len*box.width/400<55)return line
      const extend=([x,y]:Point,sign:number):Point=>{
        const u=box.left+box.width*(x+200)/400,v=box.top+box.height*(y+200)/400
        const edge=(sign*dx<0 && u<=frame.left+18)||(sign*dx>0 && u>=frame.right-18)
          ||(sign*dy<0 && v<=frame.top+18)||(sign*dy>0 && v>=frame.bottom-18)
        return edge ? [x+sign*dx*500/len,y+sign*dy*500/len] : [x,y]
      }
      return {from:extend(line.from,-1),to:extend(line.to,1)}
    },
  }
}
