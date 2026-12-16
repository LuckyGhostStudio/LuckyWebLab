import { art } from '../art'
import { useEffect, useRef, useState } from 'react'
import { read, store, tone } from '../shared'

type Round = 'ready' | 'play' | 'pause' | 'over'
const W = 640,
  H = 380
const fresh = () => ({
  x: W / 2,
  target: W / 2,
  direction: 0,
  time: 30,
  spawn: 0,
  score: 0,
  stars: [] as { x: number; y: number; speed: number }[],
  dust: [] as { x: number; y: number; vx: number; vy: number; age: number }[],
})

export default function Orbit() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef(fresh())
  const [status, set] = useState<Round>('ready')
  const [score, points] = useState(0)
  const [best, record] = useState(() => read('orbit', 0))
  const [time, clock] = useState(30)

  function start() {
    if (status !== 'pause') {
      game.current = fresh()
      points(0)
      clock(30)
    }
    tone(523)
    set('play')
  }

  useEffect(() => {
    if (status !== 'play') return
    const ctx = canvas.current!.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    const cat = new Image()
    cat.src = art('cat')
    const g = game.current
    const sky = Array.from({ length: 100 }, () => [
      Math.random() * W,
      Math.random() * H,
      1 + Math.floor(Math.random() * 3),
    ])
    let last = performance.now(),
      frame = 0
    function tick(now: number) {
      const dt = Math.max(0, (now - last) / 1000)
      last = now
      g.time = Math.max(0, g.time - dt)
      clock(Math.ceil(g.time))
      if (!g.time) {
        if (g.score > best) {
          store('orbit', g.score)
          record(g.score)
        }
        set('over')
        tone(523)
        tone(784, 0.4, 0.06, 'sine', 0.13)
        return
      }
      const step = Math.min(dt, 0.05)
      if (g.direction) g.target = g.x + g.direction * step * 470
      g.target = Math.max(28, Math.min(W - 28, g.target))
      g.x += Math.max(-step * 950, Math.min(step * 950, g.target - g.x))
      g.spawn -= step
      if (g.spawn <= 0) {
        g.stars.push({
          x: 25 + Math.random() * (W - 50),
          y: -10,
          speed: 245 - 3 * g.time + Math.random() * 45,
        })
        g.spawn = 0.35 + g.time * 0.009
      }
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#fffb'
      for (const [x, y, r] of sky) ctx.fillRect(x, (y + now * 0.01 * r) % H, r, r)
      g.stars = g.stars.filter((star) => {
        star.y += step * star.speed
        if (Math.abs(star.x - g.x) < 39 && Math.abs(star.y - (H - 47)) < 33) {
          points(++g.score)
          tone([523, 659, 784, 1046][g.score % 4])
          for (let i = 0; i < 14; i++)
            g.dust.push({
              x: star.x,
              y: star.y,
              vx: Math.random() * 190 - 95,
              vy: Math.random() * 200 - 140,
              age: 0.45,
            })
          return false
        }
        ctx.fillStyle = '#ffdd4b'
        ctx.strokeStyle = '#ff914b'
        ctx.lineWidth = 3
        ctx.beginPath()
        for (let i = 0; i < 10; i++) {
          const angle = (i * Math.PI) / 5
          ctx.lineTo(
            star.x + Math.sin(angle) * (i % 2 ? 7 : 15),
            star.y - Math.cos(angle) * (i % 2 ? 7 : 15),
          )
        }
        ctx.closePath()
        ctx.stroke()
        ctx.fill()
        return star.y < H + 16
      })
      g.dust = g.dust.filter((p) => {
        p.x += p.vx * step
        p.y += p.vy * step
        p.age -= step
        ctx.fillStyle = '#fff599'
        ctx.fillRect(p.x, p.y, p.age * 13, p.age * 13)
        return p.age > 0
      })
      if (cat.naturalWidth) ctx.drawImage(cat, Math.round(g.x) - 27, H - 72, 54, 50)
      frame = requestAnimationFrame(tick)
    }
    const pause = () => {
      g.direction = 0
      set('pause')
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') pause()
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      g.direction = e.type === 'keyup' ? 0 : e.key === 'ArrowLeft' ? -1 : 1
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', pause)
    frame = requestAnimationFrame(tick)
    return () => {
      g.direction = 0
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', pause)
    }
  }, [status, best])
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    game.current.target = (W * (e.clientX - box.left)) / box.width
  }
  return (
    <section className="panel">
      <div className="row score">
        <span>星星 ★ {score}</span>
        <span>倒计时 {time}s</span>
        <span>最高 {best}</span>
      </div>
      <div className="space">
        <canvas
          ref={canvas}
          width={W}
          height={H}
          aria-label="星际喵喵游戏区"
          onPointerDown={move}
          onPointerMove={move}
        />
        {status !== 'play' && (
          <div className="overlay">
            <img src={art('cat')} alt="" />
            <strong>
              {status === 'over'
                ? '接到了 ' + score + ' 颗星星！'
                : status === 'pause'
                  ? '游戏暂停'
                  : '30 秒，能接到几颗星星？'}
            </strong>
            <button className="button" onClick={start}>
              {status === 'ready' ? '开始游戏' : status === 'over' ? '再来一局' : '继续游戏'}
            </button>
          </div>
        )}
      </div>
      <div className="row">
        <p>左右滑动、移动鼠标或按 ← → 控制小猫。</p>
        {status === 'play' && (
          <button className="button compact" onClick={() => set('pause')}>
            暂停
          </button>
        )}
      </div>
    </section>
  )
}
