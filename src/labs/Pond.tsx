import { art } from '../art'
import { useEffect, useRef, useState } from 'react'
import { tone } from '../shared'

const W = 760,
  H = 438
type Point = { x: number; y: number }
const random = (width: number) => Math.random() * width
const destination = () => ({ x: 60 + random(W - 120), y: 55 + random(H - 110) })
function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export default function Pond() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const food = useRef<Point[]>([])
  const rings = useRef<(Point & { age: number })[]>([])
  const [eaten, count] = useState(0)
  function feed(point: Point) {
    rings.current.push({ ...point, age: 0 })
    for (let i = 0; i < 5; i++)
      food.current.push({
        x: Math.max(8, Math.min(W - 8, point.x + random(46) - 23)),
        y: Math.max(8, Math.min(H - 8, point.y + random(46) - 23)),
      })
    food.current = food.current.slice(-75)
    tone(410 + random(150), 0.26)
  }
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    const texture = new Image()
    texture.src = art('koi')
    const fish = Array.from({ length: 7 }, (_, i) => ({
      ...destination(),
      angle: random(Math.PI * 2),
      size: i === 0 ? 2.1 : 1.1 + random(0.8),
      target: destination(),
      phase: random(5),
    }))
    const sparkles = Array.from({ length: 90 }, () => ({ x: random(W), y: random(H), phase: random(8) }))
    const leaves = [
      [50, 50, 65],
      [137, 25, 36],
      [20, 132, 26],
      [690, 404, 75],
      [600, 426, 45],
      [743, 313, 31],
      [700, 28, 43],
      [15, 398, 62],
      [107, 415, 26],
    ]
    let frame = 0,
      last = performance.now()
    function draw(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      ctx.clearRect(0, 0, W, H)
      for (const s of sparkles) {
        const x = s.x + Math.sin(now / 2100 + s.phase) * 10
        ctx.fillStyle = 'rgba(219,255,246,' + (0.28 + 0.25 * Math.sin(s.phase + now / 810)) + ')'
        ctx.fillRect(x, s.y, s.phase * 4, 3)
        if (s.phase < 2) ctx.fillRect(x + 2, s.y - 4, 3, 11)
      }
      for (const f of fish) {
        const nearest = food.current.reduce<Point | undefined>(
          (closest, p) => (!closest || distance(f, p) < distance(f, closest) ? p : closest),
          undefined,
        )
        const to = nearest ?? f.target
        const dist = distance(f, to)
        const turn = Math.atan2(to.y - f.y, to.x - f.x) - f.angle
        const maxTurn = dt * (nearest ? 5 : 2)
        f.angle += Math.max(-maxTurn, Math.min(maxTurn, Math.atan2(Math.sin(turn), Math.cos(turn))))
        const speed = nearest ? Math.min(135, dist * 2) : 41
        f.x += Math.cos(f.angle) * speed * dt
        f.y += Math.sin(f.angle) * speed * dt
        f.phase += dt * (speed / 16 + 2)
        if (nearest && dist < 12) {
          food.current.splice(food.current.indexOf(nearest), 1)
          rings.current.push({ ...to, age: 0.55 })
          count((n) => n + 1)
        } else if (!nearest && dist < 35) f.target = destination()
        if (texture.naturalWidth) {
          ctx.save()
          ctx.translate(f.x, f.y)
          ctx.rotate(f.angle + Math.PI / 2)
          ctx.scale(f.size, f.size)
          // Bend the tail progressively as the fish swims.
          for (let j = 0; j < 54; j += 2) {
            const sway = Math.sin(f.phase - j * 0.08) * 8 * (j / 54) ** 2
            ctx.drawImage(texture, 0, j, 28, 2, sway - 14, j - 7, 28, 2.5)
          }
          ctx.restore()
        }
      }
      for (const [x, y, r] of leaves) {
        for (const [i, c] of ['#117f76', '#52b947', '#abee5b'].entries()) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.ellipse(x, y + 5 - i * 4, r - i * 3, r * 0.8 - i * 2, 0, 0.2, 6)
          ctx.fillStyle = c
          ctx.fill()
        }
        if (r > 62) {
          ctx.save()
          ctx.translate(x, y)
          for (let i = 0; i < 8; i++) {
            ctx.rotate(Math.PI / 4)
            ctx.beginPath()
            ctx.ellipse(0, -12, 8, 17, 0, 0, Math.PI * 2)
            ctx.fillStyle = i % 2 ? '#ffe2ed' : '#fa92ba'
            ctx.fill()
          }
          ctx.fillStyle = '#ffc344'
          ctx.fillRect(-6, -6, 12, 12)
          ctx.restore()
        }
      }
      for (const pellet of food.current) {
        ctx.fillStyle = '#864425'
        ctx.fillRect(pellet.x - 5, pellet.y - 5, 10, 10)
        ctx.fillStyle = '#ffbd53'
        ctx.fillRect(pellet.x - 4, pellet.y - 4, 7, 7)
      }
      rings.current = rings.current.filter((r) => {
        r.age += dt * 0.65
        ctx.beginPath()
        ctx.ellipse(r.x, r.y, r.age * 96, r.age * 72, 0, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 1 - r.age) + ')'
        ctx.lineWidth = 3
        ctx.stroke()
        return r.age < 1
      })
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <section className="panel">
      <p>点一下水面，看看谁先游过来。</p>
      <canvas
        className="water"
        width={W}
        height={H}
        ref={canvas}
        aria-label="锦鲤池"
        onPointerDown={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          feed({
            x: ((e.clientX - box.left) * W) / box.width,
            y: ((e.clientY - box.top) * H) / box.height,
          })
        }}
      />
      <div className="row">
        <b>锦鲤吃掉了 {eaten} 粒鱼食</b>
        <button className="button" onClick={() => feed({ x: W / 2, y: H / 2 })}>
          投喂鱼食
        </button>
      </div>
    </section>
  )
}
