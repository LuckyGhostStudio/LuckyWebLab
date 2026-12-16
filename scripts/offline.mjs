import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

// Bundle the six lazy pages together only for the downloadable file.
const result = await build({
  build: {
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    write: false,
    modulePreload: false,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const files = result.output ?? result[0].output
const script = files.find((f) => f.type === 'chunk' && f.isEntry).code
const css = files.find((f) => f.fileName.endsWith('.css')).source
const html = files.find((f) => f.fileName === 'index.html').source
const licenses = await readFile('public/third-party.txt', 'utf8')
const page = html
  .replace(
    /<link rel="icon"[^>]*>/,
    '<link rel="icon" href="data:image/png;base64,' +
      (await readFile('src/art/ghost.png')).toString('base64') +
      '">',
  )
  .replace(/<script [^>]+src="[^"]+"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      script.replace(/<\/script/gi, '<\\/script') +
      '</script>\n<!--\n' +
      licenses +
      '\n-->\n</body>',
  )
await mkdir('offline', { recursive: true })
await writeFile('offline/LuckyWebLab.html', page)
