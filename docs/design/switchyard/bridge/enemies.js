// Field guide. Render the same pixel sprites and health as the playable encounter.
import { sheet, ink, hot, bone, random } from '../../../../src/arcade/switchyard/trial/ink.ts'
import { bot } from '../../../../src/arcade/switchyard/world.ts'
import { gunpost, patrolArt } from '../../../../src/arcade/switchyard/bridge/enemies.ts'

const b = sheet(480, 220, 1),
  c = b.c
const rand = random(41)
const panels = [
  ['turret', '舷梯炮塔', '红线亮起，炮口对准水面', '浮出水面平射，或潜水绕过'],
  ['guard', '巡轨兵', '从吊轨落下，停步连打两发', '落地时抢先打，或趴下躲弹'],
  ['saw', '切缆锯', '灯闪、锯轮预转，贴地冲来', '松开左右再趴射，或跳过去'],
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
  const e = bot(25, 15, panels[i][0])
  e.active = true
  e.timer = i === 2 ? 21 : 74
  const icon = sheet(50, 30, 1)
  if (i === 0) {
    b.block(0, 85, 150, 22, b.shade(85, 21, '#297a87', '#163954'))
    b.block(0, 85, 150, 1, '#8ddfda')
    for (let n = 0; n < 37; n++) b.block(rand() * 150, 86 + rand() * 16, rand() * 12, 1, '#88e7ef55')
    b.block(63, 6, 31, 15, ink)
    b.block(66, 10, 25, 5, '#4f5565')
    gunpost(icon, e, true, 4)
  } else {
    for (let j = 0; j < 150; j += 16) b.block(j, 90, 15, 6, '#99583c')
    b.block(0, 91, 150, 14, ink)
    b.block(0, 98, 150, 2, '#4b3a47')
    for (let j = 1; j < 150; j += 9) b.bar(j, 95, j + 2, 93, 2, '#e19350')
    patrolArt(icon, e, 24)
  }
  const s = i === 0 ? 3 : i === 1 ? 2.75 : 4
  c.drawImage(
    icon.canvas,
    75 - 25 * s,
    Math.round(i === 0 ? 21 : i === 1 ? 90 - 28 * s : 90 - 20 * s),
    50 * s,
    30 * s,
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
label(470, 20, 24, hot, '敌人图鉴     01    ⁄    断桥与货台', 700, true)
panels.forEach((p, i) => {
  const x = 10 + 155 * i
  label(x, 158, 38, bone, p[1])
  const hp = bot(0, 0, p[0]).max
  label(x + 147 - 5 * hp, 156, 23, hot, hp + ' 发', 700, true)
  label(x, 174, 25, '#b8c5d4', p[2], 400)
  label(x, 189, 26, '#73e1db', p[3])
})
label(10, 211, 21, '#99aebe', '按脉冲枪单发命中计算。拿到散射枪后，向下斜飞的弹丸也能扫到锯轮。', 400)
