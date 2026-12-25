// Node 24. Run from the repository root. Real controls, static art only.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { chromium } from '@playwright/test'
import { shift, slice, labels } from '../../../../src/lab/scale-cut/geometry.ts'
import { pose, whole, stroke, separate } from '../../../../src/lab/scale-cut/pieces.ts'

const dir=fileURLToPath(new URL('.',import.meta.url))
const out=resolve('offline/universe')
const html=readFileSync('offline/scale-cut/index.html','utf8')
const names=['宇宙丝网','琉璃星仪','星尘潮汐']
const letters=['A','B','C']
const offset=-.066, radius=146
const outline=Array.from({length:720},(_,i)=>[radius*Math.cos(i*Math.PI/360),radius*Math.sin(i*Math.PI/360)])
const end=t=>shift([.8*t,-.6*t],[.6,.8],offset*radius)
const cut=slice(outline,{from:end(-182),to:end(182)})
assert.deepEqual(cut.shares,[458,542])
const gap=.211*radius
const shares=cut.shares.map(n=>(n/10).toFixed(1)+'%')
const art=(m,t)=>dir+letters[m].toLowerCase()+'-'+['start','cut','many'][t]+'.jpg'
// Simulate ten swipes on the same silhouette, using the game’s size gates.
let pieces=[whole(outline)]
const lines=[[-Math.atan2(.6,.8)*180/Math.PI,offset*radius],[49,-40],[96,63],[12,-66],
  [65,56],[-33,75],[5,74],[-76,104],[32,18],[-53,-67]]
for(const [angle,d] of lines){
  const x=Math.cos(angle*Math.PI/180),y=Math.sin(angle*Math.PI/180)
  const tip=t=>[x*t-y*d,y*t+x*d]
  const split=stroke(pieces,{from:tip(-220),to:tip(220)},0)
  assert.ok(split.splits.length)
  pieces=separate(pieces,split)
}
assert.equal(pieces.length,26)
const model=[pieces.length,...pieces.flatMap(piece=>{
  const {tx,ty,a,b,d,zx,zy}=pose(piece)
  assert.ok(!b && a===d)
  return [tx/radius,ty/radius,a,zx,zy,piece.planes.length,
    ...piece.planes.flatMap(p=>[...p.normal,p.offset/radius])]
})].join(' ')
const uri=file=>'data:image/jpeg;base64,'+readFileSync(file).toString('base64')
mkdirSync(out,{recursive:true})
if (!process.argv.includes('--layout')) {
  execFileSync('g++',['-std=c++17','-O3','-ffast-math','-fopenmp',dir+'sky.cpp','-o',out+'/sky'])
  for (const m of [0,1,2]) for(const t of [0,1,2]){
    const file=out+'/'+m+t+'.ppm'
    if(t===2)execFileSync(out+'/sky',[m,1440,0,offset,file,'many'],{input:model})
    else execFileSync(out+'/sky',[m,1440,t,offset,file])
    execFileSync('convert',[file,'-sampling-factor','4:4:4','-quality','95',art(m,t)])
  }
}
const browser=await chromium.launch(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{})
async function board(content,css,width,height,filename,ratio=1){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:ratio,offline:true,locale:'zh-CN'})
  await p.setContent('<meta charset="utf-8"><style>body{margin:0;background:#0b0f1b;color:#fff}img{display:block}'+css+'</style>'+content)
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  assert.equal(await p.evaluate(()=>document.body.scrollHeight),height)
  await p.screenshot({path:dir+filename,quality:96})
  await p.close()
}
try {
  const header=names.map((n,i)=>'<h2><b>'+letters[i]+'</b>'+n+'</h2>').join('')
  const legend='h2{display:flex;gap:14px;align-items:center;justify-content:center;font:700 26px/1 "Noto Serif CJK SC";margin:0;letter-spacing:.1em;color:#f8f2e6}b{font:italic 600 30px Georgia,serif;color:#ffdb93}'
  const cells=[0,1].flatMap(t=>letters.map((_,m)=>'<img src="'+uri(art(m,t))+'">')).join('')
  await board(header+cells,legend+'body{display:grid;grid-template-columns:repeat(3,480px);grid-template-rows:80px 480px 480px}img{width:480px;height:480px;mask-image:linear-gradient(transparent,black 5%,black 95%,transparent)}',
    1440,1040,'compare.jpg',1.5)
  const many=letters.map((_,m)=>'<img src="'+uri(art(m,2))+'">').join('')
  await board(header+many,legend+'body{display:grid;grid-template-columns:repeat(3,480px);grid-template-rows:80px 480px}img{width:480px;height:480px}',
    1440,560,'many.jpg',1.5)
  const phones=[[],[]]
  for(const [w,h] of [[375,780],[1366,800]]){
    const mobile=w===375
    const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:mobile?2:1,offline:true,
      locale:'zh-CN',reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('https://cut.test/',r=>r.fulfill({body:html,contentType:'text/html'}))
    await page.goto('https://cut.test/')
    await page.locator('.dial').waitFor()
    await page.addStyleTag({content:`
      #scale-cut{background:radial-gradient(ellipse farthest-side at 50% 48%,#10152b,#0b0f1a 74%,#080c17)}
      #scale-cut .dial{border-radius:0;mask-image:radial-gradient(closest-side,black 89%,transparent 101%)}
      #scale-cut .share{background:#071022eb}
      #scale-cut .share:first-child{color:#c0eaff;border-color:#badeff99}
    `})
    await page.evaluate(()=>{
      const q=s=>document.querySelector(s)
      const sea=q('.sea'), ctx=sea.getContext('2d')
      ctx.resetTransform()
      ctx.clearRect(0,0,sea.width,sea.height)
      let seed=23
      const r=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      for(let i=0;i<sea.width*sea.height/530;i++){
        ctx.fillStyle=r()<.85?'#b9d0f8':'#ffddaf'
        ctx.globalAlpha=r()**2*.62
        ctx.beginPath()
        ctx.arc(r()*sea.width,r()*sea.height,r()**4*1.22+.28,0,7)
        ctx.fill()
      }
      q('h1').textContent='可观测宇宙'
      q('.hint strong').textContent='划过星空，试着平分它'
      q('.retry').textContent='重新切割'
      q('.score p').textContent='距平分差 4.2 个百分点'
    })
    for(const t of [0,1]){
      const b=await page.evaluate(({t,shares})=>{
        const q=s=>document.querySelector(s)
        q('.size').textContent=t?'轻点放大，划过再切':'直径约 930 亿光年'
        q('.hint').hidden=!!t
        q('.score').hidden=q('.results').hidden=!t
        const pair=[...document.querySelectorAll('.share')]
        pair.forEach((e,i)=>{e.textContent=shares[i]})
        return [q('.dial').offsetWidth,Math.max(...pair.map(e=>e.offsetWidth)),pair[0].offsetHeight]
      },{t,shares})
      const pos=labels(cut,gap,(b[1]/2+3)*400/b[0],(b[2]/2+3)*400/b[0])
      for(const m of [0,1,2]){
        const bounds=await page.evaluate(async({src,pos})=>{
          const img=new Image()
          img.src=src
          await img.decode()
          const c=document.querySelector('.dial').getContext('2d')
          c.save()
          c.resetTransform()
          c.drawImage(img,0,0,c.canvas.width,c.canvas.height)
          c.restore()
          document.querySelectorAll('.share').forEach((e,i)=>{
            e.style.left=50+pos[i][0]/4+'%'
            e.style.top=50+pos[i][1]/4+'%'
          })
          return [...document.querySelectorAll('h1,.size,button,.hint,.score,.field')]
            .filter(e=>e.offsetWidth).filter(e=>{
              const r=e.getBoundingClientRect()
              return r.left<0 || r.right>innerWidth || r.top<0 || r.bottom>innerHeight
            }).map(e=>e.className)
        },{src:uri(art(m,t)),pos})
        assert.deepEqual(bounds,[])
        const shot=await page.screenshot({type:'jpeg',quality:95,animations:'disabled',
          ...(!mobile && {path:art(m,t).replace('.jpg','-desktop.jpg')})})
        if(mobile)phones[t].push('<img src="data:image/jpeg;base64,'+shot.toString('base64')+'">')
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  for(const t of [0,1]){
    await board(header+phones[t].join(''),legend+'body{display:grid;grid-template-rows:68px 780px;grid-template-columns:repeat(3,375px);column-gap:12px;background:#10172b}img{width:375px;height:780px}h2{font-size:21px}b{font-size:24px}',
      1149,848,t?'phone-cut.jpg':'phone-start.jpg',1.5)
  }
  console.log('3 materials, 2 states, 2 viewports. Shares',shares,'After 10 swipes',pieces.length)
}finally{await browser.close()}
