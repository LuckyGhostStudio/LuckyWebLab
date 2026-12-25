import { readFile } from 'node:fs/promises'

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8')
const [wind, cap, moon, word, paper] = await Promise.all([
  read('../../../brand/masters/wind.svg'),
  read('cap.svg'),
  read('moon.svg'),
  read('../../../brand/web/LuckyWebLab.svg'),
  readFile(new URL('../../../brand/masters/paper-p6.png', import.meta.url)),
])
const layer = (svg) => svg.slice(svg.indexOf('<g '), svg.lastIndexOf('</svg>'))
const stars = [
  [59, 115, 3],
  [100, 259, 5],
  [91, 32, 2],
  [289, 58, 6],
  [278, 165, 2],
  [128, 271, 2.1],
  [314, 282, 4.1],
  [510, 45, 2.5],
  [599, 56, 5.5],
  [698, 45, 2],
  [834, 101, 4],
  [748, 193, 2],
  [864, 214, 3.9],
  [577, 353, 2.3],
  [241, 390, 2.4],
  [494, 402, 4],
  [50, 295, 2],
  [160, 48, 2],
  [645, 225, 3.5],
  [258, 37, 2],
  [445, 20, 2],
  [858, 46, 2.4],
  [44, 188, 1.7],
  [707, 408, 2.8],
]
export const choices = { A: '原夜景', B: '加月亮', C: '戴睡帽', D: '月亮和睡帽' }
const uri = (svg) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
export const logo = uri(word.replace('#182747', '#fff5dd'))
export function scene(id, phone = false) {
  if (!Object.hasOwn(choices, id)) throw Error('Unknown night scene')
  const hat = id === 'C' || id === 'D'
  const crescent = id === 'B' || id === 'D'
  const lights = stars
    .map(([x, y, s], i) => {
      if (crescent && (x === 834 || x === 748)) return ''
      if (hat && x >= 400 && x < 650 && y <= 60) return ''
      return s < 3.3
        ? `<circle cx="${x}" cy="${y}" r="${s}" fill="#dceaff" opacity=".76"/>`
        : `<path transform="translate(${x} ${y}) scale(${s / 6}) rotate(${i % 2 ? 12 : -10})" fill="#ffdc85" d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z"/>`
    })
    .join('')
  // Keep the original character above the clouds, outside the rough-edge filter.
  return uri(
    wind
      .replace('<svg ', `<svg width="1800" height="920" class="${phone ? 'phone' : 'wide'}" `)
      .replace('href="paper-p6.png"', `href="data:image/png;base64,${paper.toString('base64')}"`)
      .replace(
        '</style>',
        `
      #clouds {stroke:#90add2}
      #clouds path {fill:#6284b5}
      #clouds + g {fill:#496696}
      #clouds ~ .etch {stroke:#a2bbda}
      ${crescent || hat ? '#clouds path:last-child,#clouds + g path:last-child{transform:translate(31px,19px)}' : ''}
      #wake {stroke:#c4dbff}
      #gust {stroke:#a9c9ef}
      g[stroke="#253846"] {stroke:#c8ddf9}
      ${hat ? 'g[stroke="#253846"]{display:none}' : ''}
    </style>`,
      )
      .replace('<g filter="url(#brush)">', lights + '<g filter="url(#brush)">' + (crescent ? layer(moon) : ''))
      .replace('</svg>', (hat ? '<g filter="url(#brush)">' + layer(cap) + '</g>' : '') + '</svg>'),
  )
}
