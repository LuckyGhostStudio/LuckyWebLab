// Pack the approved 1448 × 1086 illustration sheets into reusable game
// textures. Run from the repository root after changing a source sheet.
// Normal builds use the checked-in WebPs and don't need a browser.
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const dir = 'src/arcade/low-tide/art'
await mkdir(dir, { recursive: true })
const sheets = await Promise.all(['01-title', '02-play', '03-shop', '04-states'].map(async name =>
  'data:image/png;base64,' + (await readFile('docs/design/low-tide/' + name + '.png')).toString('base64')))

const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true })
  const textures = await page.evaluate(async sources => {
    const [cover, play, shop, states] = await Promise.all(sources.map(async url => {
      const image = new Image()
      image.src = url
      await image.decode()
      if (image.width !== 1448 || image.height !== 1086) throw new Error('Check sheet dimensions')
      return image
    }))
    const output = {}
    function surface(w, h) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      return canvas.getContext('2d', { willReadFrequently: true })
    }
    function save(name, ctx) {
      output[name] = ctx.canvas.toDataURL('image/webp', .95).split(',')[1]
    }
    function region(image, x = 0, y = 0, w = image.width, h = image.height) {
      const ctx = surface(w, h)
      ctx.drawImage(image, -x, -y)
      return ctx
    }
    // Separate silhouettes from the flat sky or sea. Preserve the irregular
    // edge of each pen stroke, including antialiased pixels.
    function key(ctx) {
      const pixels = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
      const data = pixels.data
      for (let i = 0; i < data.length; i += 4) {
        const blue = data[i + 2] - data[i]
        data[i + 3] *= Math.min(1, Math.max(0, (65 - blue) / 16))
      }
      ctx.putImageData(pixels, 0, 0)
      return ctx.canvas
    }
    const title = region(cover)
    const buttons = surface(448, 274)
    buttons.drawImage(key(region(cover, 914, 703, 436, 180)), 0, 0)
    buttons.drawImage(key(region(cover, 1030, 905, 200, 90)), 0, 184)
    title.drawImage(cover, 860, 703, 54, 180, 914, 703, 436, 180)
    title.drawImage(cover, 860, 905, 162, 90, 1030, 905, 200, 90)
    title.drawImage(cover, 1200, 0, 120, 90, 1328, 0, 120, 90)
    save('title', title)
    save('signs', buttons)

    // Only the resting arm and the shirt are part of the portrait. The
    // cranking arm and handle are drawn from the rope length in art.ts.
    const girl = region(play, 338, 12, 230, 199)
    girl.translate(-338, -12)
    girl.globalCompositeOperation = 'destination-in'
    girl.fill(new Path2D('M338 12H568V144H470L469 183L444 188L442 209L404 211L339 207Z'))
    key(girl)
    save('girl', girl)

    const bar = region(play, 0, 980, 1448, 106)
    bar.drawImage(play, 269, 999, 173, 64, 98, 19, 173, 64)
    bar.drawImage(play, 724, 996, 208, 69, 1162, 16, 208, 69)
    save('rail', bar)
    const controls = surface(432, 200)
    controls.drawImage(play, 98, 997, 96, 66, 0, 0, 96, 66)
    controls.drawImage(play, 1166, 993, 192, 76, 105, 0, 192, 76)
    controls.drawImage(key(region(play, 30, 10, 90, 90)), 0, 96)
    controls.drawImage(key(region(play, 1308, 8, 55, 54)), 110, 96)
    controls.drawImage(key(region(play, 1385, 9, 44, 50)), 175, 96)
    controls.drawImage(key(region(shop, 25, 9, 120, 60)), 245, 96)
    save('controls', controls)

    // Separate merchandise and paper price tags so a three-item offer
    // can be centered on the same counter. All prices come from stock.
    const booth = region(shop)
    booth.drawImage(shop, 528, 0, 304, 82, 0, 0, 304, 82)
    const goods = surface(4 * 304, 266)
    const shapes = [
      [338, 'M230 804L230 754L246 750L249 715L296 708L309 697L350 698L373 669L416 662L418 688L381 691L376 700L420 695L439 767L430 792L313 814L248 807Z'],
      [622, 'M499 824V796L511 789L511 721L538 664H575L582 680L643 681L657 664L687 665L706 689L708 711L720 712L721 742L771 744L771 778L708 778L706 747L702 746L703 784L712 791L702 825Z'],
      [904, 'M807 815L859 671H998L1015 706L987 829H816Z'],
      [1185, 'M1084 796L1150 759L1146 720L1164 695L1205 681L1259 688L1286 719L1282 761L1254 790L1226 804L1169 796L1100 828L1084 819Z'],
    ]
    for (const [i, [center, outline]] of shapes.entries()) {
      goods.save()
      goods.translate(i * 304 + 152 - center, -660)
      const clip = new Path2D(outline)
      const tag = i === 1 ? 613 : center
      clip.moveTo(tag - 55, 829)
      for (const [dx, y] of [[55,829],[85,853],[74,867],[74,922],[-74,922],[-74,866],[-85,853]]) clip.lineTo(tag + dx, y)
      clip.closePath()
      goods.clip()
      goods.drawImage(shop, 0, 0)
      goods.fillStyle = '#f7eada'
      goods.fillRect(tag - 50, 852, 100, 47)
      goods.restore()
      booth.drawImage(shop, 703, 829, 121, 94, tag - 85, 829, 170, 94)
    }
    // Tile and mirror empty wood between the goods.
    for (let i = 0; i < 17; i++) {
      booth.save()
      booth.translate(218 + i * 65 + (i % 2) * 65, 663)
      booth.scale(i % 2 ? -1 : 1, 1)
      booth.drawImage(shop, 1017, 665, 65, 164, 0, 0, 65, 167)
      booth.restore()
    }
    save('goods', goods)
    save('shop', booth)

    // One pin and one sheet per state, with room for the live balance.
    const cards = surface(1440, 752)
    for (const [i, x] of [8, 480, 960].entries()) {
      const card = region(states, x, 199, 480, 752)
      if (i) card.drawImage(states, 660, 870, 150, 51, 240, 507, 150, 51)
      cards.drawImage(key(card), i * 480, 0)
    }
    save('tickets', cards)
    return output
  }, sheets)
  for (const [name, data] of Object.entries(textures)) {
    const file = dir + '/' + name + '.webp'
    await writeFile(file, Buffer.from(data, 'base64'))
    console.log(file, Buffer.byteLength(data, 'base64'))
  }
} finally {
  await browser.close()
}
