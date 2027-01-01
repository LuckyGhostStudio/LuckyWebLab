import { hub } from '../pilot/helm.ts'
import { bow } from '../anchor/deck.ts'
import { Mill } from '../boiler/mill.ts'
import { valveX } from '../street/tide.ts'
import './style.css'
import './touch-layout.ts'
import { Channel, startingLives, lockX as shortExit, yardExit } from './channel.ts'
import { type Cue, hz } from '../world.ts'
import type { Mode } from '../effects.ts'

import { recordsPanel } from './records-panel.ts'
import { offer, passage, totals } from './campaign.ts'
import { classic, relaxed } from '../difficulty.ts'
import { Rail } from '../station/rail.ts'
import { finishX } from '../viaduct/fleet.ts'
import { room, exit } from './stage.ts'

// Keep route IDs stable in review builds. Release builds always open the first stage.
const stages = [
  { route: 'stage', practice: 'boss', name: '拆船滩', boss: '碎港机' },
  { route: 'station', practice: 'interlock', name: '盐雾车站', boss: '封轨机' },
  { route: 'shaft', practice: 'pump', name: '排水井', boss: '双泵轮' },
  { route: 'boiler', practice: 'furnace', name: '锅炉腹地', boss: '炉门' },
  { route: 'viaduct', practice: 'crane', name: '悬轨桥', boss: '检修车' },
  { route: 'street', practice: 'valve', name: '沉箱街', boss: '进水阀' },
  { route: 'anchor', practice: 'drums', name: '走锚甲板', boss: '双卷扬机' },
  { route: 'pilot', practice: 'helm', name: '领航室', boss: '转向舵轮' },
] as const
type Stage = (typeof stages)[number]
type Route = Stage['route' | 'practice'] | 'short' | 'yard'
const standalone = import.meta.env.VITE_STANDALONE_STAGE
const review = import.meta.env.VITE_RUST_REVIEW
const route = !review || standalone ? 'stage' : new URLSearchParams(location.search).get('route')
let inherited: ReturnType<typeof passage>
function validRoute(id: string | null): id is Route {
  return id === 'yard' || stages.some((s) => s.route === id || s.practice === id)
}
let selection: Route = validRoute(route) ? route : 'short'
function stageNumber(stage: Stage) {
  return String(stages.indexOf(stage) + 1).padStart(2, '0')
}
function label(id: Route) {
  if (id === 'short') return '断桥短段'
  if (id === 'yard') return '货台试战'
  if (id === 'stage') return '完整第一关'
  if (id === 'boss') return '关底练习'
  const stage = stages.find((s) => s.route === id || s.practice === id)!
  return stage.route === id ? stage.name : stage.boss + '练习'
}
function heading() {
  const stage = stages.find((s) => s.route === selection || s.practice === selection)
  if (!stage) return '01　拆船滩　/　' + label(selection)
  return stageNumber(stage) + '　' + (stage.route === selection ? stage.name : stage.boss + '练习')
}
export let lockX: number
let complete: string
export class Run extends Channel {
  continuesUsed = 0
  previous = { ticks: 0, kills: 0, deaths: 0 }
  constructor(cue: (c: Cue) => void) {
    const scene = stages.find((s) => s.route === selection || s.practice === selection)?.route
    super(cue, scene && scene !== 'station' && scene !== 'boiler' ? scene : selection === 'yard')
    if (selection === 'station' || selection === 'interlock') {
      this.rail = new Rail(cue, selection === 'interlock')
    }
    if (selection === 'boiler' || selection === 'furnace') this.mill = new Mill(cue, selection === 'furnace')
    // The title chooses the rules once. A stage transition carries them forward.
    if (!review) this.rules = inherited?.rules ??
      (document.getElementById('easy')!.getAttribute('aria-pressed') === 'true' ? relaxed : classic)
    if (scene) this.player.lives = startingLives
    if (inherited) {
      Object.assign(this.player, inherited.gear)
      this.rescue.collected = inherited.collected
      this.rescue.takenHere = inherited.takenHere
      this.continuesUsed = inherited.continuesUsed
      this.previous = inherited.previous
    }
    inherited = undefined
    if (selection === 'helm') this.pilot!.startPractice(this)
    if (selection === 'drums') this.anchor!.startPractice(this)
    if (selection === 'pump') this.shaft!.startPractice(this)
    if (selection === 'crane') this.fleet!.startPractice(this)
    if (selection === 'valve') this.street!.startPractice(this)
    if (selection === 'boss') {
      this.camera = room
      Object.assign(this.player, { x: room + 150, support: 1 })
      this.bots.length = 0
      this.winch!.resetCycle()
    }
  }
}
export { makePainter } from './paint.ts'
const primary = document.getElementById('primary')!
// The two early demos keep the original three slots, even after switching routes.
const lives = document.querySelector<SVGSVGElement>('#lives')!
const demoSlots = lives.querySelectorAll('use').length
function setHeartSlots(count: number) {
  const slots = lives.getElementsByTagName('use')
  while (slots.length > count) slots[slots.length - 1].remove()
  while (slots.length < count) {
    const heart = slots[0].cloneNode() as SVGUseElement
    heart.setAttribute('x', String(slots.length * 16))
    lives.append(heart)
  }
  lives.viewBox.baseVal.width = count * 16 - 4
}
function setLabels() {
  const mill = selection === 'boiler' || selection === 'furnace'
  const stage = selection === 'stage' || selection === 'boss'
  const train = selection === 'station' || selection === 'interlock'
  const viaduct = selection === 'viaduct' || selection === 'crane'
  const street = selection === 'street' || selection === 'valve'
  const shaft = selection === 'shaft' || selection === 'pump'
  const anchor = selection === 'anchor' || selection === 'drums'
  const pilot = selection === 'pilot' || selection === 'helm'
  lockX = pilot
    ? hub
    : anchor
      ? bow
      : street
        ? valveX
        : viaduct
          ? finishX
          : train
            ? 1100
            : stage
              ? exit
              : selection === 'yard'
                ? yardExit
                : shortExit
  const current = stages.find((s) => s.route === selection || s.practice === selection)
  setHeartSlots(current ? startingLives : demoSlots)
  complete =
    selection === 'pilot'
      ? '驶向外海'
      : !current
        ? '抵达绞盘室'
        : current.route === selection
          ? current.name + '突破'
          : current.boss + '击破'
  document.title = '锈海快线 · ' + heading().replaceAll('　', ' ') + ' | LuckyWebLab'
  document
    .querySelector('canvas')!
    .setAttribute(
      'aria-label',
      pilot
        ? '领航室，突破三扇舱门，躲开扫臂，击破舵轮锁销'
        : anchor
          ? '走锚甲板，搭乘运锚车、越过绷紧的钢缆，击破双卷扬机'
          : mill
            ? '锅炉腹地，沿输煤带横移跳射，利用煤斗避开蒸汽'
            : shaft
              ? '排水井，沿水幕向上跳跃，击破井口泵轮'
              : street
                ? '沉箱街，涨潮潜水或沿屋顶突破岸炮'
                : viaduct
                  ? '悬轨桥，双列车横向射击'
                  : train
                    ? '盐雾车站，列车纵深射击'
                    : '拆船滩，' + label(selection),
    )
  document.getElementById('cabinet')!.toggleAttribute('data-train', train)
  document.querySelector('#keys span')!.innerHTML =
    train || mill
      ? '<kbd>A D</kbd> 或 <kbd>← →</kbd> 横移'
      : '<kbd>WASD</kbd> 或 <kbd>方向键</kbd> 移动 / 瞄准'
  document.querySelector('#keys span:nth-child(4)')!.innerHTML =
    train || mill ? '<kbd>下</kbd> 趴下' : '<kbd>下</kbd> 趴下 / 潜水'
  document.getElementById('touchHelp')!.textContent =
    train || mill ? '左右横移，向下趴下，朝前方射击' : '滑动摇杆移动和瞄准，向下趴下或潜水，斜下可潜行'
  if (shaft) {
    document.querySelector('#keys span:nth-child(4)')!.innerHTML = '<kbd>上</kbd> 向上瞄准'
    document.getElementById('touchHelp')!.textContent = '滑动摇杆移动和瞄准，向上推可向上射击'
  } else if (viaduct || anchor || pilot) {
    document.querySelector('#keys span:nth-child(4)')!.innerHTML = '<kbd>下</kbd> 趴下'
    document.getElementById('touchHelp')!.textContent = '滑动摇杆移动和瞄准，向下趴下'
  }
  if (!review) return
  if (selection === 'stage') shortcut('variant', stages[1])
  else if (current && current !== stages[0])
    selectButton('variant', selection === current.route ? current.practice : current.route)
  else selectButton('variant', selection === 'yard' ? 'short' : 'yard')
  selectButton('stage', selection === 'stage' ? 'boss' : 'stage')
}
function selectButton(id: string, next: Route) {
  const button = document.getElementById(id)!
  button.textContent = label(next)
  button.onclick = () => begin(next)
}
function shortcut(id: string, stage: Stage) {
  selectButton(id, stage.route)
  const number = document.createElement('b')
  number.className = 'stage-number'
  number.textContent = stageNumber(stage)
  document.getElementById(id)!.prepend(number, ' ')
}
const shortcuts = ['third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth']
if (review) {
  for (const [i, id] of shortcuts.entries()) shortcut(id, stages[i + 2])
} else {
  // The shared cabinet constructs the title scene in its home click handler.
  document.getElementById('confirmHome')!.addEventListener('click', () => {
    selection = 'stage'
    inherited = undefined
    setLabels()
  }, { capture: true })
}
function begin(next: Route) {
  selection = next
  // A file URL may have an opaque origin. Route changes only need local state here.
  if (review && !standalone) {
    const url = new URL(location.href)
    if (next === 'short') url.searchParams.delete('route')
    else url.searchParams.set('route', next)
    history.replaceState(null, '', url)
  }
  setLabels()
  primary.click()
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
export function animateMenu(mode: Mode) {
  return mode === 'won' && (selection === 'stage' || selection === 'boss') && !reducedMotion.matches
}
const el = (id: string) => document.getElementById(id)!
const records = review ? undefined : recordsPanel()
export function showMenu(mode: Mode, run?: Run) {
  const start = mode === 'start',
    paused = mode === 'paused',
    won = mode === 'won'
  const name = label(selection)
  const current = stages.findIndex((s) => s.route === selection)
  const next = stages[current + 1]
  if (review) for (const [i, id] of shortcuts.entries()) {
    el(id).hidden = !start || current < 0 || current >= i + 2
  }
  const onward = won && current >= 0 && !!next && !!run
  const lost = !review && mode === 'lost' && !!run
  const credit = run && offer(run)
  const canContinue = lost && !!credit?.remaining
  const replay = !review && ((won && selection === 'pilot') || (lost && !canContinue))
  const advance = el('next')
  primary.hidden = (!review && won) || lost
  advance.hidden = !onward && !replay && !canContinue
  el('station').hidden = review && onward
  if ((onward || canContinue) && run) {
    const destination = canContinue ? '继续挑战' : '进入第' + '一二三四五六七八'[current + 1] + '关'
    advance.textContent = review ? destination + '　' + next.name + ' ▶' : destination
    advance.onclick = () => {
      inherited = passage(run)
      if (inherited) begin(canContinue ? selection : next.route)
    }
  } else if (replay) {
    advance.textContent = '从头再玩'
    advance.onclick = () => begin('stage')
  } else {
    advance.onclick = null
  }
  el('english').textContent = start
    ? 'RUST SEA EXPRESS'
    : paused
      ? 'PAUSE'
      : won
        ? selection === 'pilot'
          ? 'MISSION COMPLETE'
          : current >= 0
            ? 'STAGE CLEAR'
            : 'TRAINING CLEAR'
        : 'GAME OVER'
  el('title').textContent = start ? '锈海快线' : paused ? '已暂停' : won ? complete : '行动中断'
  el('station').textContent = !review && onward
    ? '下一站　' + next.name
    : won && selection === 'pilot' ? '08　领航室突破' : heading()
  primary.querySelector('span')!.textContent = start
    ? current >= 0
      ? '开始游戏'
      : name
    : paused
      ? '继续游戏'
      : won
        ? '再玩一次'
        : '再试一次'
  if (!review) {
    records?.show(start, replay && run ? {
      score: totals(run), easy: run.rules === relaxed, won,
    } : undefined)
    el('station').hidden = replay
    el('difficulty').hidden = !start
    const info = el('continueInfo')
    info.hidden = !canContinue
    if (credit && run) {
      const easy = run.rules === relaxed
      const left = easy ? '无限续关' : '剩余续关 ' + credit.remaining + ' 次'
      if (paused) el('station').textContent = (easy ? '轻松模式' : '经典模式') + '　·　' + left
      if (lost) {
        el('english').textContent = canContinue ? 'CONTINUE' : 'GAME OVER'
        el('creditCount').textContent = easy ? '不限' : String(credit.remaining)
        el('continueLabel').textContent = '本关起点'
        const hearts = el('continueLives')
        hearts.hidden = !canContinue
        hearts.setAttribute('aria-label', '续关生命 ' + credit.lives)
        hearts.innerHTML = '<svg viewBox="0 0 12 11"><use href="#heart"/></svg>'.repeat(credit.lives)
      }
      el('leaveNote').textContent = replay ? '将回到游戏标题。' : '本局进度将丢失，下次从第一关开始。'
    }
  }
  el('summary').hidden = start || paused || replay
  if (run && !start && !paused) {
    el('elapsed').textContent = (run.tick / hz).toFixed(1) + 's'
    el('destroyed').textContent = String(run.kills)
    el('remaining').textContent = String(run.player.lives)
  }
}
setLabels()
showMenu('start')
export const quickRetry = review

// The shared cabinet also hosts earlier prototypes with a live tutorial.
export function message() {
  return ''
}

export { StageSound as Mixer } from './score.ts'
