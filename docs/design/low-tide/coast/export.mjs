// Isolated review build. No game or studio module imports this directory.
import { existsSync } from 'node:fs'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { build } from 'vite'
import { original } from './baseline.mjs'
import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const here = import.meta.dirname
const root = resolve(here, '../../../..'),
  out = join(root, 'offline/coast')
const src = 'docs/design/low-tide/coast/index.html'
await mkdir(out, { recursive: true })
const bundle = await build({
  root,
  plugins: [
    {
      name: 'coastal-study',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('/low-tide/assets.ts')) return 'export const texture = key => globalThis.sprites[key]'
        if (id.endsWith('/low-tide/game.ts')) return original('game')
        if (!id.endsWith('/low-tide/art.ts')) return
        code = original('art')
        assert.ok(code.includes('  sea(c, r)'))
        return (
          "import {shore} from '/docs/design/low-tide/coast/shores.ts'\n" +
          code.replace('  sea(c, r)', '  if(r.old) sea(c, r); else shore(c, r)')
        )
      },
    },
  ],
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input: src } },
})
const files = bundle.output ?? bundle[0].output
const html = files.find((f) => f.fileName === src).source
const license = await readFile(join(root, 'src/arcade/low-tide/art/OFL.txt'), 'utf8')
await writeFile(join(out, 'study.html'), html + '\n<!--\n' + license + '\n-->')
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}
)
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.goto('about:blank#capture')
  await page.setContent(html)
  await page.waitForFunction(() => window.showStudy !== undefined, undefined, { timeout: 10000 })
  const snap = async (type, arg, name) => {
    const data = await page.evaluate(
      ({ type, arg }) => {
        const { poster, sheet, render, movie } = window.showStudy
        let cv
        if (type === 'poster') cv = poster(arg)
        else if (type === 'movie') cv = movie(...arg)
        else {
          render(sheet, ...arg)
          cv = sheet.canvas
        }
        return cv.toDataURL('image/jpeg', 0.95).split(',')[1]
      },
      { type, arg }
    )
    await writeFile(name, Buffer.from(data, 'base64'))
  }
  for (const [width, height] of [
    [375, 812],
    [1440, 1000],
  ]) {
    await page.setViewportSize({ width, height })
    for (let j = 0; j < 4; j++) {
      await page.locator('nav button').nth(j).click()
      const buttons = page.locator('#pick button')
      for (let i = 0; i < (await buttons.count()); i++) {
        await buttons.nth(i).click()
        if (!j) {
          await page.waitForFunction(() => document.querySelector('audio').currentTime > 0, undefined, {
            timeout: 4000,
          })
          const duration = await page.evaluate(() => document.querySelector('audio').duration)
          assert.ok(duration > [36, 35, 53, 67][i])
        }
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      }
    }
  }
  for (let j = 0; j < 8; j++) await snap('scene', [1, j, 0.3], join(out, j + 1 + '.jpg'))
  await snap('poster', 1, join(here, 'coast.jpg'))
  await snap('poster', 2, join(here, 'finds.jpg'))
  for (const n of [0, 8, 13, 24, 32, 44]) await snap('movie', [false, n], join(out, 'frame' + n + '.jpg'))
  if (process.argv.includes('--films')) {
    for (const music of [false, true]) {
      const fps = 18,
        length = music ? 68 : 54
      const audio = music
        ? ['-i', join(out, 'compare.mp3')]
        : [
            '-i',
            join(out, 'A.wav'),
            '-i',
            join(out, 'B.wav'),
            '-filter_complex',
            '[1:a]atrim=end=36.4,afade=in:d=0.12[a];[2:a]atrim=end=18.4,afade=out:st=17.4:d=1[b];[a][b]acrossfade=d=0.8[mix]',
            '-map',
            '0:v',
            '-map',
            '[mix]',
          ]
      const encoder = spawn(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'image2pipe',
          '-vcodec',
          'mjpeg',
          '-framerate',
          String(fps),
          '-i',
          'pipe:0',
          ...audio,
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
          '192k',
          '-movflags',
          '+faststart',
          join(here, music ? 'titles.mp4' : 'tour.mp4'),
        ],
        { stdio: ['pipe', 'ignore', 'inherit'] }
      )
      const done = once(encoder, 'close')
      for (let frame = 0; frame < length * fps; frame++) {
        const jpg = await page.evaluate(
          ([music, time]) => window.showStudy.movie(music, time).toDataURL('image/jpeg', 0.94).split(',')[1],
          [music, frame / fps]
        )
        if (!encoder.stdin.write(Buffer.from(jpg, 'base64'))) await once(encoder.stdin, 'drain')
      }
      encoder.stdin.end()
      assert.equal((await done)[0], 0)
      console.log('Rendered', music ? 'titles' : 'scenery', length, 'seconds')
    }
  }
  assert.deepEqual(errors, [])
  console.log('Both widths, tracks, eight scenes and two concept sheets passed')
} finally {
  await browser.close()
}
