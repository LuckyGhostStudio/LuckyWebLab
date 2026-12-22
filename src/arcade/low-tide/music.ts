import { seaBreeze, titleStep } from './sea-breeze'
import { coda } from './coda'
import { studio } from './instruments'
import { dayTwoLast, daylight, scenery } from './game'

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
export type Music = 'title' | 'play' | 'shop' | 'afternoon' | 'soda' | 'won' | 'lost' | 'ending' | 'moon'
type Scene = 'title' | 'help' | 'play' | 'pause' | 'shop' | 'won' | 'lost' | 'ending'

export function levelMusic(index: number) {
  return (['play', 'soda', 'afternoon'] as const)[daylight[scenery(index)]]
}

// The mixer is an overlay. Opening it never changes the musical clock.
export function sceneMusic(scene: Scene, index: number, seconds: number): { part: Music; ratio: number } {
  if (scene === 'ending' && index === dayTwoLast) return { part: 'moon', ratio: 1 }
  if (scene === 'help') return { part: 'title', ratio: .7 }
  if (scene === 'play' || scene === 'pause') {
    const ratio = scene === 'play' && seconds <= 5 ? .2 : 1
    return { part: levelMusic(index), ratio }
  }
  return { part: scene, ratio: 1 }
}

const changes = [
  [43, 50, 59, 62, 69], [42, 50, 57, 62, 66], [40, 52, 55, 59, 66], [38, 50, 57, 60, 66],
  [36, 48, 55, 59, 64], [35, 50, 55, 62, 67], [33, 48, 55, 59, 64], [38, 50, 57, 60, 66],
]
const phrase = [
  [2,71,1], [3,74,2.9], [6,69,1.9], [8,67,1], [9,66,2.6], [12,64,2.9], [15,67,1.7],
  [17,71,1], [18,69,3.6], [23,67,1], [24,76,2.7], [27,74,1.7], [29,71,1], [30,69,1.9],
  [32,71,1], [33,67,2.9], [37,64,1.7], [39,67,1.8], [41,69,1], [42,66,2], [44,62,2.7],
]
const strums = [
  [41,57,60,64], [38,53,57,60], [43,58,62,65], [36,52,58,62],
  [41,57,62,65], [45,55,60,64], [43,53,58,62], [36,52,55,58],
]
const bars = [
  [69,0,72,0,0,74,72,0], [0,0,69,65,0,64,65,0], [67,0,0,70,0,74,0,72], [0,67,0,64,0,0,60,0],
  [0,65,69,0,72,0,74,0], [76,0,0,72,0,69,0,67], [0,70,0,69,67,0,65,0], [64,0,62,0,60,0,0,0],
]

export class Score {
  private bus: GainNode
  private strings: PeriodicWave
  private surf?: AudioBufferSourceNode
  private timer?: number
  private breeze?: ReturnType<typeof seaBreeze>
  private instruments?: ReturnType<typeof studio>
  private next: number
  private level: number

  constructor(private ctx: AudioContext, private part: Music, private cursor = 0) {
    this.bus = ctx.createGain()
    this.bus.connect(ctx.destination)
    this.bus.gain.value = 0
    this.level = { title: .54, play: .46, afternoon: .56, soda: .69, shop: .72, won: .65, lost: .58, ending: 1, moon: 1 }[part]
    if (part === 'afternoon' || part === 'soda') this.instruments = studio(ctx, this.bus)
    this.strings = ctx.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .38, .16, .085, .03, .02]))
    this.next = ctx.currentTime + .04
    if (part === 'title') this.breeze = seaBreeze(ctx, this.bus)
    if (part === 'won' || part === 'lost') this.shore()
    if (part === 'won' || part === 'lost' || part === 'ending' || part === 'moon') return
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
    const beat = this.part === 'afternoon' ? 20 / 74 : this.part === 'soda' ? 30 / 111 :
      30 / (shop ? 108 : 94)
    const now = this.ctx.currentTime
    // Never replay a backlog after a suspended tab or an audio interruption.
    if (this.next < now) this.next = now + .025
    while (this.next < now + .32) {
      if (this.breeze) {
        this.breeze(this.cursor++, this.next)
        this.next += titleStep
        continue
      }
      if (this.instruments) {
        this.coast(this.instruments, this.cursor++, this.next, beat)
        this.next += beat
        continue
      }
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

  // Schedule just the next eighths. Leave more air on alternate phrases.
  private coast(inst: ReturnType<typeof studio>, step: number, at: number, beat: number) {
    const { string, reed, marimba, noise, tone } = inst
    if (this.part === 'afternoon') {
      const i = step % 6, bar = Math.floor(step / 6) % 8
      const [root, ...chord] = changes[bar]
      if (!i) string(at, root, 1.45, .052, -.06, true)
      if (bar !== 7 || i !== 5) {
        const n = chord[[1,2,0,3,2,1][i]]
        string(at + (i % 2 ? .012 : 0), n, 1.23, i === 3 ? .033 : .024, -.34)
      }
      const note = phrase.find(([k]) => k === step % 48)
      if (note && (step % 96 < 48 || bar % 4 >= 2)) reed(at + .007, note[1], note[2] * beat, .024)
      return
    }
    const i = step % 8, bar = Math.floor(step / 8) % 8
    const [bass, ...chord] = strums[bar]
    const t = at + (i % 2 ? beat * .18 : 0)
    if (i === 0 || i === 4) string(t, bass + (i ? 7 : 0), .76, .06, 0, true)
    if (i === 1 || i === 5) chord.forEach((n, j) => string(t + j * .014, n, .17, .016, .39))
    if (i === 2 || i === 6) {
      noise(t, 1700, 4000, .65, .16, .016, -.3, .012)
      tone(t, 260, 227, .079, .012)
    }
    if (bars[bar][i] && (step % 128 < 64 || i % 2 === 0)) marimba(t, bars[bar][i], .044)
  }

  // A single answer to the last catch, followed by only the wash of waves.
  // All notes feed this scene's bus so leaving early fades the entire phrase.
  cadence() {
    if (this.part === 'ending' || this.part === 'moon') {
      this.surf = coda(this.ctx, this.bus, this.part === 'moon')
      return
    }
    const win = this.part === 'won'
    const t = this.ctx.currentTime + .09
    const notes = win ? [
      [0, 69, .32], [.14, 71, .33], [.28, 74, .54], [.55, 78, .34],
      [.72, 76, .27], [.88, 74, .46], [1.16, 81, .6], [1.53, 78, .88],
    ] : [
      [0, 71, .42], [.22, 69, .46], [.49, 66, .54], [.84, 64, .54], [1.28, 62, .65],
    ]
    for (const [at, key, length] of notes) {
      this.pluck(key, t + at, length, win ? .062 : .051)
      this.pluck(key + 12, t + at + .008, length * .6, .012, true)
    }
    const harmony = win ? [[0, 50, 57], [.55, 43, 59], [.88, 45, 61], [1.53, 50, 57, 64, 74]]
      : [[0, 43, 62], [.49, 45, 61], [1.28, 38, 57, 66]]
    for (const [at, ...keys] of harmony) {
      keys.forEach((key, i) => this.pluck(key, t + at + i * .024, .95, i ? .025 : .047))
    }
  }

  volume(gain: number, adjusting = false) {
    // Four time constants get within 2% of the destination in about 0.4 s.
    this.bus.gain.setTargetAtTime(this.level * gain, this.ctx.currentTime, adjusting ? .025 : .1)
  }

  stop(immediate = false) {
    window.clearInterval(this.timer)
    this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, immediate ? .004 : .045)
    this.surf?.stop(this.ctx.currentTime + .25)
    const bus = this.bus
    window.setTimeout(() => bus.disconnect(), 300)
    // Allow for the next note already queued when switching scenes.
    return Math.max(0, this.cursor - 1)
  }
}
