// One cross-section, three levels of detail: 480 × 270 pixel art, paths, print labels.
import { sheet } from '../../../../src/arcade/switchyard/trial/ink.ts'
import { operator, ordnance } from '../../../../src/arcade/switchyard/trial/actors.ts'
import { trace, edge, deckY, rise, startX, platform, rackX } from './jump.mjs'

const b = sheet(480, 270, 1)
const c = b.c
const gold = '#ffbf54',
  sun = '#ffdf80',
  sea = '#52f8ee',
  navy = '#101928'
const block = (...p) => b.block(...p)
const bar = (...p) => b.bar(...p)
const top = deckY - rise,
  water = 193
const { frames, run } = trace(30)
const sky = c.createLinearGradient(0, 40, 0, 195)
for (const [at, color] of [
  [0, '#14223a'],
  [0.42, '#46425c'],
  [0.72, '#bd6250'],
  [1, '#ffa66c'],
])
  sky.addColorStop(at, color)
block(0, 0, 480, 270, sky)
let seed = 2
function rand(n) {
  seed = (seed * 16807) % 2147483647
  return seed % n
}
b.oval(397, 114, 24, 24, '#ffb36b')
for (let i = 0; i < 74; i++) {
  const x = rand(490),
    y = 72 + rand(68)
  block(x, y, rand(53) + 5, rand(3) + 1, '#ffae7e29')
  block(x + 8, y - 1, rand(24) + 4, 1, '#ffc48730')
}
for (let x = 0; x < 480; x += 9) {
  const y = 147 + rand(42)
  block(x, y, rand(16) + 10, 195 - y, '#433d50')
  block(x + 2, y - rand(9), 4, 16, '#433d50')
  block(x + 6, y + 3, 2, 1, gold)
}
function crane(x, y, d) {
  const color = '#353447'
  bar(x, y, x + d * 50, y + 26, 3, color)
  bar(x - d * 12, y + 24, x + d * 50, y + 26, 3, color)
  bar(x, y, x, y + 54, 4, color)
  block(x - 6, y + 17, 11, 9, color)
  bar(x + d * 39, y + 26, x + d * 39, y + 48, 1, color)
  block(x + d * 39 - 2, y + 48, 5, 4, color)
  block(x - 1, y - 2, 2, 2, '#ff9e68')
}
crane(439, 81, -1)
crane(330, 109, 1)
crane(9, 94, 1)

const deep = c.createLinearGradient(0, water, 0, 240)
deep.addColorStop(0, '#14617b')
deep.addColorStop(1, '#0b273e')
block(0, water, 480, 80, deep)
block(0, water, 480, 1, '#87f3ed')
for (let i = 0; i < 96; i++) {
  const y = water + rand(36)
  block(rand(480), y, 2 + rand(12), 1, y > water + 7 ? '#95e7ef25' : '#a6fff464')
}

function girder(x, y, w) {
  block(x, y, w, 14, navy)
  block(x, y + 2, w, 5, '#465167')
  for (let i = x + 2; i + 10 < x + w; i += 13) {
    block(i, y + 4, 10, 3, '#232f41')
    block(i, y + 3, 1, 1, '#99a5a7')
    bar(i, y + 8, i + 4, y + 12, 1, '#5c4d4b')
    bar(i + 4, y + 12, i + 9, y + 8, 1, '#5c4d4b')
  }
  block(x, y, w, 2, gold)
  for (let i = x + 4; i < x + w - 8; i += 12) block(i, y, 6, 2, '#a36342')
}
function piling(x, y) {
  block(x, y, 12, 243 - y, '#122133')
  block(x + 1, y, 2, 243 - y, '#283747')
  for (let i = y + 4; i < 240; i += 27) block(x - 1, i, 14, 3, '#212c3b')
}
for (const x of [10, 47, 96, 378, 424, 466]) piling(x, deckY)
c.globalAlpha = 0.46
for (const x of [189, 261]) piling(x, top)
c.globalAlpha = 1
girder(0, deckY, edge)
girder(startX, top, platform)
girder(startX + platform, deckY, 480 - startX - platform)
for (let x = 281; x < 366; x += 5) block(x, deckY + 1, 2, 6, '#839096')
for (let x = edge; x < startX; x += 7) block(x, deckY, 4, 1, '#ffd3aa')
for (let i = 0; i < 9; i++) {
  bar(122 + i * 3, 155 + i * 3, 122 + i * 3, 161 + i * 3, 2, '#2d3241')
  block(122 + i * 3, 155 + i * 3, 3, 1, '#ffaa67')
}
bar(304, 201, 362, 155, 4, navy)
for (let i = 0; i < 12; i++) block(303 + i * 5, 198 - i * 4, 6, 2, '#5ebac0')
for (let i = 0; i < 3; i++) {
  bar(48 + i * 8, 133, 54 + i * 8, 139, 2, gold)
  bar(54 + i * 8, 139, 48 + i * 8, 145, 2, gold)
}
for (const x of [112, 119]) {
  block(x, 136, 3, 15, navy)
  block(x, 137, 3, 5, '#ff624a')
  block(x, 138, 3, 2, '#ffe69d')
}
run.items = [{ x: rackX, y: top - 17 }]
ordnance(b, run, 0)
operator(b, { ...frames[0], x: frames[0].x - 18, axis: 1, stride: 1 }, 0)
operator(b, frames[22], 22)
for (let x = 179; x < 285; x += 8) block(x, 187, 4, 1, '#ff6a5a')
for (const x of [211, 258]) {
  b.oval(x, 187, 4, 4, '#d43337')
  b.oval(x, 187, 2, 2, '#fff0bb')
}
for (let i = 0; i < 6; i++) b.oval(240 + rand(13), 201 + rand(13), 1, 1, '#78e1e9')

// The curved amber path comes from the prototype. Cyan is the proposed water route.
const canvas = document.createElement('canvas')
canvas.width = 1440
canvas.height = 810
document.body.appendChild(canvas)
const g = canvas.getContext('2d')
g.scale(3, 3)
g.imageSmoothingEnabled = false
g.drawImage(b.canvas, 0, 0)
const cream = '#fff1d8'
function path(points, color, dotted = false) {
  const [x, y] = points.at(-1),
    [a, z] = points.at(-2)
  g.save()
  g.lineJoin = 'round'
  g.beginPath()
  for (const [u, v] of points) g.lineTo(u, v)
  if (dotted) g.setLineDash([4, 2.6])
  for (const [width, tint] of [
    [3.4, '#08132c99'],
    [1.7, color],
  ]) {
    g.strokeStyle = tint
    g.lineWidth = width
    g.stroke()
  }
  g.translate(x, y)
  g.rotate(Math.atan2(y - z, x - a))
  g.beginPath()
  for (const [u, v] of [
    [2, 0],
    [-5, -4],
    [-4, 0],
    [-5, 4],
  ])
    g.lineTo(u, v)
  g.fillStyle = color
  g.fill()
  g.restore()
}
function label(s, x, y, size, col = cream, align = 'left', weight = 700) {
  g.save()
  g.fillStyle = col
  g.font = weight + ' ' + size * 3 + 'px "Noto Sans CJK SC", sans-serif'
  g.textAlign = align
  g.scale(1 / 3, 1 / 3)
  if (y > 43 && y < 233) {
    g.lineJoin = 'round'
    g.strokeStyle = '#142038'
    g.lineWidth = 9
    g.strokeText(s, x * 3, y * 3)
  }
  g.fillText(s, x * 3, y * 3)
  g.restore()
}

path(
  frames.map((p) => [p.x, p.y - 2]),
  sun,
)
path(
  [
    [251, 111],
    [268, 111],
    [293, 142],
    [357, 142],
  ],
  sun,
)
path(
  [
    [126, 144],
    [144, 149],
    [159, 164],
    [166, 188],
    [178, 198],
    [194, 212],
    [229, 216],
    [273, 209],
    [305, 191],
    [356, 151],
  ],
  sea,
  true,
)
path(
  [
    [373, 138],
    [412, 138],
  ],
  cream,
)
label('跳上高台拿散射枪', 235, 76, 10, sun, 'center')
label('断口', 152, 137, 8.5, cream, 'center')
label('潜水躲过平射', 225, 177, 9, sea, 'center')
label('沿舷梯上岸', 330, 215, 9, sea, 'center')
label('两路汇合', 413, 125, 9, cream, 'center')
label('助跑', 57, 119, 9, cream, 'center')
label('去绞盘室', 424, 141, 8.5)

g.fillStyle = navy
g.fillRect(0, 0, 480, 43)
g.fillRect(0, 234, 480, 36)
g.fillStyle = gold
g.fillRect(18, 11, 3, 22)
label('拆船滩', 29, 29, 15)
label('断桥与水路', 85, 28, 10.5, '#b7c9d9')
label('锈海快线    /    01    ·    结构草案', 461, 27, 8, '#b7c9d9', 'right')
path(
  [
    [19, 252],
    [37, 252],
  ],
  sun,
)
label('桥上跳射', 44, 255, 8.5, sun)
path(
  [
    [105, 252],
    [123, 252],
  ],
  sea,
  true,
)
label('水下绕行', 130, 255, 8.5, sea)
label('断口宽 56     /     高台升高 32     /     落脚面宽 96', 461, 255, 8, '#c7d3dd', 'right', 500)
