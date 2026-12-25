import { dot, glow, island, path, random, tau } from './art'
import { shift, type Cut, type Point } from './geometry'
import { gap, inland } from './shore'

type Pen = CanvasRenderingContext2D
export type Journey = { side: number, beach: Point, t: number, reduced: boolean }
const ease = (n: number) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, n)))) / 2

// Both the opening cut and the close-up use the same local coordinate system.
// The caller restores the clip after painting the visible layers of the piece.
export function clipPiece(c: Pen, { from, normal }: Cut, side: number, offset: number) {
  const [nx, ny] = normal
  const direction: Point = [ny, -nx]
  const center = shift([0, 0], normal, from[0] * nx + from[1] * ny)
  const a = shift(center, direction, -400), b = shift(center, direction, 400)
  c.translate(nx * side * offset, ny * side * offset)
  c.clip(path([a, b, shift(b, normal, side * 400), shift(a, normal, side * 400)]))
  return { a, b }
}

// Cache the neighbouring grains. The centre is reserved for the playable one.
function grains() {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 1200
  const c = layer.getContext('2d')!
  c.translate(600, 600)
  c.scale(50, 50)
  c.fillStyle = '#bb7138'
  c.fillRect(-12, -12, 24, 24)
  const r = random(213)
  const colors = ['#f8b95d','#d99349','#ffdc84','#ffe5a3','#fac47c','#eab460','#d07d41','#ffecc4','#f9d4a2']
  for (let j = -35; j <= 35; j++) for (let i = -33; i <= 33; i++) {
    if (!i && !j) continue
    const x = (i + (j % 2) * .42 + .5 * (r() - .5)) * .36
    const y = (j + .46 * (r() - .5)) * .34
    if (x*x + y*y > 146) continue
    const radius = .10 + .135 * r(), angle = r() * tau
    const rock = new Path2D()
    for (let k = 0; k < 8; k++) {
      const t = k * tau / 8 + angle, s = radius * (.69 + .35 * r())
      rock.lineTo(x + s * Math.cos(t), y + s * Math.sin(t))
    }
    rock.closePath()
    c.save()
    c.translate(.02, .05)
    c.fillStyle = '#743715aa'
    c.fill(rock)
    c.restore()
    c.fillStyle = colors[Math.floor(r() * colors.length)]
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

export function camera(surface: HTMLCanvasElement, dial: HTMLCanvasElement, [base, crystal]: HTMLCanvasElement[]) {
  const c = surface.getContext('2d')!
  const layer = grains()
  const beach = path(island)
  beach.addPath(path(inland))
  return (cut: Cut, { side, beach: focus, t, reduced }: Journey) => {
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

    const [px0, py0] = shift(focus, cut.normal, side * gap)
    const lock = reduced ? 0 : ease((t - .09) / .39)
    const x = px0 * (1 - lock), y = py0 * (1 - lock)
    const zoom = reduced ? 1 : 900 ** ease((t - .15) / .85)
    const fall = ease((t - .04) / .28)
    const dusk = ease((t - .6) / .29)
    c.save()
    c.translate(x, y)
    c.scale(zoom, zoom)
    c.translate(-px0, -py0)
    if (fall < 1) {
      c.save()
      c.globalAlpha = 1 - fall
      clipPiece(c, cut, -side, gap + (reduced ? 0 : 190 * fall))
      c.drawImage(base, -200, -200, 400, 400)
      c.restore()
    }
    if (dusk < 1) {
      clipPiece(c, cut, side, gap)
      c.globalAlpha = 1 - dusk
      c.drawImage(base, -200, -200, 400, 400)
      if (zoom > 5) {
        c.clip(beach, 'evenodd')
        c.globalAlpha *= ease((Math.log(zoom) - 1.61) / 1.86)
        c.drawImage(layer, focus[0] - 12, focus[1] - 12, 24, 24)
      }
    }
    c.restore()
    if (reduced) {
      c.save()
      c.globalAlpha = 1 - dusk
      c.drawImage(crystal, x - 16, y - 16, 32, 32)
      c.globalAlpha = dusk
      c.drawImage(crystal, -200, -200, 400, 400)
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
