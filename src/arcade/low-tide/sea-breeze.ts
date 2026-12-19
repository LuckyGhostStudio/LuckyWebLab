// 海风还早 · A. 16 bars in 3/4. The opening A–B–C♯ is answered in coda.ts.
// One step per eighth note keeps sound nodes short-lived on menu changes.
export const titleStep = 30 / 78
const bars = ['D', 'A', 'Bm', 'F', 'G', 'Df', 'E', 'A7', 'D', 'F', 'Bm', 'Df', 'E', 'A7', 'D6', 'As'] as const
type Note = [number, number, number]
type Voice = 'bass' | 'nylon' | 'reed' | 'wood'
const chord = {
  D: [38, 54, 57, 61, 64],
  A: [37, 52, 57, 59, 64],
  Bm: [35, 50, 54, 57, 61],
  F: [42, 52, 57, 61, 66],
  G: [31, 50, 55, 59, 66],
  Df: [30, 50, 57, 62, 64],
  E: [40, 50, 55, 59, 64],
  A7: [33, 52, 55, 61, 64],
  D6: [38, 54, 57, 59, 64],
  As: [33, 50, 55, 59, 64],
}
const lead: Note[][] = [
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

export function seaBreeze(ctx: BaseAudioContext, out: AudioNode) {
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
  wet.gain.value = 0.22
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
  }
  function note(voice: Voice, key: number, t: number, len: number, volume: number, pan: number) {
    const dest = channel(pan),
      freq = 440 * 2 ** ((key - 69) / 12),
      v = volume * (0.94 + 0.09 * rand())
    const reed = voice === 'reed',
      stick = voice === 'wood'
    const attack = reed ? 0.076 : 0.004
    const depth = reed ? ctx.createGain() : undefined
    if (depth) {
      const flutter = ctx.createOscillator()
      flutter.frequency.value = 4.76
      depth.gain.setValueAtTime(0, t)
      depth.gain.linearRampToValueAtTime(10, t + len * 0.94)
      flutter.connect(depth)
      flutter.start(t)
      flutter.stop(t + len + 0.2)
      brush(t, 2600, 0.004, len + 0.1, 0.06, pan)
    } else brush(t, stick ? 980 : 2100, v * 0.25, 0.066, 0.004, pan)
    profiles[voice].forEach((weight, h) => {
      const wave = ctx.createOscillator(),
        gain = ctx.createGain()
      const ratio = stick ? [1, 3.98, 9.24, 13.6][h] : (h + 1) * (1 + 0.000095 * h * h)
      const f = freq * ratio,
        peak = weight * v
      wave.frequency.setValueAtTime(f * (reed ? 0.987 : 1.003), t)
      wave.frequency.exponentialRampToValueAtTime(f, t + (reed ? 0.08 : 0.03))
      depth?.connect(wave.detune)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(peak, t + attack)
      const length = reed ? len + 0.14 : Math.max(0.095, len / (1 + 0.51 * h))
      gain.gain.exponentialRampToValueAtTime(
        peak * (reed ? 0.67 : stick ? 0.45 : 0.34),
        t + length * (reed ? 0.72 : 0.24)
      )
      gain.gain.exponentialRampToValueAtTime(0.000001, t + length)
      wave.connect(gain).connect(dest)
      wave.start(t)
      wave.stop(t + length + 0.01)
    })
  }

  return (cursor: number, time: number) => {
    const step = cursor % (bars.length * 6)
    const bar = Math.floor(step / 6), half = step % 6
    const c = chord[bars[bar]]
    const at = (offset = 0) => time + .022 + offset * titleStep + .009 * rand()

    // Six swells overlap the bar lines, including the end of the loop.
    if (step % 16 === 0) brush(time, 580, .041, titleStep * 16 + 2, 2.9, -.18)
    if (step % 16 === 3) brush(time + 1.43 - 3 * titleStep, 1570, .013, 4.35, 1.2, .55)
    if (!half) note('bass', c[0], at(), 2.04, .068, -.08)
    else if (bar !== 15 || half < 4) {
      const j = (bar % 2 ? [2, 1, 3, 2, 4] : [1, 3, 2, 4, 2])[half - 1]
      note('nylon', c[j], at(), 1.62, half % 2 ? .036 : .046, -.3 + .11 * (j % 2))
    }
    if (bar % 4 === 3) {
      if (half === 3) note('wood', c[2] + 12, at(.1), .91, .034, .47)
      if (half === 4) note('wood', c[1] + 12, at(.12), 1, .028, .47)
    }
    for (const [beat, key, length] of lead[bar]) {
      if (Math.floor(beat * 2) !== half) continue
      const t = at(beat * 2 - half)
      note('reed', key, t, length * titleStep * 2, beat ? .0468 : .052, .18)
      if (bar >= 8 && bar < 14 && beat < .3) note('nylon', key - 12, t + .022, 1.3, .027, -.03)
    }
  }
}
