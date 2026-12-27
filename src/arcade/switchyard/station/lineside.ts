import { type Ink, bone, hot, cos, sin } from '../trial/ink.ts'
const iron = '#0b1323'
const palettes = [
  ['#4c2231', '#833440', '#b4563c', '#e89050'],
  ['#0d273d', '#17485a', '#286675', '#78b6a7'],
  ['#282541', '#3a3c57', '#585579', '#a39ca4'],
] as const
// Both facades use the track's vanishing point. Draw only the right
// half, mirroring it for the other bank of containers or tunnel wall.
export function lineside(b: Ink, travel: number, tunnel: boolean) {
  if (tunnel) {
    b.block(0, 0, 480, 270, '#0c1528')
    b.block(0, 0, 480, 128, b.shade(0, 128, '#071020', '#1e3952', '#46868d'))
    b.poly('#091326', [0, 0, 480, 0, 266, 64, 214, 64])
  }
  // Rails disappear into a smaller portal beyond the combat area.
  b.block(214, 60, 52, 28, iron)
  b.block(216, 62, 48, 24, tunnel ? '#255269' : '#35445b')
  b.block(218, 63, 44, 2, tunnel ? '#87e1da' : hot)
  b.block(219, 67, 42, 20, '#141e32')
  for (let i = 0; i < 3; i++) {
    b.block(220 + i * 4, 68 + i * 3, 40 - i * 8, 1, '#466071')
    for (const side of [-1, 1]) {
      b.block(239 + side * (19 - i * 4), 68 + i * 3, 2, 18 - i * 3, '#334355')
      b.block(239 + side * (19 - i * 4), 72 + i * 3, 2, 1, '#ff9c50')
    }
  }
  for (const s of [-1, 1]) {
    b.at(240, 70)
    b.c.scale(s, 1)
    if (tunnel) {
      b.poly('#1a243e', [20, -8, 245, -85, 245, 120, 20, 11])
      for (const k of [-0.26, -0.23, 0.16, 0.19, 0.41]) {
        b.bar(18, 18 * k, 244, 244 * k, 5, iron)
        b.bar(18, 18 * k, 244, 244 * k, 1, '#566181')
      }
      for (const k of [0.24, 0.27, 0.31]) {
        b.bar(18, 18 * k, 244, 244 * k, 5, iron)
        b.bar(18, 18 * k, 244, 244 * k, 2, k === 0.27 ? '#a15035' : '#446583')
      }
      for (let i = 4; i >= 0; i--) {
        const z = i * 2 + 1 - (travel % 460) / 230
        const x = 220 / (1 + z + 0.5)
        if (x < 43 || x > 316) continue
        b.at(x, -0.048 * x)
        b.c.scale(x / 180, x / 180)
        b.oval(0, 0, 22, 32, iron)
        b.oval(0, 0, 20, 29, '#476276')
        b.oval(0, 0, 18, 27, '#091428')
        for (let n = 0; n < 6; n++) {
          const a = (n * Math.PI) / 3 + travel * 0.012
          b.poly('#334560', [0, 0, 16 * cos(a), 24 * sin(a), 16 * cos(a + 0.52), 24 * sin(a + 0.52)])
        }
        b.oval(0, 0, 4, 6, '#7e92a0')
        for (let j = -2; j <= 2; j++) b.block(-17, 8 * j, 34, 2, iron)
        b.end()
      }
      for (let i = 0; i < 10; i++) {
        const z = 9 - i - (travel % 230) / 230
        const x = 220 / (1 + z)
        if (x > 360) continue
        const w = x * 0.13
        b.poly('#101729', [x - w, -x * 0.6, x, -x * 0.6, x, x * 0.6, x - w, x * 0.54])
        b.block(x - w, -x * 0.52, w * 0.2, x * 1.04, '#495174')
        b.bar(x - w, -x * 0.3, x * 0.57, -x * 0.5, Math.max(3, w * 0.75), iron)
        b.bar(x - w, -x * 0.3, x * 0.57, -x * 0.5, 2, '#424d70')
        b.poly('#58e8f514', [
          x * 0.43,
          -x * 0.45,
          x * 0.64,
          -x * 0.45,
          x * 0.84,
          x * 0.51,
          x * 0.28,
          x * 0.21,
        ])
        b.block(x * 0.42, -x * 0.46, x * 0.23, x * 0.045, '#64ffff47')
        b.block(x * 0.43, -x * 0.46, x * 0.21, x * 0.023, '#8ef4e2')
        b.block(x - w, x * 0.12, w, x * 0.07, iron)
        b.block(x - w, x * 0.13, w * 0.7, x * 0.022, '#ff7334')
        b.block(x - w, x * 0.14, w * 0.4, 1, bone)
      }
    } else {
      const offset = travel + (s === 1 ? 130 : 0)
      for (let i = 6; i >= 0; i--) {
        const z = i - (offset % 300) / 300
        const near = 208 / Math.max(0.44, 1 + z * 1.14)
        const far = 208 / (1 + (z + 1) * 1.14)
        const row = i + Math.floor(offset / 300)
        for (let j = 0; j < (row % 3 === 1 ? 2 : 3); j++) {
          const [dark, base, lit, rim] = palettes[(row + j + (s === 1 ? 1 : 0)) % 3]
          const top = 0.51 - 0.39 * (j + 1),
            bottom = top + 0.39
          b.poly(base, [far, top * far, near, top * near, near, bottom * near, far, bottom * far])
          for (let n = 0; n < 14; n++) {
            const x = far + ((near - far) * n) / 14
            b.block(x, top * x, (near - far) / 28, 0.39 * x, dark)
            b.block(x, top * x, 1, 0.39 * x, lit)
          }
          b.bar(far, top * far, near, top * near, 4, iron)
          b.bar(far, top * far + 2, near, top * near + 2, 1, rim)
          b.block(near - 5, top * near, 6, 0.39 * near, iron)
          b.block(near - 4, top * near + 3, 2, 0.39 * near - 5, lit)
          if (near > 94) {
            b.block(near - 22, top * near + 9, 12, 6, rim)
            b.block(near - 21, top * near + 12, 7, 1, iron)
            b.block(near - 21, top * near + 17, 5, 2, hot)
          }
        }
      }
    }
    b.end()
  }
}
