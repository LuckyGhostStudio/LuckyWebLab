import type { Channel } from '../bridge/channel.ts'
import { capsule, pickupArt } from '../bridge/armory-art.ts'
import { tint } from '../bridge/arsenal.ts'
import { defenseArt } from '../bridge/enemies.ts'
import { impactArt } from '../bridge/feedback.ts'
import { type Ink, ink, bone, sin, cos, hot, sheet, random } from '../trial/ink.ts'
import { machine, operator, ordnance } from '../trial/actors.ts'
import { curtains, flow, levelY, lip, returnTime, type Well } from './well.ts'

const deep = '#0c1424',
  copper = '#bc5938',
  aqua = '#54f8eb',
  mist = '#cdfffa'

// The far wall scrolls more slowly than the pipes and walkways.
function gallery(scale: number) {
  const b = sheet(480, 224, scale),
    rand = random(520)
  b.block(0, 0, 480, 224, b.shade(0, 224, '#122138', '#265366', '#183a50', '#122138'))
  for (let i = 0; i < 8; i++) {
    for (let x = i % 2 ? -32 : 0; x < 480; x += 64) {
      b.block(x, i * 28, 63, 27, rand() < 0.5 ? '#25536355' : '#08162c40')
      b.block(x + 3, i * 28 + 2, 54, 1, '#84c9ca18')
      for (let j = 0; j < 6; j++) b.block(x + rand() * 56, i * 28 + 1, rand() * 5, rand() * 24, '#07112d20')
    }
  }
  for (const sign of [1, -1]) {
    b.at(sign === 1 ? 0 : 480, 0)
    b.c.scale(sign, 1)
    for (const x of [78, 144]) {
      b.block(x - 20, 52, 40, 114, '#112139')
      b.oval(x, 52, 20, 21, '#112139')
      b.oval(x, 52, 16, 17, '#356375')
      b.block(x - 16, 52, 32, 105, b.shade(52, 105, '#356375', '#10233a'))
      for (let k = 0; k < 4; k++) b.block(x - 14 + k * 8, 43, 3, 113, '#15283b')
      for (let y = 60; y < 160; y += 13) b.block(x - 16, y, 32, 3, '#15283b')
      b.block(x - 21, 164, 42, 5, '#416074')
    }
    for (const x of [6, 40, 111, 172]) {
      b.block(x, 0, 14, 224, '#0c1b33')
      b.block(x + 3, 0, 9, 224, '#24334b')
      b.block(x + 10, 0, 2, 224, '#456274')
      for (let y = 9; y < 224; y += 56) {
        b.block(x - 2, y, 18, 8, '#10182d')
        b.block(x - 2, y, 18, 2, '#5e5360')
      }
    }
    b.block(0, 176, 240, 16, '#101d32')
    b.block(0, 177, 240, 3, '#37566a')
    b.block(0, 157, 240, 2, '#0d1a2d')
    for (let x = 0; x < 240; x += 24) {
      b.block(x, 159, 2, 17, '#0d1a2d')
      b.bar(x, 192, x + 20, 211, 4, '#121f34')
      b.bar(x + 20, 211, x + 24, 192, 3, '#121f34')
    }
    for (const x of [75, 145]) {
      b.oval(x, 90, 29, 36, '#ff865a0e')
      b.oval(x, 90, 18, 23, '#ff72341e')
      b.block(x - 12, 81, 24, 19, deep)
      b.block(x - 10, 83, 20, 14, '#843c39')
      for (let k = 0; k < 4; k++) b.block(x - 8, 84 + k * 3, 16, 2, k === 2 ? '#ffca6b' : '#f17b43')
      b.block(x - 1, 83, 2, 14, '#361f30')
    }
    b.end()
  }
  return b.canvas
}
let back: HTMLCanvasElement | undefined
function walls(b: Ink, s: Well, t: number) {
  if (!back || back.width !== 480 * b.scale) back = gallery(b.scale)
  const offset = (s.rise * 0.46) % 224
  for (let y = offset - 224; y < 270; y += 224) b.stamp(back, 0, y)
  for (let y = offset - 224; y < 270; y += 224) {
    b.at(240, y + 90)
    b.oval(0, 0, 54, 54, '#486275')
    b.oval(0, 0, 52, 52, '#10223a')
    b.oval(0, 0, 44, 44, '#275469')
    for (let i = 0; i < 8; i++) {
      b.at(0, 0)
      b.c.rotate(t / 120 + (i * Math.PI) / 4)
      b.poly('#122b42', [0, 0, 12, -39, 27, -30, 7, 1])
      b.end()
    }
    b.oval(0, 0, 12, 12, '#0e2132')
    for (let x = -40; x <= 40; x += 8) {
      const h = Math.sqrt(44 ** 2 - x ** 2)
      b.block(x, -h, 2, 2 * h, '#10223a')
    }
    b.end()
  }
  // Salt staining at the bottom, emergency lighting in the middle and
  // reflected light from the opening above the last crossing.
  const light = b.shade(s.rise - 1350, 1620, '#f3b87555', '#ab495326', '#6e355235', '#0a737c22', '#0515274a')
  b.block(0, 0, 480, 270, light)
  for (const [i, row] of curtains.entries()) {
    const y = levelY(row) + s.rise + 18
    if (y < -30 || y > 307) continue
    b.at(row === 12 ? 103 : 377, y)
    b.block(-30, -24, 60, 48, '#15233ad9')
    b.block(-29, -22, 58, 44, '#34495a')
    b.block(-26, -19, 52, 38, '#172e40')
    for (let j = 0; j <= i; j++) {
      const x = (j - i / 2) * 13
      b.block(x - 4, -10, 8, 20, '#b7885a')
      b.block(x - 3, -9, 2, 16, '#d6ad71')
    }
    for (const d of [-1, 1]) {
      b.block(-27, 19 * d, 2, 2, '#a79777')
      b.block(25, 19 * d, 2, 2, '#a79777')
    }
    b.end()
  }
  // Daylight through the opening above the pump.
  const rim = lip + s.rise - 45
  if (rim > 0) {
    b.block(0, 0, 480, rim, b.shade(rim - 130, 130, '#4bb4cb', '#ffe2a3', '#e58059'))
    for (let x = 32; x < 480; x += 23) {
      const h = 10 + 13 * (1 + sin(x))
      b.block(x, rim - h, 24, h, '#78465a')
      b.block(x + 4, rim - h - 18, 5, 20, '#78465a')
      b.block(x + 3, rim - h - 17, 7, 3, '#ce7057')
    }
    b.block(0, rim - 5, 480, 11, deep)
    b.block(0, rim - 5, 480, 2, hot)
  }
  for (const d of [1, -1]) {
    b.at(d === 1 ? 0 : 480, 0)
    b.c.scale(d, 1)
    for (const x of [49, 97, 101, 196]) {
      b.block(x, 0, 5, 270, '#57fefa19')
      for (let i = 0; i < 10; i++)
        b.block(x + (i % 4), ((t * 3 + i * 29 + x) % 295) - 25, 1, 8 + i, '#7cffe94a')
    }
    b.block(0, 0, 28, 270, deep)
    b.block(2, 0, 21, 270, '#4f3040')
    b.block(10, 0, 12, 270, '#934138')
    b.block(18, 0, 3, 270, '#dc7444')
    b.block(25, 0, 7, 270, '#182339')
    b.block(28, 0, 2, 270, '#537182')
    for (let y = (s.rise % 112) - 112; y < 270; y += 112) {
      b.block(0, y, 36, 18, ink)
      b.block(0, y + 2, 34, 10, '#635267')
      b.block(0, y + 2, 34, 2, '#ce8566')
      for (let k = 1; k < 36; k += 9) b.block(k, y + 6, 4, 5, ink)
      b.block(18, y + 52, 19, 30, ink)
      b.block(26, y + 55, 8, 24, copper)
      b.block(29, y + 56, 4, 22, bone)
      b.oval(33, y + 67, 19, 23, '#ff87351a')
    }
    b.end()
  }
  for (let i = 0; i < 54; i++)
    b.block(34 + ((i * 157) % 412), (t * 0.55 + i * 71 + s.rise * 0.76) % 270, 1, 2, '#a2f8f763')
}

function torrent(b: Ink, x: number, y: number, h: number, t: number, strong: boolean, warn: boolean) {
  b.at(x, y)
  if (strong) {
    b.block(-13, 0, 26, h, '#0cd8ed66')
    b.block(-9, 0, 18, h, '#118fbb')
    b.block(-5, 0, 9, h, aqua)
    for (let i = 0; i < 30; i++) {
      b.block(
        ((i * 13) % 21) - 10,
        (i * 23 + t * (4 + (i % 3))) % (h - 14),
        1 + (i % 3),
        6 + (i % 9),
        i % 2 ? mist : '#58eff6',
      )
      const age = (t + i * 9) % 21
      b.block((age + 3) * (i % 2 ? 1 : -1), h - age * (21 - age) * 0.09, 2, 2, mist)
    }
    b.oval(0, h, 17, 3, mist)
  } else
    for (let i = 0; i < (warn ? 9 : 3); i++)
      b.block(((i * 11) % 15) - 7, (t * 3 + i * 14) % h, 2, 5, warn ? mist : '#52d3e5')
  b.block(-18, -11, 36, 13, ink)
  b.block(-16, -9, 32, 8, '#706274')
  b.block(-15, -9, 30, 2, '#df9778')
  for (let i = -13; i <= 12; i += 6)
    b.block(i, -6, 4, 4, warn && t % 10 < 6 ? '#ff462b' : strong ? aqua : deep)
  b.end()
}

function regulator(b: Ink, s: Well, t: number) {
  const part = s.attachment
  if (s.running && s.rings === 2) {
    const x = s.valveX
    b.at(x, lip - 53)
    b.block(-6, -51, 12, 53, ink)
    b.block(-4, -50, 8, 49, copper)
    b.block(-3, -49, 2, 49, hot)
    for (const y of [-39, -23]) {
      b.block(-8, y, 16, 7, ink)
      b.block(-7, y + 1, 14, 3, '#9c8490')
    }
    if (s.twin) {
      for (let i = 0; i < 14; i++) {
        const a = (i * 7 + t) % 32
        b.oval(((x - 240) * a) / 47, -a + 4 * sin(i), a / 5 + 1, 2 + a / 7, '#affff680')
      }
    }
    b.oval(0, 0, 14, 14, ink)
    b.oval(0, 0, 12, 12, part ? '#ffd332' : '#736477')
    b.oval(0, 0, 9, 9, deep)
    b.c.rotate(part ? t * 0.035 : 0)
    for (let i = 0; i < 4; i++) {
      b.c.rotate(Math.PI / 2)
      b.block(-1, -11, 3, 9, part ? '#ffd332' : '#736477')
      if (part) b.block(-2, -12, 5, 3, bone)
    }
    b.oval(0, 0, 4, 4, s.twin ? aqua : part ? bone : ink)
    b.end()
  }
  if (s.vent) {
    // A pressure wave travels towards the wheel that opens next.
    const d = (s.jetX - 240) / 40
    b.at(240, s.pump.y - 5)
    b.c.scale(d, 1)
    for (let i = -1; i < 2; i++) {
      const x = i * 5
      const color = (30 - s.vent) % 15 >= 5 * (i + 1) ? bone : hot
      b.bar(x - 2, -3, x + 1, 0, 2, color)
      b.bar(x - 2, 3, x + 1, 0, 2, color)
    }
    b.end()
  }
  if (part?.kind === 'cell' || s.rebound) {
    let x = part?.x ?? 0,
      y = part?.y ?? 0
    if (s.rebound) {
      const f = s.rebound
      const k = 1 - f.ticks / returnTime
      for (let i = 5; i >= 0; i--) {
        const u = Math.max(0, k - i / 14)
        x = f.x + (s.pump.x - f.x) * u
        y = f.y + (s.pump.y - f.y) * u - 12 * sin(u * Math.PI)
        b.oval(x, y, 10 - i, 10 - i, i % 2 ? '#ff9c3799' : '#fff98d99')
      }
    } else {
      // Charging hose from the closed wheel. It disappears when the player fires back.
      const dx = x - s.jetX,
        dy = y - (s.pump.y + 20)
      for (let j = 0; j < 11; j++) {
        const u = j / 10
        b.oval(s.jetX + dx * u, y - dy * (1 - u), 3, 3, deep)
        b.oval(s.jetX + dx * u, y - dy * (1 - u), 2, 2, (t - j * 2) % 12 < 5 ? mist : '#1595d3')
      }
    }
    b.at(x, y)
    const color = s.rebound ? hot : aqua
    b.oval(0, 0, 15, 15, '#fffda72a')
    b.oval(0, 0, 12, 12, deep)
    b.oval(0, 0, 10, 10, color)
    b.oval(0, 0, 8, 8, '#235082')
    b.oval(0, 0, 5 + sin(t / 5), 5 + sin(t / 5), bone)
    b.c.rotate(t * 0.06)
    for (let i = 0; i < 4; i++) {
      b.c.rotate(Math.PI / 2)
      b.block(-3, -12, 7, 4, ink)
      b.block(-2, -11, 5, 2, hot)
    }
    b.end()
  }
}

function headworks(b: Ink, s: Well, t: number) {
  const e = s.pump,
    y = e.y
  b.block(146, y - 10, 188, 24, ink)
  b.block(150, y - 7, 180, 7, copper)
  b.block(150, y - 6, 180, 2, hot)
  for (const x of [200, 280]) {
    b.block(x - 17, y - 84, 34, 85, ink)
    b.block(x - 12, y - 84, 24, 85, copper)
    b.block(x - 8, y - 84, 6, 85, hot)
    const jet = s.running && !s.diverted && x === s.jetX
    if (jet && s.warning) {
      for (let i = 0; i < 9; i++) b.block(x - 1, y + 25 + i * 9, 2, 4, '#ff613b')
      b.block(x - 15, lip - 3, 30, 3, t % 10 < 5 ? '#ff4226' : bone)
    }
    if (jet) torrent(b, x, y + 22, 82, t, s.blasting, s.warning)
    const target = s.running && (x === e.x || s.twin)
    if (target && s.twin) b.oval(x, y, 35, 35, '#ffeb702b')
    b.at(x, y)
    for (let i = 0; i < 12; i++) {
      b.at(0, 0)
      b.c.rotate((i * Math.PI) / 6 + (target ? 1 : -1) * t * (s.vent ? 0.11 : 0.022))
      b.block(-5, -33, 10, 10, deep)
      b.block(-4, -31, 8, 7, '#b46a4e')
      b.end()
    }
    b.oval(0, 0, 29, 29, deep)
    b.oval(0, 0, 26, 26, target ? hot : '#686079')
    b.oval(0, 0, 24, 24, '#4a3444')
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + t * 0.03
      b.bar(
        cos(a) * 15,
        sin(a) * 15,
        cos(a + 0.39) * 21,
        sin(a + 0.39) * 21,
        5,
        target ? '#d87e4b' : '#897382',
      )
    }
    b.oval(0, 0, 16, 16, ink)
    if (target) {
      b.oval(0, 0, 13, 13, e.flash ? bone : '#e53425')
      b.oval(0, 0, 9, 9, '#ff8938')
      b.oval(0, 0, 6 + sin(t * 0.23), 6 + sin(t * 0.23), bone)
    } else {
      for (let i = -1; i <= 1; i++) b.block(-10, i * 6 - 2, 20, 4, jet ? aqua : '#614f5d')
    }
    if (s.vent)
      for (let j = 0; j < 15; j++) {
        const a = (30 - s.vent + j * 5) % 28
        b.oval((j % 2 ? 1 : -1) * (19 + a), a * 0.55 + sin(j * 4) * 10, 3 + a / 7, 4, '#bffff778')
      }
    b.end()
  }
  regulator(b, s, t)
  if (e.hp)
    for (let i = 0; i < 3; i++) {
      const x = 182 + 40 * i
      b.block(x - 2, y - 47, 40, 9, deep)
      if (e.hp > i * 9) b.block(x, y - 45, 4 * Math.min(9, e.hp - 9 * i), 5, hot)
    }
}

export function paintShaft(b: Ink, r: Channel, s: Well, ammo: Parameters<typeof ordnance>[3]) {
  const t = r.tick,
    p = r.player
  const visible = (y: number) => y + s.rise > -35 && y + s.rise < 303
  b.at(sin(t * 7) * r.shake * 0.4, cos(t * 9) * r.shake * 0.4)
  walls(b, s, t)
  b.at(0, s.rise)
  for (const l of s.lifts) {
    const { x, y, w } = l.platform,
      top = levelY(l.start + 2) - 23
    if (top + s.rise > 270 || y + s.rise < 0) continue
    for (const u of [x + 4, x + w - 5]) {
      b.block(u - 1, top, 3, y - top, deep)
      for (let j = y - 3; j > top; j -= 6) b.block(u, j, 2, 3, '#afa592')
      b.oval(u, top, 6, 6, ink)
      b.oval(u, top, 3, 3, hot)
      b.block(u - 3, y - 9, 7, 16, '#2799a7')
    }
    b.block(x, y, w, 12, deep)
    b.block(x, y, w, 3, aqua)
    const d = y < l.previous ? 1 : -1
    for (const u of [x + 9, x + w - 9]) {
      b.bar(u - 3, y + 6 + d * 2, u, y + 6 - d * 2, 2, mist)
      b.bar(u + 3, y + 6 + d * 2, u, y + 6 - d * 2, 2, mist)
    }
    for (let j = 17; j < w - 15; j += 8) b.bar(x + j, y + 8, x + j + 3, y + 5, 3, '#2799a7')
  }
  for (const { x, y, w } of s.steps) {
    if (!visible(y)) continue
    for (const u of [x + 4, x + w - 19]) {
      b.poly(deep, [u, y + 9, u + 15, y + 9, u + 8, y + 20, u, y + 20])
      b.block(u + 2, y + 10, 4, 8, '#90483c')
      b.block(u + 2, y + 13, 3, 2, hot)
    }
    b.block(x - 1, y - 1, w + 2, 13, deep)
    b.block(x, y, w, 3, hot)
    b.block(x, y, w, 1, bone)
    b.block(x + 2, y + 4, w - 4, 5, copper)
    for (let j = 4; j < w - 5; j += 10) b.bar(x + j, y + 8, x + j + 3, y + 5, 3, '#452c38')
  }
  for (const row of curtains) {
    const y = levelY(row),
      phase = flow(row, t)
    if (y + s.rise >= 0 && y + s.rise < 400) torrent(b, 240, y - 111, 119, t, phase < 67, phase >= 150)
  }
  if (lip + s.rise > 0) headworks(b, s, t)
  for (const box of s.boxes)
    if (!box.taken && visible(box.y)) capsule(b, box.x, box.y + sin(t / 16) * 2, box.code, t)
  if (!s.age)
    for (const e of s.bots) {
      if (!e.hp || !visible(e.y) || e === s.pump) continue
      if (e.kind === 'saw') {
        if (e.timer) {
          for (let j = 14; j < 146; j += 8) b.block(e.x - 1, e.y + j, 2, 4, '#ff603c')
          b.block(e.x - 1, e.y - 78, 2, 76, '#966c62')
        }
        b.at(e.x, e.y)
        for (let j = 0; j < 8; j++) {
          const a = t / 8 + (j * Math.PI) / 4
          b.bar(cos(a) * 6, sin(a) * 6, cos(a + 0.26) * 11, sin(a + 0.26) * 11, 3, bone)
        }
        b.oval(0, 0, 9, 9, ink)
        b.oval(0, 0, 6, 6, '#ef3526')
        if (t % 10 < 6) b.oval(0, 0, 3, 3, bone)
        b.end()
        continue
      }
      if (e.kind === 'rover') {
        b.oval(e.x, e.y + 1, 22, 21, '#131b2e')
        b.oval(e.x, e.y + 1, 19, 18, '#384159')
        b.block(e.x - 17, e.y + 11, 34, 5, ink)
      }
      machine(b, e, t)
      defenseArt(b, e, r.sights.get(e), t, [])
    }
  impactArt(b, r.impacts, t)
  operator(b, r, t, tint[p.weapon])
  if (r.bonus && r.pickup > 65) pickupArt(b, p.x, p.y - 13, r.bonus, 85 - r.pickup)
  ordnance(b, r, t, ammo)
  b.end()
  b.end()
}
