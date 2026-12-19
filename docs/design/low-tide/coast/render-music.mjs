// Node 24, Playwright and ffmpeg. Run from any working directory.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '../../../..'),
  out = resolve(root, 'offline/coast')
await mkdir(out, { recursive: true })
const game = join(root, 'src/arcade/low-tide')
const files = [
  join(import.meta.dirname, 'themes.ts'),
  ...['instruments', 'coda', 'music'].map((s) => join(game, s + '.ts')),
]
const source = (
  await Promise.all(
    files.map(async (file) =>
      ts
        .transpile(await readFile(file, 'utf8'), {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        })
        .replace(/^import .*$/gm, '')
        .replace(/^export /gm, '')
    )
  )
).join('\n')
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {}
)
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: source + '\nwindow.scores={arrange,seconds,Score}' })
  for (const [song, id] of ['A', 'B', 'C', 'play', 'old'].entries()) {
    const result = await page.evaluate(async (song) => {
      const { arrange, seconds, Score } = window.scores,
        rate = 44100
      const count = Math.round((song < 3 ? seconds[song] : song === 3 ? 10 : 18) * rate)
      const ctx = new OfflineAudioContext(2, count + rate * 7, rate)
      if (song < 3) arrange(ctx, ctx.destination, song)
      else {
        // Run the game's own rolling scheduler against a virtual audio clock.
        const score = new Score(ctx, song === 3 ? 'play' : 'title')
        window.clearInterval(score.timer)
        score.volume(1)
        for (let t = 0.14; t < count / rate + 6.89; t += 0.15) {
          ctx.suspend(t).then(() => {
            score.schedule()
            ctx.resume()
          })
        }
      }
      const rendered = await ctx.startRendering()
      const pcm = new Int16Array(count * 2)
      let peak = 0
      for (let j = 0; j < 2; j++) {
        const channel = rendered.getChannelData(j)
        for (let i = 0; i < count; i++) {
          const value = channel[i] + (song < 3 ? channel[i + count] || 0 : 0)
          if (!Number.isFinite(value)) throw Error('Invalid sample')
          peak = Math.max(peak, Math.abs(value))
          pcm[i * 2 + j] = Math.round(32767 * value)
        }
      }
      if (peak < 0.01 || peak >= 0.999) throw Error('Bad peak ' + peak)
      const bytes = new Uint8Array(pcm.buffer)
      let data = ''
      for (let i = 0; i < bytes.length; i += 32768) data += String.fromCharCode(...bytes.subarray(i, i + 32768))
      return { peak, duration: count / rate, data: btoa(data) }
    }, song)
    const wav = join(out, id + '.wav')
    // Use a constant gain for each piece, preserving the dynamics of its phrasing.
    const pcm = Buffer.from(result.data, 'base64')
    const raw = ['-hide_banner', '-f', 's16le', '-ar', '44100', '-ac', '2', '-i', 'pipe:0']
    const meter = spawnSync('ffmpeg', [...raw, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { input: pcm })
    const loudness = Number(
      meter.stderr
        .toString()
        .split('Summary:')
        .at(-1)
        .match(/I:\s*(-?[.\d]+) LUFS/)[1]
    )
    const db = Math.min(-22.2 - loudness, -1.8 - 20 * Math.log10(result.peak))
    const options = ['-hide_banner', '-loglevel', 'error', '-y']
    execFileSync('ffmpeg', [...options, ...raw, '-af', 'volume=' + db + 'dB', wav], { input: pcm })
    console.log(id, result.duration, 's', loudness, 'LUFS →', loudness + db, 'LUFS')
    if (song < 3) {
      execFileSync('ffmpeg', [
        ...options,
        '-i',
        wav,
        '-af',
        'afade=in:d=0.04,afade=out:st=' + (result.duration - 0.8) + ':d=0.8',
        '-b:a',
        '192k',
        join(import.meta.dirname, id + '.mp3'),
      ])
    }
  }
} finally {
  await browser.close()
}
// 4 x (12 seconds in the menu, 5 seconds in the actual first stage).
const pieces = ['old', 'A', 'B', 'C'].map((id, i) => {
  const piece = join(out, 'cut' + i + '.wav')
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    join(out, id + '.wav'),
    '-i',
    join(out, 'play.wav'),
    '-filter_complex',
    '[0]atrim=end=12.15,afade=in:d=0.06[m];[1]atrim=end=5.15,afade=out:st=4.6:d=0.55[p];[m][p]acrossfade=d=0.3:c1=tri:c2=tri',
    piece,
  ])
  return piece
})
await writeFile(join(out, 'list.txt'), pieces.map((f) => "file '" + f + "'").join('\n'))
execFileSync('ffmpeg', [
  '-y',
  '-loglevel',
  'error',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  join(out, 'list.txt'),
  '-b:a',
  '192k',
  join(out, 'compare.mp3'),
])
