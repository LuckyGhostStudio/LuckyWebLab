import { build } from 'vite'
import { copyFile, readFile, writeFile, mkdir } from 'node:fs/promises'

const licenses = await readFile('public/third-party.txt', 'utf8')
const font = await readFile('src/studio/art/OFL.txt', 'utf8')

const hand = await readFile('src/arcade/low-tide/art/OFL.txt', 'utf8')

async function page(input, output, work) {
  const result = await build({
    define: work ? { 'import.meta.env.VITE_WORK': JSON.stringify(work) } : {},
    build: { assetsInlineLimit: Number.MAX_SAFE_INTEGER, write: false, rolldownOptions: { input } },
  })
  const files = result.output ?? result[0].output
  const html = files.find(file => file.fileName === input).source
  const notices = licenses + (input === 'studio.html' || work === 'Palette' || work === 'Compare' ? font : '')
    + (input === 'studio.html' || input === 'tide.html' ? '\n' + hand : '')
  await writeFile(output, html.replace(/<\/body>\s*<\/html>\s*$/, end => '<!--\n' + notices + '\n-->\n' + end))
}

await mkdir('offline', { recursive: true })
if (process.argv.includes('--works')) {
  const dir = 'offline/works'
  await mkdir(dir, { recursive: true })
  await page('tide.html', dir + '/LowTide.html')
  for (const name of ['Compare', 'Palette', 'Orbit', 'Pond', 'Beats', 'Pixels', 'Light', 'Focus']) {
    await page('work.html', dir + '/' + name + '.html', name)
  }
  await copyFile('src/wallpapers/koi-garden/index.html', dir + '/KoiGarden.html')
  for (const name of ['KoiLeap', 'KoiPond']) {
    await copyFile('prototypes/' + name + '.html', dir + '/' + name + '.html')
  }
} else if (process.argv.includes('--tide')) {
  await page('tide.html', 'offline/LowTide.html')
} else if (process.argv.includes('--studio')) {
  await page('studio.html', 'offline/LuckyWebLab-Studio.html')
} else {
  await page('index.html', 'offline/LuckyWebLab.html')
}
