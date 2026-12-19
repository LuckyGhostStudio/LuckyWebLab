// Encode one continuous take at the original frame rate, optionally with captions.
// Usage: node docs/reviews/studio-launch/edit.mjs [path-to-local.srt]
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const out = resolve('offline/studio-launch/continuous')
const { fps,total,levelFrame,shopFrame } = JSON.parse(await readFile(out+'/take.json','utf8'))
const duration = total/fps
assert.ok((await stat(out+'/game.pcm')).size >= duration*48000*4)
const caption = process.argv[2]
const vf = []
if(caption){
  // The spoken text remains a regular UTF-8 SRT. Place its rendered version
  // over the clear part of the wooden rail, outside the aiming area.
  const srt = (await readFile(caption,'utf8')).trim().replaceAll('\r','')
  const blocks = srt.split(/\n\n+/)
  let previous = 0
  const events = blocks.map((entry,i)=>{
    const [id,range,line,...extra] = entry.split('\n')
    assert.equal(Number(id),i+1)
    assert.ok(line && !/[{}\\]/.test(line) && !extra.length && [...line].length<=19)
    const seconds = t => {
      const [h,m,s]=t.replace(',','.').split(':').map(Number)
      return h*3600+m*60+s
    }
    const [start,end]=range.split(' --> ').map(seconds)
    assert.ok(start>=previous && end>start && end<=total/fps && [...line].length/(end-start)<=8)
    previous=end
    const time = t => '0:00:'+t.toFixed(2).padStart(5,'0')
    const shop = start*fps >= shopFrame
    const x = start*fps < levelFrame || shop ? 720 : 635
    const y = shop ? 984 : 1014
    return 'Dialogue: 0,'+time(start)+','+time(end)+',Caption,,0,0,0,,{\\pos('+x+','+y+')}'+line
  })
  await writeFile(out+'/burn.ass',`[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 1080
ScaledBorderAndShadow: yes
WrapStyle: 2
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Caption,Noto Sans CJK SC,70,&H00F1FBFF,&H00FFFFFF,&H00231914,&H650D1014,-1,0,0,0,100,100,1,0,1,4,2,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
`+events.join('\n')+'\n')
  vf.push('ass=burn.ass')
}
vf.push('scale=out_color_matrix=bt709:out_range=tv','format=yuv420p')
const name = caption ? 'LowTide-sub.mp4' : 'LowTide-clean.mp4'
const ff = spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
  '-f','s16le','-ar','48000','-ac','2','-i','game.pcm','-vf',vf.join(','),
  '-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-af',`atrim=end=${duration},afade=in:d=0.03,afade=out:st=${duration-.5}:d=0.5,loudnorm=I=-17:LRA=9:TP=-1.8`,
  '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',name],
  {cwd:out,stdio:['pipe','ignore','inherit']})
const done=once(ff,'close')
for(let i=0;i<total;i++){
  const jpg=await readFile(out+'/frames/'+String(i).padStart(4,'0')+'.jpg')
  if(!ff.stdin.write(jpg)) await once(ff.stdin,'drain')
}
ff.stdin.end()
assert.equal((await done)[0],0)
console.log(name,total,'frames',total/fps,'seconds')
