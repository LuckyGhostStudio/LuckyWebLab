import { type Mode, Effects } from '../effects.ts'
import { type Run, type Cue, clamp } from '../world.ts'
import { Channel } from './channel.ts'
import { valveTime, valves, yardEdge } from './steam.ts'
import pier from './music/pier.mp3'
import winch from './music/winch.mp3'
import exit from './music/exit.mp3'
import tide from './music/tide.mp3'

const assets = { pier, winch, exit, tide }
type Track = keyof typeof assets
const levels = { pier: 0.245, winch: 0.26, exit: 0.43, tide: 0.115 }
type Voice = { source: AudioBufferSourceNode; gain: GainNode }

// Separate decoded buffers from live sources. A loading clip cannot start
// playback on its own after a retry, route change, or pause.
export class StageSound extends Effects {
  private buffers = new Map<Track, AudioBuffer | null>()
  private music?: Voice
  private shore?: Voice
  private current?: Track
  private session?: Run
  private lastTick = -1
  private lastHit = -4
  private underwater = false
  private filter: BiquadFilterNode
  constructor(audio: AudioContext) {
    super(audio)
    this.filter = audio.createBiquadFilter()
    this.filter.frequency.value = 16000
    this.filter.connect(this.master)
  }
  private load(key: Track) {
    if (this.buffers.has(key)) return
    this.buffers.set(key, null)
    void fetch(assets[key])
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status))
        return response.arrayBuffer()
      })
      .then((bytes) => this.audio.decodeAudioData(bytes))
      .then((buffer) => this.buffers.set(key, buffer))
      .catch(() => {
        /* Missing music must not block controls or synthesized effects. */
      })
  }
  private play(key: Track): Voice | undefined {
    const buffer = this.buffers.get(key)
    if (!buffer) return
    const t = this.audio.currentTime,
      source = this.audio.createBufferSource(),
      gain = this.audio.createGain()
    source.buffer = buffer
    source.loop = key !== 'exit'
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(levels[key], t + (source.loop ? 0.09 : 0.008))
    source.connect(gain).connect(this.filter)
    source.start(t)
    return { source, gain }
  }
  private stop(voice?: Voice) {
    if (!voice) return
    const t = this.audio.currentTime
    const g = voice.gain.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(0, t, 0.012)
    voice.source.stop(t + 0.08)
  }
  private select(next?: Track) {
    if (next !== this.current) {
      this.stop(this.music)
      this.music = undefined
      this.current = next
    }
    if (next && !this.music) this.music = this.play(next)
  }
  private water(on: boolean) {
    if (this.underwater === on) return
    this.underwater = on
    this.filter.frequency.setTargetAtTime(on ? 760 : 16000, this.audio.currentTime, 0.038)
  }
  override update(run: Run, mode: Mode) {
    if (run !== this.session) {
      this.select()
      this.stop(this.shore)
      this.shore = undefined
      this.water(false)
      this.lastTick = -1
      this.lastHit = -4
      this.session = run
    }
    if (mode === 'paused') return
    if (mode === 'playing' && run instanceof Channel && run.rail) {
      const final = run.rail.section === 'exit'
      const track = final ? (run.rail.shift ? 'exit' : 'winch') : 'pier'
      this.load(track)
      if (final) this.load('exit')
      this.select(track)
      if (run.tick !== this.lastTick && run.tick % (run.rail.shift ? 8 : 19) === 0) {
        this.burst(830, 120, 0.085, 0.035)
        this.sweep('triangle', 135, 61, 0.065, 0.022)
      }
      this.lastTick = run.tick
      return
    }
    if (mode !== 'playing' || !(run instanceof Channel) || !run.winch) {
      // Let the one-shot finish over the results screen.
      if (mode !== 'won' || this.current !== 'exit') this.select()
      if (this.shore) {
        this.stop(this.shore)
        this.shore = undefined
      }
      return
    }
    const w = run.winch,
      depart = w.phase === 'depart'
    if (!w.engaged) {
      this.load('pier')
      if (run.camera < 2500) this.load('tide')
      if (run.camera > 3200) this.load('winch')
      this.select('pier')
    } else {
      this.load('winch')
      this.load('exit')
      if (!depart) this.select('winch')
      else this.select(w.age >= 42 ? 'exit' : undefined)
    }
    this.water(run.submerged)
    if (!w.engaged && run.camera < 2600) {
      this.shore ??= this.play('tide')
      if (this.shore && run.tick % 12 === 0) {
        const level = run.mode === 'swim' ? 0.225 : levels.tide * clamp((2600 - run.camera) / 1550, 0, 1)
        this.shore.gain.gain.setTargetAtTime(level, this.audio.currentTime, 0.13)
      }
    } else if (this.shore) {
      this.stop(this.shore)
      this.shore = undefined
    }
    if (this.lastTick !== run.tick) {
      this.lastTick = run.tick
      this.machinery(run)
    }
  }

  private machinery(run: Channel) {
    const { phase, age } = run.winch!
    if (phase === 'idle') {
      const x = run.camera
      // The nearest relief valve shares its release clock with the background.
      if (x > 4500) {
        const edge = yardEdge(x)
        for (const u of valves) {
          if (u > edge + 48 && u < edge + 432 && valveTime(u, run.tick) === 0)
            this.burst(7900, 1150, 0.68, 0.051)
        }
      } else if (x > 3300 && run.tick % 42 === 0) {
        this.sweep('triangle', 165, 84, 0.23, 0.034)
        this.burst(1300, 270, 0.18, 0.05)
      }
      return
    }
    if (phase === 'depart') {
      if (age === 24) {
        this.burst(5900, 490, 0.82, 0.085)
        this.sweep('sawtooth', 68, 147, 0.94, 0.029)
      }
      if (age === 72 || age === 143) {
        this.burst(2100, 230, 0.27, 0.13)
        this.sweep('triangle', 199, 53, 0.31, 0.081)
      }
      if (age > 143 && age % 9 === 0) this.burst(1740, 320, 0.137, 0.082)
      return
    }
    if (run.player.respawn) return
    if (phase === 'wind' && age === 0) this.sweep('sawtooth', 58, 171, 0.94, 0.054)
    if (phase === 'flight' && age === 0) this.burst(1700, 95, 0.48, 0.32)
    if ((phase === 'wire' || phase === 'roll') && age % 10 === 0) {
      this.sweep('triangle', 132, 52, 0.16, 0.06)
      this.burst(1150, 145, 0.14, 0.12)
    }
  }
  override cue(id: Cue) {
    const run = this.session
    if (!(run instanceof Channel) || (!run.freight && !run.rail)) return super.cue(id)
    switch (id) {
      case 'hit':
        if (run.tick - this.lastHit < 4) return
        this.lastHit = run.tick
        this.burst(2800, 750, 0.048, 0.072)
        break
      case 'shoot':
        this.sweep('square', 702, 108, 0.073, 0.039)
        this.burst(5600, 920, 0.06, 0.117)
        return
      case 'machine':
        this.burst(4200, 450, 0.057, 0.17)
        this.sweep('triangle', 356, 67, 0.07, 0.092)
        return
      case 'fan':
        this.burst(4900, 280, 0.145, 0.207)
        this.sweep('sawtooth', 343, 65, 0.119, 0.081)
        this.sweep('triangle', 169, 43, 0.178, 0.105)
        return
      case 'laser':
        this.sweep('sine', 2540, 352, 0.16, 0.05, 0.01)
        break
      case 'fireball':
        this.burst(1400, 160, 0.23, 0.13)
        break
      case 'break':
        this.burst(4200, 180, 0.32, 0.27)
        this.sweep('sine', 137, 39, 0.36, 0.16)
        break
      case 'clear':
        this.burst(3800, 96, 0.88, 0.41)
        this.sweep('sine', 157, 38, 0.72, 0.28)
        return
      case 'pickup':
      case 'rapid':
        this.sweep('sine', 890, 2120, 0.116, 0.055, 0.058)
        break
      case 'bolt':
        this.sweep('triangle', 876, 238, 0.115, 0.063)
        break
      case 'snap':
        this.sweep('triangle', 197, 42, 0.44, 0.18, 0.023)
        this.burst(2100, 340, 0.32, 0.165, 0.045)
        break
    }
    super.cue(id)
  }
}
