import type { Cue } from './game'
import { Score, type Music } from './music'

type UiCue = 'wood' | 'paper' | 'pick' | 'put'

export class Sound {
  private ctx?: AudioContext
  private effects?: GainNode
  private score?: Score
  private part?: Music
  private muted = false
  private quiet = false

  unlock() {
    if (this.muted || !window.AudioContext || this.ctx?.state === 'running') return
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.effects = this.ctx.createGain()
        this.effects.connect(this.ctx.destination)
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
      this.update()
    } catch { /* Play silently if audio is unavailable. */ }
  }

  mix(part?: Music, quiet = false) {
    if (part !== this.part) this.stopMusic()
    this.part = part
    this.quiet = quiet
    this.update()
  }

  silence(muted: boolean) {
    this.muted = muted
    if (!muted) this.unlock()
    this.update()
  }

  private stopMusic() {
    this.score?.stop()
    this.score = undefined
  }

  update() {
    if (!this.ctx || this.ctx.state === 'closed') return
    const off = this.muted || document.hidden
    this.effects?.gain.setTargetAtTime(off ? 0 : 1, this.ctx.currentTime, .01)
    if (off || !this.part) { this.stopMusic(); return }
    this.score ??= new Score(this.ctx, this.part)
    this.score.soft(this.quiet)
  }

  close() {
    this.stopMusic()
    void this.ctx?.close().catch(() => {})
    this.ctx = undefined
  }

  play(cue: Cue | UiCue) {
    const output = this.effects!
    const ctx = this.ctx
    if (!ctx || this.muted || ctx.state === 'closed') return
    function note(hz: number, end: number, duration: number, volume: number, delay = 0, wave: OscillatorType = 'sine') {
      if (!ctx) return
      const osc = ctx.createOscillator(), amp = ctx.createGain()
      const start = ctx.currentTime + delay
      osc.type = wave
      osc.frequency.setValueAtTime(hz, start)
      osc.frequency.exponentialRampToValueAtTime(end, start + duration)
      amp.gain.setValueAtTime(0, start)
      amp.gain.linearRampToValueAtTime(volume, start + .005)
      amp.gain.exponentialRampToValueAtTime(.0001, start + duration)
      osc.connect(amp).connect(output)
      osc.start(start)
      osc.stop(start + duration + .005)
    }
    switch (cue) {
      case 'wood': note(370, 138, .11, .08, 0, 'triangle'); note(275, 118, .08, .04, .06); break
      case 'paper': note(715, 245, .09, .032, 0, 'triangle'); note(430, 220, .09, .033, .06); break
      case 'pick': note(740, 760, .11, .06); note(988, 1046, .18, .05, .07); break
      case 'put': note(660, 620, .1, .05); note(494, 440, .15, .05, .06); break
      case 'blast': note(147, 27, .32, .21, 0, 'triangle'); note(960, 76, .12, .055, 0, 'sawtooth'); break
      case 'goal': [659, 830, 1046].forEach((v, i) => note(v, v, .34, .08, .09 * i)); break
      case 'cast': note(550, 120, .25, .11, 0, 'triangle'); break
      case 'miss': note(211, 124, .23, .10); break
      case 'clink': note(1220, 1180, .17, .065); note(1810, 1780, .1, .032, .04); break
      case 'thud': note(153, 48, .31, .18, 0, 'triangle'); break
      case 'crank': note(380, 153, .055, .038, 0, 'triangle'); break
      case 'cash': note(784, 784, .23, .085); note(1046, 1046, .35, .07, .08); break
      case 'tick': note(607, 539, .1, .07); break
      case 'won': [659, 784, 988, 1319].forEach((v, i) => note(v, v, .42, .08, .19 + .095 * i)); break
      case 'lost': [392, 330, 262].forEach((v, i) => note(v, v * .95, .49, .085, i * .17)); break
    }
  }
}
