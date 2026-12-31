import { readFile, rename, writeFile } from 'node:fs/promises'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import { inlineEntry, inlineOutput } from './entry.ts'
import release from '../src/wallpapers/windows.json' with { type: 'json' }
import { prepareMigration } from './studio-migration.mjs'

// Keep the private Studio separate from the public gallery and its service worker.
// Let browsers fetch and cache images, fonts and downloads independently.
const rehearsal = process.argv.includes('--rehearsal')
const outDir = rehearsal ? 'dist-rehearsal' : 'dist-studio'
await build({
  configFile: false,
  plugins: [react(), rehearsal && inlineEntry()],
  define: {
    'import.meta.env.STUDIO_RELEASE': JSON.stringify(rehearsal),
    'import.meta.env.STUDIO_PRIVATE': JSON.stringify(!rehearsal),
  },
  base: './',
  publicDir: false,
  build: {
    outDir,
    assetsInlineLimit: 0,
    modulePreload: !rehearsal,
    rolldownOptions: {
      input: 'studio.html',
      output: rehearsal ? inlineOutput(release.version) : {},
    },
  },
})
await rename(outDir + '/studio.html', outDir + '/index.html')
const licenses = await readFile('public/third-party.txt', 'utf8')
const font = await readFile('src/studio/art/OFL.txt', 'utf8')
const hand = await readFile('src/arcade/low-tide/art/OFL.txt', 'utf8')
await writeFile(outDir + '/third-party.txt', [licenses, font, hand].join('\n'))
if (rehearsal) await prepareMigration(outDir, release)
