// Compare the same private build profile, in new contexts, with a loopback-only origin.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'

const installed = process.argv.includes('--studio')
const directory = installed ? 'dist-studio/' : 'offline/entry-speed/'
const mime = { js:'text/javascript', html:'text/html', css:'text/css', webp:'image/webp',
  jpg:'image/jpeg', svg:'image/svg+xml', woff:'font/woff', woff2:'font/woff2' }
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  if (!/^(index\.html|assets\/[\w.-]+)$/.test(path)) return res.writeHead(404).end()
  try {
    let bytes = await readFile(directory + path)
    const ext = path.split('.').at(-1)
    res.setHeader('Content-Type', mime[ext])
    if (['js', 'css', 'html'].includes(ext)) {
      res.setHeader('Content-Encoding', 'gzip')
      bytes = gzipSync(bytes)
    }
    res.setHeader('Content-Length', bytes.length)
    res.end(bytes)
  } catch { res.writeHead(404).end() }
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port + '/'
const phone = { viewport:{ width:375, height:812 }, hasTouch:true, isMobile:true, locale:'zh-CN' }

const early = process.argv.includes('--early')
const demand = process.argv.includes('--on-demand')
async function cold(layout) {
  const p = await browser.newPage(phone)
  const c = await p.context().newCDPSession(p)
  await c.send('Network.enable')
  await c.send('Network.emulateNetworkConditions', { offline:false, downloadThroughput:200000,
    uploadThroughput:100000, latency:150, connectionType:'cellular3g' })
  await p.addInitScript(() => {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.paint = [e.element?.className, Math.round(e.startTime)]
    }).observe({ type:'largest-contentful-paint', buffered:true })
  })
  await p.goto(installed ? origin : origin + '?layout=' + layout + (demand ? '&warm=off' : ''), { waitUntil:early ? 'commit' : 'networkidle' })
  await p.locator('a[href="#/arcade/low-tide"]').waitFor()
  const result = await p.evaluate(() => {
    const resources = performance.getEntriesByType('resource').filter(e => e.name.startsWith('http') && e.encodedBodySize)
    const kib = [...resources, ...performance.getEntriesByType('navigation')].reduce((a,r) => a+r.encodedBodySize,0) / 1024
    const end = part => Math.round(resources.find(x => x.name.includes('/assets/' + part + '-'))?.responseEnd || 0)
    return { kib:Math.round(kib), fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0].startTime),
      lcp:window.paint, sky:end('breeze') || end('island') || end('sky'), icons:end('sections') || end('icons') || end('areas'),
      cover:end('pier') || end('E'), title:end('title') }
  })
  await p.evaluate(() => {
    const link = document.querySelector('a[href="#/arcade/low-tide"]')
    link.addEventListener('pointerdown', () => {
      const start = window.tapTime = performance.now()
      const ready = () => {
        if (document.querySelector('.tide-board button[aria-label="开始游戏"]')) window.delay = Math.round(performance.now() - start)
        else requestAnimationFrame(ready)
      }
      requestAnimationFrame(ready)
    }, { capture:true })
  })
  await p.locator('a[href="#/arcade/low-tide"]').tap()
  await p.getByRole('button', { name:'开始游戏' }).waitFor({ timeout:15000 })
  await p.waitForFunction(() => window.delay != null, null, { timeout:3000 })
  const times = await p.evaluate(() => ({ tapTime:Math.round(window.tapTime), tap:window.delay }))
  console.log(layout, JSON.stringify(early ? times : {...result,...times}))
  await p.close()
}

async function album(layout, path) {
  const p = await browser.newPage(phone)
  let release
  const hold = new Promise(resolve => { release = resolve })
  await p.route(/\/assets\/[A-G]-[^/]+\.webp$/, async route => { await hold; await route.continue() })
  await p.goto(origin + (installed ? '' : '?layout=' + layout) + '#/' + path, { waitUntil:'domcontentloaded' })
  if (path === 'lab/A') await p.getByRole('button',{name:'总览'}).click()
  const cards = p.locator('.overview .panel')
  await cards.first().waitFor()
  await p.evaluate(() => document.fonts.ready)
  const tops = () => cards.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)))
  const before = await tops()
  release()
  await p.evaluate(() => Promise.all([...document.images].map(image => image.decode())))
  const after = await tops()
  console.log(layout, path, { before, after })
  if (layout !== 'O') assert.deepEqual(after, before)
  await p.close()
}

async function retry() {
  const p = await browser.newPage(phone)
  await p.route('**/assets/studio-*.js', route => route.abort(), { times:1 })
  await p.goto(origin + '#/arcade/low-tide')
  await p.locator('#arriving a').click({ timeout:9000 })
  await p.locator('.tide-start').waitFor({ timeout:6000 })
  assert.equal(new URL(p.url()).hash, '#/arcade/low-tide')
  console.log('Script retry OK')
  await p.close()
}

try {
  if (!early && !demand) {
    await retry()
    if (!installed) for (const layout of ['O','B']) {
      for (const path of ['lab','lab/A']) await album(layout, path)
    }
  }
  if (!process.argv.includes('--smoke')) {
    for (let i = 0; i < 3; i++) for (const layout of installed || demand ? ['B'] : ['O','B']) await cold(layout)
  }
} finally {
  await browser.close()
  server.close()
}
