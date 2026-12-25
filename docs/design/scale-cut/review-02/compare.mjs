// Run from the project root. The art study is independent of the playable build.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { island } from '../../../../src/lab/scale-cut/art.ts'
import { shift, slice } from '../../../../src/lab/scale-cut/geometry.ts'

const folder = fileURLToPath(new URL('.', import.meta.url))
const scratch = fileURLToPath(new URL('../../../../offline/scale-style/', import.meta.url))
await mkdir(scratch, {recursive: true})
const cut = slice(island, {from: [-128,140], to: [140,-152]})
const [nx, ny] = cut.normal
const d = nx * cut.from[0] + ny * cut.from[1]
const side = ([x,y]) => nx*x + ny*y - d
const right = []
for (const [i, a] of island.entries()) {
  const b = island[(i+1) % island.length]
  if (side(a) >= 0) right.push(a)
  if ((side(a) >= 0) !== (side(b) >= 0)) {
    const f = side(a) / (side(a) - side(b))
    right.push([a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f])
  }
}
// This direction intersects only the southern half, with room to start in water.
const v = [ny, -nx]
const second = offset => slice(right, {
  from: shift(shift([0, 0], v, offset), cut.normal, d - 6),
  to: shift(shift([0, 0], v, offset), cut.normal, d + 175),
})
const across = Array.from({ length: 161 }, (_,i) => i - 80)
  .map(offset => ({offset, stroke:second(offset)})).filter(item => item.stroke)
  .sort((a,b) => Math.abs(a.stroke.shares[0]-500) - Math.abs(b.stroke.shares[0]-500))[0]
console.log('Two cuts', cut.shares, across)
await writeFile(scratch+'shape.json', JSON.stringify({island, cut, across}))
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {})
try {
  const page = await browser.newPage({viewport:{width:400,height:740}, deviceScaleFactor:2, locale:'zh-CN', offline:true, reducedMotion:'reduce'})
  const html = await readFile('offline/scale-cut/index.html', 'utf8')
  await page.route('https://cut.test/', r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.goto('https://cut.test/')
  const field = await page.locator('.dial').boundingBox()
  await page.mouse.move(field.x+72, field.y+340)
  await page.mouse.down()
  await page.mouse.move(field.x+340, field.y+48)
  await page.mouse.up()
  await page.locator('.share').first().waitFor()
  console.log('Interactive shape',await page.locator('.share').allTextContents())
  await page.addStyleTag({content:'.results{visibility:hidden}'})
  await page.screenshot({path:folder+'a.jpg',quality:96, clip:field})
  if (!process.argv.includes('--layout')) {
    const render = (...args) => execFileSync('blender',['-b','--factory-startup','--python-exit-code','1','-P',
      folder+'island.py','--',scratch+'shape.json',folder,...args],{stdio:'inherit'})
    render('880','26')
    for(const option of ['glaze','dusk']) render('840','24',option)
  }
  async function board(filename, entries) {
    await page.setViewportSize({width:1512,height:590})
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{background:#061826;color:#fff6dd;margin:24px;display:flex;gap:12px;font:500 23px/1.5 'Noto Sans CJK SC',sans-serif}
    section{width:480px}img{display:block;width:100%;border-radius:6px}b{color:#87decc;font:600 19px monospace;letter-spacing:1px;margin-right:15px}
    div{margin:15px 0 0 8px}
    </style>`+await Promise.all(entries.map(async ([file, n, caption])=>{
      const image=await readFile(folder+file+'.jpg')
      return `<section><img src="data:image/jpeg;base64,${image.toString('base64')}"><div><b>${n}</b>${caption}</div></section>`
    })).then(a=>a.join('')))
    await page.screenshot({path:folder+filename,quality:94,scale:'css'})
  }
  await board('compare.jpg', [
    ['a','A　2D','平面插画'],['b','B　2.5D','俯视 · 切面向外翻开'],['c','C　3D','斜视 · 立体地形'],
  ])
  await board('material.jpg', [
    ['b','B1','日光微缩景观'],['dusk','B2','暮色与发光矿脉'],['glaze','B3','青瓷与金线'],
  ])
} finally { await browser.close() }
