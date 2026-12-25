import { dot, glow, illustration, island, path, random, sand, tau } from './art'
import { shift, type Cut, type Line, type Point } from './geometry'

type Pen = CanvasRenderingContext2D
export const gap = 11
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => (1 - Math.cos(Math.PI * clamp(n))) / 2

// A static layer for sea glints, drifting dust and fine paper grain.
export function backdrop(canvas: HTMLCanvasElement, grain: boolean) {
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

function compass(c: Pen, grain: boolean) {
  const hue = grain ? '#ffc57c' : '#9de4de'
  for (const radius of [174, 188]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, tau)
    c.strokeStyle = hue + (radius === 174 ? '42' : '2b')
    c.lineWidth = .5
    c.stroke()
  }
  for (let i = 0; i < 120; i++) {
    const major = i % 10 === 0
    c.save()
    c.rotate(i * tau / 120)
    c.fillStyle = major ? '#ffe8ad' : hue + 'aa'
    if (i % 30 === 0) {
      c.fill(path([[0, 173], [-2.7, 183], [0, 191], [2.7, 183]]))
    } else {
      c.fillRect(-.42, major ? 176 : 180, .84, major ? 9 : i % 5 ? 3.5 : 6)
    }
    c.restore()
  }
}

function guide(c: Pen, line: Line, old: boolean, valid: boolean) {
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

function split(c: Pen, art: HTMLCanvasElement, grain: boolean, cut: Cut, amount: number) {
  const { normal: n, from } = cut
  const direction: Point = [n[1], -n[0]]
  const center = shift([0, 0], n, from[0] * n[0] + from[1] * n[1])
  const a = shift(center, direction, -400), b = shift(center, direction, 400)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(...shift([0, 0], n, side * gap * amount))
    c.clip(path([a, b, shift(b, n, side * 400), shift(a, n, side * 400)]))
    c.drawImage(art, -200, -200, 400, 400)
    c.clip(path(grain ? sand : island))
    c.beginPath()
    c.moveTo(...a)
    c.lineTo(...b)
    c.strokeStyle = '#fff4b9'
    c.lineWidth = 2.4
    c.shadowColor = '#ffc149'
    c.shadowBlur = 10
    c.stroke()
    c.restore()
  }
}

function birds(c: Pen) {
  for (const [x, y, scale, angle] of [[-142,-65,1,-.35],[-129,-79,.64,-.15],[-126,-54,.58,-.4],[116,-79,.83,.28],[128,-88,.5,.12]]) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    c.rotate(angle)
    c.shadowColor = '#01354999'
    c.shadowOffsetY = 6
    c.fillStyle = '#fff7d9'
    c.fill(new Path2D('M-10 -3 Q-4 -4 0 0 Q4 -4 10 -3 Q4 -2 0 3 Q-4 -2 -10 -3'))
    c.restore()
  }
}

export type Frame = {
  grain: boolean
  cut?: Cut
  prior?: Cut
  line?: Line
  valid: boolean
  splitAmount: number
  zoom?: number
}

export function renderer(canvas: HTMLCanvasElement) {
  const art = [illustration(false), illustration(true)]
  const c = canvas.getContext('2d')!
  return (frame: Frame, reduced: boolean) => {
    const { grain, cut, prior, line, splitAmount, zoom } = frame
    const img = art[Number(grain)]
    const px = Math.min(1800, Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1)))
    if (canvas.width !== px) canvas.width = canvas.height = px
    c.setTransform(px / 400, 0, 0, px / 400, px / 2, px / 2)
    c.clearRect(-200, -200, 400, 400)
    if (zoom !== undefined && cut) {
      const [x, y] = cut.entry
      const t = smooth(zoom * 1.38)
      const u = reduced ? 0 : t
      const moveX = x * (1 - u), moveY = y * (1 - u)
      c.save()
      c.globalAlpha = 1 - smooth((zoom - .24) / .45)
      c.translate(moveX, moveY)
      const scale = 1 + u * u * 7
      c.scale(scale, scale)
      c.translate(-x, -y)
      split(c, img, false, cut, 1)
      c.restore()
      c.save()
      c.globalAlpha = 1 - smooth((zoom - .28) / .5)
      glow(c, moveX, moveY, reduced ? 34 : 32 + 170 * t, '#ffdb71ef')
      dot(c, moveX, moveY, 4, '#ffffe1')
      c.restore()
      if (reduced) {
        c.drawImage(art[1], x - 22, y - 22, 44, 44)
      }
      c.save()
      c.globalAlpha = smooth((zoom - .55) / .45)
      compass(c, true)
      c.restore()
      const size = reduced ? 200 : 8 + 192 * smooth((zoom - .29) / .71)
      c.globalAlpha = smooth((zoom - (reduced ? .48 : .2)) / .28)
      c.drawImage(art[1], (reduced ? 0 : moveX) - size, (reduced ? 0 : moveY) - size, size * 2, size * 2)
      c.globalAlpha = 1
      return
    }
    compass(c, grain)
    if (!grain) birds(c)
    if (cut) split(c, img, grain, cut, splitAmount)
    else c.drawImage(img, -200, -200, 400, 400)
    if (prior) guide(c, prior, true, true)
    if (line) guide(c, line, false, frame.valid)
  }
}
