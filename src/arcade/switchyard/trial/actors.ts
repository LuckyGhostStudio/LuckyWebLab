import { figure, revival } from './revival.ts'
import { Ink, ink, bone, hot, cold, sin, cos, PI, round } from './ink.ts'
import type { Run, Bot } from '../world.ts'

// Knees and ankles, one eight-pose stride. Both feet share the floor reference.
const stride = [
  [6, 4, 8, 10],
  [5, 6, 5, 12],
  [2, 7, -1, 12],
  [-3, 6, -7, 11],
  [-5, 5, -10, 9],
  [-4, 5, -10, 5],
  [1, 5, -5, 6],
  [5, 3, 0, 8],
]
const orange = '#ff731f',
  rust = '#a33117',
  skin = '#e9965c'
const kick = { P: 0.24, S: 0.46, M: 0.2, L: 0.4, F: 0.36 }
export function operator(b: Ink, run: Run, t: number, accent?: string, p = run.player) {
  const view = revival(run)
  if (view === 'hidden') return
  b.at(p.x, p.y)
  b.c.scale(p.dir, 1)
  if (p.support >= 0) b.oval(-0.8, 0.15, p.crouch ? 14 : 10, 1.25, '#080f1bbd')
  figure(b, view === 'outline', (layer) => pose(layer, p, t, accent))
  b.end()
}

function pose(b: Ink, p: Run['player'], t: number, accent?: string) {
  const c = b.c,
    air = p.support < 0,
    low = p.crouch,
    running = !!p.axis && !air
  const recoil = p.flash * (accent ? kick[p.weapon] : 0.24)
  const turn = air ? Math.min(1, p.spin / 3.9) : 0
  const roll = turn > 0 && turn < 1
  const phase = Math.floor((p.stride / PI) * 4) % 8
  const bob = air ? 0 : running ? [-0.6, 0.3, 1, 0.25][phase % 4] : sin(t * 0.071) * 0.37
  c.lineCap = 'round'
  const limb = (x: number, y: number, x2: number, y2: number, w: number, color: string, light: string) => {
    b.bar(x, y, x2, y2, w + 1.25, ink)
    b.bar(x, y, x2, y2, w, color)
    b.bar(x - 0.35, y - 0.55, x2 - 0.35, y2 - 0.65, w * 0.33, light)
  }
  b.at(0, low ? -5 : -13)
  c.rotate(turn * 2 * PI)
  function leg(near: boolean) {
    const [x, y, u, v] = low
      ? near
        ? [-9, 1, -16, 2]
        : [-9, 3, -14, 3]
      : roll
        ? near
          ? [4, 4, 0, 9]
          : [2, 2, -4, 5]
        : air
          ? near
            ? [6, 1, 5, 7]
            : [-5, 5, -11, 10]
          : running
            ? stride[(phase + (near ? 0 : 4)) % 8]
            : near
              ? [6, 6, 6, 12]
              : [-5, 7, -9, 12]
    const metal = near ? '#525969' : '#333947',
      gleam = near ? '#a1a2a1' : '#596271'
    limb(low ? -4 : -1, low ? 2 : 1 + bob, x, y, 3.55, metal, near ? '#797b86' : '#465264')
    limb(x, y, u, v - 1, 2.65, near ? '#33363d' : '#292933', gleam)
    if (near) {
      b.bar(x + 0.75, y + 1, u + 0.75, v - 1, 0.76, '#bbafa1')
      b.block(x - 1.4, y - 1, 3.25, 1.95, ink)
      b.block(x - 0.75, y - 0.75, 1.9, 0.55, '#dfb889')
    }
    b.at(u, v)
    if (low) c.rotate(PI / 2)
    else if (u < -3 && (air || running)) c.rotate(0.74)
    b.poly('#34262a', [-1.5, -2, 1, -2, 1.6, -0.9, 3.5, -0.5, 3.5, 0.7, -1.5, 0.7], ink, 1.1)
    b.block(-1, -1.6, 2.4, 0.55, '#a56a43')
    b.end()
  }
  leg(false)
  leg(true)
  b.at(-recoil, bob)
  if (low) {
    b.poly(rust, [-9, 0, -4, -3, 2, -3, 5, 1, 2, 4, -6, 4], ink, 1.15)
    b.bar(-7, -1, 0, -2, 1.8, orange)
    b.bar(-5, -1, -4, 3, 1.6, ink)
    b.block(-8, -2, 2, 3, '#625654')
  } else {
    b.poly(rust, [-5, 1, -4, -7, -1, -10, 3, -9, 4, -5, 2, 2, -2, 3], ink, 1.5)
    b.poly(orange, [-4, -6, -1, -10, 3, -9, 4, -5, 1, -2, -3, -2])
    b.poly('#694031', [-5, -5, -2, -7, -2, -1, -5, 1, -7, 0], ink, 1)
    b.bar(-4, 0, 2, -8, 1.9, ink)
    b.bar(-5, -1, 1, -9, 1.1, '#ffd8a7')
    b.bar(-5, 1, 2, 2, 1.5, ink)
    b.block(-5, 1, 2, 2.6, '#856044')
    b.block(-3, 2, 1.1, 1.4, '#ecb97d')
    b.bar(-4, -7, -1, -9, 1.1, hot)
    b.bar(-1, -10, 3, -9, 1.3, rust)
  }
  // Cropped hair, goggles and stubble on a human-sized head.
  b.at(low ? 3 : running || air ? 3 : 2, low ? -2.8 : -10)
  if (b.px && b.scale === 1) {
    b.block(-3, -2, 6, 4, ink)
    b.block(-2, -3, 4, 6, ink)
    b.block(-1, -1, 3, 3, skin)
    b.block(-1, -1, 4, 1, ink)
    b.block(1, -1, 1, 1, hot)
    b.block(1, 0, 2, 1, bone)
    b.block(-2, -3, 2, 1, '#ca722f')
  } else {
    b.poly(skin, [-1.8, -1.2, 0.5, -2, 2, -1, 2.5, 0.7, 1.6, 2.4, -0.1, 2.3, -2, 0.8], ink, 1.15)
    b.poly(
      '#292028',
      [
        -2.3, 1, -3, -1, -2.3, -0.9, -2.65, -2.6, -1.4, -2.3, -1.2, -3.4, 0.7, -2.75, 1.3, -3.1, 2.65, -1.75,
        1.65, -1.2, -0.6, -1.4, -0.55, 0.75,
      ],
      ink,
      0.55,
    )
    b.bar(-2.1, -2.3, -0.2, -2.75, 0.52, '#f69245')
    b.block(-0.35, -0.87, 2.95, 1.28, ink)
    b.block(1.45, -0.8, 1.08, 0.56, '#fdd273')
    b.poly('#50322a', [0, 0.6, 1, 1.5, 2, 1, 1.65, 2.6, 0.25, 2.5, -1, 1])
  }
  b.end()
  b.end()
  b.end()

  // Keep the muzzle on Run.gun() while the legs and torso turn underneath.
  const aim = Math.atan2(sin(p.angle), p.dir * cos(p.angle))
  b.at(0, low ? -5 : -13)
  c.rotate(aim)
  c.translate(-recoil, 0)
  const lift = low ? 0 : -5
  limb(-1, lift, 2, 2, 2.5, rust, orange)
  limb(2, 2, 8, 0.8, 1.9, '#a44e30', skin)
  b.poly(
    '#39404b',
    [-2, -2, 9, -2, 10, -1.6, 14, -1.5, 14, 1, 7, 1.3, 4, 2.9, 2, 2.7, 2, 1, -2, 0.5],
    ink,
    1.5,
  )
  b.block(2, -2.8, 3.7, 1, ink)
  b.block(2, -2.8, 3, 0.45, '#d69863')
  b.block(0, -1.95, 10, 0.5, '#99a4a7')
  b.block(6, -1.5, 5, 2, ink)
  for (let i = 0; i < 4; i++) b.block(6.55 + i * 1.16, -1.2, 0.65, 1.54, p.spread ? cold : '#95dbec')
  b.block(13, -2, 2, 3.6, ink)
  b.block(13.3, -1.5, 0.65, 2.6, '#c79763')
  if (accent && p.weapon !== 'P') {
    b.block(6, -1, 5, 1.5, accent)
    if (p.weapon === 'M') {
      b.block(5, 1, 4, 4, ink)
      b.block(6, 2, 2, 2, '#748054')
    } else if (p.weapon === 'F') {
      b.block(10, -3, 4, 6, ink)
      b.block(11, -2, 2, 4, accent)
    } else {
      for (const d of [-1, 1]) {
        b.block(10, d * 2 - 1, 6, 2, ink)
        b.block(11, d * 2 - 1, 4, 1, accent)
      }
      if (p.weapon === 'L') b.block(11, -1, 5, 2, bone)
      else b.block(13, -1, 3, 2, ink)
    }
  }
  // The near arm crosses the jacket and supports the grip.
  limb(-1, lift, low ? -2 : -2.6, low ? 3 : -0.25, 3.1, rust, orange)
  b.bar(-2, lift, -1.4, lift - 1, 1.8, orange)
  b.bar(-2.9, lift + 1, -1, lift + 1.6, 0.82, bone)
  limb(-2.5, low ? 3 : 0.1, 2, 1.1, 2.2, '#b3623c', skin)
  b.block(0.8, 0.1, 2.7, 2.2, ink)
  b.block(1, 0.1, 1.8, 0.56, '#9d8572')
  if (p.flash) {
    const tip = 17 + p.flash * 2
    b.poly(accent ?? (p.spread ? cold : hot), [14, -1, 20, -4, 19, -1.3, tip + 2, 0, 19, 1, 20, 3.4, 14, 1])
    b.poly('white', [14, -0.7, 17, -1.6, tip, 0, 17, 1.6, 14, 0.6])
  }
  b.end()
}

function pixelWalker(b: Ink, load: number) {
  for (const d of [-1, 1]) {
    b.at(0, 0)
    b.c.scale(d, 1)
    for (const offset of [-2, 3]) {
      b.at(offset, 0)
      b.bar(6, 4, 11, 0, 4, ink)
      b.bar(11, 0, 9, 6, 3, ink)
      b.bar(9, 6, 12, 10, 2, ink)
      b.bar(11, 10, 14, 10, 1, ink)
      b.bar(11, 1, 9, 5, 1, '#ae8c78')
      b.block(10, 0, 2, 1, '#ffb450')
      b.end()
    }
    b.end()
  }
  b.at(0, 1 - load)
  b.block(-9, -9, 18, 10, ink)
  b.block(-11, -7, 21, 6, ink)
  b.block(-8, -10, 13, 3, ink)
  b.block(-6, -9, 10, 2, '#635664')
  b.block(-7, -9, 12, 1, '#ffbe82')
  b.block(-9, -7, 18, 2, '#425065')
  b.block(-10, -6, 6, 2, '#b53b28')
  b.block(6, -6, 6, 2, '#ff2926')
  b.block(7, -6, 4, 1, '#fff9b7')
  b.block(-2, -5, 7, 4, '#353549')
  for (let i = 0; i < 2; i++) b.bar(2 + i * 3, -5, 1 + i * 3, -3, 1, hot)
  b.block(7, -6, 9, 2, ink)
  b.block(7, -6, 7, 1, '#ad8158')
  b.block(14, -7, 3, 4, ink)
  b.end()
}
function flyer(b: Ink, t: number) {
  for (const s of [-1, 1]) {
    b.at(0, 0)
    b.c.scale(s, 1)
    b.bar(1, 2, 10, -4, 2.3, ink)
    b.bar(2, 1, 10, -5, 0.75, '#928c88')
    b.block(7, -8, 5, 7, ink)
    b.block(8, -7, 3, 5, '#624740')
    b.block(8, -7, 3, 1, hot)
    b.block(9, -10, 1, 3, ink)
    const r = 1 + Math.abs(cos(t * 1.1)) * 6
    b.bar(9 - r, -10, 9 + r, -10, 1.14, ink)
    b.end()
  }
  b.poly('#333b4f', [-7, 1, -4, -2, 5, -2, 8, 2, 6, 5, 3, 6, -4, 5], ink, 1.65)
  b.poly('#92837c', [-5, 0, -3, -2, 5, -2, 7, 0, 1, -0.6])
  b.block(-3, 2, 9, 2, ink)
  b.block(2, 2, 4, 1.3, '#ff3621')
  b.block(-2, 5, 5, 2.4, ink)
  b.bar(1, 7, 5, 9, 1.3, ink)
}
export function machine(b: Ink, e: Bot, t: number, atlas?: HTMLImageElement) {
  b.at(e.x, e.y)
  const c = b.c
  c.scale(e.dir, 1)
  const warning = e.active && e.timer <= 32
  if (e.kind === 'rover') {
    b.oval(0, 11, 16, 1.45, '#0d101bb8')
    const n = warning
      ? Math.min(4, 1 + Math.floor((32 - e.timer) / 8))
      : e.timer > 111
        ? 5 + Math.floor((120 - e.timer) / 3)
        : 0
    if (b.px || !atlas) pixelWalker(b, n * 0.22)
    else {
      // A compact sentry silhouette. The housing occupies the 22-unit target.
      b.at(0, 0)
      c.scale(-1, 1)
      c.drawImage(atlas, (n % 4) * 192, Math.floor(n / 4) * 96, 192, 96, -19.9, -16.75, 42, 32)
      b.end()
      b.at(0, n * 0.22)
      b.bar(-8, -8.35, 2, -8.1, 0.71, '#ffbd71')
      b.bar(2, -8.1, 10, -6.75, 0.62, '#ffd591')
      b.bar(-8, -5, -4, -6, 1.35, hot)
      b.bar(7.2, -4, 12, -4.6, 2.15, '#b00818')
      b.bar(8, -4, 12, -4.6, 1.5, '#ff3328')
      b.bar(8.4, -4, 11.6, -4.4, 0.75, '#fffdb9')
      b.end()
    }
  } else if (e.kind === 'flyer') flyer(b, t)
  else {
    b.block(-20, -27, 40, 43, ink)
    b.block(-18, -25, 36, 40, '#604448')
    for (let i = 0; i < 6; i++) b.block(-17, -24 + i * 6, 34, 4, '#323341')
    b.oval(0, 0, 15, 15, ink)
    b.oval(0, 0, 13, 13, '#9a2e26')
    b.oval(0, 0, 10, 10, '#371b29')
    for (let j = 0; j < 4; j++) {
      b.at(0, 0)
      c.rotate((PI * j) / 2 + t * 0.04)
      b.block(-4, -12, 8, 3, hot)
      b.end()
    }
    b.oval(0, 0, 7, 7, '#fe2820')
    b.oval(0, 0, 4, 4, bone)
    b.block(-18, -25, 36, 3, ink)
    b.block(-18, -25, (36 * e.hp) / e.max, 3, '#ff442a')
  }
  if (warning) {
    const y = e.kind === 'rover' ? -6 : 0
    b.oval(10, y, 3 + sin(t * 0.6), 3 + sin(t * 0.6), '#ff360878')
    b.block(8, y - 0.8, 5, 1.6, '#fff4bb')
  }
  if (e.flash) {
    b.oval(0, -1, 8, 6, '#fff2d6bb')
    for (let j = 0; j < 5; j++) b.bar(3, j - 2, 8 + j * 2, (j - 2) * 4, 1, hot)
  }
  b.end()
}

export function ordnance(
  b: Ink,
  run: Run,
  t: number,
  art?: {
    spread: (b: Ink, x: number, y: number, t: number) => void
    round: (b: Ink, q: Run['bullets'][number]) => void
    hostile?: (b: Ink, q: Run['bullets'][number]) => void
  },
) {
  for (const item of run.items) {
    if (item.x < run.camera - 12 || item.x > run.camera + 494) continue
    if (art) {
      art.spread(b, item.x, item.y, t)
      continue
    }
    b.at(item.x, item.y + sin(t * 0.085) * 2)
    b.oval(0, 0, 13 + sin(t * 0.09), 11 + sin(t * 0.09), '#42fff43b')
    b.block(-10, -5, 20, 11, ink)
    b.block(-7, -6, 14, 13, ink)
    b.block(-8, -3, 16, 7, '#246079')
    for (const d of [-1, 1]) {
      b.block(7 * d - 1, -5, 2, 10, '#ef9b40')
      b.block(5 * d, -4, 1, 8, bone)
    }
    for (let i = -3; i <= 3; i += 3) {
      b.oval(i, 0, 1.18, 4.3, cold)
      b.block(i - 0.45, -2.7, 0.84, 4.8, 'white')
    }
    b.bar(-6, -5, 4, -5, 0.7, bone)
    b.bar(-6, 5, 5, 5, 0.65, '#217d8e')
    b.block(9, -9, 1, 5, bone)
    b.block(7, -7, 5, 1, bone)
    b.end()
  }
  for (const s of run.scanners) {
    if (s.x < run.camera - 10 || s.x > run.camera + 490) continue
    b.at(s.x, 203)
    b.block(-5, -5, 10, 23, ink)
    b.block(-4, -4, 8, 12, '#853b32')
    b.block(-2, 7, 4, 10, '#41505a')
    b.oval(0, 0, 3, 3, '#fa4832')
    if (s.timer > 0) {
      for (let j = 0; j < 350; j += 9) b.block(-j, 0, 6, 1, '#ff3126')
      if (s.timer % 15 < 11) {
        b.block(-5, -21, 10, 14, '#d32a13')
        b.block(-1, -20, 2, 7, bone)
        b.block(-1, -11, 2, 2, bone)
      }
      b.oval(0, 0, 2, 2, '#fffcca')
    }
    b.end()
  }
  for (const q of run.bullets) {
    if (q.hostile && art?.hostile) continue
    if (art && q.weapon) {
      art.round(b, q)
      continue
    }
    if (q.hostile) {
      b.bar(q.x - q.vx * 3.4, q.y - q.vy * 3.4, q.x, q.y, 1.6, '#ff1828a0')
      b.oval(q.x, q.y, 5.5, 5.5, '#ff173259')
      b.oval(q.x, q.y, 4, 4, '#570c27')
      b.oval(q.x, q.y, 3.25, 3.25, '#ff1536')
      b.oval(q.x, q.y, 1.55, 1.55, '#fffceb')
    } else {
      const color = run.player.spread ? cold : hot
      b.at(q.x, q.y)
      b.c.rotate(Math.atan2(q.vy, q.vx))
      b.poly(run.player.spread ? '#053747b0' : '#993d2abb', [-12, 0, -2, -1.64, 1.6, 0, -2, 1.64])
      b.poly(color, [-10, 0, -2, -1.19, 1.1, 0, -2, 1.19])
      b.block(-5, -0.48, 5.4, 1, bone)
      b.end()
    }
  }
  for (const f of run.sparks) b.block(round(f.x), round(f.y), f.life > 5 ? 2 : 1, 1.4, f.color)
  // Live threats remain legible through sparks and the player's volley.
  if (art?.hostile) for (const q of run.bullets) if (q.hostile) art.hostile(b, q)
}
