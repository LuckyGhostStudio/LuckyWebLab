// Dedicated stage preview. Reuse the cabinet, input loop and HUD without shipping A2.
import { build } from 'vite'
import { cp, rename } from 'node:fs/promises'
import { resolve } from 'node:path'
const outDir = 'offline/rust-sea-bridge'
await build({
  configFile: false,
  publicDir: false,
  base: './',
  resolve: {
    alias: [{ find: /^\.\/scene\.ts$/, replacement: resolve('src/arcade/switchyard/bridge/scene.ts') }],
  },
  plugins: [
    {
      name: 'bridge-cabinet',
      transformIndexHtml(html) {
        return html
          .replace('落日货场 · 单人试玩', '锈海快线 · 01 拆船滩')
          .replace('落日货场，向右前进，击破出口的红色闸锁', '拆船滩，向右过桥或潜水，击破绞盘室闸锁')
          .replace('SWITCHYARD', 'STAGE 01　/　拆船滩')
          .replace('落日货场', '锈海快线')
          .replace('开始试玩', '断桥试玩')
          .replace(
            '<button id="retry"',
            '<button id="variant">货台试战</button><button id="stage">完整第一关</button><button id="retry"',
          )
          .replace('<span><kbd>下</kbd> 趴下</span>', '<span><kbd>下</kbd> 趴下 / 潜水</span>')
          .replace('<span><kbd>下 + K</kbd> 下层</span>', '<span><kbd>R</kbd> 重试</span>')
          .replaceAll('向下趴下', '向下趴下或潜水')
          .replace('，向下加跳可到下层', '，斜下可潜行')
          .replace(
            '<main id="cabinet"',
            '<div id="loading" role="status">正在进入拆船滩…</div><main id="cabinet"',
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
// Standalone review page. Gameplay never requests these comparison frames.
await cp('docs/design/switchyard/bridge/looks', outDir + '/looks', { recursive: true })
