import { Ink, ink, hot, bone, cold, sheet, sin, random } from './ink.ts'
import { ground, lockX, type Run } from '../world.ts'

const steel = '#424958',
  oxide = '#844435',
  rim = '#df8651',
  dark = '#0c1420'

// A truss and a rail silhouette for the middle distance. No bright walkable edges.
function docks(scale: number) {
  const b = sheet(640, 128, scale),
    dice = random(6446)
  const paint = '#202339',
    edge = '#956556'
  for (const x of [0, 160, 385, 560]) {
    const w = 38 + dice() * 50,
      h = 14 + dice() * 20
    b.block(x, 119 - h, w, h, paint)
    b.block(x, 119 - h, w, 1, edge)
    for (let j = x + 3; j < x + w; j += 6) {
      if (dice() > 0.3) b.block(j, 125 - h, 2, 1.4, hot)
      if (dice() > 0.56) b.block(j, 130 - h, 2, 1.3, rim)
    }
    b.block(x + 12, 98 - h, 4, 23, paint)
    b.block(x + 12, 98 - h, 4, 1, rim)
    b.bar(x + 15, 112 - h, x + 24, 119 - h, 1, paint)
  }
  for (const x of [32, 221, 461, 611]) {
    b.at(x, 84 + dice() * 22)
    if (x > 400) b.c.scale(-1, 1)
    b.block(-5, -25, 8, 60, paint)
    b.block(-9, -24, 14, 9, paint)
    b.bar(-2, -20, 37, -47, 3.3, paint)
    b.bar(-2, -22, 37, -49, 0.7, edge)
    b.bar(-1, -35, -10, -21, 1, paint)
    b.bar(1, -35, 37, -47, 0.74, paint)
    b.bar(37, -47, 37, -7, 0.65, paint)
    b.block(36, -9, 2, 3, paint)
    for (const d of [-1, 1]) {
      b.bar(0, -17, 11 * d, 23, 2, paint)
      b.bar(-3, 9, 12 * d, 24, 1.2, paint)
    }
    b.end()
  }
  b.block(0, 116, 640, 5, paint)
  for (let x = 0; x < 640; x += 16) {
    b.block(x, 118, 2, 10, paint)
    b.bar(x, 118, x + 7, 126, 1, paint)
  }
  return b.canvas
}
export function girder(b: Ink, w: number, base: boolean, lift: boolean, seed: number) {
  const dice = random(seed),
    c = b.c
  if (!base) {
    if (lift) {
      for (const x of [5, w - 6]) {
        b.block(x - 2, -8, 5, 9, ink)
        b.block(x - 1, -7, 3, 6, oxide)
        b.oval(x, -5, 2, 2, dark)
        b.block(x, -6, 1, 2, hot)
      }
    }
    // Broken guardrails have low contrast and sit behind the player.
    const rail = (x: number, n: number) => {
      for (let i = 0; i <= n; i++) {
        b.block(x + 11 * i, -9, 1, 10, '#252636')
        b.block(x + 11 * i, -9, 0.44, 6, rim)
      }
      b.block(x, -10, 11 * n + 1, 1.25, ink)
      b.block(x, -10, 11 * n + 1, 0.42, hot)
      b.block(x, -5, 11 * n + 1, 0.6, steel)
    }
    rail(7, lift ? 1 : 2)
    rail(w - 29, 2)
    if (!lift) {
      // Service ladder straps and cable drum. Keep the center of the deck clear.
      b.block(12, -4, 5, 4, steel)
      b.block(11, -4, 7, 1, rim)
      b.block(w - 21, -2, 8, 2, ink)
    }
    if (!lift) {
      for (const side of [-1, 1]) {
        b.at(side === 1 ? 9 : w - 10, 0)
        c.scale(side, 1)
        b.block(-4, 3, 7, 142, ink)
        b.block(-3.4, 4, 2.9, 140, steel)
        b.block(-4, 5, 0.53, 139, '#8c6260')
        b.block(-4, 11, 1.1, 21, oxide)
        for (let j = 26; j < 130; j += 27) {
          b.block(-5, j, 9, 3, ink)
          b.block(-4, j, 8, 0.6, '#736365')
          b.bar(-4, j, 2, j + 14, 1.5, steel)
          b.bar(2, j + 13, -4, j + 24, 1.1, '#624a47')
          b.block(-4, j + 0.5, 1, 1, '#ffba76')
        }
        b.bar(0, 31, 24, 7, 5.1, ink)
        b.bar(0, 29, 23, 6.5, 1.6, steel)
        b.bar(0, 32, 25, 8, 0.76, '#a65c3d')
        b.block(-2, 20, 1.1, 47, '#532f2a')
        b.block(1, 19, 0.7, 58, '#7b625a')
        b.block(1, 14, 3, 4, dark)
        b.block(2, 15, 1.7, 2.25, '#ff972e')
        b.block(2, 15, 0.85, 1.5, bone)
        b.block(-5, 10, 13, 4, dark)
        b.block(-4, 12, 9, 0.66, oxide)
        b.end()
      }
      c.strokeStyle = '#121a27'
      c.lineWidth = 0.7
      c.beginPath()
      c.moveTo(8, 6)
      c.quadraticCurveTo(w * 0.3, 28, w * 0.65, 8)
      c.stroke()
      if (!b.px) {
        c.beginPath()
        c.moveTo(18, 8)
        c.quadraticCurveTo(w * 0.33, 22, w * 0.55, 8)
        c.stroke()
        b.block(w * 0.73, 10, 2, 2, oxide)
        b.block(w * 0.735, 11, 0.72, 6, ink)
      }
    }
  } else {
    // Deep lower piers with shadow, cross braces, salt tide marks and fasteners.
    for (const k of [0, 64]) {
      b.at(k, 0)
      b.block(4, 6, 12, 52, dark)
      b.block(6, 8, 6, 52, steel)
      b.block(6, 8, 2, 52, '#612e31')
      b.block(8, 12, 1.25, 52, '#8f553d')
      for (let j = 14; j < 52; j += 13) {
        b.block(3, j, 15, 4, ink)
        b.block(4, j, 13, 0.8, '#765254')
      }
      b.bar(10, 45, 41, 11, 6, dark)
      b.bar(11, 46, 42, 12, 1.45, steel)
      b.bar(13, 11, 52, 54, 5, dark)
      b.bar(14, 10, 53, 53, 1.5, '#3e3c47')
      b.bar(61, 13, 42, 42, 4, dark)
      b.bar(61, 13, 42, 42, 1, steel)
      b.block(37, 37, 9, 7, dark)
      b.block(38, 37, 7, 1, oxide)
      b.end()
    }
  }
  b.block(0, 1, w, base ? 12 : 10, dark)
  b.block(0, 2, w, 6, b.px ? '#3a3946' : b.shade(2, 6, '#685456', '#3b414e', '#191b2a'))
  b.block(0, 7.4, w, 0.9, '#756362')
  b.block(0, 0, w, 2.5, '#372a2a')
  b.block(0, 0, w, 1, lift ? cold : '#ffc27a')
  for (let x = 0; x < w - 1; x += 16) {
    b.block(x, 2, 1, 7, ink)
    b.block(x + 2, 3.5, 0.8, 0.9, '#c39174')
    b.block(x + 2, 6, 0.8, 0.9, dark)
    if (dice() < 0.37) b.block(x, 2, 2, 5, oxide)
    if (x + 6 < w) b.block(x + 3, 1, 3, 1, ink)
  }
  if (base) {
    b.block(0, 10, w, 5, ink)
    b.block(0, 10, w, 1, '#5b4848')
    b.block(0, 12, w, 1.7, '#302c36')
    for (let i = 0; i < w; i += 8) b.block(i, 12, 1.65, 2.35, oxide)
    for (const k of [5, 70]) {
      b.block(k, 8, 10, 6, steel)
      b.block(k, 8, 10, 2, dark)
      b.block(k + 1, 9, 2, 5, oxide)
    }
  }
  for (const x of [1, w - 13, ...(w >= 110 ? [Math.floor(w / 2) - 8] : [])]) {
    b.block(x, 0, 12, 4.9, ink)
    b.block(x + 0.55, 0.7, 11, 3.4, lift ? '#169889' : '#dc8b2d')
    b.block(x, 0, 12, 1, lift ? cold : bone)
    for (let j = 0; j < 2; j++) b.bar(x + j * 5 + 2, 4, x + j * 5 + 4, 1, 1.6, ink)
  }
  for (let i = 0; i < w * (b.px ? 0.62 : 1.44); i++) {
    const x = dice() * (w - 1.5)
    b.block(x, dice() * 8, dice() + 0.25, 0.4 + dice() * 1.45, dice() > 0.5 ? '#29182788' : '#d4713f73')
  }
  if (!b.px) {
    for (let i = 16; i < w - 6; i += 32) {
      b.block(i - 2, 2.5, 5, 6, '#282532')
      b.block(i - 2, 3, 4, 4.5, oxide)
      b.block(i, 3.5, 1, 3, '#3d3636')
      b.block(i - 1, 3, 0.65, 0.7, hot)
    }
    for (let i = 0; i < 14; i++) {
      const x = 2 + dice() * (w - 6)
      b.block(x, 1.5, 1 + dice() * 2, dice() * 4, '#94361561')
      b.block(x, 2, 0.51, dice() * 6, '#ff813934')
    }
  }
  if (lift) {
    b.block(w / 2 - 10, 4, 20, 6, dark)
    for (let i = -1; i <= 1; i++) b.block(w / 2 - 7 + i * 5 + 5, 5, 3.4, 1.4, cold)
    b.block(2, 10, w - 4, 1, steel)
  }
}

export function hook(b: Ink, x: number, y: number, angle: number) {
  b.at(x, 0)
  b.c.rotate(angle)
  for (const i of [-3, 3]) {
    b.block(i, -3, 1.6, y + 5, ink)
    b.block(i, -3, 0.42, y, rim)
  }
  b.at(0, y)
  b.poly('#c96e27', [-6, -5, 6, -5, 6, 4, 3, 8, -3, 8, -6, 4], ink, 1.8)
  for (let i = -1; i <= 1; i++) b.bar(-4 + i * 3, 1, -1 + i * 3, -4, 2, ink)
  b.oval(0.1, 4, 2.5, 2.5, dark)
  b.oval(0.1, 4, 1, 1, '#90918a')
  b.block(-1.2, 8, 2.7, 6, ink)
  b.c.strokeStyle = ink
  b.c.lineWidth = 2.7
  b.c.beginPath()
  b.c.arc(1, 18, 5, -0.2, 4.6)
  b.c.stroke()
  b.end()
  b.end()
}

export function horizon(b: Ink, image: HTMLImageElement) {
  const scale = b.scale,
    sky = sheet(508, 288, scale),
    layer = docks(scale)
  sky.c.imageSmoothingEnabled = true
  sky.c.imageSmoothingQuality = 'high'
  sky.c.drawImage(image, 0, 0, 508, 288)
  // Let the hostile silhouettes read clearly over the haze on the lower lane.
  sky.block(
    0,
    59,
    508,
    188,
    sky.shade(
      59,
      188,
      '#d4bab300',
      '#e79d762e',
      '#efac8530',
      '#d8aaa044',
      '#99a7b75b',
      '#c1b2aa81',
      '#15213205',
    ),
  )
  if (b.px) sky.block(0, 0, 508, 284, '#6b486315')
  return { sky, layer }
}

export function harbor(b: Ink, image: HTMLImageElement) {
  const scale = b.scale
  const { sky, layer } = horizon(b, image)
  const cache = new Map<string, HTMLCanvasElement>()
  function tile(w: number, base: boolean, lift: boolean, seed: number) {
    const key = w + ':' + (base ? seed : lift ? 1 : 0)
    let art = cache.get(key)
    if (!art) {
      const plate = sheet(w, base ? 60 : 160, scale)
      plate.at(0, base ? 0 : 11)
      girder(plate, w, base, lift, w * 9 + seed)
      plate.end()
      art = plate.canvas
      // Keep just the neighboring spans. Distant platforms are cheap to reconstruct.
      if (cache.size >= 10) cache.delete(cache.keys().next().value!)
      cache.set(key, art)
    }
    return art
  }
  return function scene(run: Run, t: number, title: boolean) {
    const c = b.c,
      x = run.camera
    b.stamp(sky.canvas, -4 - x * 0.004, -13)
    for (let i = 0; i < 6; i++) {
      const u = 490 - ((t * 0.19 + i * 89) % 540),
        v = 64 + sin(t * 0.015 + i) * 9 + (i % 3) * 21
      const flap = sin(t * 0.14 + i * 4) * 2
      for (const d of [-1, 1]) b.bar(u, v, u + 3 * d, v - 1.4 + flap, 0.74, i % 2 ? bone : '#462f32')
    }
    // Harbor cranes slide past at a fraction of the camera speed.
    c.globalAlpha = b.px ? 0.24 : 0.31
    const off = (x * 0.185 + 73) % 640
    b.stamp(layer, -off, 56)
    b.stamp(layer, 640 - off, 56)
    c.globalAlpha = 1
    for (let j = 0; j < 40; j++) {
      const u = ((j * 37 + t * 0.08) % 498) - 9,
        v = 147 + ((j * 71) % 120)
      b.block(u, v + sin(j + t * 0.05), 2 + (j % 7), 0.54, '#ffe6b777')
    }
    b.at(-x, 0)
    for (const sx of [25, 711, 1325, 2194, 2930, 3595, 4293]) {
      if (sx > x - 25 && sx < x + 510) hook(b, sx, 46 + (sx % 35), sin(t * 0.023 + sx) * 0.047)
    }
    // First and last dock walls frame the playable space.
    for (const sx of [0, lockX + 25]) {
      if (sx > x - 50 && sx < x + 495) {
        b.at(sx, 0)
        if (sx) c.scale(-1, 1)
        b.block(-7, -5, 17, 227, ink)
        b.block(5, 0, 3, 221, steel)
        b.bar(2, 48, 51, 0, 6, ink)
        b.bar(6, 47, 53, 0, 1.6, oxide)
        b.block(0, 0, 74, 7, ink)
        b.block(9, 128, 6, 93, ink)
        b.block(10, 129, 2, 90, '#755253')
        for (let j = 10; j < 221; j += 23) {
          b.block(0, j, 11, 3, dark)
          b.block(4, j, 7, 0.76, rim)
        }
        b.block(7, 106, 7, 10, ink)
        b.block(9, 107, 4, 8, hot)
        b.block(10, 108, 2, 6, bone)
        b.end()
      }
    }
    for (const d of run.decks) {
      if (d.y === ground || d.x > x + 485 || d.x + d.w < x - 5) continue
      if (d.lift) {
        for (const dx of [5, d.w - 6]) {
          b.block(d.x + dx - 0.5, -3, 1.4, d.y + 3, ink)
          b.block(d.x + dx, -3, 0.38, d.y + 3, '#a27b69')
        }
      }
      b.stamp(tile(d.w, false, d.lift, 0), d.x, d.y - 11)
    }
    for (let i = Math.floor((x - 5) / 128); i * 128 < x + 484; i++)
      b.stamp(tile(128, true, false, (i % 3) + 3), i * 128, ground)
    // Small fittings stay below the combat lane.
    for (let i = Math.ceil((x - 6) / 173); i * 173 < x + 495; i++) {
      const u = i * 173 + 34
      b.block(u, ground - 3, 7, 3, ink)
      b.block(u - 1, ground - 4, 9, 2, ink)
      b.block(u, ground - 4, 7, 0.55, hot)
    }
    if (x > lockX - 510) {
      b.block(lockX - 21, ground - 125, 45, 125, ink)
      b.block(lockX - 18, ground - 121, 34, 121, '#35404a')
      for (let i = 1; i < 12; i++) b.block(lockX - 18, ground - i * 10, 34, 3, dark)
      for (const dx of [-21, 16]) {
        b.block(lockX + dx, ground - 121, 5, 117, '#692f27')
        b.block(lockX + dx, ground - 120, 1, 115, rim)
        for (let i = 0; i < 9; i++) b.block(lockX + dx, ground - 120 + i * 10, 6, 3.6, ink)
      }
      for (let i = 0; i < 3; i++) {
        b.block(lockX - 14 + i * 11, ground - 118, 7, 3, ink)
        b.block(lockX - 13 + i * 11, ground - 117, 5, 1.4, t % 39 > 12 ? '#ff5630' : '#572521')
      }
      b.block(lockX - 20, ground - 62, 40, 6, oxide)
      b.block(lockX - 21, ground - 61, 41, 2, run.finish ? cold : hot)
    }
    b.end()
    if (!title) {
      c.globalAlpha = 0.7
      for (let i = -1; i < 2; i++) {
        const u = 674 * i - ((x * 1.4) % 674)
        b.bar(u + 31, 255, u + 89, 255, 5, dark)
        b.bar(u + 89, 255, u + 109, 272, 5, dark)
        b.bar(u + 62, 251, u + 62, 259, 4, steel)
      }
      c.globalAlpha = 1
    }
  }
}
