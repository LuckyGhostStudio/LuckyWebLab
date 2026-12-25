import {
  ground,
  height,
  width,
  type Run,
  type Deck,
  type Bot,
} from '../../../../src/arcade/switchyard/world.ts'

export type Frame = Pick<
  Run,
  'player' | 'camera' | 'bullets' | 'items' | 'bots' | 'decks' | 'scanners' | 'sparks' | 'tick'
>
const ink = '#11213a',
  cream = '#fff0c8',
  brass = '#ffb533',
  ruby = '#e53c34',
  mint = '#41ffdf'
const sin = Math.sin
const cache = new Map<string, Path2D>()
// Far scenery is a single static illustration for each proposal. The foreground,
// character and machinery are drawn separately at the simulated V1 coordinates.
export function draw(canvas: HTMLCanvasElement, id: number, back: HTMLImageElement, f: Frame) {
  const c = canvas.getContext('2d', { alpha: false })!
  const a = id === 0,
    b = id === 1,
    t = f.tick,
    scroll = f.camera
  c.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function r(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function path(d: string, color: string, border = '', size = 1) {
    let shape = cache.get(d)
    if (!shape) {
      shape = new Path2D(d)
      if (cache.size < 160) cache.set(d, shape)
    }
    if (border) {
      c.strokeStyle = border
      c.lineWidth = size
      c.stroke(shape)
    }
    if (color) {
      c.fillStyle = color
      c.fill(shape)
    }
  }
  function stroke(x: number, y: number, u: number, v: number, color: string, w = 1) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  function dot(x: number, y: number, rx: number, color: string, ry = rx) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function pipe(x: number, y: number, u: number, v: number, w: number, color: string) {
    stroke(x, y, u, v, ink, w + 2)
    stroke(x, y, u, v, color, w)
  }
  function wheel(x: number, y: number, radius: number) {
    dot(x, y, radius, ink)
    dot(x, y, radius * 0.76, '#586175')
    dot(x, y, radius * 0.5, ink)
    dot(x, y, radius * 0.22, brass)
  }

  function dock(w: number, lift: boolean, base: boolean) {
    const edge = lift ? mint : brass
    if (!base && !lift)
      for (const side of [7, w - 13]) {
        r(side, 2, 7, 100, ink)
        r(side + 2, 3, 2, 100, '#425360')
        for (let i = 0; i < 8; i++) r(side - 1, i * 16 + 9, 9, 3, '#13293b')
      }
    if (!base && !lift) {
      pipe(10, 31, 31, 9, 4, '#303b50')
      pipe(w - 9, 31, w - 31, 9, 4, '#303b50')
    }
    if (lift)
      for (const x of [9, w - 10]) {
        r(x - 1, -210, 2, 211, ink)
        for (let y = -205; y < 0; y += 5) r(x, y, 1, 2, '#a1b3b7')
        r(x - 4, -5, 8, 6, ink)
        r(x - 3, -4, 6, 3, '#3995a1')
      }
    r(2, 1, w - 4, base ? 55 : 14, ink)
    r(0, 0, w, 11, ink)
    r(1, 1, w - 2, 2, edge)
    r(2, 0, w - 4, 1, cream)
    r(1, 4, w - 2, 4, '#674347')
    for (let j = 2; j < w - 6; j += 10) {
      for (let k = 0; k < 4; k++) r(j + k, 4 + k, 5, 1, '#212337')
      if (j % 3 === 2) r(j, 2, 3, 1, '#a86332')
    }
    r(4, 9, w - 8, 2, '#646880')
    for (const x of [4, w - 9]) {
      r(x, 4, 5, 7, ink)
      r(x + 1, 5, 3, 4, '#818395')
    }
    r(w / 2 - 13, 5, 26, 8, ink)
    r(w / 2 - 10, 7, 20, 3, edge)
    r(w / 2 - 8, 7, 16, 1, '#fffce5')
    if (base) {
      r(0, 13, w, 40, '#17263a')
      r(0, 19, w, 20, '#0b182a')
      r(3, 14, w - 7, 4, '#3c485a')
      pipe(0, 19, 17, 36, 4, '#37415a')
      pipe(w, 19, w - 16, 36, 4, '#37415a')
      r(20, 21, w - 40, 14, '#293649')
      for (let i = 22; i < w - 19; i += 4) r(i, 22, 2, 11, ink)
      r(0, 39, w, 4, '#a34932')
      r(0, 39, w, 1, '#ef7949')
      r(0, 44, w, 6, ink)
    }
  }
  function floating(w: number, lift: boolean, base: boolean) {
    if (lift) {
      r(4, 2, w - 8, 9, '#463844')
      for (const x of [13, w - 13]) {
        dot(x, 13, 7, '#51332e')
        dot(x, 13, 5, brass)
        dot(x, 13, 3, '#206584')
        dot(x, 19, 14, mint, 1.3)
        dot(x, 19, 17 * Math.abs(sin(t * 0.3)), ink, 0.55)
        for (let j = 0; j < 3; j++) r(x + j * 4 - 5, 21 + ((t + j * 12) % 16), 1, 4, '#fffeefbb')
      }
      r(0, 0, w, 7, ink)
      r(2, 1, w - 4, 2, mint)
      r(1, 4, w - 2, 2, '#dc7740')
      for (let j = 2; j < w - 11; j += 13) r(j, 6, 10, 1, cream)
      return
    }
    const n = Math.floor(w / 16)
    if (base) r(0, 8, w, 46, '#493e46')
    r(3, 4, w - 6, 11, '#714743')
    for (let j = 0; j < n; j++) {
      c.save()
      c.translate((j * w) / n, 0)
      c.scale(w / n / 16, base ? 1.35 : 1)
      const fall = base ? 6 + Math.round(3 * sin(j * 4)) : Math.max(0, 8 - 3 * Math.abs(j - (n - 1) / 2))
      r(1, 8, 14, fall + 8, '#764747')
      c.translate(0, fall)
      if (base) {
        path('M0 26V1H16V22L9 25L5 28Z', '#663e3e')
        path('M2 18L9 22L4 26Z', '#895347')
      }
      path('M1 5L17 5L16 16L10 22L6 21L0 16Z', '#895241', '#663e3e', 0.85)
      path('M0 9L13 8L8 14L6 20L1 16Z', '#b8794e')
      path('M1 10L6 11L3 16Z', '#d68951')
      c.restore()
    }
    r(0, 3, w, 6, '#42622d')
    r(1, 1, w - 2, 5, '#82ad32')
    r(1, 0, w - 2, 2, '#fbec86')
    for (let j = 3; j < w - 1; j += 4) {
      dot(j, 6 + sin(j) * 1.2, 2.8, '#68932b', 2 + sin(j))
      stroke(j, 2, j + sin(j) * 2, 1 - Math.abs(sin(j * 2)) * 2, '#c6d842', 1.1)
      if (j % 3 === 0) dot(j, 4, 1.25, '#a9c937')
      if (j % 7 === 0) dot(j, -1, 1.2, '#fff7c4')
      if (j % 5 === 0) {
        const h = 9 + 4 * sin(j)
        stroke(j, 6, j - 2, 6 + h, '#316244', 1)
        dot(j - 2, 6 + h, 1.4, '#5c9438', 2.1)
        dot(j + 1, 4 + h, 1.4, '#97b842', 2.4)
      }
    }
  }
  function rooftop(w: number, lift: boolean, base: boolean) {
    if (lift) {
      for (const x of [8, w - 8]) {
        c.save()
        c.translate(x, 0)
        stroke(0, 0, 0, -17, '#5e2336', 1.7)
        dot(0, -17, 5, '#522138', 8)
        dot(0, -17, 4.4, '#ff543a', 7.2)
        dot(0, -17, 2.3, '#ffbd47', 6.8)
        r(-3, -25, 6, 2, '#ffc762')
        r(-3, -11, 6, 2, '#ffc762')
        c.restore()
      }
    }
    if (base) {
      r(0, 12, w, 46, '#101931')
      for (let i = 1; i < w; i += 20) {
        r(i, 22, 16, 19, '#8c302e')
        r(i + 2, 24, 12, 15, '#ffaf4b')
        for (let j = 4; j < 14; j += 4) r(i + j, 24, 1.4, 15, '#9d352b')
        r(i + 1, 30, 14, 1.5, '#95312c')
      }
    } else {
      if (!lift)
        for (const x of [10, w - 16]) {
          r(x, 2, 6, 100, '#111a34')
          r(x + 1, 5, 2, 100, '#893139')
          r(x - 3, 12, 12, 6, '#832834')
          r(x - 3, 17, 12, 1, '#df9355')
        }
      for (let j = 20; j < w - 9; j += 27) {
        r(j, 10, 1, 13, '#fac675')
        dot(j, 20, 2.8, '#f1ae48')
        r(j - 1, 23, 2, 6, '#e04029')
      }
    }
    r(2, 1, w - 4, 13, '#0c2439')
    r(3, 10, w - 6, 2, '#b1342c')
    r(5, 13, w - 10, 1, '#ec9954')
    for (let j = 2; j < w - 3; j += 6) {
      dot(j + 1, 6, 3, '#0d192e')
      dot(j + 1, 6, 2.4, '#2a5a6a')
      dot(j + 1, 6, 1.3, '#153354')
      r(j, 1, 3, 5, '#346275')
      r(j, 1, 1, 5, '#499695')
    }
    r(0, 0, w, 1.7, lift ? mint : '#ffce82')
    if (!base)
      for (const side of [0, 1]) {
        c.save()
        c.translate(side * w, 0)
        c.scale(side ? -1 : 1, 1)
        path('M-4 -4Q0 2 9 1L5 9Q0 9 -4 -4', '#132235', '#edb368', 1.3)
        c.restore()
      }
  }
  function platform(d: Deck, base = false) {
    c.save()
    c.translate(d.x, d.y)
    if (a) dock(d.w, d.lift, base)
    else if (b) floating(d.w, d.lift, base)
    else rooftop(d.w, d.lift, base)
    c.restore()
  }
  function actor() {
    const p = f.player,
      air = p.support < 0,
      low = p.crouch
    const flutter = sin(t * 0.24) * 1.4
    c.save()
    c.translate(p.x, p.y)
    const boots = a ? brass : b ? '#a74e2c' : '#eb3325'
    // Finish the roll just before the first aimed shot, with the weapon tucked in.
    const roll = air && t >= 35 && t < 52 ? ((t - 34) / 17) * Math.PI * 2 : 0
    if (roll) {
      c.translate(0, -13)
      c.rotate(roll)
      c.translate(0, 13)
    }
    const coat = a ? '#254564' : b ? '#208a97' : '#af182c'
    if (low) {
      pipe(-14, -2, -6, -3, 3, coat)
      pipe(-16, -6, -16, -2, 2.4, boots)
      pipe(-11, -5, -4, -3, 4, coat)
      pipe(-13, -7, -13, -4, 2.4, boots)
      pipe(-8, -4, 2, -4, 5, coat)
      pipe(-6, -6, -7, -2, 1, brass)
      // Keep the helmet above the barrel and fold the elbows under the torso.
      c.translate(0, 6)
      c.scale(0.78, 0.65)
    } else {
      for (const side of [-1, 1]) {
        const swing = air ? 1 : sin(p.stride)
        const x = side * (2 + swing * 4),
          y = air ? -3.5 : -1.4 - Math.max(0, side * swing) * 3.7
        const knee = side * 2 + swing * 2
        pipe(side, -9, knee, y - 4, 3, b ? '#6c4138' : a ? '#254764' : '#0d6b73')
        pipe(knee, y - 4, x, y - 1, 2.6, boots)
        pipe(x - 1, y, x + 2.6, y, 2, boots)
      }
      c.translate(0, air ? 0 : Math.abs(sin(p.stride)) * 0.7)
      path('M-5 -15L4 -15L5 -6L-5 -6Z', coat, ink, 1.8)
      pipe(-5, -8, 3, -13, 1.2, brass)
    }
    c.save()
    c.translate(-5, low ? -21 : -15 + flutter)
    path('M5 -2Q-6 -5 -11 -1L-16 0L-11 2L-14 4Q-6 4 -3 2L6 1Z', '#ed3923', '#6a2036', 1.4)
    path('M3 -1Q-3 -4 -10 0Q-3 -2 3 1', '#ff7652')
    c.restore()
    if (a) {
      r(-8, -13, 5, 8, ink)
      r(-7, -12, 3, 5, '#ccbda7')
      r(-7, -24, 15, 10, ink)
      r(-5, -27, 11, 13, ink)
      r(-3, -28, 6, 2, ink)
      r(-5, -25, 11, 10, '#e57824')
      r(-6, -23, 12, 5, brass)
      r(-4, -26, 8, 4, brass)
      r(-3, -25, 5, 1, cream)
      r(-8, -22, 4, 6, ink)
      r(-7, -21, 2, 4, '#6d5260')
      r(0, -23, 8, 8, ink)
      r(1, -24, 6, 10, ink)
      r(1, -22, 6, 6, '#11424c')
      r(2, -21, 1.6, 3, mint)
      r(5, -21, 1.6, 3, mint)
      r(4, -23, 2, 1, cream)
    } else if (b) {
      dot(-3, -18, 7, '#4b2530')
      dot(1, -20, 7.4, ink)
      dot(2, -20, 6.1, '#ffb777')
      path('M-7 -17 Q-10 -27 0 -28Q8 -28 8 -22L1 -23L-4 -16Z', cream, ink, 1.65)
      path('M-6 -22 L-12 -26 Q-12 -20 -6 -19L-10 -20Q-10 -17 -5 -18Z', cream, '#754a2e', 1)
      for (const x of [1, 6]) {
        dot(x, -24, 3, ink)
        dot(x, -24, 2.45, brass)
        dot(x, -24, 1.8, '#48b2d3')
        dot(x + 0.5, -24.6, 0.7, 'white')
      }
      dot(4.7, -18.8, 1.1, ink, 1.6)
      dot(2, -17, 1, '#ef7c50')
      dot(-4, -20, 2.5, '#743127')
      dot(-4, -20, 1.5, '#f4b55a')
      path('M-9 -11L-4 -12L-3 -6L-9 -5Z', '#c0752c', ink, 1.4)
      path('M-8 -10L-4 -11L-6 -8Z', cream)
    } else {
      dot(1, -18, 6.5, '#442133')
      dot(2, -17, 4.8, '#ffad6a')
      dot(5, -16, 1, ink, 1.7)
      for (let j = 0; j < 4; j++) dot(-5 + sin(j), -23 + j * 2.5, 3.5, cream)
      dot(-1, -22, 7.8, '#a81f20')
      for (const x of [-6, 2, 7]) {
        dot(x, -23, 3.6, '#802139')
        dot(x, -23, 3, cream)
        dot(x, -23, 2.1, ink)
        dot(x + 0.6, -23.5, 0.85, 'white')
      }
      dot(-1, -29, 2.1, ruby)
      dot(-1, -27, 1.4, brass)
      dot(-5, -23, 1.6, brass)
      for (let j = 0; j < 4; j++) dot(j * 2 + 2, -19, 1.65, cream)
      dot(6, -20, 1.9, '#dd241c')
      r(-4, -15, 9, 1.5, brass)
    }
    c.restore()
    c.save()
    c.translate(p.x, p.y - (low ? 5 : 13))
    c.rotate(roll || p.angle)
    if (low) pipe(-3, 2, 2, 3, 2.1, coat)
    pipe(-2, 1, 6, 2, 3.1, a ? brass : b ? '#f9e8b4' : ruby)
    if (a) {
      r(3, -3, 12, 6, ink)
      r(4, -2, 9, 3, '#65799a')
      r(6, -1, 5, 1, mint)
      r(12, -2, 2, 4, cream)
    } else if (b) path('M3 -2L10 -2L15 -4V4L10 2H3Z', '#ffcd5a', '#602f25', 1.7)
    else {
      pipe(3, 0, 14, 0, 4.4, '#e63525')
      for (const x of [5, 9, 13]) r(x, -2, 1.1, 4, brass)
    }
    if (p.flash) path('M14 -1L19 -4L18 -1L24 0L18 1L20 4L14 2Z', '#fff9bf', '#ff8c23', 1)
    c.restore()
  }
  function enemy(e: Bot) {
    c.save()
    c.translate(e.x, e.y)
    c.scale(e.dir, 1)
    const drone = e.kind === 'flyer'
    if (a) {
      if (drone) {
        for (const side of [-1, 1]) {
          r(side * 10 - 3, -6, 7, 10, ink)
          r(side * 10 - 2, -5, 5, 7, '#f15131')
          r(side * 10 - 1, 4, 3, 4 + 2 * sin(t * 0.4), brass)
        }
      } else {
        r(-12, 2, 24, 7, ink)
        for (let j = -8; j <= 8; j += 8) wheel(j, 7, 4)
      }
      r(-9, -8, 18, 13, ink)
      r(-6, -10, 11, 4, ink)
      r(-7, -6, 14, 10, '#ac2940')
      r(-6, -8, 11, 4, '#ff6139')
      r(2, -5, 12, 5, ink)
      r(2, -4, 11, 2, '#84515e')
      r(-5, -4, 7, 5, ink)
      r(-2, -3, 3, 2, '#ffda7d')
    } else if (b) {
      if (drone) {
        const flap = sin(t * 0.33) * 0.6
        for (const side of [-1, 1]) {
          c.save()
          c.scale(side, 1)
          c.rotate(flap)
          path('M4 -3Q9 -10 18 -9L14 -5L16 -5Q14 1 6 3Z', '#efe2c1', ink, 1.7)
          c.restore()
        }
      } else {
        for (const x of [-6, 6]) wheel(x, 6, 5)
      }
      dot(0, 0, 10, ink, 9)
      dot(0, -1, 9, '#da3a2a', 7)
      dot(-2, -5, 4, '#ffa441', 2)
      pipe(5, -1, 12, -1, 3, '#cf772f')
      dot(0, 0, 5, ink)
      dot(1, 0, 3, '#ffe382')
      dot(2, 0, 1.5, '#771944')
      if (drone) {
        r(-0.8, -13, 1.6, 6, ink)
        dot(0, -13, 9 * Math.cos(t * 0.35) ** 2 + 1, '#644448', 1)
      }
    } else {
      for (const side of [-1, 1]) {
        c.save()
        c.scale(side, 1)
        c.rotate(drone ? sin(t * 0.21) * 0.32 : 0)
        path(drone ? 'M0 0L19 -11L14 -2L17 0L5 5Z' : 'M0 0L10 -8L8 1L12 9L2 8Z', '#40204a', '#ffbb45', 1)
        path('M2 0L11 -4L5 3Z', '#933050')
        c.restore()
      }
      dot(0, -1, 8, '#fd9547', 9)
      dot(0, -1, 7, '#4b1745', 8)
      path('M-7 -4L0 0L7 -4L5 3L0 1L-5 3Z', '#fe4c42')
      dot(2, -0.5, 2.6, cream)
      dot(3, -0.5, 1.5, ink)
      if (drone) {
        r(-0.6, 7, 1, 6, brass)
        dot(0, 11, 2, ruby)
      }
    }
    if (e.timer < 28) dot(6, -3, 2.5 + (t % 6) * 0.5, '#fff9b9')
    if (e.flash) dot(0, -1, 8, '#fff7edcf')
    c.restore()
  }

  c.drawImage(back, 0, 0, width, height)
  c.save()
  c.translate(-scroll, 0)
  for (const d of f.decks.slice(1)) if (d.x + d.w > scroll - 8 && d.x < scroll + width + 8) platform(d)
  for (let x = Math.floor(scroll / 80) * 80; x < scroll + width; x += 80)
    platform({ x, y: ground, w: 80, base: ground, lift: false }, true)
  for (const item of f.items) {
    if (item.x < scroll - 12 || item.x > scroll + width + 12) continue
    const x = item.x,
      y = item.y + sin(t * 0.085) * 3
    dot(x, y, 13, '#64fae56e')
    dot(x, y, 10, ink)
    dot(x, y, 9, mint)
    dot(x, y, 7, '#0f5164')
    for (const dy of [-4, 0, 4]) stroke(x - 3, y, x + 4, y + dy, cream, 1.6)
  }
  for (const s of f.scanners) {
    if (s.x < scroll - 10 || s.x > scroll + width + 10) continue
    r(s.x - 5, ground - 24, 10, 24, ink)
    r(s.x - 3, ground - 14, 6, 12, '#662434')
    dot(s.x, ground - 18, 3, ruby)
    if (s.timer > 0) for (let i = 0; i < 360; i += 8) r(s.x - i, ground - 18, 5, 1, '#ff433e')
  }
  for (const e of f.bots) if (e.hp && e.x > scroll - 20 && e.x < scroll + width + 20) enemy(e)
  actor()
  for (const shot of f.bullets) {
    const { x, y, vx, vy, hostile } = shot
    if (hostile) {
      dot(x, y, 6, '#ff235267')
      dot(x, y, 4.5, '#520e32')
      dot(x, y, 3.4, '#ff2941')
      dot(x, y, 1.55, '#fff1c9')
    } else {
      stroke(x - vx, y - vy, x, y, f.player.spread ? '#065771' : '#7c371a', 4)
      stroke(x - vx, y - vy, x, y, f.player.spread ? mint : '#ffc331', 2.8)
      stroke(x - vx * 0.4, y - vy * 0.4, x, y, '#fffde1', 1.6)
    }
  }
  for (const s of f.sparks) r(s.x, s.y, 2, 2, s.color)
  c.restore()
  // HUD occupies the same corner in all three worlds.
  c.fillStyle = '#091a31dc'
  c.beginPath()
  c.roundRect(8, 8, 78, 16, 3)
  c.fill()
  for (let i = 0; i < f.player.lives; i++) {
    c.save()
    c.translate(13 + 12 * i, 12)
    path('M0 2H2V0H4V2H6V0H8V2H10V5H8V7H6V9H4V7H2V5H0Z', '#ff6651')
    c.restore()
  }
  r(51, 11, 0.6, 10, '#697380')
  c.font = 'bold 7.5px sans-serif'
  c.fillStyle = f.player.spread ? mint : cream
  c.fillText(f.player.spread ? '散射枪' : '脉冲枪', 56, 19)
}
