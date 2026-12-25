import { dot, glow, path, random } from './art'
import type { Point } from './geometry'
import islandURL from './models/island.webp?inline'
import grainURL from './models/grain.webp?inline'
import islandMesh from './models/island.bin?url&inline'
import grainMesh from './models/grain.bin?url&inline'

export type Map2D = { pixels: Uint32Array, width: number, height: number, emissive?: boolean, radial?: boolean }
export function texture(c: CanvasRenderingContext2D): Map2D {
  const { width, height } = c.canvas
  const pixels = new Uint32Array(c.getImageData(0,0,width,height).data.buffer)
  return { width, height, pixels }
}

// Texture coordinates run along the cut and up the rock face in world units.
function interior(grain: boolean) {
  const layer = document.createElement('canvas')
  layer.width = 1200
  layer.height = 420
  const c = layer.getContext('2d')!
  const r = random(grain ? 330 : 958)
  c.scale(3,3)
  c.translate(200,80)
  if (grain) {
    const light = c.createRadialGradient(0,-14,2,0,-14,163)
    light.addColorStop(0,'#fffbcf')
    light.addColorStop(.42,'#ffbf4f')
    light.addColorStop(1,'#bb4918')
    c.fillStyle = light
    c.fillRect(-200,-80,400,140)
    for (let i=0; i<105; i++) {
      const x = r()*400-200, y = r()*145-82
      c.fillStyle = ['#ffffb959','#a03c203d','#fff9ff62','#ff740e46'][i%4]
      c.fill(path([[x,y],[x+15+45*r(),y+20-50*r()],[x-26*r(),y-6-38*r()]]))
    }
    for (let i=0; i<26; i++) {
      const x = r()*330-165, y = r()*100-56
      glow(c,x,y,13,'#fff9b3cf')
      dot(c,x,y,r()*1.65,'#fffdeb')
    }
  } else {
    c.fillStyle = '#866044'
    c.fillRect(-200,-80,400,140)
    for (const [i,color] of ['#71402a','#c48450','#f6c988','#a75030','#ffc757','#75402b','#564346','#33404b','#1d2938'].entries()) {
      const y = [-1,5,10,13,19,21,25,29,38][i]
      const edge: Point[] = []
      for (let x=-200; x<=201; x++) {
        const fold = 2.3*Math.sin(x*.082) + 1.7*Math.cos(x*.16) + .71*Math.sin(x*.4)
        edge.push([x,y + fold*.8 + 1.4*Math.sin(x*.07 + y*.19) + r()*.52])
      }
      c.fillStyle = color
      c.fill(path([...edge,[201,60],[-200,60]]))
      if (i===4) {
        c.shadowColor = '#ff9800'
        c.shadowBlur = 11
        c.strokeStyle = '#fff4af'
        c.lineWidth = .97
        c.stroke(path(edge.concat(edge.slice().reverse())))
        c.shadowBlur = 0
      }
    }
    for (let i=0; i<1200; i++) {
      const x = r()*400-200, y = r()*120-72
      c.fillStyle = r()>.5 ? '#200d1327' : '#ffe1ad24'
      c.fill(path([[x,y],[x+3+r()*6,y+r()*4],[x+r()*4,y+3+r()*3]]))
    }
  }
  for (let i=0; i<12500; i++) {
    c.fillStyle = r()<.5 ? '#fff6c248' : '#390f182c'
    c.fillRect(r()*400-200,r()*140-80,r()*.88,r()*.65)
  }
  return texture(c)
}

async function load(grain: boolean) {
  const image = new Image()
  image.src = grain ? grainURL : islandURL
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  const url = grain ? grainMesh : islandMesh
  const binary = atob(url.slice(url.indexOf(',')+1))
  const buffer = Uint8Array.from(binary, v => v.charCodeAt(0)).buffer
  const count = new Uint16Array(buffer)[0]
  return { image, top:texture(ctx), section:interior(grain), grain,
    xyz:new Int16Array(buffer,2,3*count), indices:new Uint16Array(buffer,2+6*count) }
}

export type Material = Omit<Awaited<ReturnType<typeof load>>, "image"> & {
  image: CanvasImageSource
  symmetric?: boolean
}
export const loadMaterials = () => Promise.all([load(false),load(true)])
