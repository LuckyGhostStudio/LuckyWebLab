// Build a standalone trial next to the studio. Keep both normal build trees untouched.
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { copyFile } from 'node:fs/promises'

await build({
  root: 'docs/design/studio-fullscreen',
  configFile: false,
  plugins: [react()],
  define: { 'import.meta.env.STUDIO_RELEASE': 'false' },
  base: './',
  publicDir: false,
  build: { outDir: resolve('offline/screen'), emptyOutDir: true, assetsInlineLimit: 0 },
})
await copyFile('dist-studio/third-party.txt', 'offline/screen/third-party.txt')
