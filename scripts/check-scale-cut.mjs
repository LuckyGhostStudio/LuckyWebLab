// Node 24. Test the actual standalone HTML on two nested paths with no network.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'
import { distance, labels, shift, slice } from '../src/lab/scale-cut/geometry.ts'
import { locate, inland } from '../src/lab/scale-cut/shore.ts'
import { gap, minChip, hit, inside, pose, separate, stroke as plan, whole } from '../src/lab/scale-cut/pieces.ts'
import { impact } from '../src/lab/scale-cut/sound.ts'
import { island, sand } from '../src/lab/scale-cut/art.ts'

function beachPoint(piece,aim) {
  const source = locate(piece,aim)
  assert.equal(source.mineral,false)
  return source.point
}

const square = [[0, 0], [10, 0], [10, 10], [0, 10]]
const horizontal = (y, x = -1, end = 11) => ({ from: [x, y], to: [end, y] })
assert.deepEqual(slice(square, horizontal(5)).shares, [500, 500])
assert.deepEqual(slice(square, horizontal(2)).shares, [200, 800])
assert.deepEqual(slice(square, horizontal(2, 11, -1)).shares, [800, 200])
assert.deepEqual(slice(square, { from: [0,0], to: [10,10] }).shares, [500, 500])
assert.deepEqual(slice(square, horizontal(.01)).shares, [1, 999])
for (const line of [horizontal(0), horizontal(10), horizontal(-1), horizontal(5, 1),
  horizontal(2, -1, 6), horizontal(4, 4, 4), horizontal(.0001)]) assert.equal(slice(square, line), null)
// A U with two separate 3x5 arms above the line and 40 square units below.
const bays = [[0,0], [3,0], [3,7.5], [7,7.5], [7,0], [10,0], [10,10], [0,10]]
assert.deepEqual(slice(bays, horizontal(5)).shares, [429,571])
assert.equal(slice(bays, horizontal(5, -1, 4)), null)
function split(cut) {
  return plan([whole(island)],cut,0).splits[0].pair
}
function checkBeach(piece) {
  const point = beachPoint(piece)
  assert.ok(inside(island, point) && !inside(inland, point))
  for (const k of [-.23,0,.23]) {
    const p = shift(point,piece.planes[0].normal,k)
    const visible = pose(piece).project(p)
    assert.equal(hit([piece],visible),piece)
  }
  return point
}
const level = split(slice(island, horizontal(8,-180,180)))
assert.equal(hit(level,[0,8]),undefined)
assert.equal(hit(level,[190,90]),undefined)
assert.ok(distance(beachPoint(level[1],[90,88]),beachPoint(level[1],[-90,88])) > 100)
let valid = 0
for (const shape of [island, sand]) {
  for (let i = 0; i < 36; i++) {
    const t = Math.PI * i / 18, x = Math.cos(t), y = Math.sin(t)
    for (let d = -145; d <= 145; d += 5) {
      const from = [-180 * x - d * y, -180 * y + d * x]
      const to = [180 * x - d * y, 180 * y + d * x]
      const result = slice(shape, { from, to })
      if (!result) continue
      valid++
      assert.equal(result.shares[0] + result.shares[1], 1000)
      assert.deepEqual(slice(shape, { from: to, to: from }).shares.reverse(), result.shares)
      const [a, b] = labels(result, gap, 58, 27)
      assert.ok(Math.abs(a[0] - b[0]) >= 116 || Math.abs(a[1] - b[1]) >= 54)
      if (shape === island) {
        const reversed = split(slice(shape, { from: to, to: from }))
        const pieces = split(result)
        for (const i of [0,1]) assert.deepEqual(checkBeach(pieces[i]), beachPoint(reversed[1-i]))
      }
    }
  }
}
console.log('Geometry, beaches and labels:', valid, 'valid strokes plus symmetry and edge cases')

// Sweep just inside the rounding threshold, where a river-mouth sliver
// previously made the shortcut fall back to the opposite shore.
for (let i = 0; i < 3600; i++) {
  const angle = i * Math.PI / 1800
  const x = Math.cos(angle), y = Math.sin(angle)
  const edge = Math.max(...island.map(([a, b]) => x * b - y * a))
  let cut
  for (let inset = 1; inset <= 8 && !cut; inset += .25) {
    const from = shift([-180 * x, -180 * y], [-y, x], edge - inset)
    const to = shift([180 * x, 180 * y], [-y, x], edge - inset)
    cut = slice(island, { from, to })
  }
  assert.ok(cut)
  checkBeach(split(cut)[1])
}
console.log('Tiny island pieces: 3600 directions')

// A local cut can create three pieces. A full sweep may separate both
// existing halves. Test the inverse projection, conservation and visible focus.
const diagonal = split(slice(island,{from:[-128,140],to:[140,-152]}))
let three=0, four=0, anchors=0
for (let i=0;i<90;i++) {
  const n = [Math.cos(i*Math.PI/90),Math.sin(i*Math.PI/90)]
  for (let k=-130;k<=130;k+=10) {
    const c = [-n[1]*k,n[0]*k]
    const line = {from:shift(c,n,-215),to:shift(c,n,215)}
    const cut = plan(diagonal,line,0)
    if (!cut.splits.length) continue
    const parts = separate(diagonal,cut)
    if (parts.length===3) three++
    else if (parts.length===4) four++
    else assert.fail('Bad second cut')
    assert.ok(Math.abs(parts.reduce((a,p)=>a+p.area,0)-whole(island).area)<.0001)
    for (const piece of parts) {
      const p = beachPoint(piece)
      const m = pose(piece)
      assert.ok(distance(m.local(m.project(p)),p)<1e-6)
      assert.ok(inside(island,p) && !inside(inland,p))
      assert.ok(piece.planes.every(({normal:[x,y],offset})=>x*p[0]+y*p[1]-offset>=.23))
      anchors++
    }
  }
}
assert.ok(three>100 && four>100)
console.log('Projected second strokes:',{three,four,anchors})

const grid = [
  [-180,-48,180,-48], [-180,56,180,56], [-56,-180,-56,180], [60,-180,60,180],
  [-180,0,180,0], [0,-180,0,180], [-160,-160,160,160], [-160,160,160,-160],
].map(([x,y,u,v])=>({from:[x,y],to:[u,v]}))
let central
for (const shape of [island,sand]) {
  const base = whole(shape)
  let board = [base], strokes=0, interior=0
  // Criss-cross then keep shaving portions off the remaining large pieces.
  const lines = grid.slice()
  for (let i=0;i<120;i++) {
    const angle=i*2.4, n=[Math.cos(angle),Math.sin(angle)], k= (i*37%261)-130
    const c=[-n[1]*k,n[0]*k]
    lines.push({from:shift(c,n,-198),to:shift(c,n,198)})
  }
  for (const line of lines) {
    const step = plan(board,line,0)
    if (!step.splits.length) continue
    const after = separate(board,step)
    assert.equal(after.length,board.length+step.splits.length)
    assert.ok(Math.abs(after.reduce((a,p)=>a+p.area,0)-base.area)<.0001)
    for (const {parent,pair,cut} of step.splits) {
      assert.equal(cut.shares[0]+cut.shares[1],1000)
      for (const child of pair) {
        const before=pose(child,1,parent,0), final=pose(child)
        assert.ok(distance(before.project(child.center),pose(parent).project(child.center))<1e-5)
        if (strokes) assert.ok(child.area>=minChip)
        for (const point of child.polygon) {
          assert.ok(final.project(point).every(n=>Math.abs(n)<199))
          assert.ok(distance(final.local(final.project(point)),point)<.00001)
        }
        if (shape===island) {
          const anchor=locate(child)
          assert.ok(inside(child.polygon,anchor.point))
          if (anchor.mineral) interior++
        }
      }
    }
    board=after
    strokes++
    if (shape===island && line===grid[4]) central=board.find(p=>locate(p).mineral)
  }
  assert.ok(strokes>=20 && board.length>=40)
  console.log(shape===island?'Island':'Grain','continued cutting',{strokes,pieces:board.length,inland:interior})
}
assert.ok(central)
for (const rate of [44100,48000]) for (const grain of [false,true]) for (const perfect of [false,true]) {
  const data=impact(grain,perfect,rate)
  const peak=data.reduce((m,s)=>Math.max(m,Math.abs(s)),0)
  assert.ok(peak>.12 && peak<1)
  assert.ok(data.length<rate*.4 && data[0]===0 && Math.abs(data.at(-1))<.001)
}

const html = await readFile('offline/scale-cut/index.html', 'utf8')
const proofs = 'docs/design/scale-cut/prototype-04'
const save = process.argv.includes('--proof')
if (save) await mkdir(proofs, { recursive: true })
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const phone of [false, true]) {
    const width = phone ? 375 : 1366
    const page = await browser.newPage({
      offline: true, locale: 'zh-CN', hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1,
      viewport: { width, height: phone ? 812 : 800 }, reducedMotion: phone ? 'reduce' : 'no-preference',
    })
    const errors = []
    const url = 'https://cut.test/' + (phone ? 'a/second/folder/' : 'scale-cut/')
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', request => { if (request.url() !== url) errors.push(request.url()) })
    await page.route(url, route => route.fulfill({ body: html, contentType: 'text/html' }))
    await page.addInitScript(()=>{
      window.cutSfx=[]
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function(...args) {
        window.cutSfx.push(this.buffer.duration)
        return start.apply(this,args)
      }
    })
    await page.goto(url)
    page.setDefaultTimeout(8000)
    const dial = page.locator('.dial'), results = page.locator('.share').first()
    const cdp = await page.context().newCDPSession(page)
    async function swipe(x, y, endX, endY, cancel = false) {
      const rect = await dial.boundingBox()
      const pt = (a, b) => ({ x: rect.x + a * rect.width, y: rect.y + b * rect.height })
      const start = pt(x, y), end = pt(endX, endY)
      const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      if (phone) {
        await touch('touchStart', start)
        await touch('touchMove', end)
      } else {
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        await page.mouse.move(end.x, end.y, { steps: 4 })
      }
      await expect(results).toBeHidden()
      if (phone) await touch(cancel ? 'touchCancel' : 'touchEnd')
      else {
        if (cancel) await page.evaluate(() => window.dispatchEvent(new Event('blur')))
        await page.mouse.up()
      }
    }
    async function check(prior) {
      await expect(results).toBeVisible()
      const nums = (await page.locator('.share').allTextContents()).map(x => Math.round(parseFloat(x) * 10))
      assert.equal(nums[0] + nums[1], 1000)
      const diff = Math.abs(500 - nums[0])
      const feedback = page.locator('.score p')
      if (!diff) await expect(feedback).toHaveText('正好平分！')
      else if (!prior) await expect(feedback).toHaveText('距平分差 ' + (diff / 10).toFixed(1) + ' 个百分点')
      else {
        const change = Math.abs(500 - prior[0]) - diff
        if (change) {
          await expect(feedback).toContainText(change > 0 ? '比上一刀小' : '比上一刀大')
          await expect(feedback).toContainText((Math.abs(change) / 10).toFixed(1) + ' 个百分点')
        } else await expect(feedback).toContainText('和上一刀一样')
      }
      return nums
    }
    async function shot(name) {
      if (!save) return
      if (name==='three') await page.waitForTimeout(200)
      await page.screenshot({ path: proofs + '/' + width + '-' + name + '.jpg', animations: name==='three' ? 'allow' : 'disabled', quality: 92 })
    }
    async function fits() {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const clipped = await page.evaluate(() => [...document.querySelectorAll('h1, .size, .field, button, .hint, .score')]
        .filter(e => e.offsetWidth > 0).filter(e => {
          const b = e.getBoundingClientRect()
          return b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1
        }).map(e => e.className))
      assert.deepEqual(clipped, [], JSON.stringify(page.viewportSize()) + ' clipped ' + clipped.join(','))
    }
    const click = selector => phone ? page.locator(selector).tap() : page.locator(selector).click()
    await expect(page.locator('h1')).toHaveText('一座小岛')
    await dial.waitFor()
    await shot('island')
    await swipe(.04, .05, .96, .05)
    await expect(page.locator('.hint strong')).toContainText('再试一次')
    await swipe(.05, .52, .46, .52)
    await expect(results).toBeHidden()
    await swipe(.05, .52, .97, .52, true)
    await expect(results).toBeHidden()
    await swipe(.05, .52, .97, .52)
    const first = await check()
    await expect(results).toBeEnabled()
    await expect(page.locator('.size')).toContainText('划过再切')
    await click('.retry')
    await expect(page.locator('.hint p')).toContainText((first[0] / 10).toFixed(1))
    await page.waitForTimeout(350)
    await shot('retry')
    await swipe(.18, .85, .85, .12)
    const second = await check(first)
    await shot('result')
    for (const [w, h] of [[320,568],[375,667],[568,320],[667,375],[820,480],[768,1024],[1280,720],[width,phone ? 812 : 800]]) {
      await page.setViewportSize({ width: w, height: h })
      await fits()
      await expect(results).toHaveText((second[0] / 10).toFixed(1) + '%')
    }
    await click(phone ? '.share:last-child' : '.next')
    await expect(page.locator('#scale-cut')).toHaveClass(/diving/)
    await page.locator('.next').evaluate(e => e.click())
    await expect(page.locator('h1')).toHaveText('一粒沙')
    await expect(results).toBeHidden()
    await expect(page.locator('.hint p')).toContainText('海滩')
    await page.waitForTimeout(320)
    await shot('sand')
    await swipe(.08,.55,.92,.49)
    const final = await check()
    await shot('finish')
    await expect(results).toBeDisabled()
    await click('.retry')
    await page.waitForTimeout(350)
    await swipe(.92,.49,.08,.55)
    assert.deepEqual((await check(final)).reverse(), final)
    await swipe(.45,.05,.57,.96)
    await expect(page.locator('.score p')).toContainText('4 块')
    await expect(results).toBeHidden()
    await page.waitForTimeout(350)
    await shot('grain-four')
    await swipe(.05,.28,.95,.28)
    await swipe(.05,.72,.95,.72)
    await page.waitForTimeout(380)
    assert.ok(Number(await page.locator('#scale-cut').getAttribute('data-pieces'))>5)
    await shot('grain-many')
    await click('.next')
    await expect(page.locator('h1')).toHaveText('一座小岛')
    await swipe(.855,.07,.855,.93)
    await check()
    await fits()
    await click('.share:first-child')
    await expect(page.locator('.closeup')).toBeVisible()
    await click('.reset')
    await dial.press('ArrowDown')
    await dial.press('Enter')
    const keyboard = await check()
    await click('.retry')
    await page.waitForTimeout(350)
    await swipe(.05, .68, .96, .68)
    await check(keyboard)
    await results.press('Enter')
    await expect(page.locator('.closeup')).toBeVisible()
    await click('.reset')
    await expect(page.locator('.closeup')).toBeHidden()
    await swipe(.05, .52, .97, .52)
    await check()
    const rect = await dial.boundingBox()
    const tap = async (a, b) => {
      const x = rect.x + a * rect.width, y = rect.y + b * rect.height
      if (phone) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
    }
    await tap(.5, .52) // empty gap
    await tap(.85, .2) // sea
    await expect(results).toBeVisible()
    await tap(.72, .63) // island, outside the percentage button
    await expect(page.locator('.closeup')).toBeVisible()
    await expect(page.locator('h1')).toHaveText('一粒沙', { timeout: 6000 })
    await click('.reset')
    await expect(page.locator('h1')).toHaveText('一座小岛')
    // Re-cut one half, abort one stroke before committing it, then pick the
    // untouched summit. A retry must restore the entire silhouette.
    await swipe(.18,.85,.85,.12)
    await check()
    await swipe(.5,.5,.85,.83,true)
    await check()
    await page.waitForTimeout(620)
    await swipe(.5,.5,.85,.83)
    await expect(page.locator('#scale-cut')).toHaveAttribute('data-pieces','3')
    await expect(results).toBeVisible()
    await fits()
    await shot('three')
    await expect(results).toBeHidden()
    await expect(page.locator('.score p')).toHaveText('已切成 3 块')
    await tap(.32,.38)
    await expect(page.locator('.closeup')).toBeVisible()
    await click('.reset')
    await swipe(.05,.52,.97,.52)
    await check()
    await swipe(.5,.04,.5,.97)
    await expect(page.locator('.score p')).toContainText('4 块')
    await expect(results).toBeHidden()
    await fits()
    await page.waitForTimeout(350)
    await shot('four')
    await click('.retry')
    await expect(page.locator('#scale-cut')).toHaveAttribute('data-pieces','1')
    await swipe(.05,.52,.97,.52)
    assert.deepEqual(await check(first),first)
    // A drag that starts on the share is still a blade. No synthetic tap.
    await page.waitForTimeout(610)
    const tag = await results.boundingBox()
    await swipe((tag.x+tag.width/2-rect.x)/rect.width,(tag.y+tag.height/2-rect.y)/rect.height,.86,.23)
    await expect(page.locator('#scale-cut')).toHaveAttribute('data-pieces','3')
    await expect(results).toBeVisible()
    await expect(page.locator('.closeup')).toBeHidden()
    await click('.share:last-child')
    await expect(page.locator('h1')).toHaveText('一粒沙',{timeout:6500})
    // Consecutive swipes with no wait for the preceding animation.
    await click('.reset')
    await click('.sound')
    await expect(page.locator('.sound')).toHaveAttribute('aria-pressed','false')
    await page.evaluate(()=>window.mutedStart=window.cutSfx.length)
    for (const {from,to} of grid.slice(0,5)) await swipe(...[...from,...to].map(v=>.5+v/400))
    await page.waitForTimeout(400)
    await expect(page.locator('#scale-cut')).toHaveAttribute('data-pieces','11')
    await expect(results).toBeHidden()
    await fits()
    await shot('inland')
    assert.ok(await page.evaluate(()=>window.mutedStart===window.cutSfx.length && window.mutedStart>=8))
    await click('.sound')
    const [x,y]=pose(central).project(central.center)
    await tap(.5+x/400,.5+y/400)
    await expect(page.locator('h1')).toHaveText('一粒沙',{timeout:6500})
    await expect(page.locator('.hint p')).toContainText('岩层')
    await click('.reset')
    for (const {from,to} of grid) await swipe(...[...from,...to].map(v=>.5+v/400))
    await page.waitForTimeout(410)
    const count=Number(await page.locator('#scale-cut').getAttribute('data-pieces'))
    assert.ok(count>=20,'Too few pieces '+count)
    await shot('many')
    await dial.press('BracketLeft')
    await expect(page.locator('.size')).toContainText('选中块')
    await dial.press('Enter')
    await expect(page.locator('.closeup')).toBeVisible()
    await click('.reset')
    const samples=await page.evaluate(()=>window.cutSfx)
    assert.ok(samples.some(n=>n>.35) && samples.some(n=>n<.30))
    assert.equal(await page.evaluate(()=>window.cutSfx.length-window.mutedStart),8)
    console.log('8 consecutive swipes',count,'pieces, audio events',samples.length)
    await page.reload()
    await expect(page.locator('.hint strong')).toContainText('划过小岛')
    assert.deepEqual(errors, [])
    console.log(phone ? 'Touch, reduced motion' : 'Mouse, full motion', { first, second, final }, 'No external requests')
    await page.close()
  }
  // Repeat the same diagonal cut, changing only which half we choose.
  // Freeze animation time to sample the actual rendered marker and zoom.
  const view = await browser.newPage({
    offline: true, locale: 'zh-CN', viewport: { width: 400, height: 740 }, deviceScaleFactor: 1,
    isMobile: true, hasTouch: true,
  })
  await view.clock.install()
  await view.route('https://cut.test/scale-cut/', route => route.fulfill({ body: html, contentType: 'text/html' }))
  await view.goto('https://cut.test/scale-cut/')
  await view.locator('.dial').waitFor()
  await view.clock.pauseAt(new Date(await view.evaluate(() => Date.now() + 800)))
  const field = await view.locator('.dial').boundingBox()
  assert.equal(field.width, 400)
  const stroke = { from: [-128,140], to: [140,-152] }
  const cut = slice(island, stroke)
  const cdp = await view.context().newCDPSession(view)
  function touch(type, p) {
    const touchPoints = p ? [{ x: field.x + 200 + p[0], y: field.y + 200 + p[1] }] : []
    return cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  }
  async function swipeLine({from,to}) {
    await touch('touchStart', from)
    await touch('touchMove', to)
    await touch('touchEnd')
    await view.clock.fastForward(600)
  }
  async function marker(piece, name, aim) {
    const pivot = pose(piece).project(beachPoint(piece,aim),1.6)
    const color = await view.locator('.closeup').evaluate((e, [x, y]) =>
      [...e.getContext('2d').getImageData(Math.floor(x), Math.floor(y), 1, 1).data],
      [field.x + 200 + pivot[0], field.y + 200 + pivot[1]])
    assert.ok(color[0] > 250 && color[1] > 250 && color[2] >= 215 && color[3] === 255, name + ' ' + color)
    console.log(name, 'beach marker', pivot.map(n => n.toFixed(1)))
    if (save && ['north','south','third'].includes(name)) {
      let last = 0
      for (const ms of [180, 1150, 1760, 2240]) {
        await view.clock.fastForward(ms - last)
        last = ms
        await view.screenshot({ path: proofs + '/' + name + '-' + ms + '.jpg', quality: 91, animations: 'disabled', clip: field })
      }
    }
    await view.locator('.reset').evaluate(e => e.click())
  }
  for (const [selector, side, name] of [['.share:first-child', 0, 'north'], ['.share:last-child', 1, 'south'], ['.next', 1, 'auto'], ['.share:last-child', 2, 'third']]) {
    await swipeLine(stroke)
    let pieces = split(cut)
    if (side===2) {
      const second = {from:[0,0],to:[140,135]}
      await swipeLine(second)
      pieces = plan(pieces,second,0).splits[0].pair
    }
    const button = await view.locator(selector).boundingBox()
    await view.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2)
    await marker(pieces[side ? 1 : 0],name)
  }
  // This point is on the exposed rock wall, outside the flat footprint.
  const wall = [20,-8]
  await swipeLine(horizontal(8,-180,180))
  assert.equal(hit(level,wall),undefined)
  await touch('touchStart', wall)
  await touch('touchEnd')
  await marker(level[0],'rock wall',pose(level[0]).local(wall))
  // Only 70 ms between cuts, shorter than even the quickest opening.
  for (const {from,to} of grid.slice(0,5)) {
    await touch('touchStart',from)
    await touch('touchMove',to)
    await touch('touchEnd')
    await view.clock.fastForward(70)
  }
  await view.clock.fastForward(450)
  assert.equal(await view.locator('#scale-cut').getAttribute('data-pieces'),'11')
  assert.ok(await view.locator('.results').isHidden())
  const aim=pose(central).project(central.center)
  await touch('touchStart',aim)
  await touch('touchEnd')
  assert.ok(await view.locator('.closeup').isVisible())
  // The light appears on this very chip. Allow the surface height to
  // displace the marker from its projection on the flat reference plane.
  const lit = await view.locator('.closeup').evaluate((e,[x,y])=>{
    const pixels = e.getContext('2d').getImageData(x-11,y-11,23,23).data
    for(let i=0;i<pixels.length;i+=4)
      if(pixels[i]>250 && pixels[i+1]>250 && pixels[i+2]>=215 && pixels[i+3]===255) return true
    return false
  },[field.x+200+aim[0],field.y+200+aim[1]])
  assert.ok(lit)
  let last=0
  for (const ms of [180,1150,1760,2240]) {
    await view.clock.fastForward(ms-last)
    last=ms
    if (save) await view.screenshot({ path:proofs+'/rock-'+ms+'.jpg',quality:91,animations:'disabled',clip:field })
  }
  await view.clock.fastForward(800)
  assert.match(await view.locator('.hint p').innerText(),/岩层/)
  console.log('70 ms swipes, 11 pieces, inland quartz and marker OK')
  await view.close()
} finally {
  await browser.close()
}
