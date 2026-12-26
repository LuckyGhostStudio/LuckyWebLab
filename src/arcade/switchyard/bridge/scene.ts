import './style.css'
import { Channel, lockX as shortExit, yardExit } from './channel.ts'
import { type Cue, hz } from '../world.ts'
import type { Mode } from '../effects.ts'

import { room, exit } from './stage.ts'

type Route = 'short' | 'yard' | 'stage' | 'boss'
const standalone = import.meta.env.VITE_STANDALONE_STAGE
const route = standalone ? 'stage' : new URLSearchParams(location.search).get('route')
let selection: Route = route === 'boss' || route === 'stage' || route === 'yard' ? route : 'short'
export let lockX: number
let complete: string
export class Run extends Channel {
  constructor(cue: (c: Cue) => void) {
    super(cue, selection === 'stage' || selection === 'boss' ? 'stage' : selection === 'yard')
    if (selection === 'boss') {
      this.camera = room
      Object.assign(this.player, { x: room + 150, support: 1 })
      this.bots.length = 0
      this.winch!.resetCycle()
    }
  }
}
export { makePainter } from './paint.ts'
const choices = { boss: '关底练习', short: '断桥短段', yard: '货台试战', stage: '完整第一关' }
const primary = document.getElementById('primary')!
function setLabels() {
  const stage = selection === 'stage' || selection === 'boss'
  lockX = stage ? exit : selection === 'yard' ? yardExit : shortExit
  complete = selection === 'boss' ? '碎港机击破' : stage ? '拆船滩突破' : '抵达绞盘室'
  document.querySelector('canvas')!.setAttribute('aria-label', '拆船滩，' + choices[selection])
  selectButton('variant', selection === 'yard' ? 'short' : 'yard')
  selectButton('stage', selection === 'stage' ? 'boss' : 'stage')
}
function selectButton(id: string, next: Route) {
  const button = document.getElementById(id)!
  button.textContent = choices[next]
  button.onclick = () => {
    selection = next
    // A file URL may have an opaque origin. Route changes only need local state here.
    if (!standalone) {
      const url = new URL(location.href)
      if (next === 'short') url.searchParams.delete('route')
      else url.searchParams.set('route', next)
      history.replaceState(null, '', url)
    }
    setLabels()
    primary.click()
  }
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
export function animateMenu(mode: Mode) {
  return mode === 'won' && (selection === 'stage' || selection === 'boss') && !reducedMotion.matches
}
const el = (id: string) => document.getElementById(id)!
export function showMenu(mode: Mode, run?: Run) {
  const start = mode === 'start',
    paused = mode === 'paused',
    won = mode === 'won'
  const name = choices[selection]
  el('english').textContent = start
    ? 'RUST SEA EXPRESS'
    : paused
      ? 'PAUSE'
      : won
        ? selection === 'stage'
          ? 'STAGE CLEAR'
          : 'TRAINING CLEAR'
        : 'GAME OVER'
  el('title').textContent = start ? '锈海快线' : paused ? '已暂停' : won ? complete : '行动中断'
  el('station').textContent = start || selection === 'stage' ? '01　拆船滩' : '01　拆船滩　/　' + name
  primary.querySelector('span')!.textContent = start
    ? selection === 'stage'
      ? '开始游戏'
      : name
    : paused
      ? '继续游戏'
      : won
        ? '再玩一次'
        : '再试一次'
  el('summary').hidden = start || paused
  if (run && !start && !paused) {
    el('elapsed').textContent = (run.tick / hz).toFixed(1) + 's'
    el('destroyed').textContent = String(run.kills)
    el('remaining').textContent = String(run.player.lives)
  }
}
setLabels()
showMenu('start')
export const quickRetry = true

// The shared cabinet also hosts earlier prototypes with a live tutorial.
export function message() {
  return ''
}

export { StageSound as Mixer } from './score.ts'
