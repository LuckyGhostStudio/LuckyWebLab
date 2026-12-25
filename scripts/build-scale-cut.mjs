// Both standalone chapters are self-contained, including their own textures.
import { build } from 'vite'
import { rename } from 'node:fs/promises'

for (const space of [false,true]) {
  const outDir = 'offline/scale-cut' + (space ? '/universe' : '')
  const input = space ? 'scale-cut-space.html' : 'scale-cut.html'
  await build({
    publicDir: false,
    build: {
      outDir,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      rolldownOptions: { input },
    },
  })
  await rename(outDir + '/' + input, outDir + '/index.html')
}
