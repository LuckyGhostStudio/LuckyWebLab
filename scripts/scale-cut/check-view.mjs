// Exercise the built files with real wheel and pointer events, offline.
import { chromium, expect } from '@playwright/test'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { zoomAt } from '../../src/lab/scale-cut/view.ts'

const proofs=process.argv.includes('--proof')?'docs/design/scale-cut/prototype-06':'offline/view-check'
mkdirSync(proofs,{recursive:true})
let view={k:1,x:0,y:0}
for(const d of [-110,-100,-280,140,350]){
  const [x,y]=[65,-34]
  const local=[(x-view.x)/view.k,(y-view.y)/view.k]
  view=zoomAt(view,[x,y],d)
  assert.ok(Math.abs(view.k*local[0]+view.x-x)<1e-5)
  assert.ok(Math.abs(view.k*local[1]+view.y-y)<1e-5)
}
const browser=await chromium.launch(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
try {
for (const space of [true,false]){
  const page=await browser.newPage({viewport:{width:1366,height:800},offline:true,locale:'zh-CN',
    reducedMotion:space?'no-preference':'reduce'})
  const url='https://cut.test/chapters/zoom/'
  const html=readFileSync('offline/scale-cut/'+(space?'universe/':'')+'index.html')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url)errors.push(r.url())})
  await page.route(url,r=>r.fulfill({body:html,contentType:'text/html'}))
  await page.goto(url)
  const canvas=page.locator('.dial'),fit=page.locator('.fit'),main=page.locator('main')
  const shares=page.locator('.share')
  await canvas.waitFor()
  const base=await canvas.boundingBox()
  const model=async(x,y)=>{
    const b=await canvas.boundingBox()
    return {x:b.x+(x+200)*b.width/400,y:b.y+(y+200)*b.height/400}
  }
  const at=async (point)=>page.mouse.move(point.x,point.y)
  const zoom=async (point,delta)=>{
    await at(point)
    await page.mouse.wheel(0,delta)
    await page.waitForTimeout(space?490:100)
  }
  async function snap(name) {
    await page.screenshot({path:proofs+'/'+name+'.jpg',quality:95})
  }
  async function cut(a,b){
    await at(a)
    await page.mouse.down()
    await page.mouse.move(b.x,b.y,{steps:3})
    await page.mouse.up()
    await expect(main).toHaveAttribute('data-pieces','2')
    await expect(shares.first()).toBeVisible()
    await page.waitForTimeout(260)
  }
  const target=await model(75,-67)
  await zoom(target,-200)
  const projected=await model(75,-67)
  assert.ok(Math.hypot(projected.x-target.x,projected.y-target.y)<1,'cursor anchor')
  const ratio=async()=>(await canvas.boundingBox()).width/base.width
  assert.ok(Math.abs(await ratio()-Math.exp(.38))<.002)
  const box=await canvas.boundingBox()
  const ctrl=await canvas.evaluate(e=>e.dispatchEvent(new WheelEvent('wheel',{ctrlKey:true,deltaY:-100,bubbles:true,cancelable:true})))
  assert.ok(ctrl,'leave browser zoom available')
  assert.deepEqual(await canvas.boundingBox(),box)
  await cut(await model(-177,0),await model(177,0))
  const values=await shares.allTextContents()
  if(space) assert.deepEqual(values,['50.0%','50.0%'])
  await zoom(await model(30,-60),220)
  await zoom(await model(0,0),240)
  assert.ok(await ratio()<.75)
  await fit.click()
  await expect(fit).toBeHidden()
  assert.ok(Math.abs(await ratio()-1)<.001)
  assert.deepEqual(await shares.allTextContents(),values)
  await expect(main).toHaveAttribute('data-pieces','2')
  // Clicking a magnified piece uses its real on-screen geometry.
  await zoom(await model(-54,-66),-250)
  const pivot=await model(-54,-66)
  await page.mouse.click(pivot.x,pivot.y)
  await expect(main).toHaveClass(/diving/)
  await expect(page.locator('h1')).toHaveText(space?'螺旋星系':'一粒沙')
  assert.ok(Math.abs(await ratio()-1)<.001)
  if(space) {
    await snap('galaxy')
    const stats=await canvas.evaluate(c=>{
      const ctx=c.getContext('2d')
      const data=ctx.getImageData(0,0,c.width,c.height).data
      let feather=0
      for(let i=3;i<data.length;i+=4)if(data[i]>5 && data[i]<160)feather++
      return feather/(c.width*c.height)
    })
    assert.ok(stats>.035,'soft edge')
    console.log('Translucent coverage',stats)
  }
  const focus=await model(30,0)
  await zoom(focus,-300)
  await zoom(focus,-300)
  assert.ok(Math.abs(await ratio()-3)<.002)
  if(space) await snap('magnified')
  // A vertical swipe from top to bottom reaches a model larger than the screen.
  const {x}=await model(0,0)
  await cut({x,y:4},{x,y:796})
  const cutValues=await shares.allTextContents()
  await fit.click()
  await expect(fit).toBeHidden()
  await page.waitForTimeout(170)
  assert.deepEqual(await shares.allTextContents(),cutValues)
  if(space)await snap('split')
  await page.locator('.retry').click()
  await expect(main).toHaveAttribute('data-pieces','1')
  await zoom(await model(-31,30),-240)
  await page.locator('.reset').click()
  assert.ok(Math.abs(await ratio()-1)<.001)
  await expect(main).toHaveAttribute('data-pieces','1')
  assert.deepEqual(errors,[])
  console.log(space?'Universe':'Island',values,cutValues,'selection, limits, reset and exact alignment OK')
  await page.close()
}
} finally {await browser.close()}
