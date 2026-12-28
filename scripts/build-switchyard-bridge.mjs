// Dedicated stage preview. Reuse the cabinet, input loop and HUD without shipping A2.
import { build } from 'vite'
import { cp, rename, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { inlineEntry } from './entry.ts'
const single = process.argv.includes('--offline')
const outDir = 'offline/rust-sea-bridge'
const result = await build({
  define: { 'import.meta.env.VITE_STANDALONE_STAGE': JSON.stringify(single) },
  configFile: false,
  publicDir: false,
  base: './',
  resolve: {
    alias: [{ find: /^\.\/scene\.ts$/, replacement: resolve('src/arcade/switchyard/bridge/scene.ts') }],
  },
  plugins: [
    single && inlineEntry(),
    {
      name: 'bridge-cabinet',
      transformIndexHtml(html) {
        return html
          .replace('落日货场 · 单人试玩', '锈海快线 · 01 拆船滩')
          .replace('落日货场，向右前进，击破出口的红色闸锁', '拆船滩，向右过桥或潜水，击破绞盘室闸锁')
          .replace('SWITCHYARD', 'RUST SEA EXPRESS')
          .replace('落日货场', '锈海快线')
          .replace('开始试玩', '断桥试玩')
          .replace(
            /<svg id="lives"[^>]*>\s*(<defs>.*?<\/defs>)[\s\S]*?<\/svg>/,
            `<span id="stock" role="img">
              <svg id="lives" viewBox="0 0 12 11" fill="currentColor" aria-hidden="true">$1<use href="#heart" /></svg>
              <span aria-hidden="true">×</span><b id="lifeCount"></b>
            </span>`,
          )
          .replace(
            '<p id="summary" hidden></p>',
            `
            <div id="summary" hidden>
              <span>用时<b id="elapsed"></b></span>
              <span>击破<b id="destroyed"></b></span>
              <span>剩余生命<b id="remaining"></b></span>
            </div>`,
          )
          .replace(
            '<div class="actions">',
            '<div id="station"></div><button hidden id="next">进入第二关　▶</button><div class="actions">',
          )
          .replaceAll('关闭音效', '关闭声音')
          .replace(
            '<section id="touch"',
            `<div id="layoutBar" hidden>
              <strong>拖动按键</strong>
              <button id="defaultLayout">恢复默认</button>
              <button id="cancelLayout">取消</button>
              <button id="saveLayout">保存</button>
            </div>
            <section id="touch" data-slide-jump`,
          )
          .replace('<button id="retry"', '<button id="editLayout">调整按键</button><button id="retry"')
          .replace(
            '<button id="retry"',
            '<button id="stage">完整第一关</button><button id="variant">货台试战</button><button id="third" hidden>试玩第三关</button><button id="fourth" hidden>试玩第四关</button><button id="fifth" hidden>试玩第五关</button><button id="sixth" hidden>试玩第六关</button><button id="seventh" hidden>试玩第七关</button><button id="eighth" hidden>试玩第八关</button><button id="retry"',
          )
          .replace('重新开始</button>', '重新开始</button><button id="home">返回标题</button>')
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
    write: !single,
    assetsInlineLimit: single ? Number.MAX_SAFE_INTEGER : 4096,
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rolldownOptions: { input: 'switchyard.html' },
  },
})
if (single) {
  const files = result.output ?? result[0].output
  if (files.length !== 1 || files[0].fileName !== 'switchyard.html')
    throw new Error('Expected one self-contained HTML file')
  await mkdir('offline', { recursive: true })
  await writeFile('offline/RustSea-01.html', files[0].source)
  console.log('offline/RustSea-01.html')
} else {
  await rename(outDir + '/switchyard.html', outDir + '/index.html')
  // Standalone review page. Gameplay never requests these comparison frames.
  await cp('docs/design/switchyard/bridge/looks', outDir + '/looks', { recursive: true })
}
