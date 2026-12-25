// A disposable same-origin migration. Only a loopback server and intercepted requests.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium, expect } from '@playwright/test'
import { publicSite } from './entry.ts'
import release from '../src/wallpapers/windows.json' with { type: 'json' }

const legacy = resolve(process.env.STUDIO_BASELINE || 'dist')
const studio = resolve(process.env.STUDIO_CANDIDATE || 'dist-rehearsal')
const types = {
  '.js': 'application/javascript', '.html': 'text/html; charset=utf-8', '.css': 'text/css',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png',
}
const pageSource = await readFile(studio + '/index.html', 'utf8')
const worker = await readFile(studio + '/sw.js', 'utf8')
const version = worker.match(/const version = "(\w+)"/)[1]
const previousVersion = (await readFile(legacy + '/sw.js', 'utf8')).match(/^const version = "(\w+)"/)?.[1]
const manifest = JSON.parse(worker.match(/^const files = (\{[\s\S]*?^\})$/m)[1])
const pond = '动态壁纸馆'
const downloadDir = 'downloads/koi-garden/' + release.version + '/'
const choice = 'lucky.koi.analytics.v1'
const pages = new URL(publicSite()).hostname.endsWith('.pages.dev')

async function checkOutput() {
  if (previousVersion) assert.notEqual(previousVersion, version, 'Choose a different released baseline for the upgrade test')
  assert.match(pageSource, /id="arriving"/)
  assert.doesNotMatch(pageSource, /noindex|<script[^>]* src=|<link rel="stylesheet"/)
  assert.doesNotMatch(worker, /\.exe|\.zip|umami/)
  assert.doesNotMatch(worker, /assets\/[A-G]-/)
  for (const asset of ['pier','catch','breeze','wind','sections','sky-wind','pond','heading']) {
    assert.ok(worker.includes('assets/' + asset + '-'), asset + ' missing from offline install')
  }
  const privateHtml = await readFile('dist-studio/index.html', 'utf8')
  assert.match(privateHtml, /noindex,nofollow/)
  assert.doesNotMatch(privateHtml, /name="umami-website-id"/)
  assert.ok(!existsSync('dist-studio/sw.js'))
  for (const [file, name] of [['', '创意网页实验室'], ['low-tide.html', '退潮以后'], ['koi.html', '水庭']]) {
    const html = await readFile(studio + '/' + (file || 'index.html'), 'utf8')
    const tag = key => html.match(new RegExp('(?:property|name)="' + key + '" content="([^"]+)"'))?.[1]
    assert.ok(tag('og:title').includes(name))
    assert.equal(tag('og:url'), publicSite() + file)
    if (file === 'low-tide.html') {
      const summary = tag('description')
      assert.match(summary, /两天十六关/)
      assert.equal(tag('og:description'), summary)
      assert.equal(tag('twitter:description'), summary)
    }
    if (!file) {
      assert.equal(tag('og:image:alt'), '纸团和纸飞机乘风飞过白云')
      const png = await readFile(studio + '/studio.png')
      assert.equal(Number(tag('og:image:width')), png.readUInt32BE(16))
      assert.equal(Number(tag('og:image:height')), png.readUInt32BE(20))
    }
    assert.equal(tag('twitter:image'), tag('og:image'))
    assert.ok(tag('og:image').startsWith(publicSite()))
    assert.ok((await readFile(studio + '/' + tag('og:image').slice(publicSite().length))).length > 10000)
  }
  for (const file of [release.file, 'KoiGarden.zip', release.file + '.sha256']) {
    const original = legacy + '/' + downloadDir + file
    const expected = existsSync(original) ? original : 'windows/releases/' + file
    assert.ok((await readFile(studio + '/' + downloadDir + file)).equals(await readFile(expected)), file)
  }
  // Check a staged overlay separately from the bare Vite output. Old embedded
  // links and open gallery tabs can still address the previous hashed files.
  if (process.env.STUDIO_CANDIDATE) {
    assert.notEqual(studio, legacy)
    for (const folder of ['assets', 'downloads']) {
      const original = legacy + '/' + folder
      if (!existsSync(original)) continue
      for (const file of await readdir(original, { recursive: true, withFileTypes: true })) {
        if (!file.isFile()) continue
        const path = file.parentPath.slice(legacy.length) + '/' + file.name
        assert.ok((await readFile(studio + path)).equals(await readFile(legacy + path)), path)
      }
    }
    console.log('Staged candidate retains all legacy assets and download bytes')
  }
  console.log('Inline entry, three share cards, legacy binaries and private build separation passed')
}

async function rehearse(browser, prefix) {
  let root = legacy
  let fault = ''
  const filesRequested = []
  const server = createServer(async (req, res) => {
    const { pathname, search } = new URL(req.url, 'http://localhost')
    if (!pathname.startsWith(prefix)) return res.writeHead(404).end()
    const relative = pathname.slice(prefix.length)
    // Cloudflare Pages normalizes /index.html to / and /work.html to /work. Only
    // redirect real HTML files, including a direct visit before SW install.
    if (pages && /^(index|koi|low-tide)\.html$/.test(relative) && existsSync(root + '/' + relative)) {
      const clean = relative === 'index.html' ? '' : relative.slice(0, -5)
      if (process.env.DEBUG_MIGRATION) console.log('308', relative, '->', prefix + clean)
      return res.writeHead(308, { Location: prefix + clean + search }).end()
    }
    const name = pages && /^(koi|low-tide)$/.test(relative) ? relative + '.html' : relative || 'index.html'
    const file = resolve(root, name)
    filesRequested.push(name)
    if (process.env.DEBUG_MIGRATION) console.log(root.split("/").pop(), fault, name)
    if (!file.startsWith(root + sep)) return res.writeHead(404).end()
    const data = await readFile(file).catch(() => null)
    if (!data) return res.writeHead(404).end()
    res.setHeader('Content-Type', types[extname(name)] || 'application/octet-stream')
    res.setHeader('Cache-Control', 'no-store')
    if (fault === 'partial' && name === 'index.html') return res.end(data.subarray(0, 4096))
    if (fault === 'mixed' && name === 'index.html') return res.end(pageSource.replace('id="root"', 'id="damaged"'))
    if (fault === 'corrupt' && name.includes('assets/ending-')) return res.end('broken')
    res.end(data)
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  const base = 'http://127.0.0.1:' + server.address().port + prefix
  const errors = []
  const context = await browser.newContext({
    viewport: prefix === '/' ? { width: 375, height: 812 } : { width: 1280, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  context.on('weberror', e => errors.push(e.error().message))
  context.setDefaultTimeout(5500)
  if (process.env.DEBUG_MIGRATION) {
    context.on('requestfailed', req => console.log('failed', req.url().slice(0, 130), req.failure()))
    context.on('console', msg => console.log(msg.type(), msg.text().slice(0, 170)))
    context.on('weberror', err => console.log('error',err.error().message))
  }
  const open = async (suffix, heading) => {
    const tab = await context.newPage()
    await tab.goto(base + suffix)
    await expect(tab.locator('main h1').first()).toHaveText(heading)
    return tab
  }
  const expectedKeys = Object.keys(manifest).map(file => {
    if (!pages) return base + file
    return base + (file === 'index.html' ? '' : file.replace(/\.html$/, ''))
  }).sort()
  const cached = async tab => tab.evaluate(async name => {
    const cache = await caches.open('lucky-web-lab:studio:' + location.origin + name.path + '|' + name.version)
    return (await cache.keys()).map(request => request.url).sort()
  }, { path: prefix, version })
  try {
    const previous = await open('?utm_source=x', pond)
    await previous.waitForFunction(() => !!navigator.serviceWorker.controller)
    await previous.evaluate(key => {
      window.galleryWorker = navigator.serviceWorker.controller
      localStorage.setItem(key, 'no')
      return caches.open('unrelated-cache')
    }, choice)

    // The old worker still has a usable copy, whether gallery or studio.
    root = studio
    fault = 'partial'
    const interrupted = await open('?utm_source=friends', pond)
    await interrupted.close()
    fault = ''
    const game = await open('low-tide.html?utm_source=x', '退潮以后')
    await expect(game).toHaveURL(base + '#/arcade/low-tide')
    await game.getByRole('button', { name: '开始游戏' }).click()
    await game.locator('canvas').click()
    await game.keyboard.press('p')
    await expect(game.getByRole('dialog', { name: '暂停' })).toBeVisible()
    await expect.poll(() => cached(game), { timeout: 12000 }).toEqual(expectedKeys)
    // A committed cache alone does not imply the old tab has been claimed.
    await previous.waitForFunction(() => {
      const current = navigator.serviceWorker.controller
      return current?.state === 'activated' && current !== window.galleryWorker
    })
    await expect(previous.locator('main h1')).toHaveText(pond)
    await previous.bringToFront()
    await previous.reload({ waitUntil: 'domcontentloaded' })
    await expect(previous.frameLocator('iframe').locator('canvas').first()).toBeVisible()
    await expect(previous.locator('.masthead')).toBeVisible()
    await expect(previous.locator('main h1')).toHaveText(pond)
    assert.equal(await previous.evaluate(key => localStorage.getItem(key), choice), 'no')
    assert.equal(await previous.evaluate(() => caches.has('unrelated-cache')), true)
    assert.ok(!filesRequested.some(n => /\.(zip|exe)$/.test(n)))

    const fresh = await open('?utm_source=launch', '好奇心，未完待续')
    const oldShare = await open('?utm_source=share#/wallpapers', pond)
    await oldShare.getByRole('button', { name: '复制页面链接' }).click()
    await expect.poll(() => oldShare.evaluate(() => navigator.clipboard.readText())).toBe(base + 'koi.html')
    const exe = oldShare.locator('a.garden-download')
    assert.equal(await exe.getAttribute('href'), base + downloadDir + release.file)
    await oldShare.getByRole('button', { name: '使用与校验' }).click()
    assert.equal(await oldShare.locator('dialog[open] a[download="KoiGarden.zip"]').getAttribute('href'),
      base + downloadDir + 'KoiGarden.zip')
    await oldShare.close()
    const arcade = await open('#/arcade', '童年游戏厅')
    await arcade.getByRole('button', { name: '复制游戏链接' }).click()
    await expect.poll(() => arcade.evaluate(() => navigator.clipboard.readText())).toBe(base + 'low-tide.html')
    await arcade.close()

    // A later broken deploy must not replace a fully installed app.
    fault = 'partial'
    const fallback = await open('index.html?utm_source=x#/arcade/low-tide', '退潮以后')
    await fallback.close()
    fault = 'mixed'
    const consistent = await open('', '好奇心，未完待续')
    await consistent.close()
    fault = ''
    await context.setOffline(true)
    const offlineHome = await open('', '好奇心，未完待续')
    await offlineHome.locator('.picks img').evaluateAll(images => Promise.all(images.map(img => img.decode())))
    await offlineHome.locator('.portal.arcade').click()
    await offlineHome.locator('.spotlight img').evaluate(img => img.decode())
    await offlineHome.close()
    // Social apps may append their own query. Only the explicit work survives.
    for (const [work, title, target] of [
      ['koi', pond, '?utm_source=share#/wallpapers'],
      ['low-tide', '退潮以后', '#/arcade/low-tide'],
    ]) {
      for (const suffix of pages ? ['.html', ''] : ['.html']) {
        const shared = await open(work + suffix + '?utm_source=x&ref=PRIVATE', title)
        await expect(shared).toHaveURL(base + target)
        await shared.close()
      }
    }
    assert.deepEqual(await cached(game), expectedKeys)
    const fish = await open('koi.html', pond)
    await expect(fish.frameLocator('iframe').locator('canvas').first()).toBeVisible()
    await fish.getByRole('button', { name: '月夜' }).click()
    await expect(fish.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
    await fish.getByRole('button', { name: '全屏', exact: true }).click()
    await fish.getByRole('button', { name: '退出全屏' }).click()
    await expect(fish.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
    await fish.locator('a.garden-download').click()
    await expect(fish.locator('dialog[open] .garden-file')).toContainText('当前离线，联网后可重试下载')
    await fish.close()
    const picker = await open('#/tools/G', '奇妙工具箱')
    await expect(picker).toHaveURL(base + '#/tools/sky')
    const sample = picker.locator('canvas')
    for (const [id, width] of [['sky', '1800'], ['low-tide', '960'], ['pond', '840']]) {
      await picker.locator('.swatch select').selectOption(id)
      await expect(sample).toHaveAttribute('width', width)
      await sample.click({ position: { x: 8, y: 8 } })
      await expect(picker.getByLabel('HEX', { exact: true })).toHaveValue(/^#[0-9A-F]{6}$/)
    }
    await picker.close()
    const offlineGame = await open('low-tide.html', '退潮以后')
    await offlineGame.getByRole('button', { name: '开始游戏' }).click()
    await offlineGame.getByRole('button', { name: '全屏', exact: true }).click()
    await expect(offlineGame.locator('.ws-stage')).toBeVisible()
    await offlineGame.locator('canvas').click()
    await offlineGame.keyboard.press('p')
    await expect(offlineGame.getByRole('dialog', { name: '暂停' })).toBeVisible()
    await offlineGame.getByRole('button', { name: '退出全屏' }).click()
    await expect(offlineGame.getByRole('dialog', { name: '暂停' })).toBeVisible()
    await offlineGame.close()
    await context.setOffline(false)
    await fresh.reload()
    await expect(fresh.locator('.portals')).toBeVisible()
    root = legacy
    const restored = await open(previousVersion ? '?utm_source=x' : '', pond)
    if (previousVersion) {
      // A studio rollback also claims existing tabs only after the entire
      // old cache has been verified. Its homepage looks like the new one.
      await restored.waitForFunction(async ({ oldCache, newCache }) =>
        await caches.has(oldCache) && !(await caches.has(newCache)), {
        oldCache: 'lucky-web-lab:studio:' + base + '|' + previousVersion,
        newCache: 'lucky-web-lab:studio:' + base + '|' + version,
      })
      await restored.reload()
      await expect(restored.locator('main h1')).toHaveText(pond)
      assert.equal(await restored.evaluate(() => caches.has('unrelated-cache')), true)
    } else await expect(restored.locator('.masthead')).toHaveCount(0)
    await expect(game.getByRole('dialog', { name: '暂停' })).toBeVisible()
    assert.deepEqual(errors, [])
    console.log(prefix, 'upgrade, existing tabs, history links, cold/partial responses, offline, recovery and rollback passed')

    // A bad asset must fail a fresh atomic install even if the host sent HTTP 200.
    root = studio
    fault = 'corrupt'
    const broken = await browser.newContext()
    broken.setDefaultTimeout(9000)
    const tab = await broken.newPage()
    await tab.goto(base)
    await expect(tab.locator('.portals')).toBeVisible()
    await tab.waitForFunction(async () => (await caches.keys()).some(k => k.includes('studio:')))
    await tab.waitForFunction(async () => !(await navigator.serviceWorker.getRegistration()))
    assert.deepEqual(await cached(tab), [])
    fault = ''
    await tab.reload()
    await tab.waitForFunction(() => !!navigator.serviceWorker.controller)
    assert.deepEqual(await cached(tab), expectedKeys)
    await broken.close()
    console.log(prefix, 'corrupt artwork rejected, reinstall after recovery passed')
  } finally {
    await context.close()
    server.closeAllConnections()
    server.close()
  }
}

// Emulate the analytics origin in memory. No visits, files or events leave the browser.
async function privacy(browser) {
  const root = 'https://luckyghoststudio.github.io/LuckyWebLab/'
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const hits = []
  const blocked = []
  await context.route('**/*', async route => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.url().startsWith(root)) {
      const name = url.pathname.slice('/LuckyWebLab/'.length) || 'index.html'
      if (/^(index\.html|assets\/[\w.-]+)$/.test(name)) return route.fulfill({ path: studio + '/' + name })
    }
    if (req.url() === 'https://gateway.umami.is/api/send') {
      if (req.method() === 'POST') hits.push(req.postDataJSON().payload)
      return route.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': '*' } })
    }
    blocked.push(url.origin)
    return route.abort()
  })
  const p = await context.newPage()
  const toggle = async name => {
    await p.getByRole('button', { name: '关于', exact: true }).click()
    const panel = p.locator('.stats-settings')
    if (await panel.getAttribute('open') === null) await panel.locator('summary').click()
    await panel.getByRole('button', { name }).click()
    await p.getByRole('button', { name: '知道了' }).click()
  }
  const fish = p.frameLocator('iframe').locator('canvas')
  try {
    await p.goto(root + '?utm_source=x&file=PRIVATE')
    await fish.click()
    assert.equal(hits.length, 0)
    await toggle('开启访问统计')
    await expect.poll(() => hits.length).toBe(1)
    await p.locator('.masthead .brand').click()
    await expect.poll(() => hits.filter(h => h.name === 'pond_time').length).toBe(1)
    const afterExit = hits.length
    await p.locator('.portal.tools').click()
    await p.locator('input[type=file]').setInputFiles('public/koi-garden.jpg')
    await expect(p.locator('canvas')).toHaveAttribute('width', '1200')
    await p.goto(root + '#/arcade/low-tide')
    await p.getByRole('button', { name: '开始游戏' }).click()
    await p.locator('canvas').click()
    assert.equal(hits.length, afterExit)
    await p.goto(root + '#/wallpapers')
    await expect.poll(() => hits.length).toBe(afterExit + 1)
    await toggle('停止访问统计')
    await fish.click()
    assert.equal(hits.length, afterExit + 1)
    assert.ok(hits.every(h => h.title === '水庭' && !JSON.stringify(h).includes('PRIVATE')))
    await p.evaluate(k => localStorage.setItem(k, 'yes'), choice)
    await p.goto(root + '?stats=off#/wallpapers')
    await expect(fish).toBeVisible()
    await expect(p.locator('.stats-settings')).toHaveCount(0)
    await p.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }))
    await p.goto(root + '?utm_source=x')
    await expect(fish).toBeVisible()
    await expect(p.locator('.stats-settings')).toHaveCount(0)
    assert.equal(hits.length, afterExit + 1)
    assert.deepEqual(blocked, [])
    console.log('Opt-in limited to pond, consent persists, withdrawal and privacy overrides passed')
  } finally { await context.close() }
}

await checkOutput()
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  await rehearse(browser, '/LuckyWebLab/')
  await rehearse(browser, '/')
  await privacy(browser)
} finally { await browser.close() }
