// Full standalone route, offline, with a deterministic animation clock.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFileSync,existsSync,mkdirSync } from 'node:fs'
import { inside, pose, stroke, whole, separate } from '../../src/lab/scale-cut/pieces.ts'
import { spiral, web } from '../../src/lab/scale-cut/space/shapes.ts'
import { anchor } from '../../src/lab/scale-cut/space/anchors.ts'

const html=readFileSync('offline/scale-cut/universe/index.html')
const proof=process.argv.includes('--proof')
const folder=proof?'docs/design/scale-cut/prototype-07':'offline/journey-check'
mkdirSync(folder,{recursive:true})
const half=stroke([whole(web)],{from:[-190,0],to:[190,0]},0).splits[0].pair.find(p=>p.center[1]>0)
const cloud=pose(half).project([106,36])
const local=pose(half).project(anchor(half,[],cloud))
assert.ok(Math.hypot(local[0]-cloud[0],local[1]-cloud[1])<1,'stay near the tap when no water is visible')
for(const shape of [spiral,web]){
  let board=[whole(shape)],count=0
  for(let i=0;i<75;i++){
    const a=1.73*i, z=(i*29)%220-110
    const at=t=>[t*Math.cos(a)-z*Math.sin(a),t*Math.sin(a)+z*Math.cos(a)]
    const next=stroke(board,{from:at(-220),to:at(220)},0)
    board=separate(board,next)
    for(const split of next.splits)for(const p of split.pair){
      for(const aim of [undefined,[120,-83],[-110,58]]){
        const light=anchor(p,[],aim,[],shape===spiral)
        assert.ok(inside(p.polygon,light),'no point outside its piece')
        assert.ok(pose(p).project(light).every(n=>Math.abs(n)<200))
        count++
      }
    }
  }
  console.log(shape===web?'Planet':'Galaxy',board.length,'pieces',count,'interior checks')
}

const browser=await chromium.launch(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
try {
for(const mobile of [true,false]){
  const width=mobile?390:1366,height=mobile?844:800
  const page=await browser.newPage({viewport:{width,height},locale:'zh-CN',hasTouch:mobile,isMobile:mobile,
    deviceScaleFactor:mobile?2:1,offline:true,reducedMotion:'no-preference'})
  const url='https://journey.test/nested/scale-cut/universe/'
  const errors=[]
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  page.on('request',r=>{if(!r.url().startsWith(url))errors.push(r.url())})
  await page.route(url+'**',r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.clock.install()
  await page.goto(url)
  const dial=page.locator('.dial')
  await dial.waitFor()
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+500)))
  const wait=ms=>page.clock.fastForward(ms)
  const root=page.locator('main')
  const cdp=await page.context().newCDPSession(page)
  async function gesture(from,to){
    const box=await dial.boundingBox()
    const pos=([x,y])=>({x:box.x+box.width*(200+x)/400,y:box.y+box.height*(200+y)/400})
    const start=pos(from),end=to&&pos(to)
    if(mobile){
      const event=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
      await event('touchStart',start)
      if(end)await event('touchMove',end)
      await event('touchEnd')
    } else {
      await page.mouse.move(start.x,start.y)
      await page.mouse.down()
      if(end)await page.mouse.move(end.x,end.y)
      await page.mouse.up()
    }
  }
  async function cut(y=0,dy=0){
    const before=Number(await root.getAttribute('data-pieces'))
    await gesture([-181,y+dy],[181,y-dy])
    await wait(620)
    assert.ok(Number(await root.getAttribute('data-pieces'))>before)
  }
  async function check(kind){
    assert.equal(await root.getAttribute('data-stage'),kind)
    assert.equal(await root.getAttribute('data-pieces'),'1')
    assert.equal(await page.locator('.closeup').isVisible(),false)
    assert.ok(await dial.evaluate(c=>{
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let n=0
      for(let i=3;i<d.length;i+=16)if(d[i]>60)n++
      return n>c.width*c.height*.03
    }),'scene is visible')
    console.log(width,kind)
  }
  const click=s=>page.locator(s).evaluate(b=>b.click())
  const snap=async name=>{
    const keep=mobile?['orbit-210','orbit-1600','orbit-2750','chips','descent-210','descent-1430','descent-1990','island']
      :['planet','core','mantle','chips']
    if(proof && !keep.includes(name))return
    await page.screenshot({path:folder+'/'+width+'-'+name+'.jpg',quality:94,animations:'disabled'})
  }
  async function frames(label,ms){
    let last=0
    for(const t of ms){
      await wait(t-last)
      last=t
      assert.ok(await page.locator('.closeup').isVisible())
      await snap(label+'-'+t)
    }
    await wait(3700-last)
  }
  await check('web')
  await cut(-12,83)
  await click('.next')
  await wait(3100)
  await check('galaxy')
  await cut(7,43)
  await wait(720)
  await wait(800)
  await snap('spiral-hint')
  await gesture([58,-64])
  await frames('orbit',[210,950,1600,2120,2750])
  await check('planet')
  await snap('planet')
  await cut(0,83)
  assert.deepEqual(await page.locator('.share').allTextContents(),['50.0%','50.0%'])
  await snap('core')
  await wait(710)
  await wait(800)
  await snap('island-hint')
  await click('.retry')
  await wait(400)
  await cut(-93)
  await snap('mantle')
  await gesture([-40,-170],[-40,170])
  await wait(420)
  assert.ok(Number(await root.getAttribute('data-pieces'))>=3)
  await snap('chips')
  await gesture([70,30])
  await frames('descent',[210,980,1430,1990,2570])
  await check('island')
  assert.equal(await dial.evaluate(c=>getComputedStyle(c).outlineStyle),'none')
  await snap('island')
  await cut(-1,26)
  await click('.next')
  await wait(3100)
  await check('grain')
  await cut()
  assert.equal(await page.locator('.next').textContent(),'回到宇宙')
  await click('.next')
  await check('web')
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const id of ['galaxy','planet']){
    await page.goto(url+'?start='+id)
    await dial.waitFor()
    await check(id)
    await cut()
    await click('.share:first-child')
    await wait(1000)
    await check(id==='galaxy'?'planet':'island')
    await click('.reset')
    await check('web')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
} finally {await browser.close()}
