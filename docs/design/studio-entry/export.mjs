import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

const dir = 'docs/design/studio-entry/'
const measure = process.argv.includes('--measure')
function patch(code, before, after) {
  if (code.split(before).length !== 2) throw new Error('Check the review hook for ' + before)
  return code.replace(before, () => after)
}
// Apply only to this export. Do not add selection UI or review assets to any site build.
const proposal = {
  name: 'entry-review', enforce: 'pre',
  // Reproduce the original review after the real site has adopted B.
  load(id) {
    const path = relative(process.cwd(), id).replaceAll('\\', '/')
    if (/^src\/studio\/((Studio|Arcade|Palette|Shared|index)\.tsx|catalog\.ts|studio\.css)$/.test(path)) {
      return execFileSync('git', ['show', 'eb069e546346a72f3087bdc5f0f62561987dcc2e:' + path], { encoding: 'utf8' })
    }
  },
  transform(code, id) {
    // The single-file comparison does not need three wallpaper installers.
    if (!measure && id.endsWith('/wallpapers/Downloads.tsx')) {
      return 'export function Downloads() { return <p>选稿页可以直接玩水。安装包请到正式壁纸馆下载。</p> }'
    }
    if (id.endsWith('/studio/index.tsx')) return code + "\nimport '/" + dir + "entry.css'"
    if (id.endsWith('/studio/Studio.tsx')) {
      return "import { Proposal } from '/" + dir + "Proposal'\n" +
        patch(code, 'content = <Home/>', 'content = <Proposal Original={Home}/>')
    }
    if (id.endsWith('/studio/Arcade.tsx')) {
      code = patch(code, '<img src={shortlist[0].image} alt="进入退潮以后，栈桥上的女孩正在捞金块"/>', '<HallCover/>')
      code = patch(code, "<img src={art.image} alt={'淘金时代 · ' + art.name}/>", '<Plate art={art}/>')
      return "import { HallCover, Plate } from '/" + dir + "Proposal'\n" + code
    }
  },
}

await mkdir('offline', { recursive: true })
const notices = await Promise.all(['public/third-party.txt', 'src/studio/art/OFL.txt', 'src/arcade/low-tide/art/OFL.txt']
  .map(path => readFile(path, 'utf8')))
if (measure) {
  const outDir = 'offline/entry-speed'
  await build({
    configFile: false, base: './', publicDir: false, plugins: [proposal, react()],
    define: { 'import.meta.env.STUDIO_RELEASE': 'false' },
    build: { outDir, assetsInlineLimit: 0, rolldownOptions: { input: 'studio.html' } },
  })
  await rename(outDir + '/studio.html', outDir + '/index.html')
  await writeFile(outDir + '/third-party.txt', notices.join('\n'))
} else {
  const result = await build({
    plugins: [proposal],
    build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input: 'studio.html' } },
  })
  const files = result.output ?? result[0].output
  const html = files.find(file => file.fileName === 'studio.html').source
  const shell = await readFile(dir + 'review.html', 'utf8')
  const source = JSON.stringify(html).replaceAll('<', '\\u003c')
  await writeFile('offline/LuckyWebLab-Entry.html', patch(shell, '__SOURCE__', source)
    .replace('</body>', () => '<!--\n' + notices.join('\n') + '\n-->\n</body>'))
}
