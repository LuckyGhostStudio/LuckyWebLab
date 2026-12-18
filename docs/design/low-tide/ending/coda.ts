import { studio } from '../../../../src/arcade/low-tide/instruments'

// The A–B–C♯ turn from the title, answered by a falling line and a rolled D6/9.
// A single wash outlasts the instruments. This study has no perpetual loop.
export function coda(ctx: AudioContext) {
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  const { string, reed, marimba } = studio(ctx, bus)
  const t = ctx.currentTime + .08
  const surf = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate)
  const water = surf.getChannelData(0)
  for (let i = 0; i < water.length; i++) {
    const s = i / ctx.sampleRate
    const wave = Math.sin(s * Math.PI / 7) ** 2
    water[i] = (Math.random() - .5) * .08 * wave * (.6 + .4 * Math.cos(s * 1.24))
  }
  const sea = ctx.createBufferSource(), low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 1450
  sea.buffer = surf
  sea.connect(low).connect(bus)
  sea.start(t)
  for (const [time, ...chord] of [[0, 43, 54, 59, 62], [1.24, 45, 52, 55, 61],
    [2.52, 47, 54, 57, 62], [3.28, 45, 55, 59, 64], [4.13, 38, 50, 57, 64, 66, 71]]) {
    chord.forEach((key, i) => string(t + time + i * (time > 4 ? .074 : .054), key,
      time > 4 ? 2.52 : 1.29, i ? .034 : .062, i ? -.21 : 0, !i))
  }
  for (const [time, key, len] of [[.1, 69, .31], [.43, 71, .47], [.99, 73, .24],
    [1.31, 76, .77], [2.24, 74, .25], [2.55, 69, .64], [3.35, 64, .48], [4.12, 62, 1.23]]) {
    reed(t + time, key, len, .031)
  }
  marimba(t + 1.94, 81, .03)
  marimba(t + 4.71, 78, .029)
  marimba(t + 5.12, 74, .022)
  return { bus, sea }
}
