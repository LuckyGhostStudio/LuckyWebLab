// Same Vite inline output as the other standalone works. Keep studio untouched.
import { build } from 'vite'
import { rename } from 'node:fs/promises'

const outDir = 'offline/switchyard'
await build({
  publicDir: false,
  build: {
    outDir,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    rolldownOptions: { input: 'switchyard.html' },
  },
})
await rename(outDir + '/switchyard.html', outDir + '/index.html')
