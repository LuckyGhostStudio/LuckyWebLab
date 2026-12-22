import type { Cue } from './game'
import { Score, type Music } from './music'
import { studio } from './instruments'

export type Levels = { music: number; effects: number; muted: boolean }
const key = 'low-tide.sound.v1'
const valid = (v: number) => Number.isInteger(v) && v >= 0 && v <= 100
export function savedLevels(): Levels {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (value && valid(value.music) && valid(value.effects) && typeof value.muted === 'boolean') {
      return { music: value.music, effects: value.effects, muted: value.muted }
    }
  } catch { /* Local storage can be unavailable in standalone previews. */ }
  return { music: 65, effects: 80, muted: false }
}

type UiCue = 'unpack' | 'wood' | 'paper' | 'pick' | 'put'

export class Sound {
  private ctx?: AudioContext
  private effects?: GainNode
  private score?: Score
  private part?: Music
  private voice?: ReturnType<typeof studio>
  private positions = new Map<Music, number>()
  private crank = 0
  private ratio = 1
  private previewTimer?: number

  constructor(private levels: Levels) {}

  unlock() {
    if (this.levels.muted || !window.AudioContext || this.ctx?.state === 'running') return
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.effects = this.ctx.createGain()
        this.effects.connect(this.ctx.destination)
        this.effects.gain.value = this.levels.effects / 100
        this.voice = studio(this.ctx, this.effects)
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
      this.update()
    } catch { /* Play silently if audio is unavailable. */ }
  }

  mix(part: Music | undefined, ratio: number) {
    const changed = part !== this.part
    if (changed) this.stopMusic()
    this.part = part
    this.ratio = ratio
    this.update()
    // Entering the result starts a single phrase. Returning from a hidden
    // tab cannot trigger a second cadence or restart the ending.
    if (changed && (part === 'won' || part === 'lost' || part === 'ending' || part === 'moon')) this.score?.cadence()
  }

  previewMusic() {
    if (!this.score || this.levels.muted || document.hidden) return
    window.clearTimeout(this.previewTimer)
    this.score.volume(this.levels.music / 65, true)
    // Fall back to the scene level for keyboard / accessibility changes too.
    this.previewTimer = window.setTimeout(() => this.endPreview(), 650)
  }

  endPreview() {
    if (this.previewTimer === undefined) return
    window.clearTimeout(this.previewTimer)
    this.previewTimer = undefined
    this.score?.volume(this.ratio * this.levels.music / 65)
  }

  configure(levels: Levels) {
    this.levels = levels
    try { localStorage.setItem(key, JSON.stringify(levels)) } catch { /* Session only. */ }
    if (!levels.muted) this.unlock()
    this.update()
  }

  private stopMusic(immediate = false) {
    window.clearTimeout(this.previewTimer)
    this.previewTimer = undefined
    if (this.part && this.score) this.positions.set(this.part, this.score.stop(immediate))
    this.score = undefined
  }

  update() {
    if (!this.ctx || this.ctx.state === 'closed') return
    const off = this.levels.muted || document.hidden
    this.effects?.gain.setTargetAtTime(off ? 0 : this.levels.effects / 100, this.ctx.currentTime, .01)
    if (off || !this.part) { this.stopMusic(off); return }
    this.score ??= new Score(this.ctx, this.part, this.positions.get(this.part))
    const previewing = this.previewTimer !== undefined
    this.score.volume((previewing ? 1 : this.ratio) * this.levels.music / 65, previewing)
  }

  close() {
    this.stopMusic()
    void this.ctx?.close().catch(() => {})
    this.ctx = undefined
    this.voice = undefined
    this.effects = undefined
  }

  play(cue: Cue | UiCue, detail = 0) {
    const output = this.effects!
    const ctx = this.ctx
    if (!ctx || !this.voice || this.levels.muted || !this.levels.effects || document.hidden || ctx.state === 'closed') return
    const { noise, tap, tone } = this.voice
    const now = ctx.currentTime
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
      case 'unpack':
        tap(now, 316, .08, .34)
        noise(now + .08, 1180, 3260, .63, .18, .14, .46, .06)
        noise(now + .23, 2200, 590, .5, .21, .12, .4, .04)
        tap(now + .38, 191, .085, .38)
        for (const [i, k] of [69, 74, 78].entries()) this.voice.marimba(now + .45 + i * .135, k, .084)
        break
      case 'flutter':
        for (let i = 0; i < 3; i++) noise(now + .06 + i * .16, 650, 2270, 1.4, .43, .104, .27 - i*.2, .11)
        break
      case 'gull':
        for (let i = 0; i < 3; i++) noise(now + i * .24, 1200, 467, .65, .22, .116, -.36, .052)
        tone(now + .02, 712, 1033, .13, .037, -.4, .033)
        tone(now + .128, 1033, 529, .17, .034, -.4, .011)
        break
      case 'cast':
        this.crank = 0
        tap(now, 416, .064, -.1)
        tap(now + .034, 612, .035)
        noise(now + .019, 2600, 481, .78, .24, .098, .03, .058)
        break
      case 'miss':
        tap(now, 517, .045)
        tap(now + .038, 339, .036)
        noise(now + .04, 735, 2421, .69, .31, .064, .08, .054)
        break
      case 'clink':
        tap(now, 460, .081)
        for (const [hz, v] of [[896,.05], [1457,.021], [2308,.012]]) tone(now + .016, hz, hz * .995, .23, v, .06)
        break
      case 'gem':
        for (const [i, hz] of [1318,1976,2637].entries()) tone(now + .026 * i, hz, hz, .31, .047 / (i+1))
        break
      case 'bag':
        noise(now, 2800, 520, .76, .21, .135)
        tap(now + .044, 1140, .03)
        tap(now + .09, 865, .028)
        break
      case 'coins':
        noise(now, 2100, 430, .8, .12, .09)
        for (const [i, hz] of [988, 1319, 1661].entries()) {
          tone(now + .042 * i, hz, hz * .99, .23, .041, (i - 1) * .14)
          tap(now + .042 * i, 512, .022)
        }
        break
      case 'supply':
        noise(now, 1710, 432, .75, .13, .10)
        tap(now, 278, .07)
        tap(now + .065, 390, .055)
        tone(now + .105, 554, 622, .16, .05)
        tone(now + .187, 831, 831, .24, .043)
        break
      case 'thud':
        tone(now, 166, 118, .224, .108)
        tap(now + .019, 338, .052)
        noise(now, 1120, 273, .8, .283, .14)
        break
      case 'crank': {
        const heavy = detail < 300, i = this.crank++
        tap(now, [296,252,286,264,307][i % 5], (i % 2 ? .019 : .031) * (heavy ? 1.2 : 1), -.09)
        noise(now + .035, 890, 520, 1.5, heavy ? .293 : .195, heavy ? .04 : .032, -.09, .036)
        if (i % 3 === 0) tone(now + .055, 244, heavy ? 316 : 269, .132, .01, .04, .039)
        break
      }
      case 'fuse':
        if (detail > .025) noise(now, 6050, 1640, .85, detail, .065, -.15, .013)
        for (let i = .019; i < detail; i += .024) noise(now + i, 3600 + i * 13800, 1320, 1.2, .029, .02)
        break
      case 'rattle':
        tap(now, 424, .065)
        tap(now + .045, 615, .039)
        noise(now + .013, 3050, 1400, 2, .09, .041)
        break
      case 'barrel':
        // Short, pitched wooden knocks over a soft thump. Leave room for echoes
        // from the next barrel, 180 ms away.
        tone(now, 148 + 30 * detail, 46, .38, .126, detail)
        noise(now, 1290, 158, .53, .43, .194, detail)
        tap(now + .028, 217, .086, detail)
        tap(now + .105, 366, .047, detail - .14)
        tap(now + .23, 501, .037, detail + .1)
        noise(now + .12, 3100, 760, 1.2, .29, .058, detail)
        break
      case 'blast':
        tone(now, 159, 52, .39, .105)
        tone(now + .006, 266, 121, .249, .05)
        noise(now, 950, 180, .59, .45, .18)
        noise(now, 2800, 590, .7, .13, .065)
        for (const [t, hz, pan] of [[.124,663,-.3],[.197,515,.26],[.267,394,-.2],[.379,420,.32]]) {
          tap(now + t, hz, .022, pan)
          noise(now + t, 3700, 1100, 1, .062, .024, pan)
        }
        break
      case 'cash':
        tap(now, 503, .056)
        tone(now + .005, 988, 987, .27, .059, -.08)
        tone(now + .071, 1479, 1478, .31, .041, .06)
        tone(now + .071, 3138, 3079, .092, .014)
        break
      case 'drop': tap(now, 204, .064); break
      case 'goal': [659, 830, 1046].forEach((v, i) => note(v, v, .34, .08, .09 * i)); break
      case 'tick': note(607, 539, .1, .07); break
    }
  }
}
