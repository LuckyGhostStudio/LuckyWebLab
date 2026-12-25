import { ground, height, lockX, width, type Bot, type Deck, type Run } from './world.ts'

const ink = '#0e1932',
  gold = '#ffbf51',
  light = '#fff5cc',
  mint = '#58ffe6'
export function makePainter(canvas: HTMLCanvasElement) {
  let c = canvas.getContext('2d', { alpha: false })!
  canvas.width = width
  canvas.height = height
  c.imageSmoothingEnabled = false
  const round = Math.round
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(x: number, y: number, u: number, v: number, color: string, s = 1) {
    const n = Math.max(Math.abs(x - u), Math.abs(y - v), 1)
    for (let i = 0; i <= n; i++) rect(x + ((u - x) * i) / n, y + ((v - y) * i) / n, s, s, color)
  }
  function disc(x: number, y: number, r: number, color: string) {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy))
      rect(x - half, y + dy, half * 2 + 1, 1, color)
    }
  }
  const random = (i: number) => {
    const n = Math.sin(i * 64.41 + 33) * 7234.331
    return n - Math.floor(n)
  }

  const sky = c.createLinearGradient(0, 0, 0, 167)
  ;['#345880', '#58a2b8', '#ffbd92', '#ff935f', '#f05b50'].forEach((v, i) => sky.addColorStop(i / 4, v))
  const sea = c.createLinearGradient(0, 164, 0, ground)
  sea.addColorStop(0, '#b97173')
  sea.addColorStop(0.33, '#467c93')
  sea.addColorStop(1, '#22506a')
  const glow = c.createRadialGradient(347, 98, 30, 347, 98, 103)
  glow.addColorStop(0, '#ffdb65ab')
  glow.addColorStop(1, '#ffb35400')
  // Cache the three silhouettes so the truss pixels aren't redrawn at every scroll step.
  const cranes = new Map<number, HTMLCanvasElement>()
  function crane(x: number, y: number, scale: number, near: boolean, dir = 1) {
    const left = round(x) - Math.round(100 * scale)
    if (left > width || left + 200 * scale < 0) return
    const key = scale * dir
    const cached = cranes.get(key)
    if (cached) {
      c.drawImage(cached, left, y - 20)
      return
    }
    const main = c,
      sprite = document.createElement('canvas')
    sprite.width = Math.ceil(200 * scale)
    sprite.height = Math.ceil(120 * scale) + 20
    c = sprite.getContext('2d')!
    c.translate(Math.round(100 * scale), 20)
    c.scale(scale * dir, scale)
    const a = near ? '#254563' : '#856678',
      b = near ? '#172e4b' : '#745a74',
      d = near ? '#50748a' : '#b88180'
    line(-48, 109, -8, 31, a, 6)
    line(42, 110, 6, 30, b, 7)
    line(-30, 76, 28, 76, a, 3)
    line(-29, 76, 14, 46, b, 2)
    line(-10, 46, 26, 76, b, 2)
    rect(-8, -8, 7, 45, b)
    rect(6, 0, 4, 37, a)
    rect(-8, -8, 5, 2, d)
    rect(-5, -12, 2, 3, '#ff6d3d')
    line(-5, -7, 79, 28, a)
    line(-3, -6, -46, 29, a)
    line(-4, -3, 40, 28, a)
    rect(-56, 28, 145, 2, a)
    rect(-56, 35, 146, 3, b)
    rect(-55, 27, 144, 1, d)
    for (let i = -54; i < 85; i += 10) {
      line(i, 30, i + 5, 35, b)
      line(i + 5, 35, i + 10, 30, b)
    }
    rect(-56, 31, 25, 11, b)
    rect(-53, 32, 19, 6, a)
    rect(0, 31, 17, 15, b)
    rect(5, 33, 10, 5, d)
    rect(6, 34, 4, 4, '#ffb76b')
    for (const offset of [51, 65]) rect(offset, 37, 1, 30, b)
    rect(49, 66, 19, 3, b)
    rect(40, 69, 35, 13, a)
    rect(40, 69, 35, 1, d)
    for (let j = 42; j < 74; j += 4) rect(j, 71, 2, 10, b)
    c = main
    cranes.set(key, sprite)
    c.drawImage(sprite, left, y - 20)
  }
  function scenery(camera: number, t: number) {
    c.fillStyle = sky
    c.fillRect(0, 0, width, 168)
    c.fillStyle = glow
    c.fillRect(0, 0, width, 166)
    disc(347, 99, 40, '#ffda79')
    disc(347, 99, 38, '#fff5b4')
    for (let i = 0; i < 6; i++) rect(306, 108 + i * 5, 82, i < 3 ? 1 : 2, '#ffab68')
    for (let i = 0; i < 25; i++) {
      const x = ((i * 99 + camera * 0.04 + t * 0.03) % 640) - 100,
        y = 19 + random(i) * 100
      const w = 25 + random(i + 93) * 65
      const col = i % 3 === 1 ? '#ffdbaf' : '#ffc08a'
      rect(x, y, w, 1, col)
      rect(x + 9, y - 2, w * 0.6, 2, col)
      rect(x + 17, y - 4, w * 0.32, 2, col)
      rect(x - 10, y + 3, 18, 1, '#ffe1ab')
    }
    for (let i = 0; i < 7; i++) {
      const x = ((t * 0.18 + i * 19 + 130) % 570) - 30,
        y = 48 + Math.sin(i * 4) * 8 + i * 2
      const v = Math.sin(t / 10 + i * 3) > 0 ? 1 : -1
      line(x - 3, y + v, x, y, '#36516a')
      line(x, y, x + 3, y + v, '#36516a')
    }
    for (let i = 0; i < 2; i++) {
      const scroll = round(camera * (i ? 0.18 : 0.08)),
        size = i ? 15 : 11
      for (let j = Math.floor(scroll / size); j * size < scroll + width; j++) {
        const x = j * size - scroll,
          h = 7 + round(random(j + 7 * i) * 36)
        const y = 164 - h,
          col = i ? '#655875' : '#be7779'
        rect(x, y, size, h, col)
        if (j % 4 === 0) {
          rect(x + 3, y - 6, 7, 8, col)
          rect(x + 6, y - 13, 1, 14, col)
        }
        if (j % 5 === 0) {
          rect(x + 4, y - 16, 4, 17, col)
          rect(x + 4, y - 14, 4, 3, '#d18178')
        }
        for (let a = 0; a < h - 3; a += 5) if (random(j + a) > 0.6) rect(x + 3, y + a + 2, 5, 1, '#ffb375')
      }
    }
    for (let i = 0; i < 4; i++)
      crane(149 + i * 165 - camera * 0.04, 87 + (i % 2) * 11, 0.65, false, i % 2 ? -1 : 1)
    c.fillStyle = sea
    c.fillRect(0, 164, width, ground - 164)
    for (let i = 0; i < 280; i++) {
      const x = random(i) * 500 - 10 + Math.sin(i + t / 50) * 4,
        y = 166 + random(123 + i) * 53
      const lit = Math.abs(x - 347) < 54 * random(i)
      rect(
        x,
        y,
        2 + random(i + 63) * 14,
        i % 6 === 1 ? 2 : 1,
        lit ? (i % 2 ? '#ffcc75' : '#ff8b5a') : i % 2 ? '#6796aa' : '#375d7b',
      )
    }
    for (let i = 0; i < 4; i++) {
      const x = i * 235 + 50 + (i % 2 ? 128 : 0) - ((camera * 0.33) % 940)
      const at = x < -140 ? x + 940 : x
      crane(at, i % 2 ? 77 : 40, i % 2 ? 1 : 1.34, true, i % 2 ? 1 : -1)
    }
    for (let i = 0; i < 19; i++) {
      const x = i * 49 - (round(camera * 0.51) % 490)
      rect(x, 183, 49, 4, '#213d59')
      rect(x + 6, 185, 5, 14, '#213d59')
      if (i % 5 !== 2) {
        rect(x, 169, 47, 14, i % 3 ? '#32546a' : '#784e59')
        rect(x, 169, 47, 1, '#ffab79')
        for (let j = 0; j < 10; j++) rect(x + 3 + 4 * j, 172, 2, 10, '#1b344965')
      }
    }
    for (let i = 0; i < 8; i++) {
      const x = i * 90 - (round(camera * 0.78) % 180)
      rect(x, 197, 2, 24, '#142a43')
      rect(x, 197, 90, 2, '#203a50')
      rect(x, 204, 90, 1, '#203a50')
      rect(x, 196, 4, 2, '#ffd177')
      if (i % 2) {
        rect(x + 12, 212, 40, 10, '#172c44')
        rect(x + 17, 207, 18, 9, '#203e54')
      }
    }
  }

  function beams(x: number, y: number, w: number) {
    rect(x, y, w, 11, ink)
    rect(x, y + 1, w, 2, '#617787')
    rect(x, y + 3, w, 1, '#314862')
    for (let i = 2; i < w - 8; i += 11) {
      for (let j = 0; j < 4; j++) rect(x + i + 4 - j, y + 5 + j, 5, 1, '#e59948')
    }
    rect(x, y, w, 1, '#ffe6ac')
    rect(x + 3, y + 11, w - 6, 3, ink)
  }
  function platform(d: Deck) {
    const { x, y, w, lift } = d
    if (lift) {
      for (const a of [x + 8, x + w - 12]) {
        rect(a, 0, 2, y, '#1e2941')
        rect(a + 1, 0, 1, y, '#54707b')
        rect(a - 2, y - 6, 7, 8, ink)
        rect(a, y - 5, 3, 3, mint)
      }
    } else {
      for (const a of [x + 6, x + w - 12]) {
        rect(a, y + 11, 7, ground - y - 11, '#213247')
        rect(a + 1, y + 12, 2, ground - y - 12, '#476174')
      }
      line(x + 10, y + 35, x + 32, y + 12, '#202e45', 4)
      line(x + w - 12, y + 35, x + w - 34, y + 12, '#202e45', 4)
    }
    beams(x, y, w)
    rect(x + 1, y + 1, w - 2, 2, lift ? mint : '#ff9354')
    rect(x + w / 2 - 12, y + 5, 24, 5, ink)
    rect(x + w / 2 - 8, y + 6, 16, 2, lift ? mint : '#fff2ad')
  }
  function floor(offset: number) {
    for (let i = Math.floor(offset / 60); i * 60 < offset + width; i++) {
      const x = i * 60
      rect(x, ground, 60, 55, '#101d35')
      rect(x + 1, ground, 59, 2, '#ffd490')
      rect(x, ground + 2, 60, 4, '#c56543')
      rect(x + 1, ground + 6, 57, 2, '#5d474c')
      rect(x + 2, ground + 10, 54, 30, '#223551')
      rect(x + 4, ground + 12, 50, 24, '#14243e')
      line(x + 4, ground + 12, x + 24, ground + 34, '#37485a', 3)
      line(x + 53, ground + 12, x + 31, ground + 34, '#304356', 3)
      rect(x + 1, ground + 10, 3, 4, '#798598')
      if (i % 3 === 1) {
        rect(x + 13, ground + 5, 36, 8, ink)
        rect(x + 17, ground + 7, 28, 3, '#ffc866')
        rect(x + 19, ground + 7, 24, 1, light)
      }
    }
  }
  function marker(x: number, n: number) {
    rect(x, ground - 51, 4, 51, ink)
    rect(x - 13, ground - 62, 32, 22, ink)
    rect(x - 11, ground - 60, 28, 18, '#315569')
    rect(x - 11, ground - 60, 28, 1, mint)
    c.font = 'bold 13px monospace'
    c.fillStyle = light
    c.fillText('0' + n, x - 9, ground - 46)
    for (let j = 0; j < 5; j++) {
      rect(x + 7 + j, ground - 56 + j, 2, 2, mint)
      rect(x + 7 + j, ground - 48 - j, 2, 2, mint)
    }
  }
  function drawPilot(run: Run, t: number) {
    const p = run.player
    if (p.respawn || (p.invincible > 0 && (p.invincible >> 2) % 2)) return
    c.save()
    c.translate(round(p.x), round(p.y))
    c.scale(p.dir, 1)
    const air = p.support < 0
    if (p.crouch) {
      rect(-13, -8, 22, 8, ink)
      rect(-12, -5, 12, 3, '#6696a2')
      rect(-5, -10, 10, 7, '#e75d41')
      rect(2, -11, 10, 9, ink)
      rect(3, -10, 8, 3, '#fff6d8')
      rect(7, -7, 5, 2, mint)
    } else {
      c.save()
      const bob = air ? 0 : p.axis ? Math.round(Math.sin(p.stride * 2)) : Math.round(Math.sin(t / 17) * 0.55)
      c.translate(0, -13 + bob)
      if (air) c.rotate(p.spin)
      const leg = air ? 3 : p.axis ? round(Math.sin(p.stride) * 4) : 1
      for (const sign of [-1, 1]) {
        const foot = sign * (2 + leg),
          y = (air ? 7 : 11) - bob - (sign * leg > 2 ? 2 : 0)
        line(sign * 2, 4, foot, y - 2, ink, 4)
        rect(foot - 2, y - 2, 6, 4, ink)
        rect(foot - 1, y - 2, 4, 2, sign < 0 ? '#5596ac' : '#b6e0dc')
      }
      rect(-7, -5, 13, 12, ink)
      rect(-5, -3, 9, 7, '#519fb1')
      rect(-3, -4, 7, 6, '#ffe9c1')
      rect(-8, -6, 5, 9, ink)
      rect(-7, -5, 3, 5, '#ff9948')
      // Trailing scarf and ceramic helmet
      const fy = Math.sin(t / 6) * 1.5
      line(-7, -4, -17, -4 + fy, '#842b39', 3)
      line(-8, -5, -18, -5 + fy, '#ff5234', 2)
      rect(-6, -12, 13, 9, ink)
      rect(-4, -15, 9, 3, ink)
      rect(-5, -12, 11, 6, '#acc8c9')
      rect(-3, -14, 8, 6, '#fff2cd')
      rect(-5, -11, 5, 3, '#fff9df')
      rect(0, -11, 8, 6, ink)
      rect(2, -10, 5, 3, '#24bcd0')
      rect(4, -10, 3, 2, mint)
      rect(-4, -11, 2, 5, '#eb7840')
      rect(-6, -5, 12, 3, '#e7442e')
      rect(-2, -5, 7, 1, '#ffb149')
      c.restore()
    }
    c.restore()
    c.save()
    c.translate(round(p.x), round(p.y) - (p.crouch ? 5 : 13))
    c.rotate(p.angle)
    rect(2, -3, 14, 6, ink)
    rect(5, -2, 8, 3, p.spread ? mint : '#a3bac6')
    rect(3, -1, 4, 4, light)
    rect(12, -2, 2, 4, '#465777')
    if (p.flash) {
      rect(16, -2, p.flash * 2, 4, p.spread ? mint : gold)
      rect(18, -4, 2, 8, light)
      rect(17, -1, p.flash * 3, 2, '#fff')
    }
    c.restore()
  }
  function machine(e: Bot, t: number) {
    c.save()
    c.translate(round(e.x), round(e.y))
    c.scale(e.dir, 1)
    const core = e.kind === 'lock',
      warn = e.timer <= 30
    if (core) {
      rect(-41, -119, 62, 135, ink)
      rect(-38, -114, 55, 116, '#475267')
      rect(-34, -108, 49, 111, '#23314c')
      for (let i = 0; i < 6; i++) beams(-35, -104 + i * 14, 52)
      rect(-21, -63, 25, 56, ink)
      rect(-20, -62, 23, 55, '#ab4742')
      rect(-9, -47, 4, 18, '#fff4ac')
      rect(-9, -25, 4, 4, '#fff4ac')
      rect(-22, -17, 45, 32, ink)
      rect(-19, -13, 39, 25, '#b4383b')
      rect(-18, -18, 34, 4, '#ffbc65')
      rect(-38, -129, 60, 6, ink)
      rect(-36, -127, round((56 * e.hp) / e.max), 2, mint)
      c.scale(1.5, 1.5)
    } else if (e.kind === 'flyer') {
      for (const side of [-1, 1]) {
        rect(side * 11 - 3, -7, 7, 9, ink)
        rect(side * 11 - 4, -6, 9, 4, '#f45435')
        rect(side * 11 - 1, 2, 3, t % 8 < 4 ? 3 : 6, '#ff9e4a')
      }
    } else {
      rect(-11, 4, 22, 7, ink)
      rect(-9, 6, 18, 3, '#64637c')
      for (let x = -8; x <= 7; x += 6) rect(x, 6, 3, 3, ink)
    }
    rect(-10, -8, 20, 13, ink)
    rect(-7, -11, 14, 4, ink)
    rect(-8, -6, 16, 9, '#c1303e')
    rect(-6, -9, 12, 5, '#ff7347')
    rect(-6, -8, 9, 1, '#ffc983')
    rect(-3, -6, 12, 8, ink)
    rect(0, -4, 7, 4, warn ? '#fffcb3' : '#ff3b49')
    if (e.kind === 'rover') {
      rect(7, -8, 8, 5, ink)
      rect(8, -7, 5, 2, '#f15b44')
    }
    if (warn) {
      disc(10, -5, 3 + Math.floor((30 - e.timer) / 9), '#ff4834')
      disc(10, -5, 2, light)
      if (e.timer % 12 < 7) rect(9, -16, 2, 21, '#ffea90')
    }
    if (e.flash) rect(-8, -8, 17, 13, '#fff7cf')
    c.restore()
  }
  return (run: Run, t: number) => {
    const scroll = run.camera
    c.save()
    if (run.shake)
      c.translate(round(Math.sin(t * 7) * run.shake * 0.45), round(Math.cos(t * 2) * run.shake * 0.36))
    scenery(scroll, t)
    c.translate(-scroll, 0)
    floor(scroll)
    for (let i = 0; i < 4; i++) marker([117, 1360, 2740, 4080][i], i + 1)
    for (const d of run.decks.slice(1)) if (d.x + d.w > scroll && d.x < scroll + width) platform(d)
    for (const { x, timer } of run.scanners) {
      if (x < scroll - 6 || x > scroll + width + 12) continue
      const y = ground - 18
      rect(x - 5, y - 6, 11, 24, ink)
      rect(x - 3, y + 2, 7, 14, '#495876')
      rect(x - 4, y - 5, 9, 9, timer > 0 ? '#f32c3e' : '#7c414c')
      if (timer <= 0) continue
      for (let j = 0; j < 370; j += 10) rect(x - j - 7, y, 5, 1, timer < 18 ? '#ff6946' : '#ff493a98')
      disc(x, y, 6 - Math.floor(timer / 16), '#ff492c')
      disc(x, y, 2, light)
      if (timer % 16 < 12) {
        rect(x - 5, y - 24, 11, 16, '#b9233b')
        rect(x - 1, y - 22, 3, 8, light)
        rect(x - 1, y - 12, 3, 2, light)
      }
    }
    for (const i of run.items) {
      if (i.x < scroll - 20 || i.x > scroll + width + 20) continue
      const y = i.y + Math.sin(t * 0.085) * 3
      disc(i.x, y, 13, '#32ffdc54')
      disc(i.x, y, 10, ink)
      disc(i.x, y, 9, mint)
      disc(i.x, y, 7, '#12626c')
      for (const dy of [-4, 0, 4]) line(i.x - 4, y, i.x + 4, y + dy, light, 2)
      rect(i.x + 10, y - 9, 5, 1, '#fff')
      rect(i.x + 12, y - 11, 1, 5, '#fff')
    }
    for (const e of run.bots) if (e.hp && e.x >= scroll - 40 && e.x <= scroll + width + 35) machine(e, t)
    if (run.finish) rect(lockX - 12, ground - 102, 50, 102, '#7affd290')
    drawPilot(run, t)
    for (const b of run.bullets) {
      if (b.hostile) {
        disc(b.x, b.y, 6, '#ff3c3466')
        disc(b.x, b.y, 4, '#78162c')
        disc(b.x, b.y, 3, '#ff4225')
        disc(b.x, b.y, 1, light)
      } else {
        line(b.x - b.vx, b.y - b.vy, b.x, b.y, run.player.spread ? '#149c9d' : '#f67a21', 3)
        line(b.x - b.vx * 0.65, b.y - b.vy * 0.65, b.x, b.y, run.player.spread ? mint : light, 2)
      }
    }
    for (const s of run.sparks) rect(s.x, s.y, s.life > 5 ? 2 : 1, 2, s.color)
    c.restore()
  }
}
