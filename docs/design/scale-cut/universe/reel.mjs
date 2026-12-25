// Render every moving frame from sky.cpp. The player does not load this film.
import { mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const out=resolve('offline/universe'), frames=out+'/frames'
const dir=fileURLToPath(new URL('.',import.meta.url))
const rate=30, size=640, names=['A　宇宙丝网','B　琉璃星仪','C　星尘潮汐']
mkdirSync(frames,{recursive:true})
const frame=(mode,i)=>frames+'/'+mode+'-'+String(i).padStart(3,'0')+'.ppm'
if(!process.argv.includes('--layout')){
  for(let i=0;i<125;i++) {
    const t=(i-34)/rate
    // Fast separation and a short damped return to the resting angle.
    const u=Math.max(0,t)*9.7
    const spread=t>=.77 ? 1 : 1-(Math.cos(u)+.72*Math.sin(u))*Math.exp(-u*.88)
    for(let mode=0;mode<3;mode++){
      const file=frame(mode,i)
      if(process.argv.includes('--resume') && existsSync(file))continue
      if(i>0 && t<-.46)copyFileSync(frame(mode,0),file)
      else if(i>85)copyFileSync(frame(mode,85),file)
      else execFileSync(out+'/sky',[mode,size,spread,-.066,file,t])
    }
    if(i%20===0)console.log('frame',i)
  }
}
const browser=await chromium.launch(existsSync('/usr/bin/chromium') ? {executablePath:'/usr/bin/chromium'} : {})
try {
  const page=await browser.newPage({viewport:{width:size*3,height:80},offline:true})
  await page.setContent('<style>body{margin:0;display:flex;background:#0b0f1a;color:#ffe5bf;font:600 30px/80px "Noto Serif CJK SC"}span{width:640px;text-align:center;letter-spacing:3px}</style>'+names.map(n=>'<span>'+n+'</span>').join(''))
  await page.screenshot({path:out+'/legend.png'})
}finally{await browser.close()}
execFileSync('ffmpeg',['-loglevel','error','-y',...names.flatMap((_,i)=>['-framerate',rate,'-i',frames+'/'+i+'-%03d.ppm']),
  '-loop','1','-framerate',rate,'-i',out+'/legend.png',
  '-filter_complex','[0:v][1:v][2:v]hstack=inputs=3[sky];[3:v][sky]vstack=inputs=2:shortest=1[out]',
  '-map','[out]','-frames:v','125','-an','-c:v','libx264','-preset','medium','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',dir+'cut.mp4'])
