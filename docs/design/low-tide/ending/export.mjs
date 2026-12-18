// Run after npm run offline:tide. The reviewed ending lives entirely outside the game.
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'vite'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const input = 'docs/design/low-tide/ending/index.html'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  // Ship a WebP copy of each full plate, retaining its native size and original PNG.
  const page = await browser.newPage({ offline: true })
  const plates = new Map()
  for (const name of ['A', 'B', 'C']) {
    const path = resolve(here, name + '.png')
    const url = await page.evaluate(async data => {
      const image = new Image()
      image.src = data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      canvas.getContext('2d').drawImage(image, 0, 0)
      return canvas.toDataURL('image/webp', .95)
    }, 'data:image/png;base64,' + (await readFile(path)).toString('base64'))
    plates.set(path, 'export default ' + JSON.stringify(url))
  }
  const bundle = await build({
    root,
    plugins: [{ name: 'ending-plates', enforce: 'pre', load: id => plates.get(id) }],
    build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input } },
  })
  const files = bundle.output ?? bundle[0].output
  const html = files.find(f => f.fileName === input).source
  const ofl = await readFile(resolve(root, 'src/arcade/low-tide/art/OFL.txt'), 'utf8')
  const licenses = await readFile(resolve(root, 'public/third-party.txt'), 'utf8')
  await writeFile(resolve(root, 'offline/LowTide-Endings.html'), html + '\n<!--\n' + ofl + '\n' + licenses + '\n-->\n')
} finally {
  await browser.close()
}
