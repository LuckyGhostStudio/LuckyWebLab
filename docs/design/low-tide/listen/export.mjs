// Node 24. Reuse the actual play score and cues only when making this comparison.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import ts from 'typescript'
import { execFileSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../../..')
const game = resolve(root, 'src/arcade/low-tide')
const read = (path) => readFile(path, 'utf8')
const pieces = await Promise.all(
  ['music', 'sound'].map(async (name) => {
    const source = execFileSync('git', ['show', '60b9965:src/arcade/low-tide/' + name + '.ts'], {
      cwd: root, encoding: 'utf8',
    })
    return ts
      .transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
      .replace(/^import .*$/gm, '')
      .replace(/^export /gm, '')
  }),
)
const js = [...pieces, await read(resolve(here, 'sound.js')), await read(resolve(here, 'player.js'))].join(
  '\n',
)
const html = (await read(resolve(here, 'page.html.in')))
  .replace('GIRL_SPRITE', (await readFile(resolve(game, 'art/girl.webp'))).toString('base64'))
  .replace('STUDY_SCRIPT', () => js)
  .replace('STUDY_FONT', (await readFile(resolve(here, 'study.woff2'))).toString('base64'))
const license = await read(resolve(game, 'art/OFL.txt'))
await mkdir(resolve(root, 'offline'), { recursive: true })
await writeFile(resolve(root, 'offline/LowTide-Listening.html'), html + '\n<!--\n' + license + '\n-->\n')
