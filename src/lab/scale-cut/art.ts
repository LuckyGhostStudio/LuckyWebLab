import type { Point } from './geometry'

type Pen = CanvasRenderingContext2D
export const tau = Math.PI * 2
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function path(points: Point[]) {
  const p = new Path2D()
  for (const [x, y] of points) p.lineTo(x, y)
  p.closePath()
  return p
}

function polygon(c: Pen, points: Point[], color: string, outline?: string) {
  const p = path(points)
  c.fillStyle = color
  c.fill(p)
  if (outline) {
    c.strokeStyle = outline
    c.lineWidth = .7
    c.stroke(p)
  }
}

export function dot(c: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
}

export function glow(c: Pen, x: number, y: number, size: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  dot(c, x, y, size, g)
}

function texture(target: Pen, r: () => number, count: number, radius: number, ink: string, light: string) {
  // Apply the coastline clip to the entire texture in one draw.
  const layer = document.createElement('canvas')
  layer.width = layer.height = 1020
  const c = layer.getContext('2d')!
  c.scale(3, 3)
  c.translate(170, 170)
  const specks = [new Path2D(), new Path2D()]
  for (let i = 0; i < count; i++) {
    const batch = specks[Number(r() > .5)]
    const s = .24 + r() ** 3 * radius
    batch.rect(340 * r() - 170, 340 * r() - 170, s, s)
  }
  c.fillStyle = light
  c.fill(specks[0])
  c.fillStyle = ink
  c.fill(specks[1])
  target.drawImage(layer, -170, -170, 340, 340)
}

// Subdivide a hand-drawn coastline once per detail level. The innermost
// beach edge and surf are decoration. The outer sand edge IS the scoring path.
function coastline() {
  const r = random(831)
  let p: Point[] = [
    [-141, 26], [-126, -2], [-102, -10], [-114, -29], [-96, -43],
    [-103, -76], [-85, -103], [-68, -119], [-51, -110], [-29, -133],
    [-9, -131], [8, -91], [39, -83], [60, -86], [77, -59], [63, -39],
    [89, -32], [103, -10], [133, 4], [146, 34], [124, 53], [131, 78],
    [106, 94], [82, 91], [65, 110], [45, 107], [25, 88], [10, 102],
    [-6, 131], [-36, 139], [-62, 121], [-84, 120], [-94, 96],
    [-87, 71], [-120, 64], [-134, 53],
  ]
  for (let j = 0; j < 4; j++) {
    const next: Point[] = []
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length]
      const k = (r() - .5) * .43
      next.push(a, [(a[0] + b[0]) / 2 - k * (b[1] - a[1]), (a[1] + b[1]) / 2 + k * (b[0] - a[0])])
    })
    p = next
  }
  return p
}

export const island = coastline()
export const sand: Point[] = [
  [-139, -14], [-111, -78], [-55, -117], [2, -134], [67, -112], [119, -66],
  [141, -5], [128, 50], [88, 99], [15, 133], [-43, 113], [-101, 85], [-136, 41],
]

function mountain(c: Pen, x: number, y: number, s: number, r: () => number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  const top: Point = [0, 0]
  const base: Point[] = [[-57, 78], [-36, 71], [-30, 92], [-9, 83], [10, 95], [18, 76], [50, 79], [66, 67], [36, 40]]
  const stone = ['#678882', '#98ab87', '#b0b890', '#7b9487', '#365968', '#46777b', '#244757', '#335869']
  for (let i = 0; i < base.length - 1; i++) {
    const a = base[i], b = base[i + 1]
    polygon(c, [top, a, b], stone[i], stone[i])
    for (let j = 0; j < 12; j++) {
      const u = r(), v = .3 + .7 * r()
      const px = (a[0] * u + b[0] * (1 - u)) * v, py = (a[1] * u + b[1] * (1 - u)) * v
      polygon(c, [[px, py], [px * .83, py * .8], [px + r() * 4, py - 4]], r() > .5 ? '#ffeeba39' : '#12384c44')
    }
  }
  polygon(c, [top, [-25, 34], [-16, 28], [-13, 34], [-6, 24], [-2, 27], [3, 19], [14, 24]], '#fff7dc')
  polygon(c, [top, [7, 33], [10, 25], [22, 34], [19, 25], [31, 34]], '#bfdfdf')
  polygon(c, [top, [-8, 25], [-8, 17], [-21, 34]], '#fffef3')
  c.restore()
}

function paintIsland(c: Pen) {
  const r = random(420)
  const ring = (s: number) => path(island.map(([x, y]) => [x * s, y * s]))
  const beach = ring(1)
  for (const [s, fill, stroke] of [
    [1.11, '#44e6cc33', '#8feddb80'], [1.07, '#4df8d680', '#b2ffebc9'],
    [1.034, '#97f5dbba', '#e4ffefed'], [1, '#e9ab58', '#ffffdf'],
  ] as const) {
    const p = ring(s)
    c.fillStyle = fill
    c.fill(p)
    c.lineWidth = s === 1 ? 1.6 : .7
    c.strokeStyle = stroke
    c.stroke(p)
  }
  for (const [x, y] of island) {
    const scale = 1.01 + r() ** 2 * .13
    dot(c, x * scale, y * scale, r() ** 3 * 1.25 + .15, '#e0fffbd9')
  }
  c.save()
  c.clip(beach)
  for (const [s, color] of [[.984, '#ffda87'], [.949, '#ffe6a6'], [.897, '#b2c960'], [.86, '#68b66a'], [.79, '#18856b'], [.68, '#125e58']] as const) {
    c.fillStyle = color
    c.fill(ring(s))
  }
  texture(c, r, 19000, .68, '#74380930', '#fff9bb69')
  // A river winds between the foothills and opens onto the southern beach.
  const river = new Path2D('M -5 -9 Q -38 16 -7 29 T 0 57 Q -21 67 -34 71 T -47 96 L -68 134 L -44 142 Q -25 111 -37 91 Q -44 80 -25 77 Q 47 56 2 31 Q -36 15 -5 -9 Z')
  c.lineJoin = 'round'
  c.lineWidth = 4
  c.strokeStyle = '#e3d88b'
  c.stroke(river)
  const water = c.createLinearGradient(0, 0, 0, 126)
  water.addColorStop(0, '#197989')
  water.addColorStop(1, '#5de3cf')
  c.fillStyle = water
  c.fill(river)
  c.strokeStyle = '#fffbce'
  c.lineWidth = .9
  c.stroke(river)
  const forest = ring(.845)
  const trees: Point[] = []
  for (let i = 0; i < 1740; i++) {
    const x = r() * 250 - 125, y = r() * 240 - 120
    const pt = new DOMPoint(x, y).matrixTransform(c.getTransform())
    if (c.isPointInPath(forest, pt.x, pt.y) && !c.isPointInPath(river, pt.x, pt.y)) trees.push([x, y])
  }
  const shade = ['#115851', '#147360', '#27865a', '#46994c', '#7faa48']
  const sun = ['#308d6c', '#3caf79', '#74bf61', '#a8cd52', '#d5df65']
  function tree(x: number, y: number) {
    const i = Math.min(4, Math.floor(r() * 3 + Math.hypot(x, y) / 54))
    const s = 1.7 + r() * 3.8
    dot(c, x + 1.9, y + 2.1, s + .4, '#082e4277')
    dot(c, x, y, s, shade[i])
    dot(c, x - s * .27, y - s * .33, s * .73, sun[i])
    dot(c, x - s * .44, y - s * .59, s * .28, '#fbf7897d')
    dot(c, x + s * .44, y - s * .09, s * .42, '#1258584d')
  }
  trees.sort((a, b) => a[1] - b[1])
  for (const [x, y] of trees) if (y < 26) tree(x, y)
  polygon(c, [[-99, 16], [-36, -58], [36, -34], [90, 21], [69, 44], [-26, 29]], '#193e4d75')
  mountain(c, -55, -52, .75, r)
  mountain(c, 20, -56, .91, r)
  mountain(c, -20, -94, 1.12, r)
  mountain(c, 42, -26, .72, r)
  mountain(c, -59, -19, .6, r)
  for (const [x, y] of trees) if (y >= 26 || (y > 2 && r() < .43)) tree(x, y)
  // Little sunlit roofs by the coast give the view a human scale.
  for (const [x, y] of [[62, 68], [83, 52], [79, 73]]) {
    dot(c, x, y, 9, '#a4bb52')
    polygon(c, [[x-5,y-2],[x+6,y-2],[x+12,y+6],[x,y+8]], '#234a4bdc')
    c.fillStyle = '#fff1be'
    c.fillRect(x-6, y-4, 11, 9)
    c.fillStyle = '#673630'
    c.fillRect(x-4, y+1, 2, 4)
    polygon(c, [[x-8,y],[x-4,y-7],[x+5,y-7],[x+8,y]], '#a73224')
    polygon(c, [[x-8,y],[x-4,y-7],[x+5,y-7],[x+2,y]], '#ff7240')
    c.fillStyle = '#ffb55d'
    c.fillRect(x-4,y-7,9,1.2)
  }
  texture(c, r, 35000, .57, '#17284035', '#fff9ce45')
  c.restore()
}

function paintSand(c: Pen) {
  const r = random(1408)
  const rim: Point = [-21, 13]
  const inside: Point[] = sand.map(([x, y]) => [x * (.43 + .26 * r()) - 11, y * (.4 + .36 * r()) + 5])
  const tones = ['#a54a23', '#e5832f', '#ffb847', '#ffe693', '#ffc655', '#d36a26', '#f89a29',
    '#b45112', '#ffb234', '#e7691a', '#bd5618', '#ef922e', '#ffbf46']
  polygon(c, sand, '#ffca63')
  for (const [i, a] of sand.entries()) {
    const j = (i + 1) % sand.length, b = sand[j], u = inside[i], v = inside[j]
    const g = c.createLinearGradient(...rim, ...a)
    g.addColorStop(0, '#fff6bb')
    g.addColorStop(.64, tones[i])
    g.addColorStop(1, tones[(i + 2) % sand.length])
    const facet = path([rim, a, b])
    c.fillStyle = g
    c.fill(facet)
    polygon(c, [u, v, a], i % 2 ? '#9231025c' : '#fffcc864', '#ffefbdad')
    polygon(c, [a, b, v], i % 3 ? '#fff8bc52' : '#911f024d', '#fff8bdb5')
    polygon(c, [u, v, rim], i % 3 ? '#da470034' : '#ffffd573', '#fff5bda3')
  }
  c.save()
  c.clip(path(sand))
  glow(c, -60, -76, 105, '#fff8b38a')
  glow(c, 75, 74, 87, '#fb56143b')
  texture(c, r, 50000, .75, '#68281b55', '#fffdd696')
  for (let i = 0; i < 280; i++) {
    const x = r() * 270 - 135, y = r() * 270 - 135
    const size = .4 + r() ** 4 * 3.5
    dot(c, x, y, size, '#9e400339')
    dot(c, x - .6, y - .6, size * .79, '#fffac27d')
  }
  c.restore()
  polygon(c, sand, '#fff8d508', '#fff5af')
  for (const [x, y] of inside.filter((_, i) => i % 3 === 0)) glow(c, x, y, 12, '#fffcefaa')
}

export function illustration(grain: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1200
  const c = canvas.getContext('2d')!
  c.scale(3, 3)
  c.translate(200, 200)
  if (grain) paintSand(c)
  else paintIsland(c)
  return canvas
}
