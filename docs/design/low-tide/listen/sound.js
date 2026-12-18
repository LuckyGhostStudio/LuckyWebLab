// Listening sketches only. Render into independent buffers so swapping the
// foley never changes the musical clock. The game is not imported by the page.
const rate = 32000
const musicLengths = [(64 * 60) / 94, (16 * 60) / 74, (32 * 60) / 111]
const pitch = (n) => 440 * 2 ** ((n - 69) / 12)
const audioCache = new Map()

// Feed the original scheduler a virtual clock without waiting in real time.
function clockAt(ctx, clock) {
  return new Proxy(ctx, {
    get(target, key) {
      if (key === 'currentTime') return clock.now
      const value = target[key]
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}

function studio(ctx) {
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
  room.connect(wet).connect(ctx.destination)
  function envelope(node, t, length, volume, pan, attack = 0.003) {
    const gain = ctx.createGain(),
      spread = ctx.createStereoPanner()
    spread.pan.value = pan
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + attack)
    gain.gain.exponentialRampToValueAtTime(volume * 0.32, t + attack + (length - attack) * 0.25)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + length)
    node.connect(gain).connect(spread)
    spread.connect(room)
    spread.connect(ctx.destination)
  }
  function tone(t, a, b, len, vol, p = 0, attack = 0.003) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(a, t)
    osc.frequency.exponentialRampToValueAtTime(b, t + len * 0.67)
    envelope(osc, t, len, vol, p, attack)
    osc.start(t)
    osc.stop(t + len)
  }
  function noise(t, hz, end, q, len, vol, pan = 0, attack = 0.002) {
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
  function string(t, key, len, vol, pan = 0, bass = false) {
    const freq = pitch(key)
    const profile = bass ? [0.8, 0.59, 0.18, 0.2, 0.06] : [0.89, 0.45, 0.19, 0.08, 0.055, 0.03]
    profile.forEach((level, i) => {
      const f = freq * (i + 1) * (1 + 0.0003 * i * i)
      tone(t, f * 1.006, f, len / (1 + 0.54 * i), vol * level, pan, 0.005)
    })
    noise(t, 1900, 510, 0.85, 0.072, vol * 0.3, pan)
    tone(t, 223, 181, 0.088, vol * 0.12, pan)
  }
  function reed(t, key, len, vol) {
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
      pan.connect(ctx.destination)
      pan.connect(room)
      osc.start(t)
      osc.stop(t + len)
    }
    noise(t, 1700, 1020, 1.8, len * 0.84, vol * 0.28, 0.2, 0.04)
  }
  function marimba(t, key, vol) {
    const f = pitch(key)
    tone(t, f * 1.002, f, 0.56, vol, -0.1)
    tone(t, f * 3.98, f * 3.96, 0.107, vol * 0.26, -0.1)
    tone(t, f * 2, f * 2, 0.28, vol * 0.17, 0.15)
    noise(t, 1800, 370, 0.65, 0.048, vol * 0.43)
  }
  return { tone, noise, string, reed, marimba }
}

// 晒网午后 — eight bars in 6/8. Fingerpicked open strings answer the breath line.
function afternoon(ctx) {
  const { string, reed } = studio(ctx)
  const eighth = 60 / (74 * 3)
  const changes = [
    [43, 50, 59, 62, 69],
    [42, 50, 57, 62, 66],
    [40, 52, 55, 59, 66],
    [38, 50, 57, 60, 66],
    [36, 48, 55, 59, 64],
    [35, 50, 55, 62, 67],
    [33, 48, 55, 59, 64],
    [38, 50, 57, 60, 66],
  ]
  changes.forEach(([root, ...chord], bar) => {
    const t = bar * 6 * eighth + 0.018
    string(t, root, 1.45, 0.052, -0.06, true)
    ;[1, 2, 0, 3, 2, 1].forEach((p, i) => {
      if (bar === 7 && i === 5) return
      string(t + eighth * i + (i % 2 ? 0.012 : 0), chord[p], 1.23, i === 3 ? 0.033 : 0.024, -0.34)
    })
  })
  for (const [step, key, length] of [
    [2, 71, 1],
    [3, 74, 2.9],
    [6, 69, 1.9],
    [8, 67, 1],
    [9, 66, 2.6],
    [12, 64, 2.9],
    [15, 67, 1.7],
    [17, 71, 1],
    [18, 69, 3.6],
    [23, 67, 1],
    [24, 76, 2.7],
    [27, 74, 1.7],
    [29, 71, 1],
    [30, 69, 1.9],
    [32, 71, 1],
    [33, 67, 2.9],
    [37, 64, 1.7],
    [39, 67, 1.8],
    [41, 69, 1],
    [42, 66, 2],
    [44, 62, 2.7],
  ])
    reed(step * eighth + 0.025, key, eighth * length, 0.024)
}

// 咸汽水 — offbeat strums, round bass, short wood bars, brushes on two and four.
function soda(ctx) {
  const { string, noise, marimba, tone } = studio(ctx)
  const eighth = 30 / 111
  const chords = [
    [41, 57, 60, 64],
    [38, 53, 57, 60],
    [43, 58, 62, 65],
    [36, 52, 58, 62],
    [41, 57, 62, 65],
    [45, 55, 60, 64],
    [43, 53, 58, 62],
    [36, 52, 55, 58],
  ]
  const notes = [
    [69, 0, 72, 0, 0, 74, 72, 0],
    [0, 0, 69, 65, 0, 64, 65, 0],
    [67, 0, 0, 70, 0, 74, 0, 72],
    [0, 67, 0, 64, 0, 0, 60, 0],
    [0, 65, 69, 0, 72, 0, 74, 0],
    [76, 0, 0, 72, 0, 69, 0, 67],
    [0, 70, 0, 69, 67, 0, 65, 0],
    [64, 0, 62, 0, 60, 0, 0, 0],
  ]
  chords.forEach(([bass, ...chord], bar) => {
    notes[bar].forEach((key, i) => {
      const t = (bar * 8 + i + (i % 2 ? 0.18 : 0)) * eighth + 0.01
      if (i === 0 || i === 4) string(t, bass + (i ? 7 : 0), 0.76, 0.06, 0, true)
      if (i === 1 || i === 5) chord.forEach((n, j) => string(t + j * 0.014, n, 0.17, 0.016, 0.39))
      if (i === 2 || i === 6) {
        noise(t, 1700, 4000, 0.65, 0.16, 0.016, -0.3, 0.012)
        tone(t, 260, 227, 0.079, 0.012)
      }
      if (key) marimba(t, key, 0.044)
    })
  })
}

// The original clock, with the same cue spacing as a 200-point catch.
const catchTimes = [0.437, 0.587, 0.737, 0.887, 1.037, 1.187, 1.337, 1.487, 1.637, 1.787]
function current(ctx, kind) {
  const clock = { now: 0 }
  const original = clockAt(ctx, clock)
  if (kind === 'music') {
    const score = new Score(original, 'play')
    clearInterval(score.timer)
    while (clock.now < musicLengths[0] - 0.34) {
      clock.now += 0.1
      score.schedule()
    }
    return
  }
  const game = new Sound()
  game.ctx = original
  game.effects = ctx.createGain()
  game.effects.connect(ctx.destination)
  function play(t, cue) {
    clock.now = t
    game.play(cue)
  }
  if (kind === 'blast') {
    play(0.19, 'blast')
    return
  }
  play(0, 'cast')
  if (kind === 'miss') {
    play(0.55, 'miss')
    return
  }
  const stone = kind === 'rock'
  play(stone ? 0.537 : 0.262, stone ? 'thud' : 'clink')
  const turns = stone ? Array.from({ length: 15 }, (_, i) => 0.712 + i * 0.2625) : catchTimes
  turns.forEach((t) => play(t, 'crank'))
  if (!stone) play(1.796, 'cash')
}

function natural(ctx, kind) {
  const { tone, noise } = studio(ctx)
  function tap(t, f, level, pan = 0) {
    tone(t, f * 1.04, f, 0.094, level, pan)
    tone(t + 0.001, f * 1.97, f * 1.88, 0.057, level * 0.4, pan)
    noise(t, 1930, 460, 1.1, 0.048, level * 1.1, pan)
  }
  if (kind === 'blast') {
    // Fuse skates down the rope, followed by a pocket of air and a few grains.
    noise(0.004, 6050, 1640, 0.85, 0.184, 0.085, -0.15, 0.025)
    for (let i = 0; i < 6; i++) noise(0.019 + i * 0.024, 3600 + i * 345, 1320, 1.2, 0.029, 0.036)
    tone(0.186, 159, 52, 0.39, 0.19)
    tone(0.192, 266, 121, 0.249, 0.084)
    noise(0.183, 950, 180, 0.59, 0.45, 0.32)
    noise(0.184, 2800, 590, 0.7, 0.13, 0.118)
    for (const [t, hz, p] of [
      [0.31, 663, -0.3],
      [0.383, 515, 0.26],
      [0.453, 394, -0.2],
      [0.565, 420, 0.32],
    ]) {
      tap(t, hz, 0.025, p)
      noise(t, 3700, 1100, 1, 0.062, 0.028, p)
    }
    return
  }
  // Latch, then a short fall of rope. Keep the take-up soft and off the beat.
  tap(0, 416, 0.053, -0.1)
  tap(0.034, 612, 0.028)
  noise(0.019, 2600, 481, 0.78, 0.24, 0.078, 0.03, 0.058)
  if (kind === 'miss') {
    tap(0.55, 517, 0.035)
    tap(0.588, 339, 0.027)
    noise(0.59, 735, 2421, 0.69, 0.31, 0.049, 0.08, 0.054)
    return
  }
  const stone = kind === 'rock',
    hit = stone ? 0.537 : 0.262
  if (stone) {
    tone(hit, 166, 118, 0.224, 0.106)
    tap(hit + 0.019, 338, 0.048)
    noise(hit, 1120, 273, 0.8, 0.283, 0.139)
  } else {
    tap(hit, 460, 0.065)
    for (const [hz, v] of [
      [896, 0.039],
      [1457, 0.017],
      [2308, 0.01],
    ])
      tone(hit + 0.016, hz, hz * 0.995, 0.23, v, 0.06)
  }
  const turns = stone ? 10 : 5
  for (let i = 0; i < turns; i++) {
    const t = hit + 0.18 + i * (stone ? 0.391 : 0.284)
    tap(t, [296, 252, 286, 264, 307][i % 5], (i % 2 ? 0.016 : 0.028) * (stone ? 1.25 : 1), -0.09)
    noise(t + 0.035, 890, 520, 1.5, stone ? 0.293 : 0.195, stone ? 0.037 : 0.026, -0.09, 0.036)
    if (i % 3 === 0) tone(t + 0.055, 244, stone ? 316 : 269, 0.132, 0.008, 0.04, 0.039)
  }
  if (stone) tap(4.41, 204, 0.05)
  else {
    tap(1.794, 503, 0.046)
    tone(1.799, 988, 987, 0.27, 0.046, -0.08)
    tone(1.865, 1479, 1478, 0.31, 0.033, 0.06)
    tone(1.865, 3138, 3079, 0.092, 0.011)
  }
}
async function sample(kind, index) {
  const key = kind + index
  if (audioCache.has(key)) return audioCache.get(key)
  const length =
    kind === 'music' ? musicLengths[index] : { gold: 2.3, rock: 4.82, miss: 1.08, blast: 0.79 }[kind]
  const ctx = new OfflineAudioContext(2, Math.ceil(length * rate), rate)
  if (index === 0) current(ctx, kind)
  else if (kind === 'music') (index === 1 ? afternoon : soda)(ctx)
  else natural(ctx, kind)
  const result = ctx.startRendering().then((buffer) => {
    // Fade just the buffer edges so restarting a loop cannot leave a click.
    const edge = Math.round(rate * (kind === 'music' ? 0.04 : 0.008))
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const pcm = buffer.getChannelData(ch)
      for (let k = 0; k < edge; k++) pcm[pcm.length - 1 - k] *= k / edge
      for (let k = 0; k < 96; k++) pcm[k] *= k / 96
    }
    return buffer
  })
  audioCache.set(key, result)
  return result
}
