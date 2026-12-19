// Run after npm run offline:tide. Read the real standalone page, with timed
// clicks only. No game module imports, state injection or edits to the build.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const proof = process.argv.includes('--proof')
const out = resolve('offline/studio-launch',proof ? 'proof' : 'continuous')
const fps = 30, head = 90, last = 1320, start = -1, shop = 1215
const casts = [129,240,350,486,603,702,792,922,1022]
const marks = [-90,-24,-1,0,90,140,164,242,363,400,491,528,612,640,714,812,900,943,975,1022,1028,1030,1050,1090,1134,1164,1240]
await mkdir(out+'/frames', { recursive:true })
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath:'/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({viewport:{width:1440,height:1080},offline:true})
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.setDefaultTimeout(6000)
  await page.clock.install({time:new Date(2026,0,1,10)})
  await page.clock.pauseAt(new Date(2026,0,1,10,1))
  // The browser renders sound to a stereo buffer, aligned to the same clock
  // as the gameplay. Only the recorder resumes offline rendering.
  await page.addInitScript(({frames,fps})=>{
    const rate = 48000
    let ctx, result
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, Math.ceil((frames/fps+1)*rate), rate)
        ctx = this
      }
      resume() { return Promise.resolve() }
    }
    window.audioFrame = async f => {
      const checkpoint = ctx.suspend(f/fps)
      if (result) await OfflineAudioContext.prototype.resume.call(ctx)
      else result = ctx.startRendering()
      await checkpoint
    }
    window.finishAudio = async () => {
      await OfflineAudioContext.prototype.resume.call(ctx)
      const buffer = await result
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      const pcm = new Int16Array(l.length*2)
      for (let i=0;i<l.length;i++) {
        pcm[2*i] = Math.max(-1,Math.min(1,l[i]))*32767
        pcm[2*i+1] = Math.max(-1,Math.min(1,r[i]))*32767
      }
      const bytes = new Uint8Array(pcm.buffer)
      let binary = ''
      for (let i=0;i<bytes.length;i+=16384) binary+=String.fromCharCode(...bytes.subarray(i,i+16384))
      return btoa(binary)
    }
    const startTimes = new WeakMap()
    window.alignCSS = t => {
      for(const a of document.getAnimations()){
        if(!startTimes.has(a)){ a.pause(); startTimes.set(a,t) }
        a.currentTime=t-startTimes.get(a)
      }
    }
  },{frames:last+head,fps})
  await page.route('https://replay.test/',route => route.fulfill({path:'offline/LowTide.html'}))
  await page.goto('https://replay.test/')
  const ready = selector => page.waitForSelector(selector, {state:'attached'})
  await ready('.tide-start')
  await page.evaluate(()=>document.fonts.ready)
  await page.mouse.click(125,195)
  const cdp = await page.context().newCDPSession(page)
  const stamp = frame => Math.round(frame*1000/fps)
  let prev = ''
  for(let f=-head;f<last;f++){
    const index=f+head
    if(index>0){
      await page.evaluate(f=>window.audioFrame(f),index)
      await page.clock.fastForward(stamp(index)-stamp(index-1))
    }
    if(f===start){
      await page.evaluate(()=>document.querySelector('.tide-start').click())
      await ready('.tide-stage canvas')
    }
    if(casts.includes(f)) await page.evaluate(()=>document.querySelector('canvas').click())
    if(f===shop){
      await ready('.tide-ticket.won')
      await page.evaluate(()=>document.querySelector('.tide-accept').click())
      await ready('.tide-shop')
    }
    const state = await page.evaluate(t=>{
      window.alignCSS(t)
      const canvas = document.querySelector('.tide-stage canvas')
      return canvas?.getAttribute('aria-label') ?? document.querySelector('.tide-shop')?.className ?? 'title'
    },stamp(index))
    if(state!==prev){console.log(f,state);prev=state}
    if (f===922) assert.match(state,/余额 770，目标 800，剩余 4 秒/)
    if (f===1022) assert.match(state,/余额 770，目标 800，剩余 1 秒/)
    if (f===1050) assert.match(state,/余额 770，目标 800，剩余 0 秒/)
    if (f===1164) assert.match(state,/余额 1150/)
    if(!proof || marks.includes(f)){
      const { data } = await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96})
      await writeFile(out+'/frames/'+String(index).padStart(4,'0')+'.jpg',Buffer.from(data,'base64'))
    }
  }
  const audio = Buffer.from(await page.evaluate(()=>window.finishAudio()),'base64')
  assert.ok(audio.some(v=>v!==0))
  await writeFile(out+'/game.pcm',audio)
  assert.deepEqual(errors,[])
  if(!proof) await writeFile(out+'/take.json',JSON.stringify({
    fps, total:head+last, levelFrame:head+start, shopFrame:head+shop,
  }))
}finally{await browser.close()}
