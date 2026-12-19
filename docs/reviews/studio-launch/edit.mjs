// Edit the recorded frames and their original stereo audio at real speed.
// Usage: node docs/reviews/studio-launch/edit.mjs [path-to-local.srt]
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const out = resolve('offline/studio-launch')
const fps = 30, head = 105
// Start frame relative to first level, duration in frames. The last take
// runs uninterrupted from the approach to the final cast through the shop.
const shots = [[1000,66],[-103,102],[105,102],[335,102],[584,102],[948,330]]
const total = shots.reduce((n,[,length])=>n+length,0)
const original = await readFile(out+'/game.pcm')
const audio = []
for(const [start,count] of shots){
  const bytes = 48000/fps*2*2
  const part = Buffer.from(original.subarray((start+head)*bytes,(start+head+count)*bytes))
  assert.equal(part.length, count*bytes)
  // Very short fades at edits to suppress clicks. Let the last note fade out.
  const samples = part.length/4
  for(let i=0;i<samples;i++){
    const volume = Math.min(1,i/1440,(samples-1-i)/(start===948 ? 24000 : 1920))
    for(const offset of [i*4,i*4+2]) part.writeInt16LE(Math.round(volume*part.readInt16LE(offset)),offset)
  }
  audio.push(part)
}
await writeFile(out+'/cut.pcm',Buffer.concat(audio))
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
    const x = (start>=2.2 && start<5.6) || start>=23.87 ? 720 : 635
    const y = start>=23.87 ? 984 : 1014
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
  '-f','s16le','-ar','48000','-ac','2','-i','cut.pcm','-vf',vf.join(','),
  '-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
  '-af','loudnorm=I=-17:LRA=9:TP=-1.8','-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',name],
  {cwd:out,stdio:['pipe','ignore','inherit']})
const done=once(ff,'close')
for(const [start,count] of shots) for(let i=0;i<count;i++){
  const jpg=await readFile(out+'/frames/'+String(start+head+i).padStart(4,'0')+'.jpg')
  if(!ff.stdin.write(jpg)) await once(ff.stdin,'drain')
}
ff.stdin.end()
assert.equal((await done)[0],0)
console.log(name,total,'frames',total/fps,'seconds')
