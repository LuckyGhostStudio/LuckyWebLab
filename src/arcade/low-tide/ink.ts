// A line should move with the object, not crawl from frame to frame.
// Sample each pen stroke once in local coordinates and cache the ink ribbon.
const strokes = new Map<string, { shape: Path2D; line: Path2D }>()

export function drawing(d: string, width: number) {
  const key = width + ':' + d
  const saved = strokes.get(key)
  if (saved) return saved
  const shape = new Path2D(), line = new Path2D()
  const guide = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  let seed = 1717
  for (let j = 0; j < d.length; j++) seed = (seed * 31 + d.charCodeAt(j)) >>> 0
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - .5)
  for (const contour of d.split(/(?=M)/)) {
    guide.setAttribute('d', contour)
    const length = guide.getTotalLength()
    if (!length) continue
    const closed = /z$/i.test(contour)
    const count = Math.max(6, Math.ceil(length / (length > 400 ? 4 : 2.35)))
    const phase = random() * 12
    const drift = Math.min(1, length / 85) * Math.min(1.4, width / 3.65)
    const points = Array.from({ length: count + 1 }, (_, i) => {
      const s = i * length / count
      const p = guide.getPointAtLength(s)
      const x = p.x + drift * (random() * .66 + .43 * Math.sin(.21 * s + phase))
      const y = p.y + drift * (random() * .66 + .45 * Math.cos(.18 * s - phase))
      const taper = closed ? 1 : Math.min(1, .66 + Math.min(s, length - s) / 20)
      const radius = width * .407 * taper * (1 + .19 * Math.sin(.32 * s + phase) + .32 * random())
      return { x, y, radius }
    })
    if (closed) points[count] = points[0]
    const right = []
    for (const [i, p] of points.entries()) {
      const a = points[i - 1] ?? (closed ? points[count - 1] : p)
      const b = points[i + 1] ?? (closed ? points[1] : p)
      const scale = p.radius / (Math.hypot(b.x - a.x, b.y - a.y) || 1)
      const dx = (a.y - b.y) * scale, dy = (b.x - a.x) * scale
      if (i === 0) {
        shape.moveTo(p.x, p.y)
        line.moveTo(p.x + dx, p.y + dy)
      } else {
        shape.lineTo(p.x, p.y)
        line.lineTo(p.x + dx, p.y + dy)
      }
      right.push({ x: p.x - dx, y: p.y - dy })
    }
    if (closed) shape.closePath()
    for (const p of right.reverse()) line.lineTo(p.x, p.y)
    line.closePath()
  }
  const result = { shape, line }
  strokes.set(key, result)
  return result
}
