import { type Bot } from '../world.ts'
import { type Ink, ink, bone, hot, cos, sin } from '../trial/ink.ts'

// All three designs snap to the same one-pixel grid as the operator.
export function gunpost(b: Ink, e: Bot, aim: boolean, t: number) {
  b.at(e.x, e.y)
  b.block(-4, -27, 8, 25, ink)
  b.block(-3, -26, 2, 22, '#5e6170')
  for (const j of [-24, -16]) b.block(-5, j, 10, 3, ink)
  if (!e.hp) {
    b.block(-5, -10, 10, 4, '#453442')
    b.bar(-4, -7, -6, -3, 2, ink)
    b.bar(3, -7, 1, -3, 1, '#ff884e')
    b.end()
    return
  }
  b.block(-6, -7, 13, 13, ink)
  b.block(-8, -4, 16, 8, ink)
  b.block(-5, -6, 10, 11, e.flash ? bone : '#a74c34')
  b.block(-4, -5, 9, 1, '#ffc37f')
  b.block(-11, -2, 10, 5, ink)
  b.block(-10, -1, 9, 2, aim ? '#ff4322' : '#bdb39f')
  b.block(-11, -3, 2, 7, ink)
  b.oval(2, -1, 3, 3, ink)
  b.oval(2, -1, 2, 2, aim ? bone : '#ff5636')
  for (let i = 0; i < 3; i++) b.block(-4 + i * 3, 3, 2, 1, i < e.hp ? bone : ink)
  if (aim) {
    for (let i = 14; i < 168; i += 9) {
      b.block(-i - 1, -1, 8, 3, '#3b1628c9')
      b.block(-i, 0, 6, 1, t % 12 < 7 ? '#ff3928' : '#ff867a')
    }
    b.block(-5, -20, 10, 12, '#771b24')
    b.block(-1, -19, 2, 6, bone)
    b.block(-1, -12, 2, 2, bone)
    b.oval(-10, 0, 4 + sin(t * 0.3), 5, '#ff381644')
  }
  b.end()
}

export function patrolArt(b: Ink, e: Bot, t: number) {
  b.at(e.x, e.y)
  b.c.scale(e.dir, 1)
  const phase = e.timer % 128
  if (e.kind === 'saw') {
    const turn = t * (e.active ? 0.39 : 0.07)
    b.oval(0, 5, 12, 1.6, '#080e198f')
    b.block(-9, -3, 13, 8, ink)
    b.block(-8, -4, 10, 6, '#a7412c')
    b.block(-8, -4, 10, 1, hot)
    for (const x of [-6, -1]) {
      b.oval(x, 2, 3, 3, ink)
      b.oval(x, 2, 1, 1, '#849197')
    }
    for (let k = 0; k < 8; k++) {
      const a = turn + (k * Math.PI) / 4
      b.bar(5 + cos(a) * 4, sin(a) * 4, 5 + cos(a + 0.21) * 5.5, sin(a + 0.21) * 5.5, 2, '#15192a')
      b.block(5 + cos(a + 0.21) * 5.5, sin(a + 0.21) * 5.5, 1, 1, bone)
    }
    b.oval(5, 0, 5, 5, ink)
    b.oval(5, 0, 4, 4, '#c9c3ad')
    b.oval(5, 0, 3, 3, '#702e34')
    b.oval(5, 0, 1.8, 1.8, e.active ? hot : '#bd754f')
    if (e.active) {
      for (let k = 0; k < 4; k++) {
        const u = (t + 5 * k) % 15
        b.block(-8 - u, 3 - sin(u * 0.2) * (k + 1), 2, 1, hot)
      }
      if (e.timer > 0) {
        b.block(-8, -7, 4, 3, t % 10 < 6 ? '#ff3827' : bone)
        for (let i = 1; i <= 3; i++) b.block(8 + i * 7, 3, 4, 1, '#ff6536')
      }
    }
  } else {
    const air = e.active && e.timer < 26
    const moving = e.active && phase <= 50
    const stride = air ? 0.68 : moving ? sin(t * 0.36) : 0.46
    const aim = e.active && phase >= 51 && phase <= 94
    const shot = aim && (phase === 79 || phase === 93 || phase === 80 || phase === 94)
    // Offset the hips and knees separately, keeping the boots on the pier.
    for (const s of [-1, 1]) {
      const ankle = 10 * s * stride,
        knee = ankle * 0.48 + 3
      const rise = air ? (s < 0 ? 4 : 2) : moving ? Math.max(0, s * cos(t * 0.36) * 4) : 0
      b.bar(0, 1, knee, 6 - rise * 0.5, 5, ink)
      b.bar(0, 1, knee, 6 - rise * 0.5, 3, s < 0 ? '#373f50' : '#526675')
      b.bar(knee, 6 - rise * 0.5, ankle, 12 - rise, 4, ink)
      b.bar(knee, 6 - rise * 0.5, ankle, 11 - rise, 2, '#44505f')
      b.block(ankle - 1, 11 - rise, 5, 2, ink)
      b.block(knee - 1, 5 - rise * 0.5, 3, 2, '#a77959')
    }
    b.at(0, moving ? Math.abs(stride) : 0)
    b.block(-7, -8, 5, 10, ink)
    b.block(-6, -7, 3, 6, '#44525d')
    b.poly(ink, [-5, -8, -2, -11, 5, -9, 4, 2, -4, 2])
    b.poly(e.flash ? bone : '#47797b', [-4, -7, -2, -10, 4, -8, 3, -1, -3, -1])
    b.bar(-4, -7, 2, -1, 1, '#a7c6be')
    b.block(-3, -1, 7, 2, ink)
    b.block(0, -15, 7, 7, ink)
    b.block(-1, -14, 7, 4, '#315262')
    b.block(0, -15, 5, 1, '#a0c4bf')
    b.block(-2, -12, 10, 2, ink)
    b.block(2, -12, 5, 1, aim ? bone : '#ff583e')
    b.block(3, -10, 3, 2, '#984137')
    b.at(3, -3)
    if (!aim) b.c.rotate(air ? 0.6 : 0.29)
    b.block(-2, -2, 14, 4, ink)
    b.block(2, -2, 9, 1, '#9f9a80')
    b.block(8, -1, 5, 1, aim ? '#ff5434' : '#597988')
    b.bar(-6, -4, -3, 0, 4, ink)
    b.bar(-6, -4, -3, 0, 2, '#688986')
    b.bar(-3, 0, 3, 0, 2, '#bd7656')
    if (shot) b.poly(bone, [12, -2, 18, -4, 16, -1, 20, 0, 12, 2])
    else if (aim && phase > 60) b.oval(13, 0, 2, 2, '#ff613b')
    b.end()
    b.end()
  }
  b.end()
}
