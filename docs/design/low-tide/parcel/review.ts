import './review.css'
import { renderSound } from './sound'
import { paint } from '../../../../src/arcade/low-tide/art'
import { glyphs } from '../../../../src/arcade/low-tide/numerals'
import { loadPose, type Piece } from '../../../../src/arcade/low-tide/game'
import { pen, type Pen } from '../../../../src/arcade/low-tide/shores'
import { stock } from '../../../../src/arcade/low-tide/supplies'
import controls from '../../../../src/arcade/low-tide/art/controls.webp'
import girl from '../../../../src/arcade/low-tide/art/girl.webp'
import shop from '../../../../src/arcade/low-tide/art/shop.webp'
import goods from '../../../../src/arcade/low-tide/art/goods.webp'
import rail from '../../../../src/arcade/low-tide/art/rail.webp'
import { gift } from '../coast/finds'
import { price, finds, hint, trial, casts, type Find, type Bay } from './model'

declare global {
  var drawItem: (c: Pen, p: Piece, x: number, y: number) => void
  var keepers: Record<string, string>
  var sprites: Record<string, HTMLImageElement>
}
const ink = '#302622',
  brick = '#aa422b',
  sea = '#315f62',
  paper = '#fcf5e6',
  sun = '#ffd364'
const img: Record<string, HTMLImageElement> = {}
const fit = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (n: number) => fit(n) ** 2 * (3 - 2 * fit(n))
const mix = (a: number, b: number, v: number) => a + (b - a) * v
const map = [1, 0, 2] // Shape order in the first concept study.
const wallet = 2150
function surface(w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d')!
  c.lineCap = 'round'
  c.lineJoin = 'round'
  return c
}
function text(
  c: Pen,
  word: string,
  x: number,
  y: number,
  px: number,
  align: CanvasTextAlign = 'left',
  color = ink
) {
  c.fillStyle = color
  c.strokeStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.font = px + 'px Hand'
  c.lineWidth = px * 0.016
  c.lineJoin = 'round'
  c.strokeText(word, x, y)
  c.fillText(word, x, y)
}
function digits(c: Pen, n: number, x: number, y: number, size = 1) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.strokeStyle = ink
  c.lineWidth = 3.2
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const key of String(n)) {
    c.stroke(new Path2D(glyphs[Number(key)]))
    c.translate(25, 0)
  }
  c.restore()
}
const board = surface(1448, 1086),
  scene = surface(1448, 980)
function label(c: Pen, x: number, y: number, w: number, h: number, fill: string, tilt = 0) {
  const { group, stroke } = pen(c, ink)
  group(
    x,
    y,
    1,
    () => {
      c.scale(w / 560, h / 100)
      stroke(
        'M5 7L35 5L93 4L160 6L221 3L284 6L338 4L414 5L506 3L550 5Q557 8 555 21L556 57L554 92L503 95L416 93L339 96L268 94L228 96L154 93L115 95L8 93L5 62L7 43Z',
        fill,
        2.3
      )
    },
    tilt
  )
}

// The lid folds behind the carton. The gift lifts into the empty space
// between the girl and the keeper, leaving their expressions unobscured.
function carton(c: Pen, id: Find, t: number) {
  const { stroke: p, oval, group: g } = pen(c, ink)
  const lift = smooth((t - 2.54) / 0.56),
    open = smooth((t - 2.18) / 0.45)
  const hover = t >= 0.88 && t < 2.1 ? 1 : 0
  const shake = t >= 2.05 && t < 2.55 ? 0.04 * Math.sin((t - 2.05) * 38) : 0
  g(
    1197,
    811 - hover * 7,
    1.04,
    () => {
      oval(-2, 2, 124, 12, '#6a432c48')
      p('M-102 -118L-44 -142L103 -120L95 -4L-51 3L-102 -20Z', '#ac714a', 3.8)
      p('M-100 -118L-50 -144L101 -121L-44 -95Z', '#69432d', 3.3)
      // Back flap rotates around the crease.
      g(-49, -141, 1, () => {
        c.transform(1, 0.135, 0.12, 1, 0, 0)
        const tilt = Math.cos(open * Math.PI)
        if (Math.abs(tilt) > 0.025) {
          c.scale(1, tilt)
          p('M0 0L151 -1L135 40L-34 40Z', '#f2c38f', 3)
          p('M53 0L89 0L78 39L41 40Z', '#ffe8b2', 1.9, '#9b6a3b')
        }
      })
      p('M-46 -97L104 -119L100 -7L-47 4Z', '#e7b77d', 3.6)
      p('M-74 -50L-62 -56M-78 -39L-61 -45M72 -22L88 -25', undefined, 2.8, '#815434')
      p('M-14 -81L62 -88L66 -21L-8 -14Z', '#fff7df', 2.4)
      p('M7 -60C7 -84 54 -85 40 -57Q21 -45 25 -38', undefined, 7)
      oval(25, -29, 3.8, 4, ink)
      if (open < 0.85) {
        g(
          -103,
          -115,
          1,
          () => {
            c.scale(1, 1 - open * 0.87)
            p('M-6 -6L47 -36L210 -9L209 12L58 33L-8 10Z', '#cb9561', 3.3)
            p('M-6 -8L48 -37L210 -9L58 14Z', '#edc399', 3.5)
            p('M72 -34L105 -30L137 4L137 20L130 16L123 23L115 18L109 24L105 6Z', '#ffe7b2', 2, '#8e643a')
            p('M59 14L58 32', undefined, 3)
          },
          -open * 0.16
        )
      } else {
        p('M-103 -116L-47 -96L-88 -64L-148 -92Z', '#dba06f', 3.5)
        p('M-46 -96L103 -119L146 -91L-10 -65Z', '#f4cd97', 3.5)
      }
      if (t < 1.3) {
        g(
          89,
          -136,
          1,
          () => {
            p('M-56 -32L52 -31L56 25L24 26L-53 28Z', '#c65032', 3.1)
            text(c, '新到', 0, -2, 40, 'center', '#fff5d2')
          },
          0.13 + 0.07 * Math.sin(t * 6)
        )
      }
    },
    shake
  )
  if (lift > 0) {
    const x = mix(1197, 744, lift),
      y = mix(668, 492, lift) - Math.sin(lift * Math.PI) * 42 + 4 * Math.sin(t * 4)
    g(
      x,
      y,
      lift * (1.56 + 0.18 * Math.sin(lift * Math.PI)),
      () => {
        p('M-62 -26L-76 -37M-49 -45L-58 -63M58 20L75 26M50 36L63 48', undefined, 5.8, '#fff8d4')
        gift(c, map[id])
      },
      0.045 * Math.sin(t * 3)
    )
    if (id === 2 && lift > 0.65) p('M433 97L450 77M442 112L471 111M439 125L458 137', undefined, 6, '#bc542d')
  }
}
function counter(c: Pen, id: Find, t: number) {
  const { stroke: p, group: g } = pen(c, ink)
  const selected = t >= 1.32,
    revealed = t >= 2.98
  c.drawImage(img.shop, 0, 0)
  if (selected) c.drawImage(t >= 2.36 ? img.happy : img.hopeful, 0, 0)
  c.drawImage(img.controls, 245, 96, 120, 60, 25, 10, 120, 60)
  digits(c, wallet - (selected ? price : 0), 154, 17, 1.19)
  p(
    'M1341 46L1357 46L1381 29L1381 77L1357 61L1340 61ZM1396 41Q1411 53 1395 67M1407 31Q1432 52 1409 76',
    undefined,
    5
  )
  p('M1255 33L1305 33M1255 52L1305 52M1255 70L1305 70', undefined, 4.6)
  for (const [x, y] of [
    [1270, 33],
    [1291, 52],
    [1279, 70],
  ])
    pen(c, ink).oval(x, y, 6, 8, sun, 3)
  ;[stock.powder, stock.gear, stock.ore].forEach((s, k) => {
    const x = 330 + k * 288
    c.drawImage(img.goods, k * 304, 0, 304, 266, x - 152, 660, 304, 266)
    digits(c, s.price, x - (k === 1 ? 53 : 31), 855, 1.22)
  })
  c.drawImage(img.goods, 912, 168, 304, 98, 1042, 828, 304, 98)
  digits(c, price, 1164, 855, 1.22)
  carton(c, id, t)
  if (selected)
    g(
      1285,
      840,
      1,
      () => {
        p('M-31 1Q-32 -24 -4 -26Q34 -32 30 6Q25 26 -7 24Q-33 25 -31 1Z', sun, 3)
        p('M-17 1L-6 12L15 -13', undefined, 6)
      },
      -0.14
    )
  if (t >= 0.87) {
    label(c, 36, 946, 990, 110, '#fff4df')
    text(c, revealed ? finds[id] : '杂货箱', 77, 1001, 45, 'left', brick)
    text(c, revealed ? hint[id] : '羽毛、磁铁、鱼干，随机一件', 241, 1001, 43)
  }
  if (selected && !revealed) {
    label(c, 1110, 949, 218, 90, sun, -0.025)
    text(c, '结账', 1218, 993, 55, 'center')
  }
  p('M1320 994Q1362 996 1382 989M1360 972L1382 989L1364 1010', undefined, 6)
}
// The gull banks on the way down, then carries the actual chip to the bin.
function flight(c: Pen, b: Bay, age: number) {
  const { stroke: p, oval, group: g } = pen(c, ink)
  const chip = b.shard!
  const to = smooth(age / 0.63),
    back = smooth((age - 0.63) / 0.71)
  const x = mix(mix(246, chip.x - 54, to), 317, back)
  const y = mix(mix(129, chip.y - 8, to), 154, back) - Math.sin(to * Math.PI) * 58 - Math.sin(back * Math.PI) * 32
  const pitch = Math.sin(to * Math.PI) * 0.64 - Math.sin(back * Math.PI) * 0.38
  if (age < 0.63) drawItem(c, chip, chip.x, chip.y)
  else if (age < 1.34)
    drawItem(c, chip, mix(x + 54, 399, back ** 9), y + 8 + 54 * Math.sin(pitch) + 68 * back ** 9)
  const home = smooth((age - 1.34) / 0.73)
  const face = age > 1.35 ? -1 : 1
  g(
    mix(x, 246, home),
    mix(y, 129, home) - Math.sin(home * Math.PI) * 54,
    1.27 - 0.27 * home,
    () => {
      c.scale(face, 1)
      p('M-34 6Q-13 -1 -8 -9Q-1 -32 12 -24C23 -20 17 -7 18 2Q19 20 -15 13L-43 12Z', '#fffef7', 3.2)
      g(
        -8,
        1,
        1,
        () => {
          p('M9 -1Q-14 -19 -46 -12Q-26 -2 -18 8Q-6 13 9 -1Z', '#fffcf3', 3.1)
          p('M-28 -9L-12 -2', undefined, 2, '#958172')
        },
        0.98 * Math.sin(age * 21)
      )
      p('M18 -14L37 -9L18 -6Z', '#ffc441', 2.3)
      oval(10, -16, 2.8, 2.8, ink)
    },
    pitch
  )
}
function play(c: Pen, id: Find, t: number) {
  const b = trial(id),
    r = b.r
  const shot = 4 + casts[id] / 240
  b.advance(shot - 0.83 + Math.min(t, 0.83))
  if (t >= 0.83) {
    r.fire()
    b.advance(t - 0.83)
  }
  const age = b.activated === undefined ? -Infinity : r.time - b.activated
  const flying = id === 2 && age >= 0 && age < 2.05
  Object.assign(r, { flying })
  paint(scene, r, false)
  c.drawImage(scene.canvas, 0, 0)
  const { stroke: p, group: g } = pen(c, ink)
  c.save()
  c.setTransform(scene.getTransform())
  if (flying) flight(c, b, age)
  if (id === 2 && age >= 1.34 && age < 2.39) {
    c.save()
    c.globalAlpha = fit((2.39 - age) * 4)
    text(c, '+65', 280, 112 - 47 * (age - 1.34), 59, 'center')
    c.restore()
  }
  if (age > 0 && r.held) {
    const { x, y } = loadPose(r.held, r.length, r.angle, r.grip)
    if (id === 1 && b.shard) {
      const s = smooth(age / 0.38)
      const a = mix(b.shard.x, x - 53, s),
        d = mix(b.shard.y, y + 46, s) - Math.sin(s * Math.PI) * 23
      if (s < 0.93) g(a, d, 1, () => p('M-44 -13L-66 -24M-43 5L-74 3', undefined, 5, '#fff2b0'))
      drawItem(c, b.shard, a, d)
    }
    if (id === 0 && age < 1.22)
      for (let i = 0; i < 3; i++) {
        const s = fit((age - 0.08 * i) / 0.91)
        c.save()
        c.globalAlpha = Math.sin(s * Math.PI)
        g(
          x + (129 + s * 42) * (i === 1 ? -1 : 1),
          y + 25 + s * 115 + i * 32,
          0.65 - i * 0.09,
          () => gift(c, 1),
          s * 2 + i
        )
        c.restore()
      }
  }
  if (id === 1 && r.reward && b.shard) {
    const u = fit((r.time - r.reward.at) / 0.395)
    if (u < 0.9) drawItem(c, b.shard, mix(583, 431, u), mix(232, 251, u) - 96 * Math.sin(u * Math.PI))
  }
  c.restore()
  c.drawImage(img.controls, 0, 96, 90, 90, 30, 10, 90, 90)
  digits(c, r.score, 132, 12)
  digits(c, r.stage.target, 132, 60)
  c.drawImage(img.controls, 110, 96, 55, 54, 1308, 8, 55, 54)
  digits(c, Math.ceil(r.remaining), 1245, 13, 1.16)
  c.drawImage(img.controls, 175, 96, 44, 50, 1385, 9, 44, 50)
  c.fillStyle = '#b7895e'
  c.fillRect(0, 980, 1448, 106)
  c.drawImage(img.rail, 0, 979, 1448, 107)
  const { group, stroke } = pen(c, ink)
  group(1146, 996, 1.29, () => {
    stroke(
      'M10 6Q21 3 33 4L62 5Q109 2 138 4L164 5Q169 5 168 14L170 24L165 26L169 28L168 45Q170 52 158 52L102 53L70 52Q37 54 12 52Q5 52 5 45L4 34L9 32L4 30L5 16Q4 6 10 6Z',
      r.phase === 'aim' ? sun : '#dcc08a',
      2.9
    )
    text(c, '出钩', 87, 28, 34, 'center')
  })
  if (age < 0.37) {
    c.save()
    c.globalAlpha = fit((0.37 - age) / 0.37)
    g(105, 1030, 0.7, () => gift(c, map[id]))
    text(c, '×1', 155, 1032, 45)
    c.restore()
  }
}
const target = document.querySelector('canvas')!.getContext('2d')!
const tags = ['A  羽毛', 'B  小磁铁', 'C  小鱼干']
const end = [
  '同一钩从 5.03 秒缩短到 2.64 秒。',
  '小金块 115 元，加上一粒碎金 65 元。',
  '海鸥捎回 65 元，沙地上少了一粒碎金。',
]
function frame(time: number) {
  const id = (Math.floor(time / 10) % 3) as Find,
    t = time % 10
  const inShop = t < 5.2,
    c = target
  if (inShop) counter(board, id, t)
  else play(board, id, t - 5.2)
  c.fillStyle = paper
  c.fillRect(0, 0, 1152, 896)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  text(c, '退潮以后  /  老板的杂货箱', 64, 54, 40)
  text(c, t < 2.98 ? '试开  0' + (id + 1) : tags[id], 1088, 54, 36, 'right', sea)
  pen(c).stroke('M65 86Q160 82 242 85', undefined, 7, '#e9aa43')
  c.save()
  c.beginPath()
  c.roundRect(100, 110, 952, 714, 17)
  c.clip()
  c.drawImage(board.canvas, 100, 110, 952, 714)
  c.restore()
  c.strokeStyle = ink
  c.lineWidth = 2.6
  c.stroke()
  text(
    c,
    t < 1.32
      ? '第二关收工。柜台多了一只纸箱。'
      : t < 2.98
        ? '选中可以反悔，结账才拆箱。'
        : t < 5.2
          ? '看清纸条，再点「下一关」。'
          : t < (id === 0 ? 8.5 : 8)
            ? hint[id] + '。'
            : end[id],
    576,
    861,
    31,
    'center',
    sea
  )
  return c.canvas
}
function poster() {
  const c = surface(1660, 1512)
  c.fillStyle = paper
  c.fillRect(0, 0, 1660, 1512)
  text(c, '退潮以后  /  老板的杂货箱', 56, 69, 56)
  text(c, '第二关后    ·    45 元一箱    ·    随机得一件', 1602, 70, 32, 'right', sea)
  pen(c).stroke('M61 114Q220 107 389 112', undefined, 9, '#e9aa43')
  const windowAt = (x: number, t: number) => {
    counter(board, 2, t)
    c.save()
    c.beginPath()
    c.roundRect(x, 164, 754, 565.5, 18)
    c.clip()
    c.drawImage(board.canvas, x, 164, 754, 565.5)
    c.restore()
    c.strokeStyle = ink
    c.lineWidth = 2.6
    c.stroke()
  }
  windowAt(56, 0.56)
  windowAt(850, 3.73)
  text(c, '上新  /  第四格只摆一箱', 56, 782, 35)
  text(c, '开箱  /  结账后揭晓，读完再走', 850, 782, 35)
  pen(c).stroke('M56 847Q417 843 811 848T1603 844', undefined, 2.5, '#bda78c')
  for (const id of [0, 1, 2] as Find[]) {
    const x = 56 + id * 527
    pen(c).group(x + 79, 969, 1.43, () => gift(c, map[id]), -0.08)
    text(c, tags[id], x + 185, 946, 43, 'left', sea)
    text(c, ['先拿大块的。', '先找挨得近的。', '失手也有个帮手。'][id], x + 185, 1000, 30)
    play(board, id, [2.11, 1.24, 2.38][id])
    const [left, top] = [
      [746, 493],
      [513, 344],
      [31, 208],
    ][id]
    c.save()
    c.beginPath()
    c.roundRect(x, 1075, 494, 260, 17)
    c.clip()
    c.drawImage(board.canvas, left, top, 622, 328, x, 1075, 494, 260)
    c.restore()
    c.strokeStyle = ink
    c.lineWidth = 2.4
    c.stroke()
    text(c, ['第一块大金块', '勾到金块时', '第一次空钩'][id], x, 1391, 33)
    text(c, ['拉得和小金块一样快。', '顺带吸起附近一粒碎金。', '海鸥叼回场上一粒碎金。'][id], x, 1443, 33)
  }
  return c.canvas
}
async function init() {
  await Promise.all(
    Object.entries({ controls, girl, shop, goods, rail, ...keepers }).map(async ([name, url]) => {
      const im = (img[name] = new Image())
      im.src = url
      await im.decode()
    })
  )
  globalThis.sprites = img
  await document.fonts.load('40px Hand')
  const nav = [...document.querySelectorAll('button')],
    slider = document.querySelector('input')!
  let t = 0,
    playing = true,
    when = performance.now()
  const show = () => {
    frame(t)
    nav.slice(0, 3).forEach((b, i) => b.setAttribute('aria-pressed', String(Math.floor(t / 10) === i)))
    slider.value = String(Math.floor((t % 10) * 100))
    nav[3].textContent = playing ? '暂停' : '播放'
  }
  nav.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        if (i === 3) playing = !playing
        else t = i * 10
        show()
      })
  )
  slider.oninput = () => {
    playing = false
    t = 10 * Math.floor(t / 10) + Number(slider.value) / 100
    show()
  }
  const loop = (u: number) => {
    if (playing) {
      t = (t + Math.max(0, Math.min(100, u - when)) / 1000) % 30
      show()
    }
    when = u
    requestAnimationFrame(loop)
  }
  show()
  Object.assign(globalThis, { frame, poster, renderSound })
  if (!location.hash.includes('capture')) requestAnimationFrame(loop)
}
void init()
