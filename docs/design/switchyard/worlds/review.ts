import './style.css'
import { Run, hz } from '../../../../src/arcade/switchyard/world.ts'
import { draw, type Frame } from './render.ts'
import port from './art/A.png'
import sky from './art/B.png'
import night from './art/C.png'
import diver from './art/A-hero.png'
import post from './art/B-hero.png'
import lion from './art/C-hero.png'

const worlds = [
  {
    key: 'A',
    name: '锈海快线',
    style: '复古像素',
    cast: '抢修员 · 小铆',
    bg: port,
    hero: diver,
    wash: '#f8e6cb',
    fine: '#9f4c25',
    pitch:
      '每逢大潮，整座港口就会抬脚搬家。今晚，领航船坞却朝着居民区走去。小铆提起铆钉枪，沿最后一条运料线追上了它。',
    stops: '拆船滩 盐雾车站 悬轨桥 沉箱街 排水井 锅炉腹地 走锚甲板 领航室',
  },
  {
    key: 'B',
    name: '逆风邮差',
    style: '手绘动画',
    cast: '飞行邮差 · 阿翎',
    bg: sky,
    hero: post,
    wash: '#d6edf1',
    fine: '#146984',
    pitch:
      '风向一夜倒转，浮岛之间的航线全断了。阿翎的邮包里还有一封信，收件人是失踪多年的鲸船船长。她拧紧风炮，追着云里的汽笛声出发。',
    stops: '风车邮局 飞瀑梯田 云帆集市 雨幕隧道 倒悬果园 风眼钟楼 鲸背船坞 领风舱',
  },
  {
    key: 'C',
    name: '长街照夜',
    style: '剪纸灯彩',
    cast: '舞狮学徒 · 阿响',
    bg: night,
    hero: lion,
    wash: '#f3d9d0',
    fine: '#a1382c',
    pitch:
      '上元夜，领游的鱼灯忽然挣断了线。它游过一条街，整条街的灯就熄灭了。阿响披上狮头，端起花火筒，踏着屋脊追进夜色。',
    stops: '扎彩铺 瓦脊长街 花船埠 皮影戏楼 走马灯阵 倒影河 登月塔 鱼灯腹中',
  },
]
const one = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const all = <T extends HTMLElement = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)]
const views = all<HTMLCanvasElement>('canvas')
const frames: Frame[] = []
const seek = one<HTMLInputElement>('#seek')
const player = one('.player')
const stage = new Run()
const actions = all<HTMLButtonElement>('[data-frame]')
let selected = 0,
  frame = 113,
  playing = false,
  speed = 0.5,
  compare = false,
  zoom = false,
  prev = 0,
  partial = 0
// Preserve the exact V1 actor positions. Snapshots include only data used by the renderer.
for (let t = 0; t <= Number(seek.max); t++) {
  const duck = t >= 423 && t < 503
  stage.step({ x: duck ? 0 : 1, y: duck ? 1 : 0, jump: [34, 82, 130].includes(t), fire: t > 50 })
  const data = {
    player: stage.player,
    camera: stage.camera,
    bullets: stage.bullets,
    items: stage.items,
    bots: stage.bots,
    decks: stage.decks,
    scanners: stage.scanners,
    sparks: stage.sparks,
    tick: stage.tick,
  }
  frames.push(structuredClone(data))
}
const backgrounds = worlds.map((w, i) => {
  const button = document.createElement('button')
  button.style.setProperty('--fine', w.fine)
  button.innerHTML =
    '<span class="thumb"></span><span><b><em>' +
    w.key +
    '</em>' +
    w.name +
    '</b><small>' +
    w.style +
    '</small></span>'
  button.addEventListener('click', () => select(i))
  one('.switcher').append(button)
  const profile = document.createElement('button')
  profile.style.setProperty('--wash', w.wash)
  profile.style.setProperty('--fine', w.fine)
  profile.innerHTML =
    '<img loading="lazy" alt=""><span><strong>' +
    w.key +
    '　' +
    w.name +
    '</strong><b>' +
    w.cast +
    '　/　' +
    w.style +
    '</b>' +
    w.pitch +
    '</span>'
  profile.querySelector('img')!.src = w.hero
  profile.onclick = () => {
    toggleCompare()
    select(i)
  }
  one('.profiles').append(profile)
  const img = new Image()
  img.alt = ''
  img.onload = () => render()
  img.onerror = () => {
    button.dataset.missing = 'true'
    render()
  }
  img.src = w.bg
  button.firstElementChild!.append(img)
  return img
})
const tabs = all('.switcher button')
for (const [i, view] of views.entries()) {
  view.width = 1440
  view.height = 810
  view.addEventListener('click', () => {
    if (compare) {
      toggleCompare()
      select(i)
    } else togglePlay()
  })
}

function select(index: number) {
  const w = worlds[index]
  selected = index
  tabs.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)))
  all('figure').forEach((f, i) => f.classList.toggle('active', index === i))
  const pic = one<HTMLImageElement>('#portrait')
  pic.alt = w.cast
  pic.src = w.hero
  one('article').style.setProperty('--wash', w.wash)
  one('article').style.setProperty('--fine', w.fine)
  one('#mark').textContent = w.key
  one('h1').textContent = w.name
  one('.type').textContent = w.cast
  one('p').textContent = w.pitch
  one('ol').replaceChildren(
    ...w.stops.split(' ').map((place) => {
      const li = document.createElement('li')
      li.textContent = place
      return li
    }),
  )
  history.replaceState(null, '', '#' + w.key)
  render()
}
function render() {
  let ready = true,
    failed = false
  for (let i = 0; i < views.length; i++) {
    if (!compare && selected !== i) continue
    const img = backgrounds[i]
    if (!img.complete || !img.naturalWidth) {
      ready = false
      failed ||= !!tabs[i].dataset.missing
      continue
    }
    draw(views[i], i, img, frames[frame])
  }
  const status = one('#load')
  status.hidden = ready
  if (!ready) status.textContent = failed ? '远景加载失败，请刷新后重试' : '正在布景…'
  seek.value = String(frame)
  const sec = (frame / hz).toFixed(1) + 's'
  one('output').textContent = sec
  seek.setAttribute('aria-valuetext', sec)
  for (const button of actions)
    button.classList.toggle('on', !playing && frame === Number(button.dataset.frame))
}
let request = 0
function loop(now: number) {
  if (!playing) return
  partial += (Math.min(100, now - prev) * hz * speed) / 1000
  prev = now
  if (partial >= 1) {
    frame = (frame + Math.floor(partial)) % frames.length
    partial %= 1
    render()
  }
  request = requestAnimationFrame(loop)
}
function togglePlay(value = !playing) {
  playing = value
  player.classList.toggle('playing', playing)
  const button = one('#play')
  button.title = playing ? '暂停' : '播放'
  button.setAttribute('aria-label', button.title)
  cancelAnimationFrame(request)
  prev = performance.now()
  partial = 0
  if (playing) request = requestAnimationFrame(loop)
  render()
}
function toggleCompare() {
  compare = !compare
  document.body.classList.toggle('multi', compare)
  one('#multi').setAttribute('aria-pressed', String(compare))
  one('#multi span').textContent = compare ? '单看' : '同看'
  if (!zoom) window.scrollTo(0, 0)
  render()
}
function toggleZoom() {
  zoom = !zoom
  document.body.classList.toggle('zoom', zoom)
  const b = one('#zoom')
  b.title = zoom ? '退出放大' : '放大画面'
  b.setAttribute('aria-label', b.title)
  for (const section of all('header, footer, article, .switcher, .shots, .profiles')) section.inert = zoom
  if (zoom) b.focus()
}
function freeze(n: number) {
  frame = Math.max(0, Math.min(frames.length - 1, n))
  togglePlay(false)
}
one('#play').onclick = () => togglePlay()
one('#multi').onclick = toggleCompare
one('#zoom').onclick = toggleZoom
one('#restart').onclick = () => {
  frame = 0
  togglePlay(true)
}
one('#speed').onclick = () => {
  speed = speed === 1 ? 0.25 : speed * 2
  one('#speed').textContent = speed + '×'
}
for (const button of actions) button.onclick = () => freeze(Number(button.dataset.frame))
seek.oninput = () => freeze(seek.valueAsNumber)
function fromHash() {
  const index = worlds.findIndex((w) => w.key === location.hash.slice(1).toUpperCase())
  select(Math.max(0, index))
}
window.addEventListener('hashchange', fromHash)
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.key === 'Escape' && zoom) toggleZoom()
  if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    togglePlay()
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    freeze(frame + (e.key === 'ArrowRight' ? 1 : -1))
  }
  if (['KeyA', 'KeyB', 'KeyC'].includes(e.code)) {
    if (compare) toggleCompare()
    select(e.code.charCodeAt(3) - 65)
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) togglePlay(false)
})
fromHash()
