import type { Point } from '../geometry.ts'
import { tau } from '../art.ts'

// One scoring outline, also used to bake the fading outer arms and build the mesh.
const ring = (n:number, project:(angle:number)=>Point) =>
  Array.from({length:n},(_,i)=>project(i*tau/n))

export const web = ring(720, a=>[146*Math.cos(a),146*Math.sin(a)])
const boundary=(a:number)=>1+.095*Math.cos(2*a-.4)+.042*Math.sin(3*a+.2)+.021*Math.sin(9*a)
  +.017*Math.sin(17*a)+.01*Math.cos(28*a)+.008*Math.sin(51*a)
export const spiral = ring(360, a=>{
  const edge=boundary(a)
  const x = 139*edge*Math.cos(a), y = 112*edge*Math.sin(a)
  return [x*Math.cos(.4)+y*Math.sin(.4),y*Math.cos(.4)-x*Math.sin(.4)]
})

export function spiralRadius(x:number,y:number) {
  const u=(x*Math.cos(.4)-y*Math.sin(.4))/139
  const v=(y*Math.cos(.4)+x*Math.sin(.4))/112
  return Math.hypot(u,v)/boundary(Math.atan2(v,u))
}

// Let the cut wall thin out where the luminous disc disappears into dust.
export function spiralHeight(r:number) {
  const taper=Math.max(0,Math.min(1,(1-r)*7))
  return taper*taper*(14*(1-r*r)+19*Math.exp(-18*r*r))
}
