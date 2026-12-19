// The review film has its own short arrangement. All instruments come from V9.
import { studio } from '../../../../src/arcade/low-tide/instruments'
import { trial, casts, type Find } from './model'

export async function renderSound() {
  const ctx = new OfflineAudioContext(2, 44100 * 30, 44100)
  const { string, marimba, noise, tap, tone, reed } = studio(ctx as unknown as AudioContext, ctx.destination)
  const harmony = [
    [38, 57, 61, 66],
    [35, 54, 57, 62],
    [31, 55, 59, 62],
    [33, 52, 57, 61],
    [38, 54, 57, 64],
    [42, 57, 61, 64],
    [31, 55, 59, 66],
    [33, 55, 59, 64],
    [38, 57, 61, 66],
    [35, 54, 57, 62],
    [31, 55, 59, 62],
    [38, 54, 57, 62],
  ]
  harmony.forEach(([root, lo, mid, hi], bar) => {
    const t = bar * 2.5 + 0.04
    string(t, root, 0.92, 0.13, -0.12, true)
    string(t + 1.25, root + 12, 0.65, 0.08, -0.12, true)
    const keys = bar % 4 < 2 ? [lo, 0, mid, hi, 0, lo, mid, hi] : [lo, mid, hi, 0, mid, 0, lo, 0]
    keys.forEach((k, i) => {
      if (k) string(t + i * 0.3125 + (i % 2 ? 0.052 : 0), k, 0.62, 0.087, i % 3 === 1 ? -0.34 : 0.3)
    })
    if (bar % 4 === 0) [69, 71, 73].forEach((k, i) => marimba(t + 0.305 + i * 0.311, k, 0.063))
    if (bar % 4 === 1) reed(t + 1.22, [74, 73, 69][Math.floor(bar / 4)], 0.69, 0.042)
  })
  for (const id of [0, 1, 2] as Find[]) {
    const t = 10 * id
    tap(t + 1.32, 472, 0.16, 0.44)
    tap(t + 2.1, 298, 0.2, 0.3)
    noise(t + 2.19, 1180, 3260, 0.63, 0.18, 0.2, 0.46, 0.06)
    noise(t + 2.34, 2200, 590, 0.5, 0.21, 0.16, 0.4, 0.04)
    tap(t + 2.54, 191, 0.2, 0.38)
    ;[69, 74, [78, 76, 81][id]].forEach((k, i) => marimba(t + 2.61 + i * 0.135, k, 0.124))
    if (id === 2) tone(t + 3.11, 1080, 790, 0.16, 0.055, -0.49, 0.04)
    tap(t + 5.1, 422, 0.132)
    const fired = t + 6.03
    noise(fired, 1060, 313, 0.6, 0.48, 0.235, 0.09, 0.059)
    tap(fired, 279, 0.14)
    const b = trial(id)
    b.advance(casts[id] / 240)
    b.r.fire()
    b.advance(3)
    const hit = fired + b.activated! - casts[id] / 240
    tap(hit, 453, 0.164, 0.25)
    if (id === 0) {
      for (let i = 0; i < 3; i++) noise(hit + 0.06 + i * 0.16, 650, 2270, 1.4, 0.43, 0.134, 0.47 - i * 0.2, 0.11)
    } else if (id === 1) {
      tone(hit + 0.06, 482, 964, 0.21, 0.063, 0.29, 0.035)
      tap(hit + 0.32, 1115, 0.133, 0.17)
    } else {
      for (let i = 0; i < 4; i++) noise(hit + i * 0.31, 1200, 467, 0.65, 0.22, 0.162, -0.36, 0.052)
      tone(hit + 0.02, 712, 1033, 0.13, 0.05, -0.4, 0.033)
      tone(hit + 0.128, 1033, 529, 0.17, 0.045, -0.4, 0.011)
    }
    const landed = fired + (b.delivered ?? b.r.reward!.at) - casts[id] / 240
    if (id !== 2) for (let u = hit + 0.19; u < landed - 0.13; u += 0.245) tap(u, 175, 0.075)
    tap(landed, 422, 0.152, -0.26)
    marimba(landed + 0.043, 81, 0.107)
    marimba(landed + 0.165, 86, 0.065)
  }
  reed(28.64, 62, 0.94, 0.061)
  const audio = await ctx.startRendering()
  const pcm = new Int16Array(audio.length * 2)
  for (let i = 0; i < 2; i++) {
    const channel = audio.getChannelData(i)
    for (let j = 0; j < channel.length; j++)
      pcm[2 * j + i] = Math.round(32000 * Math.max(-1, Math.min(1, channel[j])))
  }
  const bytes = new Uint8Array(pcm.buffer)
  let result = ''
  for (let i = 0; i < bytes.length; i += 16384) result += String.fromCharCode(...bytes.subarray(i, i + 16384))
  return btoa(result)
}
