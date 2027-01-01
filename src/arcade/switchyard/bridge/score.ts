import { type Mode, Effects } from '../effects.ts'
import { type Run, type Cue, clamp } from '../world.ts'
import { Channel } from './channel.ts'
import { valveTime, valves, yardEdge } from './steam.ts'
import type { Rail } from '../station/rail.ts'
import { cabin, nearY, coils, charged, phase, type Fleet } from '../viaduct/fleet.ts'
import { heat, releaseAt, vents } from '../street/tide.ts'
import { warningTicks } from './defense.ts'
import { warning as steamWarning } from '../boiler/mill.ts'
import sunset from './music/sunset.mp3'
import compass from './music/compass.mp3'
import helm from './music/helm.mp3'
import horizon from './music/horizon.mp3'
import hawser from './music/hawser.mp3'
import capstan from './music/capstan.mp3'
import stoker from './music/stoker.mp3'
import piston from './music/piston.mp3'
import riser from './music/riser.mp3'
import impeller from './music/impeller.mp3'
import { returnTime } from '../shaft/well.ts'
import canals from './music/canals.mp3'
import sluice from './music/sluice.mp3'
import wash from './music/wash.mp3'
import skyway from './music/skyway.mp3'
import ratchet from './music/ratchet.mp3'
import wind from './music/wind.mp3'
import trains from './music/trains.mp3'
import siege from './music/siege.mp3'
import pier from './music/pier.mp3'
import winch from './music/winch.mp3'
import exit from './music/exit.mp3'
import tide from './music/tide.mp3'

const assets = {
  sunset,
  compass,
  helm,
  horizon,
  hawser,
  capstan,
  pier,
  winch,
  exit,
  tide,
  trains,
  siege,
  skyway,
  ratchet,
  wind,
  canals,
  sluice,
  wash,
  riser,
  impeller,
  stoker,
  piston,
}
type Track = keyof typeof assets
// Match the 16 combat loops by measured loudness at the default 60%
// music setting. Title, clear stings and ambience keep their own levels.
const levels = {
  sunset: 0.215,
  compass: 0.325,
  helm: 0.31,
  horizon: 0.34,
  hawser: 0.305,
  capstan: 0.27,
  pier: 0.3,
  winch: 0.32,
  exit: 0.43,
  tide: 0.115,
  trains: 0.32,
  siege: 0.32,
  skyway: 0.34,
  ratchet: 0.33,
  wind: 0.126,
  canals: 0.46,
  sluice: 0.46,
  wash: 0.155,
  riser: 0.375,
  impeller: 0.38,
  stoker: 0.395,
  piston: 0.39,
}
type Voice = { source: AudioBufferSourceNode; gain: GainNode }

// Separate decoded buffers from live sources. A loading clip cannot start
// playback on its own after a retry, route change, or pause.
export class StageSound extends Effects {
  private buffers = new Map<Track, AudioBuffer | null>()
  private music?: Voice
  private shore?: Voice
  private wind?: Voice
  private echo?: DelayNode
  private lastSupport = 0
  private current?: Track
  private session?: Run
  private lastTick = -1
  private lastHit = -4
  private lastTravel = 0
  private underwater = false
  private wasTwin = false
  private filter: BiquadFilterNode
  private portHorn?: GainNode
  constructor(audio: AudioContext) {
    super(audio)
    this.filter = audio.createBiquadFilter()
    this.filter.frequency.value = 16000
    this.filter.connect(this.master)
    // Keep the underwater filter after the two independent volume controls.
    for (const bus of [this.musicLevel, this.ambience]) {
      bus.disconnect()
      bus.connect(this.filter)
    }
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
      .then((buffer) => {
        this.buffers.set(key, buffer)
        // The title has no simulation ticks. Never resume a stale title request.
        if (this.current === 'sunset') this.title()
      })
      .catch(() => {
        /* Missing music must not block controls or synthesized effects. */
      })
  }
  private play(key: Track, level = levels[key]): Voice | undefined {
    const buffer = this.buffers.get(key)
    if (!buffer) return
    const t = this.audio.currentTime,
      source = this.audio.createBufferSource(),
      gain = this.audio.createGain()
    source.buffer = buffer
    source.loop = key !== 'exit' && key !== 'horizon'
    // The drum pickup plays once, then 24 bars at 130 BPM repeat.
    if (key === 'sunset') source.loopStart = 2.5
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(level, t + (key === 'sunset' ? 0.35 : source.loop ? 0.09 : 0.008))
    const ambient = key === 'tide' || key === 'wind' || key === 'wash'
    source.connect(gain).connect(ambient ? this.ambience : this.musicLevel)
    source.start(t)
    return { source, gain }
  }
  private title() {
    this.load('sunset')
    this.load('tide')
    this.select('sunset')
    this.shore ??= this.play('tide', 0.072)
    if (!this.music || this.portHorn) return
    // A single distant ship horn. Its envelope is independent of the score.
    const t = this.audio.currentTime
    const horn = (this.portHorn = this.audio.createGain())
    horn.connect(this.ambience)
    horn.gain.setValueAtTime(0, t)
    horn.gain.linearRampToValueAtTime(0.03, t + 0.28)
    horn.gain.exponentialRampToValueAtTime(0.0001, t + 1.8)
    for (const hz of [146, 219]) {
      const osc = this.audio.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = hz
      osc.connect(horn)
      osc.start(t)
      osc.stop(t + 1.8)
    }
  }
  private stop(voice?: Voice) {
    if (!voice) return
    const t = this.audio.currentTime
    const g = voice.gain.gain
    g.cancelScheduledValues(t)
    const tail = this.current === 'sunset' ? 0.32 : 0.08
    g.setTargetAtTime(0, t, tail / 6)
    voice.source.stop(t + tail)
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
      if (this.portHorn) {
        const t = this.audio.currentTime
        this.portHorn.gain.cancelScheduledValues(t)
        this.portHorn.gain.setTargetAtTime(0, t, 0.025)
        this.portHorn = undefined
      }
      this.select()
      this.stop(this.shore)
      this.shore = undefined
      this.stopWind()
      this.lastSupport = run.player.support
      this.water(false)
      this.lastTravel = 0
      this.lastTick = -1
      this.wasTwin = false
      this.lastHit = -4
      this.session = run
    }
    if (import.meta.env.VITE_RUST_AUDIO && mode === 'start') return this.title()
    if (mode === 'paused') return
    if (mode === 'playing' && run instanceof Channel && run.fleet) {
      const f = run.fleet
      const track = run.finish ? 'exit' : f.encounter ? 'ratchet' : 'skyway'
      this.load(track)
      if (run.player.x > run.gateX - 1100) this.load('ratchet')
      if (f.encounter) this.load('exit')
      this.select(track)
      if (run.finish) {
        this.stopWind()
        return
      }
      this.load('wind')
      this.wind ??= this.play('wind')
      if (this.lastTick !== run.tick) {
        this.viaduct(run, f)
        this.lastTick = run.tick
      }
      return
    }
    if (this.wind || this.reflection) this.stopWind()
    if (mode === 'playing' && run instanceof Channel && run.pilot) {
      const h = run.pilot
      const finale = h.practice ? 'exit' : 'horizon'
      const track = h.clearing ? finale : h.engaged ? 'helm' : 'compass'
      this.load(track)
      if (run.player.x > run.gateX - 1050 && !h.clearing) this.load('helm')
      if (h.engaged) this.load(finale)
      this.select(track)
      return
    }
    if (mode === 'playing' && run instanceof Channel && run.anchor) {
      const a = run.anchor
      const track = run.finish ? 'exit' : a.engaged ? 'capstan' : 'hawser'
      this.load(track)
      if (run.player.x > run.gateX - 1050) this.load('capstan')
      if (a.engaged) this.load('exit')
      this.select(track)
      if (this.lastTick !== run.tick && a.riding && run.tick % 14 === 0) {
        this.burst(950, 120, 0.08, 0.047, 0, this.ambience)
        this.sweep('triangle', 160, 54, 0.09, 0.068, 0, this.ambience)
      }
      this.lastTick = run.tick
      return
    }
    if (mode === 'playing' && run instanceof Channel && run.mill) {
      const m = run.mill.room
      const track = m.boss ? (m.shift ? 'exit' : 'piston') : 'stoker'
      this.load(track)
      if (m.bay === 'kiln') this.load('piston')
      if (m.boss) this.load('exit')
      this.select(track)
      if (this.lastTick !== run.tick && track !== 'exit') {
        this.lastTick = run.tick
        if (run.mill.travel - this.lastTravel >= 52) {
          this.lastTravel = run.mill.travel
          this.sweep('triangle', 126, 59, 0.092, 0.048, 0, this.ambience)
          this.burst(940, 350, 0.064, 0.052, 0, this.ambience)
        }
        for (const v of m.vents) if (m.pressure(v) === steamWarning) this.burst(5200, 630, 0.46, 0.18)
      }
      return
    }
    if (mode === 'playing' && run instanceof Channel && run.rail) {
      const rail = run.rail
      const final = rail.section === 'exit'
      const track = final ? (rail.shift ? 'exit' : 'siege') : 'trains'
      this.load(track)
      if (rail.section === 'tunnel') this.load('siege')
      if (final) this.load('exit')
      this.select(track)
      if (run.tick !== this.lastTick) this.train(rail)
      this.lastTick = run.tick
      return
    }
    if (mode === 'playing' && run instanceof Channel && run.shaft) {
      const well = run.shaft
      const track = run.finish ? 'exit' : well.age ? 'impeller' : 'riser'
      this.load(track)
      if (well.progress > 0.72) this.load('impeller')
      if (well.age) this.load('exit')
      this.select(track)
      if (run.finish) {
        this.stop(this.shore)
        this.shore = undefined
        return
      }
      this.load('wash')
      this.shore ??= this.play('wash')
      if (this.lastTick !== run.tick) {
        this.lastTick = run.tick
        if (run.player.respawn) return
        if (well.rebound?.ticks === returnTime) this.sweep('triangle', 304, 1370, 0.25, 0.14)
        if (well.twin && !this.wasTwin) {
          this.burst(4300, 530, 0.36, 0.16)
          this.sweep('sine', 980, 239, 0.2, 0.11)
        }
        this.wasTwin = well.twin
        if (this.shore && run.tick % 8 === 0)
          this.shore.gain.gain.setTargetAtTime(well.age ? 0.075 : 0.125, this.audio.currentTime, 0.09)
        if (well.blasting && well.phase % 6 === 0) this.burst(3900, 380, 0.24, 0.13)
        if (run.player.support >= well.steps.length && run.tick % 16 === 0)
          this.sweep('triangle', 154, 61, 0.15, 0.063)
      }
      return
    }
    if (mode === 'playing' && run instanceof Channel && run.street) {
      this.street(run)
      return
    }
    if (mode !== 'playing' || !(run instanceof Channel) || !run.winch) {
      // Let the one-shot finish over the results screen.
      if (mode !== 'won' || (this.current !== 'exit' && this.current !== 'horizon')) this.select()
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

  private street(run: Channel) {
    const s = run.street!
    const t = run.tick
    const near = run.player.x > run.gateX - 340 || s.stage > 0
    const track = run.finish ? 'exit' : near ? 'sluice' : 'canals'
    this.load(track)
    if (run.player.x > run.gateX - 1150) this.load('sluice')
    if (near) this.load('exit')
    this.select(track)
    this.water(run.submerged && !run.finish)
    if (run.finish) {
      this.stop(this.shore)
      this.shore = undefined
      return
    }
    this.load('wash')
    this.shore ??= this.play('wash')
    if (this.lastTick === t) return
    this.lastTick = t
    if (this.shore && t % 6 === 0) {
      const level = run.mode === 'swim' ? 0.29 : near ? 0.09 : 0.115 + (214 - s.line) * 0.0019
      this.shore.gain.gain.setTargetAtTime(level, this.audio.currentTime, 0.09)
    }
    for (const [x, y, offset] of vents) {
      const gain = clamp(1 - Math.abs(x - run.player.x) / 250, 0, 1)
      if (!gain) continue
      const phase = (t + offset) % 154
      if ((phase === 0 || phase === 16) && heat(y, offset, t) === 'spark') {
        this.burst(7400, 3500, 0.065, gain * 0.11)
        this.sweep('triangle', 1520, 610, 0.06, gain * 0.035)
      }
      if (phase === 36 && heat(y, offset, t) === 'fire') {
        this.burst(3400, 210, 0.66, gain * 0.21)
        this.sweep('triangle', 181, 49, 0.38, gain * 0.105)
      }
    }
    if (!near) return
    if (s.moving && t % 7 === 0) {
      this.burst(2000, 330, 0.09, 0.09)
      this.sweep('triangle', 99, 52, 0.11, 0.065)
    }
    if (s.valve.timer === warningTicks) this.sweep('square', 310, 622, 0.21, 0.036)
    if (s.vented === 26) {
      this.burst(5700, 750, 0.42, 0.19)
      this.sweep('triangle', 1300, 240, 0.27, 0.08)
    }
    const a = s.pressure
    if (a && a.age >= releaseAt && a.age % 6 === 0)
      this.burst(a.kind === 'jet' ? 5500 : 1900, 370, 0.28, 0.122)
  }

  private stopWind() {
    if (this.wind) this.stop(this.wind)
    this.wind = undefined
    this.reflection = undefined
  }

  // The return carries only rapid effects, never the score or the wind.
  private cabinEcho() {
    if (!this.echo) {
      const tap = (this.echo = this.audio.createDelay(0.1))
      tap.delayTime.value = 0.054
      const steel = this.audio.createBiquadFilter()
      steel.frequency.value = 3100
      const amount = this.audio.createGain()
      amount.gain.value = 0.215
      tap.connect(steel).connect(amount).connect(this.effects)
    }
    return this.echo
  }

  private viaduct(run: Channel, f: Fleet) {
    const p = run.player,
      t = run.tick
    const covered = p.x >= cabin.x && p.x < cabin.x + cabin.w
    const inside = covered && p.y > cabin.y + 24 && p.y <= nearY + 1
    this.reflection = inside ? this.cabinEcho() : undefined
    if (this.wind && t % 6 === 0) {
      const exposure = f.encounter ? 0.36 : inside ? 0.12 : covered ? 0.54 : p.support < 0 ? 1.35 : 1
      this.wind.gain.gain.setTargetAtTime(levels.wind * exposure, this.audio.currentTime, 0.11)
    }

    // Each rail joint is 64 px apart. Keep the axle rhythm tied to the
    // train even while the player runs backwards or changes decks.
    const speed = 2.7 + (f.lastCar % 2 ? f.velocity : 0)
    const travel = this.lastTravel + speed
    if (Math.floor(travel / 64) > Math.floor(this.lastTravel / 64)) {
      const level = f.encounter ? 0.026 : inside ? 0.065 : 0.044
      this.burst(inside ? 1950 : 1250, 154, 0.13, level, 0, this.ambience)
      this.sweep('triangle', 158, 67, 0.085, level * 0.8, 0, this.ambience)
      this.burst(970, 188, 0.09, level * 0.78, 0.21 / speed, this.ambience)
    }
    this.lastTravel = travel
    if (p.support >= 0 && this.lastSupport < 0 && !p.respawn) {
      this.burst(1760, 115, 0.16, 0.094)
      this.sweep('triangle', inside ? 165 : 230, 68, 0.115, 0.061)
    }
    this.lastSupport = p.support
    if (f.encounter) {
      this.crane(f, t)
      return
    }
    for (const [i, c] of coils.entries()) {
      const level = clamp(1 - Math.abs(p.x - c.x) / 152, 0, 1) * (inside ? 0.32 : 1)
      const cycle = phase(t, i)
      if (level && charged(cycle) && cycle % 7 === 1) {
        this.burst(7150, 840, 0.095, 0.067 * level)
        this.sweep('sawtooth', 158, 90, 0.08, 0.018 * level)
      }
    }
  }

  private crane(f: Fleet, t: number) {
    const a = f.press
    if (f.roller && t % 7 === 0) this.burst(3900, 650, 0.13, 0.071)
    if (a?.frame === 1) this.sweep('sawtooth', 81, 289, 0.32, 0.033)
    if (!a) return
    if (a.frame === a.lock) {
      this.burst(2700, 670, 0.075, 0.12)
      this.sweep('square', 874, 292, 0.09, 0.064, 0.055)
    }
    if (a.frame === a.impact - 9) this.burst(7200, 470, 0.19, 0.099)
    if (a.frame === a.impact) {
      this.sweep('triangle', 114, 35, 0.35, 0.2)
      this.burst(1840, 62, 0.26, 0.24)
    }
    if (a.frame === a.impact + 12) {
      this.sweep('triangle', 113, 356, 0.23, 0.055)
      this.burst(2980, 640, 0.22, 0.058)
    }
  }

  private train(rail: Rail) {
    const { travel, section, shift, age } = rail
    const tunnel = section === 'tunnel'
    // Wheel pairs follow track joints. Crossing a joint during a boost
    // still triggers one pair even when the simulation skips its exact z.
    const passed = (spacing: number) => Math.floor(travel / spacing) > Math.floor(this.lastTravel / spacing)
    if (passed(78)) {
      this.burst(tunnel ? 1900 : 1150, 145, 0.1, 0.047, 0, this.ambience)
      this.sweep('triangle', 145, 54, 0.09, 0.034, 0, this.ambience)
      this.burst(980, 160, 0.086, 0.032, shift ? 0.046 : 0.079, this.ambience)
      if (tunnel) this.burst(900, 190, 0.2, 0.024, 0.159, this.ambience)
    }
    if (tunnel && passed(460)) this.burst(1700, 240, 0.55, 0.067, 0, this.ambience)
    if (section === 'siding' && passed(340)) this.burst(6200, 750, 0.51, 0.048, 0, this.ambience)
    if (section === 'fork' && shift === 1) {
      this.sweep('triangle', 278, 78, 0.13, 0.083)
      this.burst(2450, 110, 0.19, 0.12, 0.085)
    }
    if (section === 'exit') {
      const boss = rail.interlock
      if (shift === 1 || (!shift && boss.unlocked === age)) {
        this.burst(5300, 520, 0.79, 0.12)
        this.sweep('sawtooth', 69, 124, 0.65, 0.026)
      }
      if (!shift && boss.phase === 68) {
        this.sweep('triangle', 152, 39, 0.47, 0.18)
        this.burst(1400, 120, 0.48, 0.19)
      }
    } else if (shift === 1) {
      this.sweep('triangle', 79, 199, 0.72, 0.035)
      this.burst(2700, 450, 0.54, 0.052)
    }
    this.lastTravel = travel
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
            this.burst(7900, 1150, 0.68, 0.051, 0, this.ambience)
        }
      } else if (x > 3300 && run.tick % 42 === 0) {
        this.sweep('triangle', 165, 84, 0.23, 0.034, 0, this.ambience)
        this.burst(1300, 270, 0.18, 0.05, 0, this.ambience)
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
    if (
      !(run instanceof Channel) ||
      (!run.freight &&
        !run.mill &&
        !run.rail &&
        !run.fleet &&
        !run.street &&
        !run.shaft &&
        !run.anchor &&
        !run.pilot)
    )
      return super.cue(id)
    switch (id) {
      case 'hit':
        if (run.tick - this.lastHit < 4) return
        this.lastHit = run.tick
        this.burst(2800, 750, 0.048, 0.072)
        break
      // Balance sustained fire at the actual firing cadence. Laser and
      // fireball are quieter already and double as enemy cues in the station.
      case 'shoot':
        this.sweep('square', 702, 108, 0.073, 0.036)
        this.burst(5600, 920, 0.06, 0.108)
        return
      case 'machine':
        this.burst(4200, 450, 0.057, 0.12)
        this.sweep('triangle', 356, 67, 0.07, 0.065)
        return
      case 'fan':
        this.burst(4900, 280, 0.145, 0.132)
        this.sweep('sawtooth', 343, 65, 0.119, 0.052)
        this.sweep('triangle', 169, 43, 0.178, 0.067)
        return
      case 'charge':
        // Rising relay buzz, distinct from the player's falling laser chirp.
        this.sweep('sawtooth', 106, 397, 0.33, 0.052)
        this.sweep('triangle', 328, 1170, 0.32, 0.096, 0.19)
        this.burst(3420, 1250, 0.23, 0.076, 0.22)
        break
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
        this.burst(3800, 96, 0.88, run.fleet ? 0.32 : 0.41)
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
