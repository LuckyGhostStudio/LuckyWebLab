// Node 24. Render the retained paths and P6 master offline, never at page load.
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const master = 'brand/masters/'
const svg = await readFile(master + 'wind.svg', 'utf8')
const paper = await readFile(master + 'paper-p6.png')
const scene = svg.replace('href="paper-p6.png"', 'href="data:image/png;base64,' + paper.toString('base64') + '"')
if (scene === svg) throw Error('Missing P6 in wind.svg')
const sections = await readFile(master + 'sections.svg', 'utf8')
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true })
  async function exportArt(source, name, width, height, quality, sky = false) {
    const data = await page.evaluate(async ({ source, width, height, quality, sky }) => {
      const img = new Image()
      const svg = source.replace('<svg ', `<svg width="${width * 2}" height="${height * 2}" `)
      img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
      await img.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (sky) {
        // Same 168° wash as .welcome, fitted to the standalone image.
        const dx = Math.sin(Math.PI / 15), dy = Math.cos(Math.PI / 15)
        const half = (width * dx + height * dy) / 2
        const wash = ctx.createLinearGradient(width / 2 - half * dx, height / 2 - half * dy,
          width / 2 + half * dx, height / 2 + half * dy)
        wash.addColorStop(0, '#b7e4f7')
        wash.addColorStop(.78, '#cdeffb')
        wash.addColorStop(1, '#e0f4fa')
        ctx.fillStyle = wash
        ctx.fillRect(0, 0, width, height)
      }
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, width, height)
      URL.revokeObjectURL(img.src)
      if (ctx.getImageData(width / 2, height / 2, 1, 1).data[3] === 0 && !sky && width !== height) {
        throw Error('P6 did not render')
      }
      return canvas.toDataURL(quality ? 'image/webp' : 'image/png', quality).split(',')[1]
    }, { source, width, height, quality, sky })
    const bytes = Buffer.from(data, 'base64')
    await writeFile('brand/' + name, bytes)
    console.log(name, width, height, bytes.length)
  }
  await exportArt(scene, 'web/wind.webp', 1800, 920, .93)
  await exportArt(scene.replace('<svg ', '<svg class="phone" '), 'web/breeze.webp', 900, 460, .93)
  await exportArt(sections, 'web/sections.webp', 560, 560, .93)
  // The picker and social image need a real sky behind the character instead of transparent pixels.
  await exportArt(scene, 'web/sky-wind.webp', 1800, 920, .92, true)
  await exportArt(scene, 'masters/sky-wind.png', 1800, 920, undefined, true)
} finally {
  await browser.close()
}
