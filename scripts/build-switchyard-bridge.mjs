// Stage shortcuts are available only in a separate local review build.
import { build } from 'vite'
import { cp, rename, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { inlineEntry } from './entry.ts'
const single = process.argv.includes('--offline')
const review = process.argv.includes('--review')
const outDir = review ? 'offline/rust-sea-review' : 'offline/rust-sea-bridge'
const exportPath = review ? 'offline/RustSea-Review.html' : 'offline/RustSea-01.html'
const result = await build({
  define: {
    'import.meta.env.VITE_STANDALONE_STAGE': JSON.stringify(single),
    'import.meta.env.VITE_RUST_AUDIO': JSON.stringify(!review),
    'import.meta.env.VITE_RUST_REVIEW': JSON.stringify(review),
  },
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
          .replace('开始试玩', review ? '断桥试玩' : '开始游戏')
          .replace(
            '<p id="summary" hidden></p>',
            `
            <div id="summary" hidden>
              <span>用时<b id="elapsed"></b></span>
              <span>击破<b id="destroyed"></b></span>
              <span id="remainingStat">剩余生命<b id="remaining"></b></span>
              ${review ? '' : '<span id="creditStat">剩余续关<b id="creditCount"></b></span>'}
            </div>`,
          )
          .replace(
            '<div class="actions">',
            `<div id="station"></div>${review ? '<button hidden id="next"></button>' : ''}
            ${review ? '' : '<div id="continueInfo" hidden><span id="continueLabel"></span><span id="continueLives" role="img"></span></div>'}
            <div id="options">
              <div id="difficulty" role="group" aria-label="游戏难度">
                <button id="easy" aria-pressed="false">轻松<span>模式</span></button>
                <button id="classic" aria-pressed="true">经典<span>模式</span></button>
              </div>
              <div id="fireMode" role="group" aria-label="射击模式">
                <button id="autoFire" aria-pressed="true">自动射击</button>
                <button id="manualFire" aria-pressed="false">手动射击</button>
              </div>
            </div>
            <div class="actions">${review ? '' : '<button hidden id="next"></button>'}`,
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
            review ? '<button id="stage">完整第一关</button><button id="variant">货台试战</button><button id="third" hidden>试玩第三关</button><button id="fourth" hidden>试玩第四关</button><button id="fifth" hidden>试玩第五关</button><button id="sixth" hidden>试玩第六关</button><button id="seventh" hidden>试玩第七关</button><button id="eighth" hidden>试玩第八关</button><button id="retry"' : '<button id="retry"',
          )
          .replace('<button id="retry" hidden>重新开始</button>', (review ? '$&' : '') + '<button id="home">返回标题</button>')
          .replace('</main>', review ? '</main>' : `
            <dialog id="leaveGame" aria-labelledby="leaveTitle" aria-describedby="leaveNote">
              <h2 id="leaveTitle">返回标题？</h2>
              <p id="leaveNote"></p>
              <form method="dialog">
                <button id="cancelHome" autofocus>取消</button>
                <button id="confirmHome">确认返回</button>
              </form>
            </dialog>
          </main>`)
          .replace(
            '<button id="fire" class="round">射击</button>',
            `<button id="fire" class="round" aria-label="射击">
          <svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
            <path fill="none" stroke="currentColor" stroke-width="4.5"
              d="M12 26a21 21 0 0 1 14-14m12 0a21 21 0 0 1 14 14m0 12a21 21 0 0 1-14 14m-12 0a21 21 0 0 1-14-14"/>
            <path d="M30 3h4v17h-4zM30 44h4v17h-4zM3 30h17v4H3zM44 30h17v4H44z"/>
            <circle cx="32" cy="32" r="4.5"/>
          </svg>
        </button>`,
          )
          .replace(
            '<button id="jump" class="round">跳</button>',
            `<button id="jump" class="round" aria-label="跳跃">
          <svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
            <circle cx="35" cy="12" r="6.5"/>
            <path d="M28 19l10 2 7-5 4-12 5 1-3 15-11 9-4 6 12-3 4 3 3 17-6 1-4-12-14 5-8-6 3-14-9 1-7 9-5-3 8-13z"/>
            <path d="M24 35l9 6-13 13-16-6 2-5 12 2zM9 58h25l-3 3H6z"/>
          </svg>
        </button>`,
          )
          .replace('<span><kbd>下</kbd> 趴下</span>', '<span><kbd>下</kbd> 趴下 / 潜水</span>')
          .replace('<span><kbd>下 + K</kbd> 下层</span>', review ? '<span><kbd>R</kbd> 重试</span>' : '<span><kbd>Esc</kbd> 暂停</span>')
          .replaceAll('向下趴下', '向下趴下或潜水')
          .replace('，向下加跳可到下层', '，斜下可潜行')
          .replace(
            '<main id="cabinet"',
            `<div id="loading" role="status">正在进入拆船滩…</div><main id="cabinet" ${review ? 'data-review' : 'data-campaign'}`,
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
  await writeFile(exportPath, files[0].source)
  console.log(exportPath)
} else {
  await rename(outDir + '/switchyard.html', outDir + '/index.html')
  // Standalone review page. Gameplay never requests these comparison frames.
  if (review) await cp('docs/design/switchyard/bridge/looks', outDir + '/looks', { recursive: true })
}
