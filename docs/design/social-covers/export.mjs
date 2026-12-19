// Run from the project root with Node 24. No network, game or app build.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const source = fileURLToPath(new URL('.', import.meta.url))
const out = resolve(process.argv[2] || 'offline/studio-launch/covers')
await mkdir(out, { recursive: true })
await copyFile('brand/masters/sky-wind.png',join(out,'Sky-Wind-original.png'))

const covers = [
  ['A-pier','WeChat-235',1880,800],
  ['A-square','WeChat-square',1080,1080],
  ['B-catch','Video-16x9',1600,900],
  ['B-standard','Video-4x3',1440,1080],
  ['B-portrait','Video-3x4',1080,1440],
  ['B-tall','Video-9x16',1080,1920]
]

const data = async (file, type = 'png') =>
  'data:image/' + type + ';base64,' + await readFile(file, 'base64')
const css = await readFile('src/studio/studio.css','utf8')
const welcome = css.match(/^\.welcome \{[^}]+\}/m)?.[0]
const sky = css.match(/^\.sky \{[^}]+\}/m)?.[0]
assert.ok(welcome && sky)
const wind = await data('brand/web/wind.webp','webp')
const errors = []
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {})
try {
  const page = await browser.newPage({offline:true})
  page.on('pageerror', error => errors.push(error.message))
  async function render(width,height,markup,file) {
    await page.setViewportSize({width,height})
    await page.setContent('<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0}img{display:block}</style>'+markup)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>img.decode()))
    })
    assert.deepEqual(await page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight]),[width,height])
    const format = file.endsWith('.png') ? {type:'png'} : {type:'jpeg', quality:96}
    const bytes = await page.screenshot(format)
    const url = 'data:image/'+format.type+';base64,'+bytes.toString('base64')
    const dimensions = await page.evaluate(async url=>{
      const result = new Image()
      result.src=url
      await result.decode()
      return [result.naturalWidth,result.naturalHeight]
    },url)
    assert.deepEqual(dimensions,[width,height])
    assert.ok(bytes.length<2_000_000, file)
    await writeFile(join(out,file),bytes)
    console.log(file,width,height,bytes.length)
  }

  // Reuse the two production CSS rules and the desktop illustration unchanged.
  // Keep the left cloud clear of the circular profile picture in both previews.
  const hero = extra => '<style>'+welcome+sky+'.welcome{height:100vh;border:none}'+extra+
    '</style><section class="welcome"><img class="sky" alt="" src="'+wind+'"></section>'
  await render(1500,500,hero('.sky{width:70%;right:3.5%;height:auto;top:50%;transform:translateY(-50%)}'),'X-1500x500.png')
  await render(1500,500,hero(''),'X-home-1500x500.png')
  for(const [art,id,w,h] of covers) {
    const url = await data(join(source,'originals',art+'.png'))
    // Never zoom into a different composition to produce a missing ratio.
    const factor = await page.evaluate(async url => {
      const img = new Image()
      img.src = url
      await img.decode()
      return img.naturalWidth/img.naturalHeight
    },url)
    assert.ok(Math.abs(1-factor*h/w)<0.004, art)
    await render(w,h,'<img style="width:100vw;height:100vh;object-fit:cover" src="'+url+'">',id+'.jpg')
  }
  // Preview profile photos and small thumbnail crops without uploading anything.
  const proofs = await browser.newPage({offline:true, viewport:{width:1080,height:1650}, deviceScaleFactor:2})
  proofs.on('pageerror', error => errors.push(error.message))
  proofs.on('requestfailed', req => errors.push(req.url()))
  const inventory = new Map(covers.map(([,id])=>[id+'.jpg',join(out,id+'.jpg')]))
  for (const key of ['X-1500x500.png','X-home-1500x500.png']) inventory.set(key,join(out,key))
  inventory.set('c3.png','brand/avatars/h1/H1-C3.png')
  inventory.set('preview.html',join(source,'preview.html'))
  await proofs.route('https://proofs.test/**', route=>{
    const path = inventory.get(new URL(route.request().url()).pathname.slice(1))
    return path ? route.fulfill({path}) : route.abort()
  })
  await proofs.goto('https://proofs.test/preview.html')
  await proofs.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(img=>img.decode()))
  })
  assert.equal(await proofs.locator('.account').count(),4)
  assert.equal(await proofs.locator('figure').count(),10)
  for (const [id,file] of [['profile','X-C3-preview'],['sheet','Thumbnails']]) {
    await proofs.locator('#'+id).screenshot({path:join(out,file+'.jpg'),type:'jpeg',quality:93})
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
