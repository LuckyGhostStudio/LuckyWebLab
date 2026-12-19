import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
const folder = 'docs/design/studio-entry/'
const failures = []
const shots = []
const capture = process.argv.includes('--proof')
const html = await readFile('offline/LuckyWebLab-Entry.html')
const keys = { O:'.shelf h3', A:'.portals p', B:'.pair h2', C:'.four h2' }

try {
  const p = await browser.newPage({ offline:true, locale:'zh-CN', viewport:{width:1440,height:1170} })
  p.setDefaultTimeout(6000)
  p.on('pageerror', err => failures.push(err.message))
  await p.route('**/*', route => {
    if (route.request().url() === 'http://review.test/') return route.fulfill({ body:html, contentType:'text/html' })
    failures.push(route.request().url().slice(0, 100))
    return route.abort()
  })
  await p.goto('http://review.test/')
  const f = p.frames()[1]
  const cd = await p.context().newCDPSession(p)
  await cd.send('DOM.enable')
  await cd.send('CSS.enable')
  async function fonts(selector) {
    const { root } = await cd.send('DOM.getDocument', {depth:3, pierce:true})
    const host = await cd.send('DOM.querySelector', {nodeId:root.nodeId, selector:'iframe'})
    const {node} = await cd.send('DOM.describeNode', {nodeId:host.nodeId, pierce:true, depth:1})
    const {nodeIds} = await cd.send('DOM.querySelectorAll', {nodeId:node.contentDocument.nodeId, selector})
    assert(nodeIds.length)
    const result = []
    for (const nodeId of nodeIds) {
      const data = await cd.send('CSS.getPlatformFontsForNode', {nodeId})
      result.push(data.fonts.map(font => [font.isCustomFont, font.familyName, font.glyphCount]))
    }
    return result
  }
  async function settle() {
    await f.evaluate(async () => {
      await Promise.all([...document.images].filter(img => img.offsetWidth).map(img => img.decode()))
      await document.fonts.ready
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
  }
  async function choose(key) {
    await p.locator('#layouts button[value=' + key + ']').click()
    await f.locator('html[data-layout=' + key + '] ' + keys[key]).first().waitFor()
    await settle()
  }
  async function shot(height) {
    const {x,y,width} = await p.locator('iframe').boundingBox()
    return p.screenshot({ clip:{x,y,width,height}, type:'jpeg', quality:91, animations:'disabled' })
  }

  await f.locator('.pair').waitFor()
  for (const w of [1440, 1024, 768, 671, 670, 390, 360, 320, 375]) {
    const h = w === 1440 ? 1550 : 812
    await p.setViewportSize({width:w,height:h + 100})
    await f.waitForFunction(w => window.innerWidth === w, w)
    const positions = {}
    for (const key of Object.keys(keys)) {
      await choose(key)
      const node = f.locator(keys[key]).first()
      assert((await node.innerText()).includes('退潮以后'))
      positions[key] = Math.round(await node.evaluate(el => el.getBoundingClientRect().top))
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      assert(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      if (key !== 'O') {
        assert(positions[key] < h)
        assert(await f.evaluate(() => [...document.querySelectorAll('.draft h2,.draft h3,.draft .portal p,.pair b')]
          .every(el => el.getBoundingClientRect().right <= el.closest('a, .shelf-title').getBoundingClientRect().right + 1)))
      }
      if (key === 'B' && w === 375) {
        const images = await fonts('.pair small, .pair h2, .pair b')
        assert(images.flat().every(([custom]) => custom))
        const home = await f.locator('.pair .arcade img').getAttribute('src')
        for (const choice of ['catch','pier','mix']) {
          await p.selectOption('#cover', choice)
          await settle()
          assert.equal(await f.locator('.pair .arcade img').getAttribute('src') === home, choice !== 'catch')
        }
      }
      if (capture && w === 375 && key !== 'O') shots.push((await shot(h)).toString('base64'))
      if (capture && w === 1440 && key !== 'O') {
        const height = Math.min(h,Math.ceil(await f.locator('.draft > :last-child').evaluate(el => el.getBoundingClientRect().bottom))+42)
        await writeFile(folder + key + '.jpg', await shot(height))
      }
    }
    console.log(w, positions)
  }

  for (const key of ['O','B']) {
    await choose(key)
    await p.selectOption('#jump','/arcade')
    await f.locator('.spotlight').waitFor()
    await settle()
    const title = await fonts('.spotlight h2')
    console.log(key,'title',title)
    if (key === 'O') assert(title[0].some(([custom]) => !custom))
    else {
      assert.deepEqual(title.flat().map(([custom,,n]) => [custom,n]), [[true,4]])
      const extra = await fonts('.spotlight .label,.spotlight .action')
      assert(extra.flat().every(([custom]) => custom))
      if (capture) await writeFile(folder + 'hall.jpg', await shot(812))
      const normal = await f.locator('.spotlight img').getAttribute('src')
      for (const choice of ['pier','catch','mix']) {
        await p.selectOption('#cover', choice)
        await settle()
        assert.equal(await f.locator('.spotlight img').getAttribute('src') === normal, choice !== 'pier')
      }
    }
  }
  await f.locator('.spotlight .action').click()
  await f.locator('.tide-start').click()
  await f.locator('.tide-stage canvas').waitFor()
  await f.locator('.burger').click()
  await f.locator('#routes a[href="#/lab"]').click()
  await f.locator('.overview.trio').waitFor()
  await settle()
  const labels = await fonts('.overview h3')
  console.log('album',labels)
  assert(labels.flat().every(([custom]) => custom))
  await f.locator('.overview .panel').first().click()
  await f.locator('.art-frame').waitFor()
  await settle()
  assert((await fonts('.page-title .label')).flat().every(([custom]) => custom))
  await p.selectOption('#jump','cards')
  await f.locator('.pair').waitFor()
  await f.locator('.pair .wallpapers').click()
  await f.locator('.pond-preview iframe').waitFor()
  await choose('C')
  await f.locator('.tools .direct').click()
  await f.locator('.palette .sample').waitFor()
  await choose('A')
  await f.locator('.portal.arcade').click()
  await f.locator('.spotlight').waitFor()
  await choose('B')
  await p.selectOption('#width','1440')
  await f.waitForFunction(() => innerWidth === 1440)
  await p.selectOption('#width','375')
  await f.waitForFunction(() => innerWidth === 375)
  await f.locator('.pair .arcade').click()
  await f.locator('.tide-start').waitFor()
  assert.deepEqual(failures,[])
  console.log('Offline interactions OK')

  if (capture) {
    const board = await browser.newPage({offline:true,viewport:{width:1181,height:881}})
    const titles = ['A　栏目优先','B　双主打','C　四件直达']
    await board.setContent('<style>body{background:#182747;color:white;margin:0;padding:0 14px;display:flex;gap:14px}section{width:375px}h2{font:800 20px/55px sans-serif;text-align:center;margin:0}img{display:block}</style>' +
      shots.map((src,i) => '<section><h2>'+titles[i]+'</h2><img src="data:image/jpeg;base64,'+src+'"></section>').join(''))
    await board.screenshot({path:folder + 'phone.jpg', quality:93})
  }
} finally {
  await browser.close()
}
