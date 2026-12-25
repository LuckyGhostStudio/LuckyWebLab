// Use V1's controller, DOM, physics and inputs verbatim. Only this build resolves
// the painter to the A1/A2 comparison. No extra artwork enters the V1 bundle.
import { build } from 'vite'
import { resolve } from 'node:path'
import { rename } from 'node:fs/promises'
const outDir = 'offline/rust-sea'
await build({
  configFile: false,
  publicDir: false,
  base: './',
  resolve: {
    alias: [{ find: /^\.\/paint\.ts$/, replacement: resolve('src/arcade/switchyard/trial/paint.ts') }],
  },
  plugins: [
    {
      name: 'rust-sea',
      transformIndexHtml(html) {
        return html
          .replaceAll('落日货场', '锈海快线')
          .replace('SWITCHYARD', 'RUST SEA EXPRESS')
          .replace(
            '<div id="tools">',
            '<div id="tools"><div id="looks" role="group" aria-label="切换画风"><button data-look="A1">A1 <span>像素</span></button><button data-look="A2">A2 <span>绘景</span></button></div>',
          )
          .replace('<div id="keys"', '<div id="counter" aria-label="每秒绘制帧数"></div><div id="keys"')
          .replace(
            '<span><kbd>下 + K</kbd> 下层</span>',
            '<span><kbd>下 + K</kbd> 下层</span><span><kbd>Q</kbd> 换画风</span>',
          )
          .replace(
            '<main id="cabinet"',
            '<div id="loading" role="status">正在装载港口…</div><main id="cabinet"',
          )
      },
    },
  ],
  build: {
    outDir,
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rolldownOptions: { input: 'switchyard.html' },
  },
})
await rename(outDir + '/switchyard.html', outDir + '/index.html')
