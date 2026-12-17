import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

// The shared gallery build inlines JS and CSS. Include fonts and downloads too.
const result = await build({ build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false } })
const files = result.output ?? result[0].output
const html = files.find(file => file.fileName === 'index.html').source
const licenses = await readFile('public/third-party.txt', 'utf8')
const page = html.replace(/<\/body>\s*<\/html>\s*$/, end => '<!--\n' + licenses + '\n-->\n' + end)
await mkdir('offline', { recursive: true })
await writeFile('offline/LuckyWebLab.html', page)
