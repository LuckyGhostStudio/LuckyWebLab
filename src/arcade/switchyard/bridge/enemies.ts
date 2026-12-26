import type { Sight } from './defense.ts'
import type { Bot, Deck } from '../world.ts'
import { pier } from './channel.ts'
import { type Ink, ink, bone, hot, cos, sin } from '../trial/ink.ts'
import { dropTicks, railShot, railRound, hatchPeriod, hatchOpen, hatchShot } from './yard.ts'

// All opponents snap to the same one-pixel grid as the operator.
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
  for (let i = 0; i < 3; i++) b.block(-4 + i * 3, 3, 2, 1, i < (3 * e.hp) / e.max ? bone : ink)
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

// Thin dashed warning lines never deal damage. Live rounds are solid with a white core.
function tracer(b: Ink, x: number, y: number, length: number, slope: number, t: number) {
  for (let i = 0; i < length; i += 10) {
    const u = x + i,
      v = y + slope * i
    b.bar(u, v, u + 5, v + slope * 5, 3, '#350c21bd')
    b.bar(u, v, u + 5, v + slope * 5, 1, (t + i) % 14 < 7 ? '#ff4e31' : '#ff9b72')
  }
}

// Plate lights extinguish as a machine takes damage. The short broken ray is
// drawn from the exact locked muzzle, before a live round is released.
export function defenseArt(b: Ink, e: Bot, aim: Sight | undefined, t: number, crates: Deck[]) {
  if (!e.hp) return
  if (aim) {
    const speed = Math.hypot(aim.vx, aim.vy),
      dx = aim.vx / speed,
      dy = aim.vy / speed
    const lit = t % 8 < 4
    for (let i = 8; i < 147; i += 12) {
      const x = aim.x + dx * i,
        y = aim.y + dy * i
      if (y >= pier || crates.some((d) => x >= d.x && x <= d.x + d.w && y >= d.y)) break
      b.bar(x, y, x + dx * 5, y + dy * 5, 3, '#361725bc')
      b.bar(x, y, x + dx * 5, y + dy * 5, 1, lit ? '#ff9251' : '#ff4939')
    }
    b.bar(aim.x - dx * 6, aim.y - dy * 6, aim.x, aim.y, 5, ink)
    b.bar(aim.x - dx * 6, aim.y - dy * 6, aim.x, aim.y, 2, '#b78561')
    b.oval(aim.x, aim.y, 6, 6, '#ff441e66')
    b.block(aim.x - 2, aim.y - 2, 4, 4, lit ? bone : '#ff4b26')
  }
  if (e.kind === 'guard' || e.kind === 'runner' || e.kind === 'saw') return
  if (e.kind === 'rover') {
    b.at(e.x, e.y)
    b.c.scale(e.dir, 1)
    b.block(-10, -3, 11, 6, ink)
    b.block(-9, -2, 9, 4, e.flash ? bone : '#95533b')
    b.block(-8, -2, 7, 1, '#cf9270')
    for (let j = 0; j < 3; j++) b.bar(-7 + 3 * j, 1, -6 + 3 * j, -1, 1, ink)
    b.end()
  }
  if (!aim && e.hp === e.max) return
  const x = e.x - Math.floor((e.max * 3) / 2),
    y = e.y - (e.kind === 'hatch' ? 26 : 18)
  b.block(x - 1, y - 1, e.max * 3 + 1, 4, ink)
  for (let j = 0; j < e.max; j++)
    b.block(x + j * 3, y, 2, 2, j >= e.hp ? '#494451' : e.hp <= 2 ? '#ff6941' : hot)
  if (e.hp <= 2 && e.max >= 5) {
    for (let j = 0; j < 3; j++) {
      const a = (t + j * 7) % 21
      b.block(e.x - 10 + sin(a * 0.28) * 2, e.y - 5 - a, 2 + a / 8, 3, '#382b388a')
    }
  }
}

export function hatchArt(b: Ink, e: Bot, t: number) {
  b.at(e.x, e.y)
  b.c.scale(e.dir, 1)
  const phase = e.timer % hatchPeriod
  const warning = e.active && phase < hatchShot
  b.block(-17, -17, 34, 30, ink)
  b.block(-15, -15, 30, 28, '#4d3644')
  b.block(-13, -13, 26, 26, '#141523')
  b.block(-16, -17, 32, 1, '#c9865c')
  for (const side of [-1, 1]) b.block(14 * side, -12, 1, 24, '#946355')
  if (hatchOpen(e) && e.hp) {
    b.block(-7, -9, 14, 21, ink)
    b.block(-6, -8, 12, 18, e.flash ? bone : '#a24f31')
    b.block(-5, -7, 9, 2, hot)
    b.block(3, -6, 13, 6, ink)
    b.block(4, -5, 10, 2, '#ada88b')
    b.oval(0, -3, 5, 5, ink)
    b.oval(0, -3, 3, 3, '#ff4223')
    b.block(0, -4, 2, 2, bone)
    if (phase < hatchShot + 4 || (phase >= hatchShot + 22 && phase < hatchShot + 26))
      b.poly(hot, [15, -5, 22, -7, 19, -3, 24, 0, 15, -1])
  } else if (e.hp) {
    for (let i = 0; i < 6; i++) {
      b.block(-13, -13 + i * 4, 26, 3, '#384356')
      b.block(-13, -13 + i * 4, 26, 1, '#696679')
    }
    for (let i = -10; i <= 10; i += 5) b.bar(i, 11, i + 2, 9, 2, hot)
    if (warning) {
      b.block(-8, -11, 16, 16, '#90212c')
      b.block(-1, -9, 3, 7, bone)
      b.block(-1, 0, 3, 3, bone)
      tracer(b, 17, -3, 206, 0, t)
    }
  } else {
    b.bar(-12, 7, -3, 1, 4, '#583941')
    b.bar(-6, 4, 2, 6, 1, '#d25938')
    b.oval(6, 9, 6, 3, '#593b3b')
  }
  b.block(-6, -20, 12, 4, ink)
  b.block(-5, -19, 10, 2, warning ? (t % 8 < 4 ? bone : '#ff3525') : e.hp ? '#ae4230' : '#393847')
  b.end()
}

export function patrolArt(b: Ink, e: Bot, t: number) {
  b.at(e.x, e.y)
  b.c.scale(e.dir, 1)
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
    const runner = e.kind === 'runner'
    const phase = (e.timer - railShot) % 128
    const suspended = !runner && e.timer <= railShot
    const air = runner ? e.timer > 0 && e.y < pier - 13 : !suspended && e.timer < railShot + dropTicks
    const moving = runner || (!suspended && phase <= 50)
    const stride = air ? 0.68 : moving ? sin(t * 0.36) : 0.46
    const aim = !runner && e.active && (suspended || (phase >= 51 && phase <= 94))
    const shot = aim && (phase === 79 || phase === 93 || phase === 80 || phase === 94)
    if (suspended && e.active) {
      tracer(b, 16, 4, 118, -railRound.vy / railRound.vx, t)
      b.block(-5, -30, 10, 12, '#87182e')
      b.block(-1, -29, 2, 6, bone)
      b.block(-1, -22, 2, 2, bone)
    }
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
    b.poly(e.flash ? bone : runner ? '#983946' : '#47797b', [-4, -7, -2, -10, 4, -8, 3, -1, -3, -1])
    b.bar(-4, -7, 2, -1, 1, '#a7c6be')
    b.block(-3, -1, 7, 2, ink)
    b.block(0, -15, 7, 7, ink)
    b.block(-1, -14, 7, 4, runner ? '#b14d32' : '#315262')
    b.block(0, -15, 5, 1, runner ? hot : '#a0c4bf')
    b.block(-2, -12, 10, 2, ink)
    b.block(2, -12, 5, 1, aim ? bone : '#ff583e')
    b.block(3, -10, 3, 2, '#984137')
    if (runner) {
      b.block(2, -12, 5, 1, hot)
      b.bar(-3, -9, -10, -8 + stride * 2, 2, '#ff6c26')
      b.bar(-4, -6, -6 + stride * 3, 0, 4, ink)
      b.bar(-4, -6, -6 + stride * 3, 0, 2, '#aa4451')
      b.bar(1, -6, 5 - stride * 2, -1, 4, ink)
      b.bar(1, -6, 5 - stride * 2, -1, 2, '#cc5345')
      b.bar(5 - stride * 2, -1, 8 - stride * 2, -5, 3, ink)
      b.bar(5 - stride * 2, -1, 8 - stride * 2, -5, 1, hot)
      b.end()
      b.end()
      return
    }
    b.at(3, -3)
    if (suspended) b.c.rotate(Math.atan2(railRound.vy, -railRound.vx))
    if (!aim) b.c.rotate(air ? 0.6 : 0.29)
    b.block(-2, -2, 14, 4, ink)
    b.block(2, -2, 9, 1, '#9f9a80')
    b.block(8, -1, 5, 1, aim ? '#ff5434' : '#597988')
    b.bar(-6, -4, -3, 0, 4, ink)
    b.bar(-6, -4, -3, 0, 2, '#688986')
    b.bar(-3, 0, 3, 0, 2, '#bd7656')
    if (shot) b.poly(bone, [12, -2, 18, -4, 16, -1, 20, 0, 12, 2])
    else if (aim && (suspended || phase > 60)) b.oval(13, 0, 2, 2, '#ff613b')
    b.end()
    b.end()
  }
  b.end()
}
