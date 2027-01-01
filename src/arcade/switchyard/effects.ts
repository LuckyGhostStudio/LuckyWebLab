import type { Run, Cue } from './world.ts'
export type Mode = 'start' | 'playing' | 'paused' | 'won' | 'lost'

const fx: Record<Cue, [number, number, number, number, OscillatorType]> = {
  shoot: [725, 140, 0.065, 0.045, 'square'],
  machine: [520, 92, 0.043, 0.037, 'square'],
  laser: [1720, 185, 0.155, 0.058, 'triangle'],
  charge: [218, 810, 0.28, 0.06, 'triangle'],
  fireball: [285, 52, 0.15, 0.063, 'sawtooth'],
  fan: [460, 75, 0.105, 0.07, 'sawtooth'],
  jump: [270, 730, 0.13, 0.04, 'triangle'],
  hit: [155, 65, 0.05, 0.04, 'sawtooth'],
  break: [180, 20, 0.23, 0.095, 'sawtooth'],
  pickup: [400, 1700, 0.22, 0.06, 'sine'],
  rapid: [280, 2450, 0.19, 0.052, 'triangle'],
  ricochet: [1610, 490, 0.075, 0.027, 'triangle'],
  hurt: [290, 28, 0.38, 0.1, 'square'],
  clear: [90, 1120, 0.55, 0.08, 'triangle'],
  bolt: [550, 225, 0.14, 0.04, 'triangle'],
  snap: [126, 24, 0.45, 0.14, 'sawtooth'],
  splash: [235, 86, 0.24, 0.05, 'sine'],
  dive: [365, 66, 0.19, 0.07, 'sine'],
  rise: [110, 368, 0.16, 0.06, 'sine'],
}

export class Effects {
  readonly audio: AudioContext
  readonly master: GainNode
  readonly effects: GainNode
  readonly ambience: GainNode
  readonly musicLevel: GainNode
  private noise?: AudioBuffer
  protected reflection?: AudioNode
  constructor(audio: AudioContext) {
    this.audio = audio
    this.master = audio.createGain()
    this.master.connect(audio.destination)
    this.effects = audio.createGain()
    this.ambience = audio.createGain()
    this.musicLevel = audio.createGain()
    this.effects.connect(this.master)
    this.ambience.connect(this.master)
    this.musicLevel.connect(this.master)
  }
  update(_run: Run, _mode: Mode) {}
  mute(muted: boolean) {
    const gain = this.master.gain,
      t = this.audio.currentTime
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(muted ? 0 : 1, t, 0.005)
  }
  menuClick(confirm = false) {
    this.sweep('triangle', confirm ? 620 : 910, confirm ? 1080 : 630, confirm ? 0.105 : 0.055, 0.072)
  }
  protected sweep(
    wave: OscillatorType,
    start: number,
    stop: number,
    duration: number,
    volume: number,
    delay = 0,
    bus = this.effects,
  ) {
    const audio = this.audio,
      osc = audio.createOscillator(),
      t = audio.currentTime + delay
    osc.type = wave
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(stop, t + duration)
    this.envelope(osc, t, duration, volume, bus)
    osc.start(t)
    osc.stop(t + duration)
  }
  private envelope(source: AudioNode, t: number, duration: number, volume: number, bus: GainNode) {
    const g = this.audio.createGain()
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    source.connect(g).connect(bus)
    if (bus === this.effects && this.reflection) g.connect(this.reflection)
  }
  protected burst(start: number, stop: number, duration: number, volume: number, delay = 0, bus = this.effects) {
    const audio = this.audio,
      t = audio.currentTime + delay
    if (!this.noise) {
      this.noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter()
    noise.buffer = this.noise
    filter.frequency.setValueAtTime(start, t)
    filter.frequency.exponentialRampToValueAtTime(stop, t + duration)
    noise.connect(filter)
    this.envelope(filter, t, duration, volume, bus)
    noise.start(t, Math.random() * 0.9, duration)
  }
  cue(id: Cue) {
    const [start, stop, duration, volume, wave] = fx[id]
    if (id === 'snap' || id === 'splash') this.burst(id === 'snap' ? 5400 : 2400, 250, duration, volume)
    this.sweep(wave, start, stop, duration, volume)
  }
}
