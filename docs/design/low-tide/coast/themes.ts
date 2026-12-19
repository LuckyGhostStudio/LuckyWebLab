// Three original title cues. Durations and positions use quarter notes.
// The title's A–B–C# turn is also the opening of coda.ts.
export const names = ['海风还早', '今天也不想干活', '退潮以后']
type Note = [number, number, number]
type Voice = 'bass' | 'nylon' | 'reed' | 'wood' | 'felt'
type Ctx = BaseAudioContext
const chord = {
  D: [38, 54, 57, 61, 64],
  A: [37, 52, 57, 59, 64],
  Bm: [35, 50, 54, 57, 61],
  F: [42, 52, 57, 61, 66],
  G: [31, 50, 55, 59, 66],
  Df: [30, 50, 57, 62, 64],
  E: [40, 50, 55, 59, 64],
  A7: [33, 52, 55, 61, 64],
  Gm: [31, 50, 55, 58, 64],
  Bd: [35, 51, 57, 60, 66],
  B: [35, 51, 54, 57, 63],
  D6: [38, 54, 57, 59, 64],
  C: [36, 52, 55, 59, 62],
  Gd: [38, 50, 55, 59, 64],
  As: [33, 50, 55, 59, 64],
}
type Changes = (keyof typeof chord)[]
const air: Note[][] = [
  [
    [0.46, 69, 0.45],
    [1, 71, 0.7],
    [2, 73, 0.8],
  ],
  [
    [0, 76, 1.31],
    [1.55, 73, 0.33],
    [2, 69, 0.7],
  ],
  [
    [0, 66, 1.9],
    [2.45, 64, 0.36],
  ],
  [
    [0, 62, 1.1],
    [1.5, 64, 1.14],
  ],
  [
    [0.5, 67, 0.4],
    [1, 69, 0.48],
    [1.54, 71, 1.25],
  ],
  [
    [0.04, 69, 1.46],
    [2, 66, 0.77],
  ],
  [
    [0, 64, 1.26],
    [1.51, 62, 0.34],
    [2, 64, 0.8],
  ],
  [],
  [
    [0, 66, 0.74],
    [0.98, 69, 0.45],
    [1.53, 71, 0.4],
    [2, 73, 0.68],
  ],
  [
    [0, 76, 1.84],
    [2.06, 78, 0.68],
  ],
  [
    [0, 74, 1.1],
    [1.51, 71, 0.36],
    [2, 69, 0.72],
  ],
  [[0.48, 66, 1.95]],
  [
    [0, 67, 0.6],
    [1, 71, 0.65],
    [2.05, 74, 0.76],
  ],
  [
    [0, 73, 1.28],
    [1.5, 69, 0.4],
    [2, 64, 0.87],
  ],
  [[0.04, 62, 2.25]],
  [],
]
const skip: Note[][] = [
  [
    [0, 69, 0.38],
    [0.63, 71, 0.25],
    [1, 73, 0.86],
    [2.63, 69, 0.26],
    [3, 66, 0.57],
  ],
  [
    [0.62, 64, 0.28],
    [1, 69, 0.78],
    [2.67, 61, 0.31],
    [3, 64, 0.78],
  ],
  [
    [0.62, 66, 0.33],
    [1, 69, 1.22],
    [2.62, 71, 0.23],
    [3, 74, 0.68],
  ],
  [
    [0, 73, 0.38],
    [0.66, 71, 0.24],
    [1, 69, 0.59],
    [2.66, 66, 0.31],
    [3, 69, 0.56],
  ],
  [
    [0, 71, 0.42],
    [0.61, 74, 0.24],
    [1, 78, 0.97],
    [3, 74, 0.37],
    [3.64, 71, 0.21],
  ],
  [
    [0, 69, 0.78],
    [1.6, 66, 0.39],
    [2, 64, 1.16],
  ],
  [
    [0.62, 67, 0.28],
    [1, 64, 0.54],
    [2, 62, 0.39],
    [2.64, 59, 0.35],
    [3, 62, 0.76],
  ],
  [
    [0, 61, 0.38],
    [0.61, 62, 0.29],
    [1, 64, 0.84],
    [3.02, 69, 0.45],
  ],
  [
    [0.62, 69, 0.31],
    [1, 71, 0.42],
    [1.65, 73, 0.25],
    [2, 76, 0.94],
    [3.66, 73, 0.21],
  ],
  [
    [0, 71, 0.46],
    [1, 69, 0.49],
    [2.59, 73, 0.35],
    [3, 76, 0.82],
  ],
  [
    [0, 79, 0.62],
    [1, 78, 0.43],
    [1.62, 76, 0.27],
    [2, 74, 1.4],
  ],
  [
    [0.63, 70, 0.35],
    [1, 69, 0.61],
    [2.65, 67, 0.25],
    [3, 64, 0.55],
  ],
  [
    [0, 66, 0.6],
    [1, 64, 0.44],
    [1.65, 62, 0.27],
    [2, 66, 0.8],
    [3.63, 69, 0.24],
  ],
  [
    [0, 71, 0.58],
    [1, 69, 0.47],
    [1.62, 67, 0.33],
    [2, 64, 0.76],
    [3, 61, 0.38],
  ],
  [
    [0, 62, 1.57],
    [2.63, 69, 0.31],
    [3, 66, 0.59],
  ],
  [
    [0, 62, 0.53],
    [2.64, 64, 0.39],
  ],
]
const dusk: Note[][] = [
  [
    [0, 69, 1.34],
    [1.55, 71, 0.43],
    [2, 73, 1.68],
  ],
  [
    [0.54, 76, 0.93],
    [1.53, 74, 0.45],
    [2, 69, 1.66],
  ],
  [
    [0.01, 66, 1.74],
    [2.02, 62, 1.14],
    [3.5, 64, 0.46],
  ],
  [[0, 66, 2.9]],
  [
    [0.5, 67, 0.47],
    [1, 71, 1.25],
    [2.55, 74, 1.11],
  ],
  [
    [0, 73, 0.92],
    [1, 69, 1.9],
    [3.53, 66, 0.32],
  ],
  [
    [0, 64, 1],
    [1.02, 62, 0.66],
    [2, 59, 1.73],
  ],
  [
    [0, 57, 1.93],
    [3, 64, 0.74],
  ],
  [
    [0, 66, 0.96],
    [1, 69, 0.49],
    [1.55, 71, 0.44],
    [2, 73, 1.72],
  ],
  [
    [0, 78, 1.39],
    [1.54, 76, 0.38],
    [2, 74, 1.68],
  ],
  [
    [0, 71, 1.2],
    [1.53, 69, 0.45],
    [2.01, 67, 0.95],
    [3, 66, 0.83],
  ],
  [
    [0, 64, 1.66],
    [2.04, 62, 1.58],
  ],
  [
    [0.06, 59, 0.92],
    [1, 62, 0.45],
    [1.5, 64, 0.41],
    [2, 67, 1.89],
  ],
  [
    [0, 69, 1.26],
    [1.55, 67, 0.46],
    [2, 64, 1.33],
    [3.54, 61, 0.32],
  ],
  [[0, 62, 2.86]],
  [
    [1, 57, 1.31],
    [2.56, 64, 1.03],
  ],
]
const tunes: [number, number, Changes, Note[][]][] = [
  [78, 3, ['D', 'A', 'Bm', 'F', 'G', 'Df', 'E', 'A7', 'D', 'F', 'Bm', 'Df', 'E', 'A7', 'D6', 'As'], air],
  [108, 4, ['D', 'A', 'Bm', 'F', 'G', 'Df', 'E', 'A7', 'D', 'F', 'G', 'Gm', 'Df', 'A7', 'D6', 'As'], skip],
  [72, 4, ['D', 'A', 'Bm', 'F', 'G', 'Df', 'E', 'As', 'D', 'Bm', 'G', 'Gm', 'E', 'A7', 'D6', 'As'], dusk],
]
export const seconds = tunes.map(([bpm, beats, bars]) => (60 / bpm) * beats * bars.length)

// A small, stereo acoustic space. Fixed seed so versions can be compared at equal loudness.
export function arrange(ctx: Ctx, out: AudioNode, song: number, start = 0) {
  const [tempo, count, bars, lead] = tunes[song],
    beat = 60 / tempo
  let seed = 5932
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const air = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const noise = air.getChannelData(0)
  for (let j = 0; j < noise.length; j++) noise[j] = rand() * 2 - 1
  const room = ctx.createConvolver(),
    wet = ctx.createGain()
  const tail = ctx.createBuffer(2, ctx.sampleRate * 1.8, ctx.sampleRate)
  for (let ear = 0; ear < 2; ear++) {
    const data = tail.getChannelData(ear)
    for (let i = 1100; i < data.length; i++) data[i] = (rand() * 2 - 1) * Math.exp((-5 * i) / data.length)
  }
  room.buffer = tail
  wet.gain.value = [0.22, 0.135, 0.33][song]
  room.connect(wet).connect(out)
  function channel(pan: number) {
    const dest = ctx.createStereoPanner()
    dest.pan.value = pan
    dest.connect(room)
    dest.connect(out)
    return dest
  }
  function brush(t: number, hz: number, vol: number, len: number, attack: number, pan: number) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      amp = ctx.createGain()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = 0.7
    src.buffer = air
    src.loop = true
    amp.gain.setValueAtTime(0, t)
    amp.gain.linearRampToValueAtTime(vol, t + attack)
    amp.gain.exponentialRampToValueAtTime(0.00001, t + len)
    src.connect(filter).connect(amp).connect(channel(pan))
    src.start(t, rand())
    src.stop(t + len)
  }
  const profiles: Record<Voice, number[]> = {
    nylon: [1, 0.51, 0.25, 0.125, 0.054, 0.08, 0.029],
    bass: [1, 0.71, 0.28, 0.12, 0.045],
    reed: [1, 0.2, 0.123, 0.031, 0.02],
    wood: [1, 0.23, 0.092, 0.016],
    felt: [1, 0.54, 0.16, 0.106, 0.09, 0.037, 0.02, 0.019],
  }
  function note(voice: Voice, key: number, t: number, len: number, volume: number, pan: number) {
    const dest = channel(pan),
      freq = 440 * 2 ** ((key - 69) / 12),
      v = volume * (0.94 + 0.09 * rand())
    const reed = voice === 'reed',
      piano = voice === 'felt',
      stick = voice === 'wood'
    const attack = reed ? 0.076 : piano ? 0.007 : 0.004
    const flutter = ctx.createOscillator(),
      depth = ctx.createGain()
    if (reed) {
      flutter.frequency.value = 4.76
      depth.gain.setValueAtTime(0, t)
      depth.gain.linearRampToValueAtTime(10, t + len * 0.94)
      flutter.connect(depth)
      flutter.start(t)
      flutter.stop(t + len + 0.2)
      brush(t, 2600, 0.004, len + 0.1, 0.06, pan)
    } else if (!piano) brush(t, stick ? 980 : 2100, v * 0.25, 0.066, 0.004, pan)
    profiles[voice].forEach((weight, h) => {
      const wave = ctx.createOscillator(),
        gain = ctx.createGain()
      const ratio = stick ? [1, 3.98, 9.24, 13.6][h] : (h + 1) * (1 + (piano ? 0.00022 : 0.000095) * h * h)
      const f = freq * ratio,
        peak = weight * v
      wave.frequency.setValueAtTime(f * (reed ? 0.987 : 1.003), t)
      wave.frequency.exponentialRampToValueAtTime(f, t + (reed ? 0.08 : 0.03))
      if (reed) depth.connect(wave.detune)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(peak, t + attack)
      const length = reed ? len + 0.14 : Math.max(0.095, len / (1 + (piano ? 0.25 : 0.51) * h))
      gain.gain.exponentialRampToValueAtTime(
        peak * (reed ? 0.67 : stick ? 0.45 : 0.34),
        t + length * (reed ? 0.72 : 0.24)
      )
      gain.gain.exponentialRampToValueAtTime(0.000001, t + length)
      wave.connect(gain).connect(dest)
      wave.start(t)
      wave.stop(t + length + 0.01)
      if (piano && h < 2 && key > 54) {
        // The slightly sharp second string beats against the first.
        const pair = ctx.createOscillator(),
          mix = ctx.createGain()
        pair.frequency.value = f * 1.00165
        mix.gain.value = 0.39
        pair.connect(mix).connect(gain)
        pair.start(t + 0.003)
        pair.stop(t + length + 0.02)
      }
    })
  }
  // A long, filtered swell under A and C. The brush kit takes its place in B.
  if (song !== 1)
    for (let i = 0; i < 6; i++) {
      const t = start + (i * seconds[song]) / 6
      brush(t, 580, 0.041, seconds[song] / 6 + 2, 2.9, -0.18)
      brush(t + 1.43, 1570, 0.013, 4.35, 1.2, 0.55)
    }
  bars.forEach((name, bar) => {
    const c = chord[name],
      t = start + 0.022 + bar * count * beat
    const at = (n: number) => t + n * beat + 0.009 * rand()
    const last = bar === 15,
      strong = bar >= 8 && bar < 14
    if (song === 0) {
      note('bass', c[0], at(0), 2.04, 0.068, -0.08)
      const arpeggio = bar % 2 ? [2, 1, 3, 2, 4] : [1, 3, 2, 4, 2]
      arpeggio.forEach((j, i) => {
        if (last && i >= 3) return
        note('nylon', c[j], at((i + 1) * 0.5), 1.62, i % 2 ? 0.046 : 0.036, -0.3 + 0.11 * (j % 2))
      })
      if ([3, 7, 11, 15].includes(bar)) {
        note('wood', c[2] + 12, at(1.55), 0.91, 0.034, 0.47)
        note('wood', c[1] + 12, at(2.06), 1, 0.028, 0.47)
      }
    } else if (song === 1) {
      note('bass', c[0], at(0), 1.14, 0.067, -0.14)
      if (!last) note('bass', c[0] + 7, at(2), 0.7, 0.063, -0.11)
      for (const off of last ? [1] : [1, 3]) {
        for (const j of [1, 2, 3]) note('nylon', c[j], at(off) + 0.014 * j, 0.3, 0.038, 0.32)
        brush(at(off + 0.05), 2150, 0.039, 0.21, 0.018, 0.28)
      }
      for (const off of [0, 0.65, 2, 2.65])
        if (!last) brush(at(off), 4600, off % 1 ? 0.015 : 0.024, 0.117, 0.003, -0.4)
      if (bar % 4 === 3)
        note('bass', bars[bar + 1] ? chord[bars[bar + 1]][0] - 1 : 37, at(3.63), 0.28, 0.051, -0.09)
    } else {
      note('felt', c[0], at(0), 3.7, 0.051, -0.24)
      for (const [pos, j] of [
        [0.52, 1],
        [1, 2],
        [1.51, 3],
        [2.52, 4],
        [3, 2],
        [3.52, 1],
      ]) {
        if ((bar === 7 || last) && pos > 1) continue
        note('nylon', c[j], at(pos), 1.9, pos === 1 ? 0.038 : 0.026, -0.39)
      }
      if (strong || bar === 14) note('reed', c[2], at(0.13), 2.23, 0.016, -0.08)
    }
    for (const [i, k, d] of lead[bar]) {
      const time = at(i),
        vol = i === 0 ? 1 : 0.9
      if (song === 0) note('reed', k, time, d * beat, 0.052 * vol, 0.18)
      if (song === 1) note('wood', k, time, Math.max(0.58, d * beat * 1.95), 0.081 * vol, -0.02)
      if (song === 2) note('felt', k, time, d * beat + 1.46, 0.052 * vol, 0.19)
      if (strong && i < 0.3) note('nylon', k - 12, time + 0.022, 1.3, 0.027, -0.03)
    }
  })
}
