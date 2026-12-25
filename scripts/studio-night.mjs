// Rasterize only the approved scene. The studio never ships the review gallery or P6 master.
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import { scene } from '../docs/design/studio-night/scene.mjs'

const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true })
  for (const phone of [false, true]) {
    const name = phone ? 'breeze-night' : 'wind-night'
    const data = await page.evaluate(async ({ src, phone }) => {
      const image = new Image()
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = phone ? 900 : 1800
      canvas.height = phone ? 460 : 920
      const ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      if (!ctx.getImageData(canvas.width / 2, canvas.height / 2, 1, 1).data[3]) throw Error('Missing P6')
      return canvas.toDataURL('image/webp', .93).split(',')[1]
    }, { src: scene('D', phone), phone })
    const bytes = Buffer.from(data, 'base64')
    await writeFile('brand/web/' + name + '.webp', bytes)
    console.log(name, bytes.length)
  }
} finally {
  await browser.close()
}
