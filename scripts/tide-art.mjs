// Pack the approved 1448 × 1086 illustration sheets into reusable game
// textures. Run from the repository root after changing a source sheet.
// Normal builds use the checked-in WebPs and don't need a browser.
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const dir = 'src/arcade/low-tide/art'
await mkdir(dir, { recursive: true })
const sheets = await Promise.all(['01-title-B', '02-play', '03-shop', '04-states', 'ending/C'].map(async name =>
  'data:image/png;base64,' + (await readFile('docs/design/low-tide/' + name + '.png')).toString('base64')))

const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true })
  const textures = await page.evaluate(async sources => {
    const [cover, play, shop, states, ending] = await Promise.all(sources.map(async url => {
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
    function save(name, ctx, quality = .95) {
      output[name] = ctx.canvas.toDataURL('image/webp', quality).split(',')[1]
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
    // Flood the exposed background up to the dark outline. This strips
    // the old blue matte and the wood outside each movable item's ink.
    function trimPaper(ctx) {
      const { width, height } = ctx.canvas
      const pixels = ctx.getImageData(0, 0, width, height)
      const data = pixels.data
      const seen = new Uint8Array(width * height)
      const queue = []
      function visit(index) {
        if (seen[index]) return
        seen[index] = 1
        const p = index * 4
        const brightness = (data[p] + 2 * data[p + 1] + data[p + 2]) / 4
        if (data[p + 3] && brightness < 114) {
          if (brightness > 65) data[p + 3] *= (135 - brightness) / 70
          return
        }
        data[p + 3] = 0
        queue.push(index)
      }
      for (let i = 0; i < width * height; i++) if (!data[i * 4 + 3]) visit(i)
      for (let j = 0; j < queue.length; j++) {
        const i = queue[j]
        if (i % width) visit(i - 1)
        if (i % width < width - 1) visit(i + 1)
        if (i >= width) visit(i - width)
        if (i < seen.length - width) visit(i + width)
      }
      ctx.putImageData(pixels, 0, 0)
    }
    // B: keep all the wood and rope off the shared background (help and
    // studio cover). Sample the adjoining island, horizon and clear water.
    const title = region(cover)
    title.drawImage(cover, 1250, 529, 70, 28, 1340, 529, 70, 28)
    title.drawImage(cover, 865, 530, 475, 19, 855, 550, 555, 15)
    for (let x = 855; x < 1410; x += 139) {
      title.drawImage(cover, 713, 565, 139, 12, x, 565, 139, 12)
    }
    title.fillStyle = title.createPattern(region(cover, 1000, 603, 160, 60).canvas, 'repeat')
    title.fillRect(855, 577, 555, 25)
    title.fillRect(941, 600, 308, 78)
    title.fillRect(870, 670, 420, 175)
    title.fillRect(1255, 600, 155, 46)
    title.fillRect(1320, 642, 90, 325)
    title.fillRect(1270, 966, 174, 90)
    title.fillRect(950, 864, 255, 100)
    save('title', title, .88)
    const pier = surface(960, 720)
    pier.imageSmoothingQuality = 'high'
    pier.drawImage(title.canvas, 0, 0, 960, 720)
    save('pier', pier, .88)

    // Pack the fixed bracket, the moving sign including both cords and
    // the help lettering. Overlap the knots by a few pixels at the join.
    const buttons = surface(600, 874)
    const frame = surface(600, 87)
    frame.translate(-848, -526)
    frame.clip(new Path2D('M856 551H1340V528H1408V612H1336L1250 601H856Z'))
    frame.drawImage(cover, 0, 0)
    frame.clearRect(856, 564, 5, 10)
    frame.clearRect(1405, 564, 3, 10)
    trimPaper(frame)
    buttons.drawImage(frame.canvas, 0, 0)
    buttons.drawImage(key(region(cover, 1250, 587, 158, 56)), 402, 61)
    buttons.drawImage(key(region(cover, 1316, 643, 92, 32)), 468, 117)
    buttons.drawImage(key(region(cover, 1335, 669, 73, 308)), 487, 143)
    buttons.drawImage(cover, 1275, 968, 170, 82, 427, 442, 170, 82)
    buttons.drawImage(key(region(cover, 941, 596, 281, 79)), 71, 530)
    buttons.drawImage(key(region(cover, 870, 660, 420, 182)), 0, 594)
    buttons.drawImage(key(region(cover, 950, 868, 250, 90)), 0, 784)
    save('signs', buttons, .9)

    // Only the resting arm and the shirt are part of the portrait. The
    // cranking arm and handle are drawn from the rope length in art.ts.
    const girl = region(play, 338, 12, 230, 199)
    girl.translate(-338, -12)
    girl.globalCompositeOperation = 'destination-in'
    girl.fill(new Path2D('M338 12H568V144H470L469 183L444 188L442 209L404 211L339 207Z'))
    key(girl)
    save('girl', girl)

    const controls = surface(432, 200)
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
      [338, 'M230 804L230 752L246 750L248 705L296 708L309 697L350 698L373 669L416 662L418 688L381 691L376 700L428 695L439 767L434 796L313 814L248 807Z'],
      [622, 'M499 824V796L511 789L511 704L535 664H575L582 680L643 681L657 664L687 665L706 689L708 711L720 712L721 742L771 744L771 778L708 778L706 747L702 746L703 784L712 791L702 825Z'],
      [904, 'M805 817L856 671H1004L1015 706L987 829H810Z'],
      [1185, 'M1084 796L1150 759L1144 709L1164 689L1205 680L1259 684L1286 710L1282 761L1254 790L1226 804L1169 796L1100 828L1084 819Z'],
    ]
    for (const [i, [center, outline]] of shapes.entries()) {
      goods.save()
      goods.translate(i * 304 + 152 - center, -660)
      const clip = new Path2D(outline)
      const tag = i === 1 ? 613 : center
      clip.moveTo(tag - 55, 829)
      for (const [dx, y] of [[55,829],[85,853],[74,867],[74,922],[-74,922],[-74,866],[-85,853]]) clip.lineTo(tag + dx, y)
      clip.closePath()
      goods.clip(clip)
      goods.drawImage(shop, 0, 0)
      goods.fillStyle = '#f7eada'
      goods.fillRect(tag - 50, 852, 100, 47)
      goods.restore()
    }
    // The empty spaces between items supply wood at the right perspective.
    const wood = [[443, 51], [1018, 64], [778, 28], [1020, 36]]
    for (const [center, span] of [[338,106],[622,150],[904,107],[1185,105]]) {
      const start = center - span
      let x = start
      for (const i of [0, 2, 1, 3]) {
        const [u, w] = wood[i]
        const strip = Math.round(2 * span * w / 179)
        booth.drawImage(shop, u, 664, w, 166, x, 664, strip + 1, 166)
        x += strip
      }
    }
    // Preserve the perspective and plank joints under either tag layout.
    // Sample unmarked wood from the sheet, then ink the long edges once.
    booth.drawImage(shop, 237, 924, 1016, 27, 237, 894, 1016, 30)
    const grain = booth.getImageData(110, 801, 34, 26)
    const lip = booth.getImageData(237, 829, 1030, 65)
    for (let y = 0; y < lip.height; y++) {
      for (let x = 0; x < lip.width; x++) {
        const dest = (y * lip.width + x) * 4
        const src = ((x % 34) + (y + 3 * Math.floor(x / 34)) % 26 * 34) * 4
        const shadow = y >= 30 ? 9 : 1
        const mix = Math.min(1, x / 23, (lip.width - 1 - x) / 7)
        for (let c = 0; c < 3; c++) {
          lip.data[dest + c] += (grain.data[src + c] - shadow - lip.data[dest + c]) * mix
        }
      }
    }
    booth.putImageData(lip, 237, 829)
    booth.strokeStyle = '#241b18'
    booth.lineWidth = 2.4
    booth.stroke(new Path2D('M227 856Q287 854 350 858L451 857L548 859Q594 857 628 859L774 861L882 859L953 861Q1007 857 1082 859L1179 858L1283 856M1282 890Q1177 891 1101 895L953 896L799 896L701 895Q635 897 593 894L490 895L376 894L229 894'))
    booth.strokeStyle = '#5b4034aa'
    booth.lineWidth = 1.35
    booth.stroke(new Path2D('M248 848L291 849M382 836L427 835L401 838M505 876L539 875M609 833L664 831M732 884L771 883M830 842L910 843M944 878L973 879M1029 835L1053 835M1127 870L1175 869L1153 872M1202 846L1224 846'))
    for (const x of [266, 471, 797, 982, 1224]) {
      booth.drawImage(shop, 465, 872, 16, 15, x - 8, 872 + x % 3, 16, 15)
    }
    if (goods.getImageData(140, 210, 1, 1).data[3] !== 255) throw new Error('Missing goods')
    trimPaper(goods)
    // The checkout arrow is now a separate, animated ink stroke.
    booth.drawImage(shop, 1200, 964, 42, 10, 1309, 977, 68, 35)
    save('goods', goods)
    save('shop', booth)

    // One pin and one sheet per state, with room for the live balance.
    const cards = surface(1440, 752)
    for (const [i, x] of [8, 480, 960].entries()) {
      const card = region(states, x, 199, 480, 752)
      if (i) card.drawImage(states, 660, 870, 150, 51, 240, 507, 150, 51)
      // Use the paper from the sheet itself beneath the live buttons.
      // Leave room for both secondary actions, also on the last round.
      for (let y = 556; y < 710; y += 26) {
        card.drawImage(states, x + 49, 251, 382, 26, 49, y, 382, 26)
      }
      card.clearRect(0, 0, 480, 3)
      key(card)
      trimPaper(card)
      cards.drawImage(card.canvas, i * 480, 0)
    }
    save('tickets', cards)
    save('ending', region(ending))
    return output
  }, sheets)
  for (const [name, data] of Object.entries(textures)) {
    if (process.argv.includes('--ending-only') && name !== 'ending') continue
    if (process.argv.includes('--title-only') && !['title', 'signs', 'pier'].includes(name)) continue
    const file = name === 'pier' ? 'src/studio/art/pier.webp' : dir + '/' + name + '.webp'
    await writeFile(file, Buffer.from(data, 'base64'))
    console.log(file, Buffer.byteLength(data, 'base64'))
  }
} finally {
  await browser.close()
}
