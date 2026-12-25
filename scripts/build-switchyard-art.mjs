// Keep the selection page and its artwork entirely separate from the playable and public builds.
import { build } from 'vite'
import { resolve } from 'node:path'
await build({
  root: resolve('docs/design/switchyard/worlds'),
  configFile: false,
  publicDir: false,
  base: './',
  build: { outDir: resolve('offline/switchyard-art'), emptyOutDir: true, modulePreload: false },
})
