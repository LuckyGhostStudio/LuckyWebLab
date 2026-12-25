// Static layout tests with the real standalone controls. No gestures are changed in the game.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('.',import.meta.url))
const html = await readFile('offline/scale-cut/index.html','utf8')
const {cut,across} = JSON.parse(await readFile('offline/scale-style/shape.json','utf8'))
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {})
try {
  const frames = []
  for (const [width,height] of [[375,740],[1366,800]]) {
    const phone = width===375
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:phone?2:1,offline:true,locale:'zh-CN', reducedMotion:'reduce'})
    await page.route('https://cut.test/',r=>r.fulfill({body:html,contentType:'text/html'}))
    await page.goto('https://cut.test/')
    await page.addStyleTag({content:`
      #scale-cut .dial {border-radius:0;mask-image:radial-gradient(closest-side,black 89%,transparent)}
      #scale-cut .share {font-size:clamp(18px,2.6cqh,24px);min-height:34px; background:#0a2430d4}
      #scale-cut {background:radial-gradient(ellipse 63% 60% at 50% 49%, #147884 4%, #09425b 46%, #061b30 94%)}
    `})
    for(const name of (phone ? ['idle','b','again'] : ['b'])) {
      const src = 'data:image/jpeg;base64,'+(await readFile(dir+name+'.jpg')).toString('base64')
      const shares = name==='b' ? cut.shares : across.stroke.shares
      const pos = name==='b' ? [[31,38],[66,66]] : [[77,52],[49,79]]
      await page.evaluate(async ({src, name, shares, pos})=>{
        const q = s=>document.querySelector(s)
        const img = new Image()
        img.src = src
        await img.decode()
        const c = q('.dial').getContext('2d')
        c.save()
        c.resetTransform()
        c.drawImage(img,0,0,c.canvas.width,c.canvas.height)
        c.restore()
        if(name==='idle') return
        q('.hint').hidden = true
        q('.score').hidden = q('.results').hidden = false
        q('.size').textContent = name==='b' ? '轻点放大，划过再切' : '点一块，放大沙滩'
        q('.score p').textContent = name==='b' ? '距平分差 1.5 个百分点' : '刚切的这块，距平分差 0.1 个百分点'
        q('.retry').textContent = '重切整岛'
        document.querySelectorAll('.share').forEach((button,i)=>{
          button.textContent = (shares[i]/10).toFixed(1)+'%'
          button.style.left = pos[i][0]+'%'
          button.style.top = pos[i][1]+'%'
        })
      },{src,name,shares,pos})
      await page.mouse.move(0,0)
      const shot = await page.screenshot({type:'jpeg',quality:95,animations:'disabled',...(!phone && {path:dir+'desktop.jpg'})})
      if (phone) frames.push(shot.toString('base64'))
    }
    await page.close()
  }
  const page = await browser.newPage({viewport:{width:1161,height:740},offline:true,deviceScaleFactor:1})
  await page.setContent('<style>body{margin:0;display:flex;gap:18px;background:#020f1d}img{width:375px;height:740px}</style>'+frames.map(frame=>'<img src="data:image/jpeg;base64,'+frame+'">').join(''))
  await page.screenshot({path:dir+'phone.jpg',quality:95})
} finally { await browser.close() }
