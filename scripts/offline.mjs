import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

// The shared gallery build inlines JS and CSS. Include fonts and downloads too.
const studio = process.argv.includes('--studio')
const tide = process.argv.includes('--tide')
const input = tide ? 'tide.html' : studio ? 'studio.html' : 'index.html'
const result = await build({
  build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input } },
})
const files = result.output ?? result[0].output
const html = files.find(file => file.fileName === input).source
const licenses = await readFile('public/third-party.txt', 'utf8')
const font = studio ? await readFile('src/studio/art/OFL.txt', 'utf8') : ''
const page = html.replace(/<\/body>\s*<\/html>\s*$/, end => '<!--\n' + licenses + font + '\n-->\n' + end)
await mkdir('offline', { recursive: true })
await writeFile(tide ? 'offline/LowTide.html' : studio ? 'offline/LuckyWebLab-Studio.html' : 'offline/LuckyWebLab.html', page)
