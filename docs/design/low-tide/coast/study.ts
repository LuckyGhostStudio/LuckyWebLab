import './study.css'
import { Round, stages } from '../../../../src/arcade/low-tide/game'
import { paint } from '../../../../src/arcade/low-tide/art'
import { glyphs } from '../../../../src/arcade/low-tide/numerals'
import { stock } from '../../../../src/arcade/low-tide/supplies'
import { details, pen, type Pen } from './shores'
import { crab, objects, effects, gift, parcel } from './finds'
import { names } from './themes'
import a from './A.mp3'
import b from './B.mp3'
import d from './C.mp3'
import compare from '../../../../offline/coast/compare.mp3'
import { texture } from '../../../../src/arcade/low-tide/assets'
import title from '../../../../src/arcade/low-tide/art/title.webp'
import signs from '../../../../src/arcade/low-tide/art/signs.webp'
import controls from '../../../../src/arcade/low-tide/art/controls.webp'
import girl from '../../../../src/arcade/low-tide/art/girl.webp'
import shop from '../../../../src/arcade/low-tide/art/shop.webp'
import goods from '../../../../src/arcade/low-tide/art/goods.webp'
import rail from '../../../../src/arcade/low-tide/art/rail.webp'

const ink = '#342c29',
  sun = '#ffd169',
  sea = '#376d71',
  paper = '#fcf5e6'
const canvas = document.querySelector('canvas')!,
  player = document.querySelector('audio')!
const holder = document.querySelector('#pick')!,
  caption = document.querySelector('#caption')!
const panes = [...document.querySelectorAll<HTMLButtonElement>('nav button')]
const tracks = [a, b, d, compare]
const strings = [
  '海风还早   /   木吉他与口风琴',
  '今天也不想干活   /   木琴与轻摇摆',
  '退潮以后   /   钢琴与尼龙弦',
  '现版 → A → B → C    每段十二秒标题，五秒关卡。',
]
const cases = ['抬起眼睛，走两步，躲回壳里。', '试着背上一小块金子，在沙地上横着走。']
const ids = ['A', 'B', 'C']
const img: Record<string, HTMLImageElement> = {}
const mode = { page: 0, idx: 0, old: false }
function surface(w: number, h: number) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return cv.getContext('2d')!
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
function face(c: Pen, t: number) {
  c.drawImage(img.title, 0, 0)
  c.drawImage(img.signs, 0, 0, 436, 180, 914, 703, 436, 180)
  c.drawImage(img.signs, 0, 184, 200, 90, 1030, 905, 200, 90)
  const { stroke } = pen(c, ink)
  if ((t % 5.8 > 3.02 && t % 5.8 < 3.16) || (t % 5.8 > 5.62 && t % 5.8 < 5.76)) {
    stroke('M293 440L425 420L427 467L381 484L301 478ZM468 413L550 404L549 452L476 459Z', '#fad6bf', 0)
    stroke('M310 452Q370 454 417 432M478 433Q525 434 548 420', undefined, 5)
  }
  stroke(
    'M1341 46L1357 46L1381 29L1381 77L1357 61L1340 61ZM1396 41Q1411 53 1395 67M1407 31Q1432 52 1409 76',
    undefined,
    5
  )
}
const scene = surface(1448, 980)
const crabLine = (t: number) => Math.max(0, Math.min(1, (1.2 - Math.cos(t * 1.0472)) * 1.52 - 0.46))
function stage(c: Pen, i: number, t: number, old = false, animal = -1, shoot = false) {
  const r = new Round(i, undefined, { cash: stages[i - 1]?.target || 0, powder: 0 })
  if (shoot) {
    r.advance(Math.min(0.42, t))
    if (t >= 0.42) {
      r.fire()
      r.advance(t - 0.42)
    }
  } else {
    r.advance(t % r.stage.period)
    r.time = t
  }
  Object.assign(r, { old })
  if (texture('girl') !== img.girl) throw Error('Missing actor')
  paint(scene, r, false)
  c.drawImage(scene.canvas, 0, 0)
  if (animal >= 0) {
    const { group } = pen(c)
    const peek = animal === 1 ? 0 : 1 - crabLine(t)
    group(775 - 72 * Math.cos(t * 1.0472), 810, 1, () => {
      crab(c, t, peek)
      if (animal === 1) pen(c).stroke('M-38 -68L-33 -85L-18 -90L-4 -86L0 -68Z', '#ffdb49', 3)
    })
  }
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
}
function counter(c: Pen, i: number, t: number) {
  const { group: g, stroke: p } = pen(c, ink)
  c.drawImage(img.shop, 0, 0)
  c.drawImage(img.controls, 245, 96, 120, 60, 25, 10, 120, 60)
  digits(c, 1900, 154, 17, 1.19)
  ;[stock.powder, stock.gear, stock.ore].forEach((s, k) => {
    const x = [338, 622, 904][k]
    c.drawImage(img.goods, k * 304, 0, 304, 266, x - 152, 660, 304, 266)
    digits(c, s.price, x - (k === 1 ? 53 : 31), 855, 1.22)
  })
  const phase = t % 6
  const open = Math.min(1, Math.max(0, (phase - 1.9) * 2.5), Math.max(0, (5.6 - phase) * 2.5))
  const wiggle = phase > 1.38 && phase < 1.93 ? 0.044 * Math.sin(44 * t) : 0
  g(1181, 808, 1.16, () => parcel(c, open, i, t), wiggle)
  g(
    1190,
    873,
    0.89,
    () => {
      p('M-93 -42L83 -44L90 46L-88 47Z', '#fbead4', 3.3)
      text(c, open > 0.78 ? objects[i] : '新到货', 0, 4, 44, 'center', open > 0.78 ? ink : '#ae4531')
    },
    -0.046
  )
  if (open > 0.78) {
    // Only the fish attracts the gull.
    if (i === 2) p('M425 95L441 74M436 109L466 104M434 125L456 136', undefined, 7, '#c85728')
    p(
      'M78 952L228 947L389 951L577 945L838 949L989 948Q1004 953 1002 971L1004 1020Q1002 1037 986 1036L648 1032L437 1038L86 1035Q68 1032 69 1016L65 972Q65 953 78 952Z',
      '#fff5e1',
      3.1
    )
    text(c, effects[i], 105, 992, 40)
  }
}
function render(c: Pen, view: number, idx: number, t: number, old = false, shot = false) {
  c.save()
  c.scale(c.canvas.width / 1448, c.canvas.height / 1086)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (!view) face(c, t)
  else if (view === 3) counter(c, idx, t)
  else stage(c, view === 2 ? 0 : idx, t, old, view === 2 ? idx : -1, shot)
  c.restore()
}
function choose(page: number, idx: number) {
  const selectors = [
    ['A  海风还早', 'B  今天也不想干活', 'C  退潮以后', '听进场对照'],
    stages.map((s) => s.name),
    ['探头与缩壳', '背着碎金走'],
    objects,
  ]
  player.pause()
  player.hidden = page !== 0
  if (page === 0) player.src = tracks[idx]
  mode.page = page
  mode.idx = idx
  mode.old = false
  panes.forEach((el, j) => el.setAttribute('aria-pressed', String(page === j)))
  const add = (s: string, pressed: boolean, fn: () => void) => {
    const b = document.createElement('button')
    b.textContent = s
    b.setAttribute('aria-pressed', String(pressed))
    b.onclick = fn
    holder.appendChild(b)
    return b
  }
  holder.replaceChildren()
  selectors[page].forEach((label, i) =>
    add(label, i === idx, () => {
      choose(page, i)
      if (!page) void player.play()
      else holder.querySelectorAll('button')[i].focus()
    })
  )
  if (page === 1) {
    const button = add('现版对照', false, () => {
      mode.old = !mode.old
      button.setAttribute('aria-pressed', String(mode.old))
      button.textContent = mode.old ? '回到样稿' : '现版对照'
    })
  }
  caption.textContent = [strings, details, cases, effects][page][idx]
  epoch = performance.now()
}
let epoch = 0
function tick(now: number) {
  const { page, idx, old } = mode
  const dialogue = !page && idx === 3 && player.currentTime % 17 >= 12
  const time = dialogue ? (player.currentTime % 17) - 12 : (now - epoch) / 1000
  render(canvas.getContext('2d')!, dialogue ? 1 : page, dialogue ? 0 : idx, time, old, dialogue)
  requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) player.pause()
})
panes.forEach((el, i) => (el.onclick = () => choose(i, 0)))
const sheet = surface(1448, 1086)
function put(c: Pen, x: number, y: number, w: number, h: number) {
  c.save()
  c.beginPath()
  c.roundRect(x, y, w, h, 17)
  c.clip()
  c.drawImage(sheet.canvas, x, y, w, h)
  c.restore()
  c.lineWidth = 2.5
  c.strokeStyle = ink
  c.stroke()
}
function card(c: Pen, left: string, right: string) {
  c.fillStyle = paper
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  text(c, left, 60, 67, 53)
  text(c, right, c.canvas.width - 60, 70, 31, 'right', sea)
  const { stroke } = pen(c)
  stroke('M64 107Q206 100 326 106', undefined, 8, '#f2ba50')
}
function poster(page: number) {
  const scenes = page === 1,
    c = surface(1696, scenes ? 1600 : 1450)
  card(
    c,
    scenes ? '退潮以后  /  沿岸八景' : '退潮以后  /  意外的收获',
    scenes ? '场景试画    ·    八关原布局' : '寄居蟹与小卖部    ·    动作草图'
  )
  if (scenes) {
    stages.forEach((s, i) => {
      const x = 60 + (i % 2) * 806,
        y = 151 + Math.floor(i / 2) * 357
      text(c, '0' + (i + 1), x, y + 20, 32, 'left', sea)
      text(c, s.name, x + 69, y + 20, 38)
      text(c, details[i], x + 776, y + 22, 24, 'right', '#73594a')
      render(sheet, 1, i, 0.3)
      c.save()
      c.beginPath()
      c.roundRect(x, y + 60, 776, 262, 17)
      c.clip()
      c.drawImage(sheet.canvas, 0, 0, 1448, 489, x, y + 60, 776, 262)
      c.restore()
      c.strokeStyle = ink
      c.lineWidth = 2.4
      c.stroke()
    })
  } else {
    text(c, '沙滩边的小住客', 60, 169, 40)
    text(c, '从最初的原画里，爬回了旧栈桥。', 1636, 170, 30, 'right', sea)
    const { group: g } = pen(c)
    ;['探出头', '横着走', '缩回去', '背起碎金'].forEach((s, i) => {
      const x = 249 + i * 401
      g(x, 377, 1.88, () => {
        crab(c, i * 0.16, i === 2 ? 1 : i === 0 ? 0.27 : 0)
        if (i === 3) pen(c).stroke('M-38 -68L-33 -85L-18 -90L-4 -86L0 -68Z', '#ffdb49', 3)
      })
      text(c, s, x, 436, 31, 'center')
    })
    text(c, '老板的杂货箱', 60, 545, 40)
    text(c, '只试上新和揭晓，货价与效果待定。', 1636, 545, 30, 'right', sea)
    render(sheet, 3, 2, 0.4)
    put(c, 60, 600, 776, 582)
    render(sheet, 3, 2, 3)
    put(c, 860, 600, 776, 582)
    objects.forEach((name, i) => {
      const x = 60 + i * 530
      g(x + 59, 1302, 1.02, () => gift(c, i))
      text(c, name, x + 144, 1270, 37, 'left', sea)
      text(c, effects[i].split('，')[0] + '，', x + 144, 1320, 25)
      text(c, effects[i].split('，')[1], x + 144, 1359, 25)
    })
  }
  return c.canvas
}
const frame = surface(1152, 864)
function movie(music: boolean, t: number) {
  const c = frame,
    clip = Math.floor(t / 17),
    bar = t % 17
  const view = music ? (bar < 12 ? 0 : 1) : t < 24 ? 1 : t < 36 ? 2 : 3
  const i = music ? 0 : t < 24 ? Math.floor(t / 3) : t < 36 ? Math.floor((t - 24) / 6) : Math.floor((t - 36) / 6)
  const time = music ? (bar < 12 ? bar : bar - 12) : t < 24 ? t % 3 : (t - 24) % 6
  render(sheet, view, i, time, false, music && view === 1)
  c.fillStyle = paper
  c.fillRect(0, 0, 1152, 864)
  const title = music
    ? clip === 0
      ? '现版   /   旧栈桥主题变奏'
      : ids[clip - 1] + '   /   ' + names[clip - 1]
    : view === 1
      ? '0' + (i + 1) + '   /   ' + stages[i].name
      : view === 2
        ? '寄居蟹   /   ' + (i ? '背着碎金' : '沙滩上的小住客')
        : '小卖部   /   老板的杂货箱'
  text(c, title, 48, 57, 39)
  text(
    c,
    music ? (view === 0 ? '标题页' : '第一关') : view === 1 ? '沿岸八景' : '动作草图',
    1104,
    57,
    29,
    'right',
    sea
  )
  put(c, 124, 107, 904, 678)
  text(
    c,
    music
      ? view === 0
        ? clip
          ? strings[clip - 1].split('/')[1].trim()
          : '现版标题曲'
        : '同一段关卡音乐 · 旧栈桥'
      : view === 1
        ? details[i]
        : view === 2
          ? cases[i]
          : time > 2.21 && time < 5.28
            ? objects[i] + '    ' + effects[i]
            : '新到货，猜猜里面是什么？',
    576,
    824,
    28,
    'center',
    sea
  )
  return c.canvas
}
async function init() {
  await Promise.all(
    Object.entries({ title, signs, controls, shop, goods, girl, rail }).map(async ([key, src]) => {
      const im = (img[key] = new Image())
      im.src = src
      await im.decode()
    })
  )
  Object.assign(globalThis, { sprites: img })
  await document.fonts.load('36px Hand')
  choose(0, 0)
  Object.assign(globalThis, { showStudy: { render, poster, movie, sheet } })
  if (!location.hash.includes('capture')) tick(performance.now())
}
void init()
