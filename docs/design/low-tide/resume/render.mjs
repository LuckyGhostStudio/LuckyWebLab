// Isolated design proofs with the game’s actual title, calendar and controls.
// Run from the repository root after build:studio. See README for font preparation.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const local = file => new URL(file, import.meta.url)
const css = await readFile(local('proof.css'), 'utf8')
const extra = await readFile(process.argv[2])
const bird = await readFile(local('gull.png'))
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ viewport: {width: 1000, height: 750}, reducedMotion: 'reduce', offline: true })
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    assert.equal(url.origin, 'https://proof.test')
    if (url.pathname === '/proof.ttf') return route.fulfill({body: extra, contentType:'font/ttf'})
    if (url.pathname === '/gull.png') return route.fulfill({body: bird, contentType:'image/png'})
    return route.fulfill({path:'dist-studio/' + (url.pathname.slice(1) || 'index.html')})
  })
  // Only this throwaway browser context gets the legacy chapter unlock.
  await page.addInitScript(() => localStorage.setItem('low-tide.next-route.v1','alternate'))
  await page.goto('https://proof.test/#/arcade/low-tide')
  await page.locator('.tide-bracket').waitFor()
  const sea = await page.locator('.tide-title').evaluate(el => el.style.backgroundImage)
  await page.locator('.tide-how').click()
  const paper = await page.locator('.tide-instructions .tide-paper').evaluate(el => el.outerHTML)
  await page.getByRole('button',{name:'回标题'}).click()
  await page.locator('.tide-start').click()
  await page.locator('.tide-calendar').waitFor()
  await page.addStyleTag({content:css})
  await page.evaluate(({sea,paper}) => {
    const calendar = document.querySelector('.tide-calendar')
    const board = document.createElement('div')
    board.className = 'tide-board study'
    document.body.append(board)
    document.getElementById('root').style.display = 'none'
    const brush = calendar.querySelector('.tide-brush svg').outerHTML
    const controls = calendar.querySelector('.tide-settings').outerHTML + calendar.querySelector('.tide-sound').outerHTML
    const home = calendar.querySelector('.tide-home').outerHTML
    const primary = (text='接着玩') => '<button class="go"><span class="tide-brush">'+brush+text+'</span></button>'
    const restart = '<button class="reset">从头开始</button>'
    const tape = '<svg class="tape" viewBox="0 0 168 44"><path d="M4 3L48 4L95 2L165 3L162 10L166 17L163 24L166 33L163 41L91 40L1 42L5 35L2 28L6 21L2 16L6 9Z" fill="#d97159" stroke="#8b4636" stroke-width="1.2"/><path d="M10 11L157 10M9 34L157 33" stroke="#ffebc7" stroke-width="2.5" stroke-dasharray="8 6"/></svg>'
    const waves = '<svg class="waves" viewBox="0 0 280 35"><path d="M9 17Q29 25 48 12Q71 27 94 12Q115 25 138 11Q164 26 185 12Q208 25 230 12Q250 24 271 16" stroke="#50908e" stroke-width="5" fill="none" stroke-linecap="round"/></svg>'
    const level = '<div class="which">第一天 · 第三关</div><div class="place">落日湾</div>'
    const bird = '<div class="sleep"><img src="/gull.png"/><svg viewBox="0 0 440 160" fill="none" stroke="#589b9d" stroke-width="4" stroke-linecap="round"><path d="M18 114Q41 119 56 113M51 135Q79 140 103 134M149 148Q174 153 193 149M255 151L285 150M347 132Q367 137 401 129M389 107L427 105"/><path stroke="#43352d" stroke-width="3.5" d="M367 52L384 49L372 65L390 62M391 21L412 17L399 38L420 34"/></svg></div>'
    const ribbon = '<svg viewBox="0 0 435 83" preserveAspectRatio="none"><path d="M5 6Q30 5 58 6L118 4Q187 7 254 4L330 6L390 4L431 6Q417 29 408 41L429 77L376 76Q330 79 270 77L161 76L114 79Q65 76 5 78L6 48Z" fill="var(--flag)" stroke="#483328" stroke-width="2.7" stroke-linejoin="round"/><path d="M20 11L19 72" stroke="#77634e" stroke-dasharray="6 5" stroke-width="2.4"/></svg>'
    function calendarCopy() {
      const copy = calendar.cloneNode(true)
      const sources = calendar.querySelectorAll('canvas')
      copy.querySelectorAll('canvas').forEach((c,i) => c.getContext('2d').drawImage(sources[i],0,0))
      return copy
    }
    window.drawProof = (variant,view) => {
      board.replaceChildren()
      board.className = 'tide-board study '+variant+' '+view
      const sheet = calendarCopy()
      if (view === 'note' && variant === 'A') {
        board.innerHTML = '<section class="tide-title" style="background-image:'+sea.replaceAll('"',"'")+'">'+controls+
          '<div class="memo">'+paper+tape+level+waves+primary()+'<div class="links">'+restart+'<button>回标题</button></div></div></section>'
      } else if (view === 'note') {
        // Calendar normally hides the gap between the two mooring lines.
        sheet.querySelector('.tide-book').remove()
        sheet.insertAdjacentHTML('beforeend','<svg class="mooring" viewBox="0 0 1448 1086" stroke-linecap="round" fill="none"><path d="M448 1005Q723 1046 1013 1013" stroke="#403530" stroke-width="17"/><path d="M446 1005Q723 1046 1015 1012" stroke="#f2d8a2" stroke-width="10"/></svg>')
        sheet.querySelector('.tide-turn').remove()
        sheet.insertAdjacentHTML('beforeend','<div class="memo">'+paper+tape+bird+level+primary()+restart+'</div>')
        board.append(sheet)
      } else {
        const first = view==='shop'
        sheet.querySelector('.tide-book').dataset.day = first ? '1' : '2'
        sheet.querySelector('.tide-turn').className = 'tide-turn '+(first?'next':'prev')
        sheet.querySelector('.tide-turn').lastChild.textContent = first?'第二天':'第一天'
        const leaf = sheet.querySelector(first?'.day-1':'.day-2')
        leaf.inert = false
        leaf.querySelector('button').remove()
        const label = first ? '第三关前 · 小卖部' : '第三关 · 沉船滩'
        leaf.insertAdjacentHTML('beforeend','<div class="marker">'+ribbon+'<span>'+label+'</span></div>'+primary()+restart)
        board.append(sheet)
        if(view==='confirm') {
          board.insertAdjacentHTML('beforeend','<div class="veil"></div><div class="memo">'+paper+tape+
            '<div class="question">从第一关开始？</div><div class="hint">第二天的进度会被替换。</div><div class="answers">'+primary('取消')+restart+'</div></div>')
        }
      }
    }
  },{sea,paper})
  const client = await page.context().newCDPSession(page)
  await client.send('DOM.enable')
  await client.send('CSS.enable')
  const {root} = await client.send('DOM.getDocument')
  const board = page.locator('.study')
  for (const w of [1000, 320, 375]) {
    await page.setViewportSize({width:w,height:Math.ceil(w*.75)})
    await page.mouse.move(1,1)
    for (const variant of ['A','B']) {
      for (const view of ['note','calendar','shop','confirm']) {
        if (variant==='A' && view==='confirm') continue
        await page.evaluate(async data => {
          window.drawProof(...data)
          await Promise.all(Array.from(document.querySelectorAll('.study img'),img => img.decode()))
          await document.fonts.ready
          await new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        },[variant,view])
        const selector = '.study :is(.go .tide-brush,.reset,.links button,.marker span,.place,.which,.question,.hint,.tide-home)'
        const {nodeIds} = await client.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector})
        assert(nodeIds.length)
        for (const nodeId of nodeIds) {
          const {fonts} = await client.send('CSS.getPlatformFontsForNode',{nodeId})
          assert(fonts.length && fonts.every(font=>font.isCustomFont),JSON.stringify(fonts))
        }
        const bad = await board.evaluate(el => {
          const rect=el.getBoundingClientRect()
          return [...el.querySelectorAll('.go,.reset,.links button,.marker span,.place,.which,.hint,.question')].filter(item=>{
            const r=item.getBoundingClientRect()
            return item.scrollWidth>item.clientWidth+1 || r.left<rect.left || r.top<rect.top || r.right>rect.right || r.bottom>rect.bottom
          }).map(item=>item.textContent)
        })
        assert.deepEqual(bad,[],variant+' '+view+' '+w+' overflow '+bad)
        if (w===320) continue
        const name = variant+'-'+view+(w===375?'-mobile':'')+'.jpg'
        await board.screenshot({path:local(name).pathname,quality:94})
        console.log(name)
      }
    }
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
