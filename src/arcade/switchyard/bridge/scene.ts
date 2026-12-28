import { Mill } from '../boiler/mill.ts'
import { valveX } from '../street/tide.ts'
import './style.css'
import './touch-layout.ts'
import { Channel, lockX as shortExit, yardExit } from './channel.ts'
import { type Cue, hz } from '../world.ts'
import type { Mode } from '../effects.ts'

import { Rail, type Loadout } from '../station/rail.ts'
import { finishX } from '../viaduct/fleet.ts'
import { room, exit } from './stage.ts'

type Route =
  | 'short'
  | 'yard'
  | 'stage'
  | 'boss'
  | 'station'
  | 'interlock'
  | 'viaduct'
  | 'crane'
  | 'street'
  | 'valve'
  | 'shaft'
  | 'pump'
  | 'boiler'
  | 'furnace'
const standalone = import.meta.env.VITE_STANDALONE_STAGE
const route = standalone ? 'stage' : new URLSearchParams(location.search).get('route')
let inherited: Loadout | undefined
let selection: Route =
  route === 'boiler' ||
  route === 'furnace' ||
  route === 'pump' ||
  route === 'shaft' ||
  route === 'valve' ||
  route === 'street' ||
  route === 'crane' ||
  route === 'viaduct' ||
  route === 'interlock' ||
  route === 'station' ||
  route === 'boss' ||
  route === 'stage' ||
  route === 'yard'
    ? route
    : 'short'
export let lockX: number
let complete: string
export class Run extends Channel {
  constructor(cue: (c: Cue) => void) {
    super(
      cue,
      selection === 'shaft' || selection === 'pump'
        ? 'shaft'
        : selection === 'street' || selection === 'valve'
          ? 'street'
          : selection === 'crane' || selection === 'viaduct'
            ? 'viaduct'
            : selection === 'stage' || selection === 'boss'
              ? 'stage'
              : selection === 'yard',
    )
    if (selection === 'station' || selection === 'interlock') {
      this.rail = new Rail(cue, selection === 'interlock')
    }
    if (selection === 'boiler' || selection === 'furnace') this.mill = new Mill(cue, selection === 'furnace')
    if (this.mill || this.rail || this.fleet || this.street || this.shaft) {
      if (inherited) Object.assign(this.player, inherited)
      inherited = undefined
    }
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
const choices = {
  street: '沉箱街',
  shaft: '排水井',
  boiler: '锅炉腹地',
  furnace: '炉门练习',
  pump: '双泵轮练习',
  valve: '进水阀练习',
  viaduct: '悬轨桥',
  crane: '检修车练习',
  station: '盐雾车站',
  interlock: '封轨机练习',
  boss: '关底练习',
  short: '断桥短段',
  yard: '货台试战',
  stage: '完整第一关',
}
const primary = document.getElementById('primary')!
function setLabels() {
  const mill = selection === 'boiler' || selection === 'furnace'
  const stage = selection === 'stage' || selection === 'boss'
  const train = selection === 'station' || selection === 'interlock'
  const viaduct = selection === 'viaduct' || selection === 'crane'
  const street = selection === 'street' || selection === 'valve'
  const shaft = selection === 'shaft' || selection === 'pump'
  lockX = street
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
  complete = mill
    ? selection === 'furnace'
      ? '炉门击破'
      : '锅炉腹地突破'
    : shaft
      ? selection === 'pump'
        ? '双泵轮击破'
        : '排水井突破'
      : street
        ? selection === 'valve'
          ? '进水阀击破'
          : '沉箱街突破'
        : selection === 'crane'
          ? '检修车击破'
          : viaduct
            ? '悬轨桥突破'
            : selection === 'interlock'
              ? '封轨机击破'
              : train
                ? '盐雾车站突破'
                : selection === 'boss'
                  ? '碎港机击破'
                  : stage
                    ? '拆船滩突破'
                    : '抵达绞盘室'
  document.title =
    '锈海快线 · ' +
    (mill
      ? '06 ' + choices[selection]
      : shaft
        ? '05 ' + choices[selection]
        : street
          ? '04 ' + choices[selection]
          : viaduct
            ? '03 悬轨桥'
            : train
              ? '02 盐雾车站'
              : '01 拆船滩') +
    ' | LuckyWebLab'
  document
    .querySelector('canvas')!
    .setAttribute(
      'aria-label',
      mill
        ? '锅炉腹地，沿输煤带横移跳射，利用煤斗避开蒸汽'
        : shaft
          ? '排水井，沿水幕向上跳跃，击破井口泵轮'
          : street
            ? '沉箱街，涨潮潜水或沿屋顶突破岸炮'
            : viaduct
              ? '悬轨桥，双列车横向射击'
              : train
                ? '盐雾车站，列车纵深射击'
                : '拆船滩，' + choices[selection],
    )
  document.getElementById('cabinet')!.toggleAttribute('data-train', train)
  document.querySelector('#keys span')!.innerHTML =
    train || mill
      ? '<kbd>A D</kbd> 或 <kbd>← →</kbd> 横移'
      : '<kbd>WASD</kbd> 或 <kbd>方向键</kbd> 移动 / 瞄准'
  document.querySelector('#keys span:nth-child(4)')!.innerHTML =
    train || mill ? '<kbd>下</kbd> 趴下' : '<kbd>下</kbd> 趴下 / 潜水'
  document.getElementById('touchHelp')!.textContent =
    train || mill ? '左右横移，向下趴下，按住射击向前开火' : '滑动摇杆移动和瞄准，向下趴下或潜水，斜下可潜行'
  if (mill) {
    selectButton('variant', selection === 'boiler' ? 'furnace' : 'boiler')
  } else if (shaft) {
    selectButton('variant', selection === 'shaft' ? 'pump' : 'shaft')
    document.querySelector('#keys span:nth-child(4)')!.innerHTML = '<kbd>上</kbd> 向上瞄准'
    document.getElementById('touchHelp')!.textContent = '滑动摇杆移动和瞄准，向上推可向上射击'
  } else if (street) selectButton('variant', selection === 'street' ? 'valve' : 'street')
  else if (viaduct) {
    document.querySelector('#keys span:nth-child(4)')!.innerHTML = '<kbd>下</kbd> 趴下'
    document.getElementById('touchHelp')!.textContent = '滑动摇杆移动和瞄准，向下趴下'
    selectButton('variant', selection === 'crane' ? 'viaduct' : 'crane')
  } else if (standalone && selection === 'stage') {
    selectButton('variant', 'station')
    document.getElementById('variant')!.textContent = '试玩第二关'
  } else
    selectButton(
      'variant',
      selection === 'station'
        ? 'interlock'
        : selection === 'interlock'
          ? 'station'
          : selection === 'yard'
            ? 'short'
            : 'yard',
    )
  selectButton('stage', selection === 'stage' ? 'boss' : 'stage')
}
function selectButton(id: string, next: Route) {
  const button = document.getElementById(id)!
  button.textContent = choices[next]
  button.onclick = () => begin(next)
}
function begin(next: Route) {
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
  const train = selection === 'station' || selection === 'interlock'
  const third = selection === 'viaduct'
  const fourth = selection === 'street'
  const fifth = selection === 'shaft'
  const sixth = selection === 'boiler'
  const sequence: Route[] = ['stage', 'station', 'viaduct', 'street', 'shaft', 'boiler']
  const current = sequence.indexOf(selection)
  const next = sequence[current + 1]
  for (const [id, stage] of ['third', 'fourth', 'fifth', 'sixth'].entries()) {
    el(stage).hidden = !start || current < 0 || current >= id + 2
    el(stage).onclick = () => begin(sequence[id + 2])
  }
  const onward = won && current >= 0 && !!next && !!run
  if (onward) el('next').textContent = '进入第' + '一二三四五六'[current + 1] + '关　▶'
  el('next').hidden = !onward
  el('station').hidden = onward
  el('next').onclick = !onward
    ? null
    : () => {
        const { lives, weapon, rapid } = run.player
        inherited = { lives, weapon, rapid }
        begin(next)
      }
  el('english').textContent = start
    ? 'RUST SEA EXPRESS'
    : paused
      ? 'PAUSE'
      : won
        ? current >= 0
          ? 'STAGE CLEAR'
          : 'TRAINING CLEAR'
        : 'GAME OVER'
  el('title').textContent = start ? '锈海快线' : paused ? '已暂停' : won ? complete : '行动中断'
  el('station').textContent =
    sixth || selection === 'furnace'
      ? '06　' + name
      : fifth || selection === 'pump'
        ? '05　' + name
        : fourth || selection === 'valve'
          ? '04　' + name
          : selection === 'crane'
            ? '03　检修车练习'
            : third
              ? '03　悬轨桥'
              : train
                ? selection === 'interlock'
                  ? '02　封轨机练习'
                  : '02　盐雾车站'
                : start || selection === 'stage'
                  ? '01　拆船滩'
                  : '01　拆船滩　/　' + name
  primary.querySelector('span')!.textContent = start
    ? current >= 0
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
