import { random, tau } from './art.ts'

// A short, non-musical impact. Rock has a low thud and crumbling grit,
// quartz a sharp fracture and inharmonic resonances. No asset requests.
export function impact(grain:boolean, perfect:boolean, rate:number) {
  const data = new Float32Array(Math.ceil(rate*(grain ? .39 : .29)))
  const r = random(grain ? 124 : 851)
  const modes = grain ? [1337,2231,3677,5543] : [109,158,293,547]
  const hiss = grain ? .09 : .35
  let slow=0, fast=0
  for (let i=0; i<data.length; i++) {
    const t=i/rate, noise=r()*2-1
    slow += .055*(noise-slow)
    fast += .45*(noise-fast)
    const grit = (fast-slow)*hiss*(1+.7*Math.sin(t*193))*Math.exp(-t*22)
    let body = .36*noise*Math.exp(-t*235) + grit
    for (let j=0;j<modes.length;j++) {
      const at = t-j*.0017
      if (at>0) body += .17*Math.sin(tau*modes[j]*at)*Math.exp(-at*(grain ? 15+4*j : 33+10*j))/(1+.44*j)
    }
    if (perfect) body += .08*Math.sin(2863*tau*t)*Math.exp(-t*13)
    data[i] = Math.min(1,t*2000,(data.length-i)/256)*body
  }
  // A few tiny impacts trail the main crack.
  for (let k=0; k<12; k++) {
    const start=Math.floor(rate*(.011+r()**2*.14))
    const frequency=(grain ? 1900 : 340)*(1+2*r())
    for (let j=0;j<rate*.042;j++) {
      const t=j/rate
      data[start+j] += .07*(Math.sin(tau*t*frequency)+r()-.5)*Math.exp(-t*135)
    }
  }
  return data
}

export function effects() {
  let ctx: AudioContext | undefined
  const samples = new Map<string,AudioBuffer>()
  const playing = new Set<AudioBufferSourceNode>()
  let enabled = !!window.AudioContext
  function stop() {
    for (const sound of playing) sound.stop()
    playing.clear()
  }
  function unlock() {
    if (!enabled) return
    try {
      ctx ??= new AudioContext()
      if (ctx.state !== 'running') void ctx.resume().catch(()=>{})
    } catch { enabled=false }
  }
  return {
    get enabled() { return enabled },
    toggle() {
      enabled = !enabled
      if (enabled) unlock()
      else stop()
    },
    play(grain:boolean, size:number, hits:number, perfect:boolean) {
      unlock()
      if (!ctx || !enabled || ctx.state==='closed') return
      const key = [grain,perfect].join('-')
      let buffer = samples.get(key)
      if (!buffer) {
        const data = impact(grain,perfect,ctx.sampleRate)
        buffer = ctx.createBuffer(1,data.length,ctx.sampleRate)
        buffer.getChannelData(0).set(data)
        samples.set(key,buffer)
      }
      const source=ctx.createBufferSource(), volume=ctx.createGain()
      source.buffer=buffer
      source.playbackRate.value = .94 + .26*(1-size) + Math.random()*.06
      volume.gain.value = .38 + .22*size + Math.min(.12,.035*(hits-1))
      source.connect(volume).connect(ctx.destination)
      source.onended=()=>playing.delete(source)
      playing.add(source)
      source.start()
    },
    stop,
    dispose() {
      stop()
      samples.clear()
      if (ctx) void ctx.close().catch(()=>{})
    },
  }
}
