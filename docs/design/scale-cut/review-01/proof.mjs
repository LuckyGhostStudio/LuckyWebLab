// Independent review only. Render the same build twice, suppressing only the
// compass in B. The separate camera study below is a fixed edit, not gameplay.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
import { build } from 'vite'
import { inlineEntry } from '../../../../scripts/entry.ts'

const dir = fileURLToPath(new URL('.', import.meta.url))
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  async function html(hide) {
    const { output } = await build({
      configFile: false, logLevel: 'error', publicDir: false, base: './',
      plugins: [inlineEntry(), {
        name: 'review-only', enforce: 'pre',
        transform(code, id) {
          if (hide && id.endsWith('/scale-cut/render.ts')) {
            if (!code.includes('    compass(c, grain)')) throw Error('Compass call changed')
            return code.replace('    compass(c, grain)', '')
          }
        },
      }],
      build: { write: false, modulePreload: false, cssCodeSplit: false, rolldownOptions: { input: 'scale-cut.html' } },
    })
    return output.find(f => f.fileName === 'scale-cut.html').source
  }
  const page = await browser.newPage({ offline: true, viewport: { width: 808, height: 752 }, deviceScaleFactor: 1.5, locale:'zh-CN' })
  const pair = await Promise.all([html(false), html(true)])
  if (pair[0] === pair[1]) throw Error('Missing B variant')
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
    body{display:flex;gap:18px;margin:20px;background:#061522;color:#ffdf9c;text-align:center;font:600 18px/1 'Noto Sans CJK SC'}
    iframe{width:375px;height:667px;display:block;border:0;margin-top:16px;border-radius:12px}
    </style><div>A　保留刻度<iframe></iframe></div><div>B　去掉刻度<iframe></iframe></div>`)
  await page.evaluate(pages => document.querySelectorAll('iframe').forEach((el,i) => {el.srcdoc = pages[i]}), pair)
  for (const f of page.frames().slice(1)) await f.locator('.dial').waitFor()
  await page.screenshot({path:dir+'compass.jpg',quality:94})
  const bundle = await build({
    configFile: false, publicDir: false, logLevel: 'error',
    build: { write: false, lib: {entry:'src/lab/scale-cut/art.ts',name:'Art',formats:['iife']} },
  })
  const code=(bundle.output ?? bundle[0].output).find(f=>f.type==='chunk').code
  await page.setViewportSize({width:720,height:720})
  await page.setContent('<!doctype html><style>body{margin:0}</style><canvas width="800" height="800"></canvas>')
  await page.addScriptTag({content:code})
  await page.evaluate(() => {
    const { illustration, island, path, random, dot, glow, tau } = window.Art
    const c = document.querySelector('canvas').getContext('2d')
    const base=illustration(false), crystal=illustration(true)
    const r = random(213)
    const px = 89, py = 89
    const beach=path(island)
    beach.addPath(path(island.map(([x,y])=>[x*.899,y*.899])))
    const sat = v => Math.max(0, Math.min(1,v))
    const ease = v => (1 - Math.cos(Math.PI * sat(v))) / 2
    const sea=c.createRadialGradient(390,400,0,390,400,620)
    sea.addColorStop(0,'#12848a')
    sea.addColorStop(1,'#062539')
    const dark=c.createRadialGradient(400,400,0,400,400,560)
    dark.addColorStop(0,'#a85b23')
    dark.addColorStop(.75,'#41262a')
    dark.addColorStop(1,'#211c25')
    const dots=Array.from({length:1700},()=>[800*r(),800*r(),1.8*r()**2])
    const colors=['#f8b95d','#d99349','#ffdc84','#ffe5a3','#fac47c','#eab460','#d07d41','#ffecc4','#f9d4a2']
    const chips=[]
    // Neighbours are present before the camera arrives. The same central grain
    // stays attached to the sand as the whole patch gets closer.
    for(let j=-33;j<=33;j++) for(let i=-33;i<=33;i++){
      if(!i&&!j)continue
      const x=(i+(j%2)*.42+.5*(r()-.5))*.36, y=(j+.46*(r()-.5))*.34
      const radius=.10+.135*r()
      const rock=new Path2D()
      const angle=r()*tau
      for(let k=0;k<8;k++){
        const t=k*tau/8+angle, s=radius*(.69+.35*r())
        rock.lineTo(x+s*Math.cos(t),y+s*Math.sin(t))
      }
      rock.closePath()
      chips.push({x,y,radius,rock,fill:colors[Math.floor(r()*colors.length)]})
    }
    const sandLayer=document.createElement('canvas')
    sandLayer.width=sandLayer.height=1600
    const g=sandLayer.getContext('2d')
    g.translate(800,800)
    g.scale(66,66)
    g.fillStyle='#bb7138'
    g.fillRect(-13,-13,26,26)
    for(const a of chips){
      g.save()
      g.translate(.02,.05)
      g.fillStyle='#743715aa'
      g.fill(a.rock)
      g.restore()
      g.fillStyle=a.fill
      g.fill(a.rock)
      g.save()
      g.clip(a.rock)
      dot(g,a.x-a.radius*.6,a.y-a.radius*.67,a.radius*.82,'#fff9d84d')
      dot(g,a.x+a.radius*.7,a.y+a.radius*.64,a.radius*.79,'#9c491f47')
      g.restore()
    }
    const mask=g.createRadialGradient(0,0,5,0,0,12)
    mask.addColorStop(0,'black')
    mask.addColorStop(1,'transparent')
    g.globalCompositeOperation='destination-in'
    g.fillStyle=mask
    g.fillRect(-13,-13,26,26)
    window.renderAt=seconds=>{
      const t=seconds
      const lock=ease((t-.5)/1.35)
      const zoom=Math.exp(Math.log(900)*ease((t-.65)/3.2))
      const fall=ease((t-.53)/.84)
      const dusk=ease((t-2.72)/.96)
      const x=400+2*(px+8.1)*(1-lock), y=400+2*(py+7.44)*(1-lock)
      c.fillStyle=sea
      c.fillRect(0,0,800,800)
      c.globalAlpha=1-dusk
      for(const [a,b,s] of dots)dot(c,a,b,s,'#d6fffa60')
      c.save()
      c.translate(x,y)
      c.scale(zoom*2,zoom*2)
      c.translate(-px,-py)
      if(fall<1){
        c.save()
        c.translate(-16.2-fall*189,-14.88-fall*175)
        c.clip(path([[-201,-201],[185,-201],[-184,201],[-201,201]]))
        c.globalAlpha=1-fall
        c.drawImage(base,-200,-200,400,400)
        c.restore()
      }
      c.clip(path([[-184,201],[185,-201],[201,-201],[201,201]]))
      c.drawImage(base,-200,-200,400,400)
      c.clip(beach,'evenodd')
      c.globalAlpha=ease((Math.log(zoom)-1.67)/1.87)
      c.drawImage(sandLayer,px-800/66,py-800/66,1600/66,1600/66)
      c.restore()
      c.globalAlpha=dusk
      c.fillStyle=dark
      c.fillRect(0,0,800,800)
      for(const [a,b,s] of dots)dot(c,a,b,s,'#ffd79266')
      c.globalAlpha=1
      const size=.42*zoom
      glow(c,x,y,Math.min(320,15+size*1.5),'#ffc242aa')
      c.save()
      c.shadowColor='#6a2b0ddd'
      c.shadowBlur=Math.min(22,2+size*.2)
      c.shadowOffsetY=Math.min(16,2+size*.08)
      c.drawImage(crystal,x-size,y-size,2*size,2*size)
      c.restore()
      const mark=1-ease((t-1.93)/.92)
      c.globalAlpha=mark
      glow(c,x,y,30,'#fff391dd')
      dot(c,x,y,4.4,'#fffde3')
      c.strokeStyle='#6c340ac9'
      c.lineWidth=7
      c.beginPath()
      c.arc(x,y,15+8*ease(t/.65),0,tau)
      c.stroke()
      c.lineWidth=3
      c.strokeStyle='#fffce4'
      c.stroke()
      c.globalAlpha=1
      return c.canvas.toDataURL('image/jpeg',.935).split(',')[1]
    }
  })
  const snap=async t=>Buffer.from(await page.evaluate(time=>window.renderAt(time),t),'base64')
  const frames=[]
  for (const t of [.25,1.58,2.91,3.95]) frames.push(await snap(t))
  const board=await browser.newPage({offline:true,viewport:{width:1452,height:420},locale:'zh-CN'})
  const captions=['选中红屋旁的一小块沙滩','顺着屋顶推向岸边','周围的沙粒逐渐可见','这一粒留在画面中央']
  await board.setContent(`<style>body{display:flex;gap:12px;margin:16px;color:#ffedcf;background:#061723;font:500 19px/1.4 'Noto Sans CJK SC';text-align:center}img{display:block;width:346px;margin-bottom:13px;border-radius:10px}</style>`+
    frames.map((buffer,i)=>`<div><img src="data:image/jpeg;base64,${buffer.toString('base64')}">${captions[i]}</div>`).join(''))
  await board.screenshot({path:dir+'beach.jpg',quality:94})
  if (process.argv.includes('--movie')) {
    const video=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-an',dir+'beach.mp4'],{stdio:['pipe','ignore','inherit']})
    for(let n=0;n<140;n++) if(!video.stdin.write(await snap(n/30))) await once(video.stdin,'drain')
    video.stdin.end()
    if((await once(video,'exit'))[0]!==0) throw Error('ffmpeg')
  }
} finally {await browser.close()}
