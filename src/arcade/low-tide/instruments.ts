// A shared, short room response for the instruments and close-up foley.
const pitch = (n: number) => 440 * 2 ** ((n - 69) / 12)
export function studio(ctx: AudioContext, output: AudioNode) {
  const rate = ctx.sampleRate
  let seed = 415
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const air = ctx.createBuffer(1, rate * 2, rate)
  const samples = air.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1
  const room = ctx.createConvolver(),
    impulse = ctx.createBuffer(2, rate * 0.74, rate)
  for (let c = 0; c < 2; c++) {
    const ir = impulse.getChannelData(c)
    for (let i = 600; i < ir.length; i++) ir[i] = (random() * 2 - 1) * Math.exp((-7 * i) / ir.length)
  }
  room.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = 0.17
  room.connect(wet).connect(output)
  function envelope(node: AudioNode, t: number, length: number, volume: number, pan: number, attack = 0.003) {
    const gain = ctx.createGain(),
      spread = ctx.createStereoPanner()
    spread.pan.value = pan
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + attack)
    gain.gain.exponentialRampToValueAtTime(volume * 0.32, t + attack + (length - attack) * 0.25)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    node.connect(gain).connect(spread)
    spread.connect(room)
    spread.connect(output)
  }
  function tone(t: number, a: number, b: number, len: number, vol: number, p = 0, attack = 0.003) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(a, t)
    osc.frequency.exponentialRampToValueAtTime(b, t + len * 0.67)
    envelope(osc, t, len, vol, p, attack)
    osc.start(t)
    osc.stop(t + len)
  }
  function noise(t: number, hz: number, end: number, q: number, len: number, vol: number, pan = 0, attack = 0.002) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    src.buffer = air
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(hz, t)
    filter.frequency.exponentialRampToValueAtTime(end, t + len)
    filter.Q.value = q
    src.connect(filter)
    envelope(filter, t, len, vol, pan, attack)
    src.start(t, random() * 0.39, len)
  }
  function string(t: number, key: number, len: number, vol: number, pan = 0, bass = false) {
    const freq = pitch(key)
    const profile = bass ? [0.8, 0.59, 0.18, 0.2, 0.06] : [0.89, 0.45, 0.19, 0.08, 0.055, 0.03]
    profile.forEach((level, i) => {
      const f = freq * (i + 1) * (1 + 0.0003 * i * i)
      tone(t, f * 1.006, f, len / (1 + 0.54 * i), vol * level, pan, 0.005)
    })
    noise(t, 1900, 510, 0.85, 0.072, vol * 0.3, pan)
    tone(t, 223, 181, 0.088, vol * 0.12, pan)
  }
  function reed(t: number, key: number, len: number, vol: number) {
    const f = pitch(key)
    const lfo = ctx.createOscillator(),
      depth = ctx.createGain()
    lfo.frequency.value = 4.7
    depth.gain.setValueAtTime(0, t)
    depth.gain.linearRampToValueAtTime(9, t + len * 0.63)
    lfo.connect(depth)
    lfo.start(t)
    lfo.stop(t + len)
    for (const [h, a] of [
      [1, 1],
      [2, 0.128],
      [3, 0.058],
      [4, 0.013],
    ]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner()
      pan.pan.value = 0.18
      osc.frequency.setValueAtTime(h * f * 0.976, t)
      osc.frequency.exponentialRampToValueAtTime(h * f, t + 0.057)
      depth.connect(osc.detune)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(vol * a, t + 0.056)
      gain.gain.linearRampToValueAtTime(vol * a * 0.58, t + len * 0.73)
      gain.gain.exponentialRampToValueAtTime(0.00001, t + len)
      osc.connect(gain).connect(pan)
      pan.connect(output)
      pan.connect(room)
      osc.start(t)
      osc.stop(t + len)
    }
    noise(t, 1700, 1020, 1.8, len * 0.84, vol * 0.28, 0.2, 0.04)
  }
  function marimba(t: number, key: number, vol: number) {
    const f = pitch(key)
    tone(t, f * 1.002, f, 0.56, vol, -0.1)
    tone(t, f * 3.98, f * 3.96, 0.107, vol * 0.26, -0.1)
    tone(t, f * 2, f * 2, 0.28, vol * 0.17, 0.15)
    noise(t, 1800, 370, 0.65, 0.048, vol * 0.43)
  }
  function tap(t: number, f: number, level: number, pan = 0) {
    tone(t, f * 1.04, f, .094, level, pan)
    tone(t + .001, f * 1.97, f * 1.88, .057, level * .4, pan)
    noise(t, 1930, 460, 1.1, .048, level * 1.1, pan)
  }
  return { tone, noise, string, reed, marimba, tap }
}
