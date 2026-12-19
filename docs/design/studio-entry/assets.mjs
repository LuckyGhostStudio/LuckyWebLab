import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, offline: true })
  await page.clock.install({ time: new Date(2026, 6, 1, 12) })
  await page.clock.pauseAt(new Date(2026, 6, 1, 12, 1))
  await page.route('http://review.test/', route => route.fulfill({ path: 'offline/LowTide.html' }))
  await page.goto('http://review.test/')
  await page.getByRole('button', { name: '开始游戏' }).click()
  await page.locator('.tide-stage canvas').waitFor()
  await page.clock.fastForward(16)
  await page.clock.fastForward(35 * 16)
  await page.keyboard.press('Space')
  await page.clock.fastForward(960)
  const board = await page.locator('.tide-board').boundingBox()
  const shot = await page.screenshot({ clip: board })

  const encoder = await browser.newPage()
  async function thumbnail(name, source, width, quality) {
    const bytes = Buffer.isBuffer(source) ? source : await readFile(source)
    const encoded = await encoder.evaluate(async ({ data, width, quality }) => {
      const image = new Image()
      image.src = 'data:image/webp;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = Math.round(width * image.height / image.width)
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, width, canvas.height)
      return canvas.toDataURL('image/webp', quality).split(',')[1]
    }, { data: bytes.toString('base64'), width, quality })
    await writeFile(new URL(name + '.webp', import.meta.url), Buffer.from(encoded, 'base64'))
  }
  await thumbnail('catch', shot, 960, .9)
  await thumbnail('pier', 'src/arcade/low-tide/art/title.webp', 960, .85)
  await thumbnail('island', 'brand/web/sky-p6.webp', 840, .87)
  await thumbnail('icons', 'src/studio/art/areas.webp', 512, .88)
  await thumbnail('pond', 'public/koi-garden.jpg', 840, .84)
  await thumbnail('mole', 'src/studio/art/F.webp', 400, .81)
  await thumbnail('clock', 'src/studio/art/G.webp', 400, .81)
} finally {
  await browser.close()
}
