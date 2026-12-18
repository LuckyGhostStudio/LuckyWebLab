import type { Cue } from './game'

// Very short synthesized cues. Nothing loads or plays before a gesture.
export class Sound {
  private ctx?: AudioContext
  muted = false

  unlock() {
    if (this.muted || !window.AudioContext) return
    try {
      this.ctx ??= new AudioContext()
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch { /* Play silently if audio is unavailable. */ }
  }

  close() { void this.ctx?.close().catch(() => {}) }

  play(cue: Cue) {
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
      osc.connect(amp).connect(ctx.destination)
      osc.start(start)
      osc.stop(start + duration + .005)
    }
    switch (cue) {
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
