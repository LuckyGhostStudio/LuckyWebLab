import { dot, glow, illustration, island, path, random, sand } from './art'
import { type Cut, type Line } from './geometry'
import { camera, clipPiece, type Journey } from './journey'
import { gap } from './shore'

type Pen = CanvasRenderingContext2D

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
  for (const side of [-1, 1]) {
    c.save()
    const { a, b } = clipPiece(c, cut, side, gap * amount)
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
  journey?: Journey
}

export function renderer(canvas: HTMLCanvasElement, surface: HTMLCanvasElement) {
  const art = [illustration(false), illustration(true)]
  const c = canvas.getContext('2d')!
  const travel = camera(surface, canvas, art)
  return (frame: Frame) => {
    const { grain, cut, prior, line, splitAmount, journey } = frame
    if (journey && cut) return travel(cut, journey)
    const img = art[Number(grain)]
    const px = Math.min(1800, Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1)))
    if (canvas.width !== px) canvas.width = canvas.height = px
    c.setTransform(px / 400, 0, 0, px / 400, px / 2, px / 2)
    c.clearRect(-200, -200, 400, 400)
    if (!grain) birds(c)
    if (cut) split(c, img, grain, cut, splitAmount)
    else c.drawImage(img, -200, -200, 400, 400)
    if (prior && !cut) guide(c, prior, true, true)
    if (line) guide(c, line, false, frame.valid)
  }
}
