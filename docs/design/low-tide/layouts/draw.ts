import { paint } from '../../../../src/arcade/low-tide/art'
import { pivot, reach, rest } from '../../../../src/arcade/low-tide/game'
import { examples, round, shoot } from './study'
import girl from '../../../../src/arcade/low-tide/art/girl.webp'
import hand from './caption.woff'

const notes = [
  ['小金开路', '中间的小金', '后面的宝石'],
  ['先拉大块', '右下的大金', '深处的宝石'],
  ['等蟹走过来', '蟹背的宝石', '右边的宝石'],
  ['先腾出空隙', '挡路的金块', '蟹背的宝石'],
]
const ink = '#312c2b', paper = '#fff6e5', red = '#ab4532', blue = '#1d6769'
const canvas = document.createElement('canvas')
canvas.width = 1800
canvas.height = 876
const c = canvas.getContext('2d')!
const scene = document.createElement('canvas')
scene.width = 864
scene.height = 648
const s = scene.getContext('2d')!

function text(ctx: CanvasRenderingContext2D, msg: string, x: number, y: number, size: number, color = ink) {
  ctx.font = size + 'px Hand'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.fillStyle = color
  ctx.fillText(msg, x, y)
}
function badge(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, r: number) {
  ctx.fillStyle = n ? blue : red
  ctx.strokeStyle = paper
  ctx.lineWidth = r / 9
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  text(ctx, String(n + 1), x, y, r * 1.55, paper)
}

function panel(i: number, time: number) {
  const { coast, variant, waits } = examples[i]
  const r = round(coast, variant)
  const ref = round(coast, variant)
  const still = time < 0
  const shots = waits.slice(0, 2).map(wait => {
    const at = Math.round(ref.time * 240) + wait
    const piece = shoot(ref, wait)!
    return { at, piece }
  })
  const tick = still ? shots[0].at : Math.round(time * 240)
  for (const {at} of shots) {
    if (at > tick) break
    r.advance(at / 240 - r.time)
    r.fire()
  }
  r.advance(tick / 240 - r.time)
  paint(s, r, false)
  if (still) {
    for (const n of [1, 0]) {
      const p = r.pieces[examples[i].hits[n]]
      const a = Math.atan2(p.x - pivot.x, p.y - pivot.y)
      const distance = Math.hypot(p.x - pivot.x, p.y - pivot.y)
      const cut = p.radius + 18
      const start = n && (coast === 5 || variant) ? distance - cut - (variant ? 68 : 20) : rest + reach + 20
      s.save()
      s.translate(pivot.x, pivot.y)
      s.rotate(-a)
      s.strokeStyle = n ? blue : red
      s.lineWidth = 7
      s.setLineDash([6, 15])
      s.beginPath()
      s.moveTo(0, start)
      s.lineTo(0, distance - cut)
      s.stroke()
      s.restore()

      badge(s, p.x + (p.radius + 40), p.y - (n ? 31 : 43), n, 34)
    }
  }
  const x = variant ? 912 : 24
  const [title, ...steps] = notes[i]
  text(c, (variant ? 'B  重玩' : 'A  原图') + '  ·  ' + title, x + 432, 102, 39, variant ? blue : ink)
  c.save()
  c.beginPath()
  c.roundRect(x, 139, scene.width, scene.height, 19)
  c.clip()
  c.drawImage(scene, x, 139)
  c.restore()
  c.strokeStyle = ink
  c.lineWidth = 3
  c.stroke()
  steps.forEach((name,n) => {
    const left = x + 137 + n * 346
    c.globalAlpha = still || n <= r.landed ? 1 : .43
    badge(c, left, 829, n, 24)
    text(c, name, left + 140, 829, 36)
    c.globalAlpha = 1
  })
  text(c, '→', x + 428, 829, 42)
}

function frame(index: number, time: number) {
  c.fillStyle = paper
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.strokeStyle = '#cabba0'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(26, 41)
  c.lineTo(697, 41)
  c.moveTo(1103, 41)
  c.lineTo(1774, 41)
  c.stroke()
  text(c, index ? '第七关   金砂岬' : '第五关   双子礁', 900, 42, 49)
  panel(index, time)
  panel(index + 1, time)
  return canvas.toDataURL('image/jpeg', .94).split(',')[1]
}

const img = new Image()
img.src = girl
Promise.all([img.decode(), new FontFace('Hand', 'url(' + hand + ')').load()]).then(([, font]) => {
  document.fonts.add(font)
  Object.assign(window, { sprites: {girl: img}, capture: frame })
})
