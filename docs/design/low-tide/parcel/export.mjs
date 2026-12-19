import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { build } from 'vite'
import { chromium } from '@playwright/test'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ts from 'typescript'

const here = import.meta.dirname,
  root = resolve(here, '../../../..'),
  out = join(root, 'offline/parcel')
const name = 'docs/design/low-tide/parcel/index.html'
await mkdir(out, { recursive: true })
// Render the keeper from the game's actual facial expressions without changing the shop.
const shop = await readFile(join(root, 'src/arcade/low-tide/Shop.tsx'), 'utf8')
const code = ts.transpile(
  shop.slice(shop.indexOf('function Keeper'), shop.indexOf('export function Shop(')),
  {
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.React,
  },
  'keeper.tsx'
)
const Keeper = new Function('React', code + ';return Keeper')(React)
const keepers = {}
for (const mood of ['happy', 'hopeful']) {
  const svg = renderToStaticMarkup(React.createElement(Keeper, { mood })).replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" width="1448" height="1086" '
  )
  keepers[mood] = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
}
const result = await build({
  root,
  plugins: [
    {
      name: 'parcel-study',
      enforce: 'pre',
      transform(src, id) {
        if (id.endsWith('/low-tide/assets.ts')) return 'export const texture = key => globalThis.sprites[key]'
        if (!id.endsWith('/low-tide/art.ts')) return
        assert.ok(src.includes('  gull(c, r, gullOffset)'))
        return (
          src.replace('  gull(c, r, gullOffset)', '  if(!r.flying) gull(c,r,gullOffset)') +
          '\nglobalThis.drawItem=item'
        )
      },
    },
  ],
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input: name } },
})
const output = result.output ?? result[0].output
const html = output
  .find((f) => f.fileName === name)
  .source.replace('<main>', '<script>window.keepers=' + JSON.stringify(keepers) + '</script><main>')
const license = await readFile(join(here, '../coast/OFL.txt'), 'utf8')
await writeFile(join(out, 'counter.html'), html + '\n<!--\n' + license + '\n-->')
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}
)
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  await page.goto('about:blank#capture')
  await page.setContent(html)
  await page.waitForFunction(() => window.poster !== undefined, undefined, { timeout: 5500 })
  async function still(t) {
    const data = await page.evaluate(
      (t) => (t === -1 ? window.poster() : window.frame(t)).toDataURL('image/jpeg', 0.95).split(',')[1],
      t
    )
    return Buffer.from(data, 'base64')
  }
  await writeFile(join(here, 'counter.jpg'), await still(-1))
  for (const t of [0, 1.7, 2.46, 3.5, 7.16, 16.44, 26.79, 27.58, 28.1])
    await writeFile(join(out, t + '.jpg'), await still(t))
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 1050 })
    for (let j = 0; j < 3; j++) {
      await page.locator('button').nth(j).click()
      await page.locator('input').fill('680')
      assert.equal(await page.locator('button').nth(j).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.evaluate(() => document.body.scrollWidth <= innerWidth), true)
    }
  }
  if (process.argv.includes('--movie')) {
    const data = await page.evaluate(() => window.renderSound())
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        's16le',
        '-ar',
        '44100',
        '-ac',
        '2',
        '-i',
        'pipe:0',
        '-af',
        'loudnorm=I=-19:LRA=9:TP=-1.8',
        '-ar',
        '44100',
        join(out, 'sound.wav'),
      ],
      { input: Buffer.from(data, 'base64') }
    )
    const fps = 24
    const enc = spawn(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(fps),
        '-i',
        'pipe:0',
        '-i',
        join(out, 'sound.wav'),
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-preset',
        'veryfast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-movflags',
        '+faststart',
        join(here, 'counter.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] }
    )
    const done = once(enc, 'close')
    for (let i = 0; i < 30 * fps; i++) if (!enc.stdin.write(await still(i / fps))) await once(enc.stdin, 'drain')
    enc.stdin.end()
    assert.equal((await done)[0], 0)
  }
  assert.deepEqual(errors, [])
  console.log('Three reveals and three casts rendered. Widths, seeking and switching passed.')
} finally {
  await browser.close()
}
