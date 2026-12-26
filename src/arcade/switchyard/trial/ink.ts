// Art is drawn in V1 units. A1 snaps to the logical grid, A2 keeps subpixel contours.
export const ink = '#111723',
  hot = '#ffbe54',
  bone = '#fff2c5',
  cold = '#42ffed'
export const { sin, cos, PI, round } = Math
export type Color = string | CanvasGradient
export function sheet(w: number, h: number, s: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w * s
  canvas.height = h * s
  const b = new Ink(canvas, s)
  b.c.scale(s, s)
  return b
}
export class Ink {
  c: CanvasRenderingContext2D
  constructor(
    public canvas: HTMLCanvasElement,
    public scale: number,
    public px = scale === 1,
  ) {
    this.c = canvas.getContext('2d')!
    this.c.imageSmoothingEnabled = !this.px
    this.c.lineJoin = 'round'
  }
  snap(x: number) {
    return this.px ? round(x * this.scale) / this.scale : x
  }
  at(x: number, y: number) {
    this.c.save()
    this.c.translate(this.snap(x), this.snap(y))
  }
  end() {
    this.c.restore()
  }
  block(x: number, y: number, w: number, h: number, color: Color) {
    const c = this.c
    c.fillStyle = color
    if (this.px) {
      const dot = 1 / this.scale
      c.fillRect(this.snap(x), this.snap(y), Math.max(dot, this.snap(w)), Math.max(dot, this.snap(h)))
    } else c.fillRect(x, y, w, h)
  }
  bar(x: number, y: number, u: number, v: number, size: number, color: Color) {
    const c = this.c
    if (this.px) {
      const grid = this.scale
      const steps = Math.max(1, Math.ceil(grid * Math.max(Math.abs(u - x), Math.abs(v - y))))
      const d = Math.max(1, round(size * grid)) / grid,
        o = Math.floor((d * grid) / 2) / grid
      c.fillStyle = color
      for (let i = 0; i <= steps; i++)
        c.fillRect(this.snap(x + ((u - x) * i) / steps) - o, this.snap(y + ((v - y) * i) / steps) - o, d, d)
    } else {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(u, v)
      c.strokeStyle = color
      c.lineWidth = size
      c.stroke()
    }
  }
  oval(x: number, y: number, w: number, h: number, color: Color) {
    const c = this.c
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, PI * 2)
    c.fillStyle = color
    c.fill()
  }
  poly(color: Color, pts: number[], line?: string, weight = 0.65) {
    const c = this.c
    c.beginPath()
    c.moveTo(pts[0], pts[1])
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1])
    c.closePath()
    if (line) {
      c.strokeStyle = line
      c.lineWidth = weight
      c.stroke()
    }
    c.fillStyle = color
    c.fill()
  }
  shade(y: number, h: number, ...colors: string[]) {
    const g = this.c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  stamp(image: HTMLCanvasElement, x: number, y: number) {
    this.c.drawImage(image, this.snap(x), this.snap(y), image.width / this.scale, image.height / this.scale)
  }
}
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
