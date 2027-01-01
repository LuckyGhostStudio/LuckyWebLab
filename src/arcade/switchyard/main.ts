import './style.css'
import { soundMenu } from './bridge/sound-menu.ts'
import { classic, relaxed } from './difficulty.ts'
import { padOffset, padReach, stickAxes } from './controls.ts'
import { clamp, hz, type Cue } from './world.ts'
import type { Mode } from './effects.ts'
import { Mixer, Run, makePainter, lockX, message, quickRetry, showMenu, animateMenu } from './scene.ts'

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const cabinet = el('cabinet'),
  menu = el('menu'),
  primary = el('primary'),
  notice = el('notice')
const retry = document.getElementById('retry')
const leaveGame = document.querySelector<HTMLDialogElement>('#leaveGame')
const paint = makePainter(document.querySelector('canvas')!)
const lives = document.querySelector<SVGSVGElement>('#lives')!
const hearts = lives.getElementsByTagName('use')
lives.setAttribute('role', 'img')
let displayedLives = -1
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
    if (!mixer) {
      mixer = new Mixer(new AudioContext())
      panel?.apply(mixer, true)
      if (panel) mixer.audio.addEventListener('statechange', playTitle)
    }
    if (mode !== 'paused' && mixer.audio.state !== 'running' && !document.hidden)
      void mixer.audio.resume().catch(() => {})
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
const touchArea = el('touch')
const slideJump = touchArea.hasAttribute('data-slide-jump')
const touchScreen = matchMedia('(pointer: coarse), (hover: none)')
const hasAssist = !!document.getElementById('autoFire')
let keyboard = false
cabinet.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') keyboard = false
}, true)
const sliding = new Set<number>()
const approaching = new Set<number>()
const jumpButton = el('jump')
function showJump() {
  jumpButton.classList.toggle('held', sliding.size > 0 || [...fingers.values()].includes('jump'))
}
function overButton(e: PointerEvent, button: HTMLElement) {
  const r = button.getBoundingClientRect()
  return Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= r.width / 2
}
function resetPad() {
  stickX = stickY = 0
  padId = -1
  pad.classList.remove('held')
  pad.style.transform = ''
  delete pad.dataset.direction
  stick.style.transform = ''
}
function release() {
  pressed.clear()
  fingers.clear()
  sliding.clear()
  approaching.clear()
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
  if (retry) retry.hidden = mode !== 'paused'
  if (mode !== 'playing') showMenu(mode, run)
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
}
function start(fresh = false) {
  if (mode === 'paused' && mixer) void mixer.audio.resume().catch(() => {})
  else unlockSound()
  if (fresh || mode !== 'paused') run = new Run(cue)
  if (!cabinet.hasAttribute('data-campaign'))
    run.rules = el('easy')?.getAttribute('aria-pressed') === 'true' ? relaxed : classic
  setMode('playing')
}
function togglePause() {
  if (mode === 'playing') setMode('paused')
  else if (mode === 'paused') start()
}
primary.onclick = () => start()
const home = document.getElementById('home')
if (home && leaveGame) home.onclick = () => {
  // Do not restore focus to the exit button when cancelling with Escape.
  home.blur()
  leaveGame.showModal()
}
const returnButton = leaveGame ? el('confirmHome') : home
returnButton?.addEventListener('click', () => {
  run = new Run(cue)
  setMode('start')
  if (panel) unlockSound()
  render()
})
if (retry) retry.onclick = () => start(true)
el('pause').onclick = togglePause
const panel = import.meta.env.VITE_RUST_AUDIO
  ? soundMenu(audioButton, () => {
      if (mode === 'playing') setMode('paused')
    }, () => {
      if (mode !== 'paused') unlockSound()
      if (mixer) panel?.apply(mixer)
      playTitle()
    })
  : undefined

function playTitle() {
  if (mode === 'start' && !document.hidden && mixer?.audio.state === 'running')
    mixer.update(run, mode)
}
function titleSound() {
  if (!panel || mode !== 'start' || document.hidden || panel.values.muted) return
  unlockSound()
  playTitle()
}
if (panel) {
  // Do not queue the title music in a suspended context. The first
  // interaction may already be a request to play stage one.
  cabinet.addEventListener('click', (event) => {
    titleSound()
    const button = event.target instanceof Element &&
      event.target.closest('#menu button, #soundPanel button, #tools button')
    if (button && mode !== 'paused' && mixer && !panel.values.muted && button.id !== 'next')
      mixer.menuClick(button === primary || button.id === 'soundDone')
  })
  panel.dialog.addEventListener('change', (event) => {
    if (mode !== 'paused' && (event.target as Element).id === 'effectsVolume')
      mixer?.menuClick()
  })
  titleSound()
} else audioButton.onclick = () => {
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
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
  if (controls.includes(e.code) || e.code === 'Enter' || (quickRetry && e.code === 'KeyR')) keyboard = true
  if (quickRetry && e.code === 'KeyR' && !e.repeat && !(mode === 'won' && primary.hidden)) {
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
    if (primary.hidden && (mode === 'won' || mode === 'lost')) el('next').click()
    else start()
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
  const axes = stickAxes(x, y, hasAssist, { x: stickX, y: stickY })
  if (hasAssist && (axes.x !== stickX || axes.y !== stickY)) {
    if (axes.x || axes.y) pad.dataset.direction = axes.x + ',' + axes.y
    else delete pad.dataset.direction
  }
  stickX = axes.x
  stickY = axes.y
}

// Limit the temporary shift near the screen edge or a custom jump/fire key.
// CSS translate already stores the player's layout, so only set transform.
function floatPad(e: PointerEvent) {
  const r = pad.getBoundingClientRect()
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2
  let space = Math.min(r.left, r.top, innerWidth - r.right, innerHeight - r.bottom)
  for (const button of [jumpButton, el('fire')]) {
    const b = button.getBoundingClientRect()
    const distance = Math.hypot(cx - b.left - b.width / 2, cy - b.top - b.height / 2)
    space = Math.min(space, distance - (r.width + b.width) / 2)
  }
  const offset = padOffset((e.clientX - cx) / r.width, (e.clientY - cy) / r.height, (space - 2) / r.width)
  pad.style.transform = 'translate(' + offset.x * 100 + '%, ' + offset.y * 100 + '%)'
}
function takePad(e: PointerEvent) {
  pad.setPointerCapture(e.pointerId)
  padId = e.pointerId
  fingers.set(padId, 'pad')
  approaching.clear()
  if (hasAssist) floatPad(e)
  aim(e)
  pad.classList.add('held')
}

// A thumb can land outside the visible disc and slide in. Only track
// contacts that began on empty play space, never a button or menu press.
if (hasAssist) {
  const enterPad = (e: PointerEvent) => {
    if (!approaching.has(e.pointerId)) return
    const r = pad.getBoundingClientRect()
    if (Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= r.width * padReach)
      takePad(e)
  }
  cabinet.addEventListener('pointerdown', (e) => {
    if (mode !== 'playing' || padId !== -1 || e.pointerType !== 'touch' || !touchScreen.matches) return
    if ((e.target as Element).closest('button, #pad, #tools, #menu')) return
    approaching.add(e.pointerId)
    enterPad(e)
  })
  cabinet.addEventListener('pointermove', enterPad)
  for (const event of ['pointerup', 'pointercancel'] as const)
    cabinet.addEventListener(event, (e) => approaching.delete(e.pointerId))
}
for (const name of ['pad', 'jump', 'fire']) {
  const control = el(name)
  control.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    if (mode === 'start') start()
    if (mode !== 'playing' || (name === 'pad' && padId !== -1)) return
    if (name === 'pad') return takePad(e)
    control.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, name)
    if (name === 'jump') jump = true
    control.classList.add('held')
  })
  control.addEventListener('pointermove', (e) => {
    if (padId === e.pointerId) aim(e)
    // Keep fire captured. Require a return to the fire circle before
    // another jump so jitter at the edge cannot trigger repeated jumps.
    if (!slideJump || fingers.get(e.pointerId) !== 'fire') return
    if (sliding.has(e.pointerId)) {
      if (!overButton(e, control)) return
      sliding.delete(e.pointerId)
    } else {
      if (!overButton(e, jumpButton)) return
      sliding.add(e.pointerId)
      jump = true
    }
    showJump()
  })
  const lift = (e: PointerEvent) => {
    fingers.delete(e.pointerId)
    sliding.delete(e.pointerId)
    if (name !== 'jump' && ![...fingers.values()].includes(name)) control.classList.remove('held')
    showJump()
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
function hidePage() {
  background()
  if (panel && mixer && mode !== 'paused') void mixer.audio.suspend().catch(() => {})
}
function showPage() {
  if (mode === 'start') titleSound()
  else if (panel && mixer && mode !== 'paused') unlockSound()
}
window.addEventListener('pagehide', hidePage)
window.addEventListener('pageshow', showPage)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hidePage()
  else showPage()
})

function step() {
  if (mode !== 'playing') {
    if (animateMenu(mode)) frame++
    return
  }
  frame++
  const x = stickX || Number(held('KeyD', 'ArrowRight')) - Number(held('KeyA', 'ArrowLeft'))
  const y = stickY || Number(held('KeyS', 'ArrowDown')) - Number(held('KeyW', 'ArrowUp'))
  const touch = hasAssist && touchScreen.matches && !keyboard
  const automatic = touch && touchArea.hasAttribute('data-auto-fire')
  run.step({ x, y, jump, touch, fire: automatic || held('KeyJ', 'KeyZ') || [...fingers.values()].includes('fire') })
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
  if (displayedLives !== p.lives) {
    displayedLives = p.lives
    lives.setAttribute('aria-label', '剩余生命 ' + displayedLives)
  }
  for (let i = 0; i < hearts.length; i++) hearts[i].classList.toggle('empty', p.lives <= i)
  const name = run.weaponName
  if (weapon.dataset.gun !== p.weapon) weapon.dataset.gun = p.weapon
  if (weapon.hasAttribute('data-rapid') !== p.rapid) weapon.toggleAttribute('data-rapid', p.rapid)
  if (weapon.textContent !== name) {
    weapon.textContent = name
    weapon.classList.toggle('fan', p.spread)
  }
  route.style.width = clamp((run.progress ?? (p.x - 68) / (lockX - 100)) * 100, 0, 100) + '%'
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
    if (mode === 'playing') render()
    else if (animateMenu(mode)) paint(run, frame)
  }
  requestAnimationFrame(loop)
}
render()
requestAnimationFrame(loop)
