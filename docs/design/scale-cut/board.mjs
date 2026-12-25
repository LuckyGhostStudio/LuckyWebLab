// Three keyframes from different points in the proposed journey.
import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
try {
  const page = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width: 1276, height: 610 },
    deviceScaleFactor: 1.2,
    offline: true,
  })
  await page.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
*{box-sizing:border-box}body{display:flex;gap:16px;background:#101928;margin:0;padding:16px;font-family:'Noto Sans CJK SC';color:#fff5db}
article{position:relative;width:404px;height:578px;border-radius:20px;overflow:hidden;background:#141f34;border:1px solid #f1feff1a}
header,footer{position:absolute;text-align:center;width:100%}header{top:26px}footer{bottom:30px}h1{font-size:30px;letter-spacing:2px;line-height:1.35;margin:6px 0 9px;color:#fff9ed}
small{display:flex;justify-content:center;align-items:center;gap:9px;font:600 13px/1.4 "Noto Sans CJK SC";letter-spacing:2px;color:var(--warm)}
small:before,small:after{content:"";width:24px;height:1px;background:var(--warm);opacity:.6}
label{font:500 15px 'Noto Sans CJK SC';letter-spacing:2px;opacity:.84}
p{margin:10px auto 0;color:#d5def0;font-size:15px;letter-spacing:1px}
figure{display:flex;align-items:center;justify-content:center;margin:0;gap:18px;font:600 28px/1.2 'Nunito Variable','DejaVu Sans',sans-serif;font-variant-numeric:tabular-nums} i{font:400 24px serif;opacity:.42}b{color:var(--warm);font-weight:600}
nav{display:flex;justify-content:center;gap:16px;margin-top:11px}
span{font-size:15px;line-height:36px;padding:0 22px;border:1px solid #dbf2ff70;border-radius:20px}
span+span{color:#392a1e;background:#ffdf9c;font-weight:bold}
canvas{width:402px;height:576px;display:block}
</style><body></body></html>`)
  const results = await page.evaluate(() => {
    let seed = 30612
    const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const tau = Math.PI * 2,
      cos = Math.cos,
      sin = Math.sin
    const card = (type, title, k, size, warm, low) => {
      const a = document.createElement('article')
      document.body.appendChild(a)
      a.style.setProperty('--warm', warm)
      a.innerHTML =
        '<canvas width="804" height="1152"></canvas><header><small>' +
        type +
        '</small><h1>' +
        title +
        '</h1><label>' +
        size +
        '</label></header><footer></footer>'
      const c = a.firstElementChild.getContext('2d')
      c.scale(2, 2)
      c.translate(201, 292)
      const C = (x, y, R, color) => {
        c.fillStyle = color
        c.beginPath()
        c.arc(x, y, R, 0, tau)
        c.fill()
      }
      function path(pts, fill, stroke, w = 1, close = true) {
        c.beginPath()
        pts.forEach(([x, y]) => c.lineTo(x, y))
        if (close) c.closePath()
        if (fill) {
          c.fillStyle = fill
          c.fill()
        }
        if (stroke) {
          c.strokeStyle = stroke
          c.lineWidth = w
          c.stroke()
        }
      }
      function grad(x, y, R, a, b) {
        const g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, a)
        g.addColorStop(1, b)
        return g
      }
      function grain(n, R, op) {
        for (let i = 0; i < n; i++)
          C(
            (r() * 2 - 1) * R,
            (r() * 2 - 1) * R,
            r() * 0.8,
            r() < 0.55 ? 'rgba(255,250,235,' + op + ')' : 'rgba(3,14,29,' + op + ')',
          )
      }
      c.fillStyle = grad(5, 0, 325, low, ['#211e29', '#0d263a', '#0a1025'][k])
      c.fillRect(-202, -294, 405, 579)
      grain(43000, 314, 0.06)
      for (let i = 0; i < (k === 2 ? 410 : 100); i++)
        C(
          402 * r() - 201,
          576 * r() - 292,
          r() ** 3 * 1.15 + 0.16,
          k === 0 ? '#ffc36d70' : k === 1 ? '#a6ffe955' : '#c6deff99',
        )
      for (let i = 0; i < 120; i++) {
        const t = (i / 120) * tau,
          rr = i % 10 === 0 ? 162 : 167
        path(
          [
            [cos(t) * rr, sin(t) * rr],
            [cos(t) * 171, sin(t) * 171],
          ],
          null,
          i % 10 === 0 ? warm + 'ac' : '#faf8ed55',
          1,
          false,
        )
      }
      let pts
      if (k === 0)
        pts = [
          [-126, -24],
          [-71, -110],
          [-14, -130],
          [54, -108],
          [110, -59],
          [121, 3],
          [82, 82],
          [4, 122],
          [-52, 95],
          [-133, 46],
        ]
      else
        pts = Array.from({ length: 360 }, (_, i) => {
          const t = (i * tau) / 360
          const R =
            k === 2
              ? 135
              : 110 +
                15 * sin(2 * t + 0.3) +
                18 * cos(3 * t - 0.9) +
                13 * sin(5 * t - 0.7) +
                5 * cos(11 * t) +
                4 * sin(17 * t) +
                r() * 6
          return [R * cos(t), R * sin(t)]
        })
      const area = (p) =>
        Math.abs(
          p.reduce((v, [x, y], i) => v + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0),
        ) * 0.5
      const u = [0.5, 0.79, 0.57][k],
        nx = cos(u),
        ny = sin(u),
        offset = [10, -7, -16][k],
        d = ([x, y]) => x * nx + y * ny - offset
      const cross = (a, b) => a.map((x, j) => x + ((b[j] - x) * d(a)) / (d(a) - d(b)))
      function clip(p, h) {
        return p.flatMap((a, i) => {
          const b = p[(i + 1) % p.length]
          const z = d(a) * h <= 0 ? [a] : []
          if (d(a) * d(b) < 0) z.push(cross(a, b))
          return z
        })
      }
      const ratio = (100 * area(clip(pts, 1))) / area(pts)
      function shape() {
        if (k === 0) {
          const center = [-18, 13]
          const gold = [
            '#d26f28',
            '#faaf45',
            '#ffd989',
            '#f58931',
            '#c3642d',
            '#fbb749',
            '#dc7c30',
            '#ffcf6f',
            '#b05828',
            '#ec8c35',
          ]
          for (let j = 0; j < 10; j++) {
            const A = pts[j],
              B = pts[(j + 1) % 10]
            const mid = [(A[0] + B[0]) * 0.3, (A[1] + B[1]) * 0.3]
            path([center, A, B], gold[j], '#ffeac173', 1.5)
            path([mid, A, B], j % 2 ? '#6922163d' : '#fff6c160', '#ffedb18c', 1)
            path([center, mid, A], '#fff0b532', '#ffe7a270', 1)
          }
          c.save()
          path(pts)
          c.clip()
          grain(10000, 143, 0.22)
          for (let i = 0; i < 52; i++) {
            const x = r() * 260 - 130,
              y = r() * 260 - 130
            C(x, y, r() * 2 + 0.3, '#fff8d799')
          }
          c.restore()
          path(pts, null, '#ffdc8a', 2)
        } else if (k === 1) {
          function ring(s, fill, stroke, w) {
            path(
              pts.map(([x, y]) => [x * s, y * s]),
              fill,
              stroke,
              w,
            )
          }
          ring(1.12, '#28ccd333', '#91f2ee77', 1)
          ring(1.065, '#65dfd277', '#bffff4bb', 1.8)
          ring(1, '#ffdf9c', '#fff0bf', 2)
          ring(0.9, '#6fbb74', '#9ad385', 3)
          ring(0.76, '#3d9270')
          ring(0.58, '#236865')
          c.save()
          path(pts.map(([x, y]) => [x * 0.86, y * 0.86]))
          c.clip()
          for (let j = 0; j < 145; j++) {
            let x = r() * 220 - 110,
              y = r() * 208 - 104
            C(x, y, r() * 6 + 1, '#094e4940')
            C(x - 1, y - 1, r() * 5 + 0.5, '#d2e56f62')
          }
          path(
            [
              [-91, 19],
              [-60, -16],
              [-44, -10],
              [-17, -58],
              [5, -27],
              [35, -55],
              [66, -2],
              [80, 22],
              [41, 50],
              [4, 45],
              [-32, 54],
            ],
            '#23585a',
          )
          for (let [x, y, z] of [
            [-58, -25, 28],
            [-12, -72, 68],
            [29, -47, 52],
            [6, -15, 60],
          ]) {
            path(
              [
                [x - z * 0.68, y + z],
                [x, y],
                [x + z * 0.61, y + z],
              ],
              '#255362',
            )
            path(
              [
                [x - z * 0.68, y + z],
                [x, y],
                [x - z * 0.07, y + z * 0.49],
                [x + z * 0.12, y + z * 0.55],
                [x - z * 0.2, y + z * 0.9],
              ],
              '#7dab78',
            )
            path(
              [
                [x - z * 0.28, y + z * 0.41],
                [x, y],
                [x + z * 0.23, y + z * 0.39],
                [x, y + z * 0.26],
                [x - z * 0.03, y + z * 0.36],
              ],
              '#faf2d6',
            )
          }
          grain(8200, 140, 0.19)
          c.restore()
          for (let [x, y] of [
            [-111, 103],
            [-124, 90],
            [95, 88],
            [104, -117],
            [-92, -97],
          ]) {
            path(
              [
                [x - 6, y],
                [x - 2, y + 2],
                [x + 6, y - 1],
              ],
              null,
              '#a5e9e9',
              1.6,
              false,
            )
          }
        } else {
          C(0, 0, 135, grad(-34, -40, 195, '#263359', '#101934'))
          c.save()
          path(pts)
          c.clip()
          let nodes = Array.from({ length: 88 }, () => [r() * 280 - 140, r() * 280 - 140])
          for (const [i, [x, y]] of nodes.entries()) {
            const color = i % 4 ? '#99caff' : '#ffaf85'
            C(x, y, 25, grad(x, y, 25, color + '40', color + '00'))
            const near = nodes.filter(([x2, y2]) => Math.hypot(x2 - x, y2 - y) < 49)
            for (const [x2, y2] of near) {
              let strength = r() * 3
              for (let j = 0; j < 88; j++) {
                const t = r(),
                  sx = x + (x2 - x) * t + (r() + r() - 1) * strength * 2.6,
                  sy = y + (y2 - y) * t + (r() + r() - 1) * strength * 2.6
                C(sx, sy, r() ** 3 * 1.1 + 0.13, color + (r() < 0.72 ? '6a' : 'ba'))
              }
            }
            C(x, y, 2.1, '#fff7de')
            C(x, y, 7, grad(x, y, 7, '#fff6ca90', '#ffffff00'))
          }
          for (let i = 0; i < 3300; i++) {
            const x = r() * 270 - 135,
              y = r() * 270 - 135
            C(x, y, r() ** 3 * 0.81 + 0.1, '#fffbebac')
          }
          c.restore()
          path(pts, null, '#8cb5ec', 1.7)
        }
      }
      for (let s of [-1, 1]) {
        seed = 1755 + k
        c.save()
        const gap = k === 1 ? 10 : 0
        c.translate(-s * nx * gap, -s * ny * gap)
        const half = clip(
          [
            [-190, -190],
            [190, -190],
            [190, 190],
            [-190, 190],
          ],
          s,
        )
        path(half)
        c.clip()
        shape()
        c.restore()
      }
      if (k === 1) {
        // A glint between the banks where the cut crosses the beach.
        const [x, y] = clip(pts, 1)
          .filter((p) => Math.abs(d(p)) < 1e-6)
          .sort((a, b) => b[1] - a[1])[0]
        C(x, y, 34, grad(x, y, 34, '#ffb532cc', '#ffbd5500'))
        C(x, y, 13, '#ffd98755')
        path(
          [
            [x - 16, y],
            [x - 3, y - 3],
            [x, y - 18],
            [x + 3, y - 3],
            [x + 16, y],
            [x + 3, y + 3],
            [x, y + 18],
            [x - 3, y + 3],
          ],
          '#fff4b4',
        )
        C(x, y, 4.8, '#fff')
      } else if (k === 2) {
        c.save()
        c.rotate(u)
        c.translate(offset, 0)
        c.shadowBlur = 10
        c.shadowColor = '#fff5bc'
        path(
          [
            [0, -167],
            [0, 167],
          ],
          null,
          '#fffcde',
          2,
          false,
        )
        for (const y of [-167, 167]) {
          C(0, y, 6, '#fff7e0')
          C(0, y, 3, '#363347')
        }
        c.restore()
      }
      const footer = a.querySelector('footer')
      footer.innerHTML =
        k === 1
          ? '<figure><b>' +
            ratio.toFixed(1) +
            '%</b><i>/</i>' +
            (100 - ratio).toFixed(1) +
            '%</figure><nav><span>再切一次</span><span>继续　→</span></nav>'
          : k === 0
            ? '<figure style="font-size:21px;color:#ffdc92">刚才海滩上的那一点光</figure><p>这一刀，你能切得更准吗？</p>'
            : '<figure style="font-size:21px;color:#fadc9a">一刀两半</figure><p>划过星空，试着平分这片宇宙</p>'
      return ratio
    }
    return [
      card('第一刀　·　落刀', '可观测宇宙', 2, '直径约 930 亿光年', '#bad3ff', '#233965'),
      card('几刀之后　·　揭晓', '一座小岛', 1, '1.2 千米', '#95f2dc', '#126773'),
      card('沿切缝深入　·　下一刀', '一粒沙', 0, '0.4 毫米', '#ffd27f', '#66412d'),
    ]
  })
  console.log(results)
  await page.screenshot({ path: fileURLToPath(new URL('journey.jpg', import.meta.url)), quality: 95 })
} finally {
  await browser.close()
}
