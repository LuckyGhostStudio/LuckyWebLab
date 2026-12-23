// Small transparent texture for the first-day resume slip, loaded only on demand.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath:'/usr/bin/chromium' } : {})
try {
  const png = await readFile('docs/design/low-tide/resume/gull.png')
  const page = await browser.newPage({ offline: true })
  const url = await page.evaluate(async src => {
    const image = new Image()
    image.src = src
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 560
    canvas.height = 280
    const c = canvas.getContext('2d')
    c.imageSmoothingQuality = 'high'
    c.drawImage(image, 0, 0, 560, 280)
    return canvas.toDataURL('image/webp', .89)
  }, 'data:image/png;base64,'+png.toString('base64'))
  await writeFile('src/arcade/low-tide/art/gull.webp', Buffer.from(url.split(',')[1], 'base64'))
} finally { await browser.close() }
