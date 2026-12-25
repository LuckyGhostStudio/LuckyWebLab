// Run from the repository root with Node 24, after scripts/build-scale-cut.mjs.
import { chromium, expect } from '@playwright/test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, mkdirSync } from 'node:fs'
import { web, spiral } from '../../src/lab/scale-cut/space/shapes.ts'
import { anchor, scan } from '../../src/lab/scale-cut/space/anchors.ts'
import { separate, stroke, whole, inside, pose } from '../../src/lab/scale-cut/pieces.ts'
import { stardust } from '../../src/lab/scale-cut/sound.ts'

const html=readFileSync('offline/scale-cut/universe/index.html','utf8')
const path=process.argv.includes('--proof') ? 'docs/design/scale-cut/prototype-05' : 'offline/space-check'
mkdirSync(path,{recursive:true})
const lines=[[-Math.atan2(.6,.8),-.066*146],...[ [49,-40],[96,63],[12,-66],[65,56],[-33,75],[5,74],[-76,104],[32,18],[-53,-67] ].map(([a,d])=>[a*Math.PI/180,d])]
const makeLine=([a,d])=>{
  const pos=t=>{
    // Keep both endpoints on a screen whose full width equals the dial.
    while(Math.abs(t*Math.cos(a)-d*Math.sin(a))>190)t*=.98
    return [t*Math.cos(a)-d*Math.sin(a),t*Math.sin(a)+d*Math.cos(a)]
  }
  return {from:pos(-205),to:pos(205)}
}
for(const shape of [web,spiral]){
  const body=whole(shape)
  let pieces=[body]
  for(const [i,args] of lines.entries()){
    const line=makeLine(args)
    const step=stroke(pieces,line,0)
    if(shape===web && !i)assert.deepEqual(step.splits[0].cut.shares,[458,542])
    pieces=separate(pieces,step)
    assert.ok(Math.abs(body.area-pieces.reduce((s,p)=>s+p.area,0))<.001)
    if(shape===web)for(const p of pieces) {
      for(const aim of [p.center,[130,-70],[-25,112]]) {
        assert.ok(inside(p.polygon,anchor(p,web,aim)))
      }
    }
  }
  if(shape===web)assert.equal(pieces.length,26)
  console.log('Model',shape===web?'web':'spiral',pieces.length)
  for(const rate of [44100,48000]) {
    const samples=stardust(shape===spiral,false,rate)
    const peak=samples.reduce((m,v)=>Math.max(m,Math.abs(v)),0)
    assert.ok(peak>.25 && peak<1 && samples[0]===0)
  }
}
const browser=await chromium.launch(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
try {
  for(const phone of process.argv.includes("--markers") ? [] : [true,false]){
    const width=phone?375:1366, height=phone?812:800
    const page=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone,
      deviceScaleFactor:phone?2:1,locale:'zh-CN',offline:true})
    const bad=[]
    const url=phone?'https://cut.test/lab/chapter/first/':'https://cut.test/scale-cut/universe/'
    page.on('pageerror',e=>{bad.push(e.message);console.error(e.message)})
    page.on('request',r=>{if(r.url()!==url)bad.push(r.url())})
    await page.route(url,r=>r.fulfill({body:html,contentType:'text/html'}))
    await page.addInitScript(()=>{
      window.cutAudio=[]
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args) {
        window.cutAudio.push(this.buffer.duration)
        return start.apply(this,args)
      }
    })
    await page.goto(url)
    const root=page.locator('main'), dial=page.locator('.dial'), first=page.locator('.share').first()
    const scene=text=>expect(page.locator('h1')).toHaveText(text)
    const count=n=>expect(root).toHaveAttribute('data-pieces',String(n))
    await scene('可观测宇宙')
    const client=await page.context().newCDPSession(page)
    async function point([u,v]) {
      const box=await dial.boundingBox()
      return {x:box.x+(200+u)*box.width/400, y:box.y+(200+v)*box.height/400}
    }
    async function swipe({from,to},cancel=false) {
      const a=await point(from),b=await point(to)
      if(phone) {
        const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
        await touch('touchStart',a)
        await touch('touchMove',b)
        await touch(cancel?'touchCancel':'touchEnd')
      }else{
        await page.mouse.move(a.x,a.y)
        await page.mouse.down()
        await page.mouse.move(b.x,b.y,{steps:3})
        if(cancel)await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
        await page.mouse.up()
      }
    }
    async function tap(xy) {
      const {x,y}=await point(xy)
      await (phone?page.touchscreen.tap(x,y):page.mouse.click(x,y))
    }
    async function snap(name) {
      const bounds=await page.evaluate(()=>[...document.querySelectorAll('button,.size,h1,.field,.hint,.score')]
        .filter(e=>e.offsetWidth).filter(e=>{
          const r=e.getBoundingClientRect()
          return r.x<-.1 || r.y<-.1 || r.right>innerWidth+.1 || r.bottom>innerHeight+.1
        }).map(e=>e.className))
      assert.deepEqual(bounds,[])
      await page.screenshot({path:path+'/'+width+'-'+name+'.jpg',quality:94})
    }
    await snap('web')
    // Check actual luminous knots from the rendered web on both sides.
    const colors=await dial.evaluate(e=>{
      const tile=document.createElement('canvas')
      tile.width=tile.height=400
      const ctx=tile.getContext('2d')
      ctx.drawImage(e,0,0,400,400)
      return [...new Uint32Array(ctx.getImageData(0,0,400,400).data.buffer)]
    })
    const knots=scan({width:400,pixels:Uint32Array.from(colors)})
    assert.ok(knots.length>20)
    for (const p of stroke([whole(web)],makeLine(lines[0]),0).splits[0].pair) {
      const light=anchor(p,knots)
      assert.ok(inside(p.polygon,light) && knots.includes(light))
    }
    const opening=makeLine(lines[0])
    await swipe(opening,true)
    await count(1)
    await swipe({from:[-110,0],to:[80,0]})
    await count(1)
    await swipe(opening)
    await count(2)
    await expect(first).toBeVisible()
    await page.waitForTimeout(270)
    await snap('first')
    await expect(page.locator('.share')).toHaveText(['45.8%','54.2%'])
    await expect(page.locator('.score p')).toContainText('4.2 个百分点')
    console.log(width,await page.locator('.share').allTextContents())
    await page.waitForTimeout(820)
    await snap('cue')
    assert.equal(await page.evaluate(()=>window.cutAudio.length),1)
    await tap([-63,-57])
    await expect(root).toHaveClass(/diving/)
    for(const [i,delay] of [245,650,570,480].entries()){
      await page.waitForTimeout(delay)
      await snap('zoom-'+i)
    }
    await scene('螺旋星系')
    await count(1)
    await page.waitForTimeout(330)
    await snap('spiral')
    assert.equal(await dial.evaluate(e=>getComputedStyle(e).outlineStyle),'none')
    await swipe(makeLine([.25,8]))
    await expect(first).toBeVisible()
    await page.waitForTimeout(270)
    await snap('spiral-cut')
    await swipe(makeLine([1.53,28]))
    await page.waitForTimeout(370)
    await snap('spiral-many')
    assert.ok(Number(await root.getAttribute('data-pieces'))>2)
    await page.locator('.next').click()
    await scene('蓝色星球')
    await page.locator('.reset').click()
    await scene('可观测宇宙')
    await count(1)
    await page.emulateMedia({reducedMotion:'reduce'})
    let live=[whole(web)]
    for(const args of lines){
      const line=makeLine(args)
      live=separate(live,stroke(live,line,0))
      await swipe(line)
    }
    await page.waitForTimeout(230)
    await snap('many')
    console.log(width,'after ten',await root.getAttribute('data-pieces'))
    await count(26)
    const chip=live.find(p=>p.area>600 && p.area<1350)
    await tap(pose(chip).project(chip.center))
    await scene('螺旋星系')
    await page.locator('.reset').click()
    await page.locator('.sound').click()
    const samples=await page.evaluate(()=>window.cutAudio.length)
    await swipe(opening)
    await expect(first).toBeVisible()
    assert.equal(await page.evaluate(()=>window.cutAudio.length),samples)
    await page.locator('.retry').click()
    await count(1)
    await expect(page.locator('.hint p')).toContainText('45.8%')
    await dial.focus()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(first).toBeVisible()
    await expect(page.locator('.score p')).toContainText('偏差比上一刀小')
    await page.keyboard.press(']')
    await page.keyboard.press('Enter')
    await scene('螺旋星系')
    await page.locator('.reset').click()
    await swipe({from:[-183,0],to:[183,0]})
    await expect(first).toBeVisible()
    await expect(page.locator('.score p')).toHaveText('正好平分！')
    await page.locator('.next').click()
    await expect(root).toHaveClass(/diving/)
    await page.locator('.reset').click()
    await count(1)
    await scene('可观测宇宙')
    await swipe(opening)
    await expect(first).toBeVisible()
    for (const [w,h] of [[320,568],[844,390],[768,1024],[width,height]]) {
      await page.setViewportSize({width:w,height:h})
      await page.waitForTimeout(135)
      const ok=await page.evaluate(()=>[...document.querySelectorAll('button,.size,h1,.field,.score')].every(e=>{
        if(!e.offsetWidth)return true
        const r=e.getBoundingClientRect()
        return r.left>=-.1 && r.top>=-.1 && r.right<=innerWidth+.1 && r.bottom<=innerHeight+.1
      }))
      assert.ok(ok,'viewport '+w+'x'+h)
    }
    await page.locator('.next').click()
    await scene('螺旋星系')
    await count(1)
    assert.deepEqual(bad,[])
    console.log(width,'small chip, retry, input, mute, reset, continuing, layouts and offline OK')
    await page.close()
  }
  // Freeze the first instant of travel. The flare should light this piece,
  // on the same side of the seam as the tap, including taps on the wall.
  const view=await browser.newPage({viewport:{width:400,height:740},isMobile:true,hasTouch:true,offline:true})
  await view.clock.install()
  await view.route('https://cut.test/stars/',r=>r.fulfill({body:html,contentType:'text/html'}))
  await view.goto('https://cut.test/stars/')
  const dial=view.locator('.dial')
  await dial.waitFor()
  await view.clock.pauseAt(new Date(await view.evaluate(()=>Date.now()+650)))
  const box=await dial.boundingBox()
  assert.equal(box.width,400)
  const cdp=await view.context().newCDPSession(view)
  const tap=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x===undefined?[]:[{x:x+box.x+200,y:y+box.y+200}]})
  for(const [x,y] of [[-77,-73],[65,107],[10,-12]]) {
    await tap('touchStart',-186,0)
    await tap('touchMove',186,0)
    await tap('touchEnd')
    await view.clock.fastForward(510)
    await tap('touchStart',x,y)
    await tap('touchEnd')
    assert.ok(await view.locator('.closeup').isVisible())
    const mark=await view.locator('.closeup').evaluate((e,box)=>{
      const buf=e.getContext('2d').getImageData(box.x,box.y,400,400).data
      const pts=[]
      for(let i=0;i<buf.length;i+=4)if(buf[i]>250 && buf[i+1]>248 && buf[i+2]>212 && buf[i+3]===255)pts.push(i/4)
      if(!pts.length)return null
      const k=pts[Math.floor(pts.length/2)]
      return [k%400-200,Math.floor(k/400)-200]
    },box)
    assert.ok(mark && Math.sign(mark[1])===Math.sign(y) && Math.abs(mark[1])>17)
    if(Math.abs(y)>20)assert.ok(Math.hypot(mark[0]-x,mark[1]-y)<45)
    console.log('Tap',x,y,'flare',mark)
    await view.locator('.reset').evaluate(e=>e.click())
  }
  await view.close()
} finally { await browser.close() }
