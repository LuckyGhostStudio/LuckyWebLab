import { useEffect, useRef, useState } from 'react'
import { Download, Eraser, Trash2, Undo2 } from 'lucide-react'
import { read, store } from '../shared'

const colors = [
  '#222344',
  '#ffffff',
  '#ab9ac9',
  '#804526',
  '#ef4966',
  '#ffabbd',
  '#ff8e2c',
  '#ffdb45',
  '#92df65',
  '#27975d',
  '#34dfd6',
  '#53adff',
  '#4966e7',
  '#a275ff',
]
const blank = () => Array<string>(256).fill('')

export default function Pixels() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const data = useRef(read('pixels', blank()))
  const history = useRef<string[][]>([])
  const last = useRef<[number, number] | null>(null)
  const [canUndo, allow] = useState(false)
  const [brush, select] = useState(colors[0])

  function draw() {
    const ctx = canvas.current!.getContext('2d')!
    ctx.clearRect(0, 0, 16, 16)
    data.current.forEach((color, i) => {
      if (color) {
        ctx.fillStyle = color
        ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1)
      }
    })
  }
  useEffect(draw, [])
  function snapshot() {
    history.current.push([...data.current])
    if (history.current.length > 40) history.current.shift()
    allow(true)
  }
  function paint(e: React.PointerEvent<HTMLCanvasElement>) {
    const el = e.currentTarget
    const box = el.getBoundingClientRect()
    const x = Math.floor(((e.clientX - box.left) * 16) / box.width)
    const y = Math.floor(((e.clientY - box.top) * 16) / box.height)
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return
    const [u, v] = last.current ?? [x, y]
    const steps = Math.max(1, Math.abs(x - u), Math.abs(y - v))
    for (let i = 1; i <= steps; i++) {
      const col = Math.round(u + ((x - u) * i) / steps)
      const row = Math.round(v + ((y - v) * i) / steps)
      data.current[row * 16 + col] = brush
    }
    last.current = [x, y]
    draw()
  }
  function finish() {
    last.current = null
    store('pixels', data.current)
  }
  function download() {
    const out = document.createElement('canvas')
    out.width = out.height = 512
    const ctx = out.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(canvas.current!, 0, 0, 512, 512)
    const a = document.createElement('a')
    a.download = 'lucky-avatar.png'
    a.href = out.toDataURL()
    a.click()
  }
  return (
    <section className="panel">
      <p>选个颜色，点按或拖动画画。草稿自动保存，空白处导出后透明。</p>
      <div className="studio">
        <div className="paper">
          <canvas
            width="16"
            height="16"
            ref={canvas}
            aria-label="像素画布"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              snapshot()
              paint(e)
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) paint(e)
            }}
            onLostPointerCapture={finish}
          />
        </div>
        <div>
          <div className="palette">
            {colors.map((c) => (
              <button
                key={c}
                style={{ background: c }}
                aria-label={'颜色 ' + c}
                aria-pressed={brush === c}
                onClick={() => select(c)}
              />
            ))}
          </div>
          <div className="actions">
            <label className="custom">
              自选颜色
              <input type="color" value={brush || colors[0]} onChange={(e) => select(e.target.value)} />
            </label>
            <button className="button compact" aria-pressed={!brush} onClick={() => select('')}>
              <Eraser />
              橡皮擦
            </button>
          </div>
          <div className="actions">
            <button
              className="button compact"
              disabled={!canUndo}
              onClick={() => {
                data.current = history.current.pop()!
                allow(!!history.current.length)
                draw()
                finish()
              }}
            >
              <Undo2 />
              撤销
            </button>
            <button
              className="button compact"
              onClick={() => {
                snapshot()
                data.current = blank()
                draw()
                finish()
              }}
            >
              <Trash2 />
              清空
            </button>
          </div>
          <button className="button" onClick={download}>
            <Download size={18} />
            导出 PNG
          </button>
        </div>
      </div>
    </section>
  )
}
