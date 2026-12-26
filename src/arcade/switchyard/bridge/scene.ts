import './style.css'
import { Channel, lockX as shortExit, yardExit } from './channel.ts'
import type { Cue } from '../world.ts'

import { room, exit } from './stage.ts'

type Route = 'short' | 'yard' | 'stage' | 'boss'
const standalone = import.meta.env.VITE_STANDALONE_STAGE
const route = standalone ? 'stage' : new URLSearchParams(location.search).get('route')
let selection: Route = route === 'boss' || route === 'stage' || route === 'yard' ? route : 'short'
export let lockX: number, complete: string, objective: string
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
  objective = choices[selection]
  document.querySelector('canvas')!.setAttribute('aria-label', '拆船滩，' + objective)
  if (document.getElementById('cabinet')!.dataset.mode === 'start')
    primary.querySelector('span')!.textContent = selection === 'short' ? '断桥试玩' : choices[selection]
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
setLabels()
export const quickRetry = true

// The shared cabinet also hosts earlier prototypes with a live tutorial.
export function message() {
  return ''
}

export { StageSound as Mixer } from './score.ts'
