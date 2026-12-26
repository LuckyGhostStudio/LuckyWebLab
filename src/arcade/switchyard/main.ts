import './style.css'
import { clamp, hz, type Cue } from './world.ts'
import type { Mode } from './effects.ts'
import { Mixer, Run, makePainter, lockX, message, complete, objective, quickRetry } from './scene.ts'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const cabinet = el('cabinet'),
  menu = el('menu'),
  primary = el('primary'),
  notice = el('notice')
const paint = makePainter(document.querySelector('canvas')!)
const hearts = document.querySelectorAll('#lives use')
const pad = el('pad'),
  stick = el('stick')
const audioButton = el('audio'),
  screenButton = el('screen')
const audioLabel = audioButton.title === '关闭声音' ? '声音' : '音效'
let sound = true
let mixer: Mixer | undefined
function unlockSound() {
  if (!sound || !window.AudioContext) return
  try {
    mixer ??= new Mixer(new AudioContext())
    if (mode !== 'paused') void mixer.audio.resume().catch(() => {})
  } catch {
    // Audio may be disabled by the host. Input and rendering remain available.
    return
  }
}
function cue(id: Cue) {
  if (sound) mixer?.cue(id)
}
let mode: Mode = 'start'
let run = new Run(cue)
let jump = false,
  padId = -1,
  stickX = 0,
  stickY = 0,
  frame = 0
const pressed = new Set<string>(),
  fingers = new Map<number, string>()
function resetPad() {
  stickX = stickY = 0
  padId = -1
  stick.style.transform = ''
}
function release() {
  pressed.clear()
  fingers.clear()
  jump = false
  resetPad()
  el('jump').classList.remove('held')
  el('fire').classList.remove('held')
}
function setMode(next: Mode) {
  mode = next
  if (mixer) {
    if (mode === 'paused') void mixer.audio.suspend().catch(() => {})
    else mixer.update(run, mode)
  }
  release()
  cabinet.dataset.mode = mode
  menu.hidden = mode === 'playing'
  el('hud').hidden = mode === 'start'
  notice.textContent = ''
  el('pause').hidden = mode !== 'playing'
  el('retry').hidden = mode !== 'paused'
  if (mode === 'paused' || mode === 'won' || mode === 'lost') {
    const paused = mode === 'paused'
    el('english').textContent = paused ? 'PAUSE' : mode === 'won' ? 'CLEAR' : 'RETRY'
    el('title').textContent = paused ? '已暂停' : mode === 'won' ? complete : '行动中断'
    el('summary').hidden = false
    el('summary').textContent = paused
      ? objective
      : '击破 ' + run.kills + ' 台　·　用时 ' + (run.tick / hz).toFixed(1) + ' 秒'
    primary.querySelector('span')!.textContent = paused ? '继续游戏' : '再试一次'
  }
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
}
function start(fresh = false) {
  if (mode === 'paused' && mixer) void mixer.audio.resume().catch(() => {})
  else unlockSound()
  if (fresh || mode !== 'paused') run = new Run(cue)
  setMode('playing')
}
function togglePause() {
  if (mode === 'playing') setMode('paused')
  else if (mode === 'paused') start()
}
primary.onclick = () => start()
el('retry').onclick = () => start(true)
el('pause').onclick = togglePause
audioButton.onclick = () => {
  sound = !sound
  audioButton.classList.toggle('silent', !sound)
  audioButton.title = (sound ? '关闭' : '开启') + audioLabel
  audioButton.setAttribute('aria-label', audioButton.title)
  unlockSound()
  mixer?.mute(!sound)
  if (sound && mode !== 'paused') {
    mixer?.update(run, mode)
    if (mode === 'start') cue('jump')
  }
  audioButton.blur()
}
screenButton.hidden = !document.fullscreenEnabled
screenButton.onclick = async () => {
  screenButton.blur()
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await cabinet.requestFullscreen()
  } catch {
    screenButton.hidden = true
  }
}
document.addEventListener('fullscreenchange', () => {
  screenButton.title = document.fullscreenElement ? '退出全屏' : '全屏'
  screenButton.setAttribute('aria-label', screenButton.title)
})

const controls = [
  'KeyW',
  'ArrowUp',
  'KeyS',
  'ArrowDown',
  'KeyA',
  'ArrowLeft',
  'KeyD',
  'ArrowRight',
  'KeyJ',
  'KeyK',
  'KeyX',
  'KeyZ',
  'Space',
]
const jumpKeys = ['KeyK', 'KeyX', 'Space']
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (quickRetry && e.code === 'KeyR' && !e.repeat) {
    start(true)
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!e.repeat) togglePause()
    return
  }
  if (e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(e.code)) return
  if (e.code === 'Enter' && mode !== 'playing' && !e.repeat) {
    e.preventDefault()
    start()
    return
  }
  if (!controls.includes(e.code)) return
  e.preventDefault()
  if (e.repeat) return
  if (mode === 'start') start()
  if (mode !== 'playing') return
  if (jumpKeys.includes(e.code)) jump = true
  pressed.add(e.code)
})
window.addEventListener('keyup', (e) => pressed.delete(e.code))
const held = (...codes: string[]) => codes.some((code) => pressed.has(code))

function aim(e: PointerEvent) {
  const r = pad.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5,
    y = (e.clientY - r.top) / r.height - 0.5
  const length = Math.hypot(x, y)
  const scale = 100 * Math.min(0.27 / length, 1)
  stick.style.transform = 'translate(' + (x * scale) / 0.38 + '%,' + (y * scale) / 0.38 + '%)'
  const angle = (Math.round((Math.atan2(y, x) * 4) / Math.PI) * Math.PI) / 4
  stickX = length < 0.095 ? 0 : Math.round(Math.cos(angle))
  stickY = length < 0.095 ? 0 : Math.round(Math.sin(angle))
}
for (const name of ['pad', 'jump', 'fire']) {
  const control = el(name)
  control.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    if (mode === 'start') start()
    if (mode !== 'playing' || (name === 'pad' && padId !== -1)) return
    control.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, name)
    if (name === 'pad') {
      padId = e.pointerId
      aim(e)
    }
    if (name === 'jump') jump = true
    control.classList.add('held')
  })
  control.addEventListener('pointermove', (e) => {
    if (padId === e.pointerId) aim(e)
  })
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    if (![...fingers.values()].includes(name)) control.classList.remove('held')
    if (e.pointerId === padId) resetPad()
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    control.addEventListener(event, lift)
}
cabinet.addEventListener('contextmenu', (e) => e.preventDefault())
function background() {
  if (mode === 'playing') setMode('paused')
  release()
}
window.addEventListener('blur', background)
window.addEventListener('pagehide', background)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) background()
})

function step() {
  if (mode === 'start') {
    frame++
    return
  }
  if (mode !== 'playing') return
  frame++
  const x = stickX || Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'))
  const y = stickY || Number(held('KeyS', 'ArrowDown')) - Number(held('KeyW', 'ArrowUp'))
  run.step({ x, y, jump, fire: held('KeyJ', 'KeyZ') || [...fingers.values()].includes('fire') })
  jump = false
  if (!run.result) mixer?.update(run, mode)
  if (run.result) {
    setMode(run.result)
    render()
  }
}
const route = el('progress'),
  weapon = el('weapon')
function render() {
  paint(run, frame)
  const p = run.player
  hearts.forEach((heart, i) => heart.classList.toggle('empty', p.lives <= i))
  const name = run.weaponName
  if (weapon.dataset.gun !== p.weapon) weapon.dataset.gun = p.weapon
  if (weapon.hasAttribute('data-rapid') !== p.rapid) weapon.toggleAttribute('data-rapid', p.rapid)
  if (weapon.textContent !== name) {
    weapon.textContent = name
    weapon.classList.toggle('fan', p.spread)
  }
  route.style.width = clamp(((p.x - 68) / (lockX - 100)) * 100, 0, 100) + '%'
  if (mode === 'playing') {
    const msg = message(run)
    if (notice.textContent !== msg) notice.textContent = msg
  }
}
let prev = performance.now(),
  lag = 0
function loop(now: number) {
  lag += Math.min(((now - prev) * hz) / 1000, 5)
  prev = now
  if (lag >= 1) {
    while (lag >= 1) {
      step()
      lag--
    }
    if (mode === 'playing' || mode === 'start') render()
  }
  requestAnimationFrame(loop)
}
render()
requestAnimationFrame(loop)
