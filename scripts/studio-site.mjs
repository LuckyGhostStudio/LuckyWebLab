import { readFile, rename, writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { build } from 'vite'

// Keep the private Studio separate from the public gallery and its service worker.
// Let browsers fetch and cache images, fonts and downloads independently.
const outDir = 'dist-studio'
await build({
  configFile: false,
  plugins: [react()],
  base: './',
  publicDir: false,
  build: {
    outDir,
    assetsInlineLimit: 0,
    rolldownOptions: { input: 'studio.html' },
  },
})
await rename(outDir + '/studio.html', outDir + '/index.html')
const licenses = await readFile('public/third-party.txt', 'utf8')
const font = await readFile('src/studio/art/OFL.txt', 'utf8')
const hand = await readFile('src/arcade/low-tide/art/OFL.txt', 'utf8')
await writeFile(outDir + '/third-party.txt', [licenses, font, hand].join('\n'))
