// Build only the standalone prototype. No studio or public gallery assets.
import { build } from 'vite'
import { rename } from 'node:fs/promises'

const outDir = 'offline/scale-cut'
await build({
  publicDir: false,
  build: {
    outDir,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rolldownOptions: { input: 'scale-cut.html' },
  },
})
await rename(outDir + '/scale-cut.html', outDir + '/index.html')
