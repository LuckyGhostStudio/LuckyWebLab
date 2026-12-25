// Offline design sheet only. The trial doesn't import this directory.
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { build } from 'vite'
import './check.mjs'

const enemies = process.argv.includes('--enemies')
const here = enemies ? join(import.meta.dirname, '../bridge') : import.meta.dirname
const result = await build({
  configFile: false,
  build: {
    lib: { entry: join(here, enemies ? 'enemies.js' : 'draw.js'), formats: ['iife'], name: 'Bridge' },
    write: false,
  },
})
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
try {
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', console.error)
  await page.addScriptTag({ content: (result.output ?? result[0].output)[0].code })
  const image = await page
    .locator('canvas')
    .evaluate((c) => c.toDataURL().split(',')[1], undefined, { timeout: 5000 })
  await writeFile(join(here, enemies ? 'enemies.png' : 'bridge.png'), Buffer.from(image, 'base64'))
} finally {
  await browser.close()
}
