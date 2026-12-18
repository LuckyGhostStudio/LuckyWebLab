// Original cue for the pier, in D. Each line spans one bar of eighth notes.
// The same progression has a lazy fingerpicked and a shorter, swung shop part.
const chords = [
  [38, 57, 61, 66], [37, 57, 64, 69], [35, 54, 57, 62], [33, 52, 57, 61],
  [31, 50, 59, 66], [30, 50, 57, 64], [28, 52, 55, 62], [33, 52, 59, 64],
  [38, 54, 57, 64], [42, 57, 61, 64], [31, 55, 59, 66], [35, 54, 57, 62],
  [28, 52, 59, 62], [33, 52, 55, 61], [38, 54, 57, 64], [33, 55, 59, 64],
]
const tune = [
  [0,0,69,71,73,0,69,0], [76,0,0,0,73,0,69,0], [66,0,0,69,71,0,0,0], [0,64,66,0,69,0,0,0],
  [0,0,71,73,74,0,78,0], [76,0,73,0,69,0,0,0], [67,0,0,66,64,0,62,0], [0,64,0,0,61,0,0,0],
  [66,0,69,71,73,0,76,0], [0,0,73,0,69,0,66,0], [71,0,0,0,74,0,78,0], [0,0,76,74,71,0,0,0],
  [67,0,71,0,76,0,74,0], [73,0,0,71,69,0,64,0], [66,0,0,64,62,0,0,0], [0,0,0,0,0,0,64,0],
]
export type Music = 'title' | 'play' | 'shop'

export class Score {
  private bus: GainNode
  private strings: PeriodicWave
  private surf?: AudioBufferSourceNode
  private timer: number
  private cursor = 0
  private next: number
  private level: number

  constructor(private ctx: AudioContext, private part: Music) {
    this.bus = ctx.createGain()
    this.bus.connect(ctx.destination)
    this.bus.gain.value = 0
    this.level = part === 'play' ? .46 : .72
    this.soft(false)
    this.strings = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .38, .16, .085, .03, .02]))
    this.next = ctx.currentTime + .04
    if (part === 'title') this.shore()
    this.schedule()
    this.timer = window.setInterval(() => this.schedule(), 100)
  }

  // A quiet, band-limited wash, swelling once per wave.
  private shore() {
    const ctx = this.ctx
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) {
      const tide = Math.sin(Math.PI * i / data.length)
      data[i] = (Math.random() - .5) * .06 * tide * tide
    }
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1400
    this.surf = ctx.createBufferSource()
    this.surf.buffer = buffer
    this.surf.loop = true
    this.surf.connect(filter).connect(this.bus)
    this.surf.start()
  }

  private pluck(key: number, time: number, length: number, level: number, bell = false) {
    if (!key) return
    const voice = this.ctx.createOscillator(), env = this.ctx.createGain()
    if (!bell) voice.setPeriodicWave(this.strings)
    voice.frequency.value = 440 * 2 ** ((key - 69) / 12)
    env.gain.setValueAtTime(0, time)
    env.gain.linearRampToValueAtTime(level, time + .009)
    env.gain.exponentialRampToValueAtTime(level * .38, time + length * .23)
    env.gain.exponentialRampToValueAtTime(.00008, time + length)
    voice.connect(env).connect(this.bus)
    voice.start(time)
    voice.stop(time + length)
  }

  private schedule() {
    const shop = this.part === 'shop', play = this.part === 'play'
    const beat = 30 / (shop ? 108 : play ? 94 : 79)
    const now = this.ctx.currentTime
    // Never replay a backlog after a suspended tab or an audio interruption.
    if (this.next < now) this.next = now + .025
    while (this.next < now + .32) {
      const bar = Math.floor(this.cursor / 8) % tune.length, i = this.cursor % 8
      const chord = chords[bar]
      const t = this.next + (i % 2 ? beat * (shop ? .21 : .08) : 0)
      if (!i || i === 4) this.pluck(chord[0] + (i ? 7 : 0), t, 1.15, .052)
      if (shop && (i === 2 || i === 6)) {
        chord.slice(1).forEach((k, j) => this.pluck(k, t + j * .016, .28, .026))
      } else if (!shop && i % 4) {
        this.pluck(chord[[0, 2, 1, 3, 0, 1, 3, 2][i]], t, .88, i % 2 ? .022 : .034)
      }
      // Leave space for the winch and hook on alternate phrases.
      if (!play || bar % 4 < 2) {
        const key = tune[bar][i]
        this.pluck(key, t, shop ? .48 : 1.34, .04, true)
        if (key) this.pluck(key + (shop ? 12 : 0), t + .004, .24, .017)
      }
      this.cursor++
      this.next += beat
    }
  }

  soft(lastSeconds: boolean) {
    this.bus.gain.setTargetAtTime(lastSeconds ? .09 : this.level, this.ctx.currentTime, .12)
  }

  stop() {
    window.clearInterval(this.timer)
    this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, .045)
    this.surf?.stop(this.ctx.currentTime + .25)
    const bus = this.bus
    window.setTimeout(() => bus.disconnect(), 300)
  }
}
