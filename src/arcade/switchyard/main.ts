import './style.css'
import { clamp, hz, type Cue } from './world.ts'
import { Run, makePainter, lockX, message, complete, objective, quickRetry } from './scene.ts'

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
let sound = true,
  audio: AudioContext | undefined
function unlockSound() {
  if (!sound || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
// Short, unpitched impacts and arcade sweeps. No audio files or background track.
const fx: Record<Cue, [number, number, number, number, OscillatorType]> = {
  shoot: [725, 140, 0.065, 0.045, 'square'],
  machine: [520, 92, 0.043, 0.037, 'square'],
  laser: [1720, 185, 0.155, 0.058, 'triangle'],
  fireball: [285, 52, 0.15, 0.063, 'sawtooth'],
  fan: [460, 75, 0.105, 0.07, 'sawtooth'],
  jump: [270, 730, 0.13, 0.04, 'triangle'],
  hit: [155, 65, 0.05, 0.04, 'sawtooth'],
  break: [180, 20, 0.23, 0.095, 'sawtooth'],
  pickup: [400, 1700, 0.22, 0.06, 'sine'],
  rapid: [280, 2450, 0.19, 0.052, 'triangle'],
  ricochet: [1610, 490, 0.075, 0.027, 'triangle'],
  hurt: [290, 28, 0.38, 0.1, 'square'],
  clear: [90, 1120, 0.55, 0.08, 'triangle'],
  bolt: [550, 225, 0.14, 0.04, 'triangle'],
  snap: [126, 24, 0.45, 0.14, 'sawtooth'],
  splash: [235, 86, 0.24, 0.05, 'sine'],
  dive: [365, 66, 0.19, 0.07, 'sine'],
  rise: [110, 368, 0.16, 0.06, 'sine'],
}
function cue(id: Cue) {
  if (!sound || !audio || audio.state !== 'running') return
  const [start, stop, duration, volume, wave] = fx[id]
  const osc = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  if (id === 'snap' || id === 'splash') {
    const buf = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = audio.createBufferSource(),
      filter = audio.createBiquadFilter()
    filter.frequency.setValueAtTime(id === 'snap' ? 5400 : 2400, t)
    filter.frequency.exponentialRampToValueAtTime(250, t + duration)
    noise.buffer = buf
    noise.connect(filter).connect(g)
    noise.start(t)
  }
  osc.type = wave
  osc.frequency.setValueAtTime(start, t)
  osc.frequency.exponentialRampToValueAtTime(stop, t + duration)
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  osc.connect(g).connect(audio.destination)
  osc.start(t)
  osc.stop(t + duration)
}

type Mode = 'start' | 'playing' | 'paused' | 'won' | 'lost'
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
  unlockSound()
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
  audioButton.title = sound ? '关闭音效' : '开启音效'
  audioButton.setAttribute('aria-label', audioButton.title)
  unlockSound()
  if (sound) cue('jump')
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
