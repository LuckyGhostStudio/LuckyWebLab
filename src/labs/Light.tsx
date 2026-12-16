import { useState } from 'react'

const spectrum = ['#ff4758', '#ff962d', '#ffec43', '#57ff85', '#22ccff', '#635cff', '#c06cff']
const rad = Math.PI / 180
const apex = { x: 260, y: 24 }
const entry = { x: apex.x - 96 / Math.sqrt(3), y: 120 }
const width = 690

// Equilateral prism in air. Angles are in degrees, positive clockwise in SVG.
function trace(incidence: number, n: number) {
  const refracted = Math.asin(Math.sin(incidence * rad) / n) / rad
  const slope = Math.tan((30 - refracted) * rad)
  const dx = (2 * (apex.x - entry.x)) / (1 - slope / Math.sqrt(3))
  const x = entry.x + dx
  const y = entry.y + dx * slope
  const exit = Math.asin(n * Math.sin((60 - refracted) * rad)) / rad
  const deviation = incidence + exit - 60
  const endY = y + (width - x) * Math.tan((exit - 30) * rad)
  return { x, y, endY, deviation }
}

export default function Light() {
  const [angle, change] = useState(55)
  const [flint, select] = useState(true)
  const [quiz, answer] = useState('')
  const rays = spectrum.map((color, i) => {
    const n = flint ? 1.615 + (0.035 * i) / 6 : 1.514 + (0.012 * i) / 6
    return { color, ...trace(angle, n) }
  })
  const start = entry.y + entry.x * Math.tan((angle - 30) * rad)
  return (
    <section className="panel">
      <p>白光穿过三棱镜，红光和紫光会分开多远？</p>
      <svg
        className="prism"
        viewBox="0 0 690 360"
        role="img"
        aria-label="不同颜色的光线在玻璃棱镜中折射"
      >
        <defs>
          <linearGradient id="glass" x2="1" y2="1">
            <stop stopColor="#7ffaff" stopOpacity=".8" />
            <stop offset="1" stopColor="#6465f8" stopOpacity=".3" />
          </linearGradient>
          <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle r="1.5" cx="14" cy="14" fill="#7077af" />
          </pattern>
        </defs>
        <rect width="690" height="360" fill="url(#grid)" />
        <path d="M260 24 L110 283.81 H410 Z" stroke="#b4f6ff" fill="url(#glass)" strokeWidth="3" />
        <path d={`M0 ${start} L${entry.x} ${entry.y}`} stroke="white" strokeWidth="6" />
        {rays.map((r) => (
          <path
            key={r.color}
            d={`M${entry.x} ${entry.y} L${r.x} ${r.y} L690 ${r.endY}`}
            stroke={r.color}
            fill="none"
            strokeWidth="4"
            style={{ mixBlendMode: 'screen' }}
          />
        ))}
        <path d={`M ${entry.x - 70} 79.59 l 140 80.82`} stroke="#fff" strokeDasharray="6 6" />
        <text x="260" y="254" fill="#fff" textAnchor="middle" fontSize="20">
          {flint ? '火石' : '冕牌'}玻璃
        </text>
      </svg>
      <div className="actions">
        <label className="tempo">
          入射角 {angle}°
          <input
            aria-label="入射角"
            type="range"
            min="50"
            max="68"
            value={angle}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
        {['火石玻璃', '冕牌玻璃'].map((name, i) => (
          <button
            key={name}
            className="button compact"
            aria-pressed={flint === (i === 0)}
            onClick={() => select(i === 0)}
          >
            {name}
          </button>
        ))}
      </div>
      <p>
        红光偏向 {rays[0].deviation.toFixed(1)}°　紫光偏向 {rays[6].deviation.toFixed(1)}°
      </p>
      <div className="lesson">
        <b>同一束白光里，哪种颜色偏折得更多？</b>
        <div className="actions">
          {['红光', '紫光'].map((color) => (
            <button
              className="button compact"
              key={color}
              aria-pressed={quiz === color}
              onClick={() => answer(color)}
            >
              {color}
            </button>
          ))}
        </div>
        {quiz && (
          <p role="status">
            {quiz === '紫光' ? '答对了！' : '再看看紫光的偏向角。'}
            在这两种玻璃中，紫光的折射率比红光大，所以偏折得更多。把白光按颜色分开的现象叫作色散。
          </p>
        )}
        <p>虚线是入射面的法线。模型使用斯涅尔定律和近似折射率，用七条光线代表连续的可见光谱。</p>
      </div>
    </section>
  )
}
