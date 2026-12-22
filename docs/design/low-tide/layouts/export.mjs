import { writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { build } from 'vite'
import { chromium } from '@playwright/test'
import './check.mjs'

const here = import.meta.dirname
const result = await build({
  configFile: false,
  plugins: [{
    name: 'study-sprites',
    enforce: 'pre',
    transform(_, id) {
      if (id.endsWith('/low-tide/assets.ts')) return 'export const texture = key => globalThis.sprites[key]'
    },
  }],
  build: {
    lib: { entry: join(here, 'draw.ts'), formats: ['iife'], name: 'Layouts' },
    write: false,
  },
})
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', console.error)
  await page.addScriptTag({ content: (result.output ?? result[0].output)[0].code })
  await page.waitForFunction(() => window.capture, undefined, { timeout: 5000 })
  const frame = async (index, time) => Buffer.from(await page.evaluate(
    ([i, t]) => window.capture(i, t), [index, time]), 'base64')
  for (const i of [0,2]) await writeFile(join(here, (i+5) + '.jpg'), await frame(i, -1))
  if (process.argv.includes('--movie')) {
    const video = spawn('ffmpeg', [
      '-y', '-loglevel', 'error', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', '24', '-i', 'pipe:0',
      '-c:v', 'libx264', '-crf', '17', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      join(here, 'openings.mp4'),
    ], { stdio: ['pipe', 'ignore', 'inherit'] })
    const end = once(video, 'close')
    for (const i of [0,2]) {
      for (let f = 0; f < (i === 0 ? 11 : 9) * 24; f++) {
        const data = await frame(i, f / 24)
        if (!video.stdin.write(data)) await once(video.stdin, 'drain')
      }
    }
    video.stdin.end()
    if ((await end)[0] !== 0) throw new Error('Video encoding failed')
  }
} finally {
  await browser.close()
}
