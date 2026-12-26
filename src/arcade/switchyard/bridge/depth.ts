import { type Ink, sin, cos } from '../trial/ink.ts'

// Perspective only affects the off-lane scenery. At z = 0 the projection
// is exactly the game's side view. Each deeper face moves a little slower.
const focal = 360,
  horizon = 119
const palettes = [
  ['#3c3647', '#63505b', '#b47359'],
  ['#283344', '#3c5361', '#856a68'],
  ['#462f3d', '#82463f', '#d48157'],
] as const

export function shipyardDepth(b: Ink, camera: number, t: number) {
  const eye = camera + 240
  const scale = (z: number) => focal / (focal + z)
  const X = (x: number, z: number) => b.snap(240 + (x - eye) * scale(z))
  const Y = (y: number, z: number) => b.snap(horizon + (y - horizon) * scale(z))
  // Only the roof, front and camera-facing end can be seen.
  function box(x: number, y: number, w: number, h: number, z: number, d: number, palette: number) {
    const a = X(x, z),
      u = X(x + w, z)
    if (u < -45 || a > 525) return
    const v = Y(y, z),
      bottom = Y(y + h, z),
      back = Y(y, z + d)
    const [shade, front, light] = palettes[palette]
    const side = a > 240 ? x : x + w
    const near = X(side, z),
      far = X(side, z + d)
    b.poly(shade, [near, v, far, back, far, Y(y + h, z + d), near, bottom])
    if (v > horizon) b.poly(light, [a, v, u, v, X(x + w, z + d), back, X(x, z + d), back])
    b.block(a, v, u - a, bottom - v, front)
    b.block(a, v, u - a, 0.75, light)
    b.block(a, v, 1, bottom - v, light)
    b.block(a, bottom - 1, u - a, 1, shade)
  }
  const c = b.c
  c.save()
  c.beginPath()
  c.rect(0, 0, 480, 202)
  c.clip()
  const inland = Math.min(1, Math.max(0, (camera - 1600) / 3200))
  c.globalAlpha = 0.14 + inland * 0.42
  b.block(0, 0, 480, 202, '#162037')
  c.globalAlpha = 0.79
  // Far rail cranes, suspension lines and a moving spreader.
  for (const site of [820, 2160, 2780, 3820, 4300, 5470, 6040, 6620, 7050]) {
    const x = X(site, 510),
      y = Y(295, 510)
    if (x < -165 || x > 645) continue
    b.at(x, y)
    const iron = '#373044',
      rust = '#784a4a',
      light = '#d48059'
    const high = -135 - (site % 39)
    for (const side of [-1, 1]) {
      b.bar(side * 33, 0, side * 7, high + 48, 7, iron)
      b.bar(side * 33 - 2, 0, side * 7 - 2, high + 48, 1.5, rust)
      b.bar(side * 7, high + 48, 0, high, 2, iron)
      b.bar(0, high, side * 78, high + 46, 0.7, iron)
      b.bar(0, high + 7, side * 57, high + 46, 0.5, iron)
    }
    b.block(-86, high + 44, 178, 6, iron)
    b.block(-86, high + 44, 178, 1, light)
    for (let i = -85; i < 84; i += 10) b.bar(i, high + 49, i + 5, high + 45, 1, rust)
    b.block(-2, high - 2, 4, 2, '#ffac6c')
    b.block(-14, high + 48, 18, 9, rust)
    b.block(-14, high + 49, 16, 3, '#e9975c')
    const craneX = 51 + 12 * sin(t * 0.006 + site),
      cargoY = high + 85 + 10 * cos(t * 0.017 + site)
    for (const a of [-5, 5]) b.bar(craneX + a, high + 50, craneX + a, cargoY, 0.65, iron)
    b.block(craneX - 11, cargoY, 22, 3, iron)
    b.block(craneX - 14, cargoY + 3, 28, 11, rust)
    for (let i = -12; i < 14; i += 3) b.block(craneX + i, cargoY + 4, 1, 9, iron)
    b.end()
  }

  // Vary the stack heights toward the enclosed winch house.
  for (let n = Math.floor(eye / 132) - 5; n <= Math.floor(eye / 132) + 5; n++) {
    const x = n * 132
    if (x < 1120 || n % 11 === 1) continue
    const rows = 1 + ((n * 7) % 3) + (x > 4600 ? 1 : 0)
    for (let j = 0; j < rows; j++) {
      const y = 226 - j * 43,
        z = 225 + j * 7,
        id = (n + j * 2) % 3
      box(x, y, 128, 42, z, 61, id)
      const top = Y(y, z)
      for (let k = 6; k < 125; k += 8) {
        const a = X(x + k, z)
        b.block(a, top + 2, 2, 21, palettes[id][0])
        b.block(a + 2, top + 2, 0.5, 21, palettes[id][2])
      }
      b.block(X(x + 8, z), top + 5, 10, 4, '#a07865')
      b.block(X(x + 9, z), top + 6, 6, 1, '#624555')
    }
  }
  // Haze pushes the distant structures behind the dark foreground sprites.
  c.globalAlpha = 1
  b.block(0, 0, 480, 202, b.shade(10, 184, '#191c380a', '#de866336', '#ce83683d', '#26374c87', '#15455dae'))
  for (const site of [160, 1020, 1860, 2560, 3240, 3710, 4110, 4880, 5420, 5810, 6210, 6630, 6950]) {
    const z = 96,
      x = X(site, z)
    if (x < -110 || x > 590) continue
    box(site - 8, -14, 16, 280, z, 48, 1)
    box(site - 13, 10, 26, 18, z - 2, 55, 0)
    const key = '#202338'
    b.block(x - 4, 28, 7, 180, key)
    for (let i = 0; i < 5; i++) {
      b.block(x - 6, 38 + i * 31, 12, 3, '#342e41')
      b.block(x - 5, 38 + i * 31, 3, 1, '#ad7155')
    }
    b.bar(x, 57, x + 49, 3, 5, key)
    b.bar(x, 57, x + 49, 3, 0.8, '#a96050')
    b.bar(x - 6, 28, x + 72, 28, 4, key)
    b.block(x + 41, 29, 22, 6, key)
    b.block(x + 44, 34, 16, 1.5, '#ffdf94')
    b.poly('#ffce7c13', [x + 44, 36, x + 60, 36, x + 95, 185, x - 20, 185])
    const glow = c.createRadialGradient(x + 52, 35, 0, x + 52, 35, 29)
    glow.addColorStop(0, '#ffbe62aa')
    glow.addColorStop(1, '#ff832e00')
    b.block(x + 22, 5, 60, 60, glow)
  }
  c.restore()
}
