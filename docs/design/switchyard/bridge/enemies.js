// Field guide. Render the same pixel sprites and health as the playable encounter.
import { sheet, ink, hot, bone, random } from '../../../../src/arcade/switchyard/trial/ink.ts'
import { bot } from '../../../../src/arcade/switchyard/world.ts'
import { hatchArt, patrolArt } from '../../../../src/arcade/switchyard/bridge/enemies.ts'

const b = sheet(480, 220, 1),
  c = b.c
const rand = random(41)
const panels = [
  ['runner', '冲锋兵', '黄灯一闪，两人接连跳下高台', '守住落点平射，或提前斜上射击'],
  ['hatch', '舱门炮', '横线亮起，舱门打开就开火', '趴下还击，或等子弹飞近再跳'],
  ['guard', '巡轨兵', '吊轨上先打一发，随后落地', '等斜射落下再跑，也能跳过'],
]
b.block(0, 0, 480, 220, '#0d1829')
for (let i = 0; i < 5; i++) b.bar(11 + i * 4, 21, 14 + i * 4, 13, 2, i === 4 ? '#f37044' : hot)
for (let i = 0; i < 3; i++) {
  const x = 10 + 155 * i
  b.at(x, 31)
  c.beginPath()
  c.rect(0, 0, 150, 105)
  c.clip()
  b.block(0, 0, 150, 105, b.shade(0, 102, '#2f3a58', '#a56063', '#ffac69'))
  if (i === 2) b.oval(115, 41, 18, 18, '#ffbb77')
  for (let n = 0; n < 38; n++)
    b.block(rand() * 150, rand() * 72, 4 + rand() * 42, 1 + rand() * 2, '#ffc28623')
  for (let n = 0; n < 22; n++) {
    const u = n * 8,
      v = 73 + rand() * 9
    b.block(u, v, 12, 20, '#533b4dcc')
    b.block(u, v - 3, 4, 3, '#533b4dcc')
    b.block(u + 4, v + 2, 2, 1, hot)
  }
  for (const u of [-4, 152]) {
    b.bar(u, 110, u - 9, 42, 7, '#49384b')
    b.bar(u, 67, u - 45, 24, 3, '#49384b')
    b.bar(u, 44, u - 14, 99, 2, '#49384b')
    b.bar(u - 42, 25, u - 42, 49, 1, '#49384b')
  }
  b.block(0, 0, 150, 7, ink)
  b.block(0, 6, 150, 1, '#74525b')
  for (let n = 5; n < 150; n += 11) b.block(n, 3, 2, 1, '#514354')
  const e = bot(32, 30, panels[i][0])
  e.active = true
  e.timer = [0, 45, 32][i]
  const icon = sheet(64, 44, 1)
  const scale = [2.75, 2.3, 2][i]
  if (e.kind === 'guard') {
    for (const x of [76, 114]) b.block(x, 7, 2, 87, ink)
    b.block(62, 92, 66, 6, ink)
    b.block(63, 92, 64, 2, hot)
  } else {
    for (let j = 0; j < 150; j += 16) b.block(j, 90, 15, 6, '#99583c')
    b.block(0, 91, 150, 14, ink)
    b.block(0, 98, 150, 2, '#4b3a47')
    for (let j = 1; j < 150; j += 9) b.bar(j, 95, j + 2, 93, 2, '#e19350')
  }
  if (e.kind === 'hatch') hatchArt(icon, e, 45)
  else patrolArt(icon, e, 14)
  const center = e.kind === 'guard' ? 96 : 75
  c.drawImage(
    icon.canvas,
    center - 32 * scale,
    Math.round((e.kind === 'guard' ? 92 : 90) - 43 * scale),
    64 * scale,
    44 * scale,
  )
  b.end()
  b.block(x, 140, 150, 1, '#36445a')
  for (let j = 0; j < e.max; j++) b.block(x + 146 - j * 5, 149, 3, 7, hot)
}
const page = document.createElement('canvas')
page.width = 1440
page.height = 660
document.body.append(page)
const g = page.getContext('2d')
g.imageSmoothingEnabled = false
g.drawImage(b.canvas, 0, 0, page.width, page.height)
function label(x, y, size, color, text, weight = 700, right = false) {
  g.font = weight + ' ' + size + 'px "Noto Sans CJK SC",sans-serif'
  g.fillStyle = color
  g.textAlign = right ? 'right' : 'left'
  g.fillText(text, x * 3, y * 3)
}
label(36, 21, 37, bone, '锈海快线    /    拆船滩')
label(470, 20, 24, hot, '敌人图鉴     02    ⁄    货台增援', 700, true)
panels.forEach((p, i) => {
  const x = 10 + 155 * i
  label(x, 158, 38, bone, p[1])
  const hp = bot(0, 0, p[0]).max
  label(x + 147 - 5 * hp, 156, 23, hot, hp + ' 发', 700, true)
  label(x, 174, 25, '#b8c5d4', p[2], 400)
  label(x, 189, 26, '#73e1db', p[3])
})
label(10, 211, 21, '#99aebe', '按脉冲枪单发命中计算。红色虚线指示方向，亮白弹芯才有伤害。', 400)
