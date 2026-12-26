import './style.css'
import { labels } from './arsenal.ts'
import { Channel, edge, jetty, lockX as shortExit, yardExit } from './channel.ts'
import { railShot, hatchShot, hatchPeriod } from './yard.ts'
import type { Cue } from '../world.ts'

import { room, exit, stageMessage, trapWarning, wireTicks, rollTicks, rollingX } from './stage.ts'

type Route = 'short' | 'yard' | 'stage' | 'boss'
const route = new URLSearchParams(location.search).get('route')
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
  objective = stage ? '跳射碎港机红芯，拆炮可削弱火力' : '向右过桥，击破绞盘室外的红色闸锁'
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
    const url = new URL(location.href)
    if (next === 'short') url.searchParams.delete('route')
    else url.searchParams.set('route', next)
    history.replaceState(null, '', url)
    setLabels()
    primary.click()
  }
}
setLabels()
export const quickRetry = true

export function message(run: Channel) {
  const p = run.player
  if (run.finish) return '闸锁已破坏'
  if (p.respawn) return p.lives ? '重新出发' : ''
  if (run.mode === 'ramp') return '向右上岸'
  if (run.mode === 'swim') {
    if (run.submerged) return '潜水中　·　向右游'
    if (run.aiming) return run.freight ? '炮口锁定　·　按住 ↓ 潜水' : '平射拆炮，或按下潜水'
    if (run.danger) return '来弹！按下潜水'
    if (!run.turret.hp) return '炮塔已毁　·　向右上岸'
    return run.wetTicks < 13 ? '' : '沿舷梯上岸'
  }
  if (run.winch?.engaged) return stageMessage(run.winch)
  if (run.freight) {
    for (const t of run.freight.traps) {
      if (
        t.age > 0 &&
        p.x <= t.x &&
        p.x >= t.x - 330 &&
        t.age < trapWarning + (t.type === 'wire' ? wireTicks : rollTicks) &&
        (t.type === 'wire' || t.age < trapWarning || p.x <= rollingX(t.x, t.age - trapWarning) + 10)
      )
        return t.type === 'wire' ? '钢缆横扫　·　按住 ↓ 趴下' : '贴地缆头　·　跳过'
    }
    if (run.freight.crates.some((d) => d.x >= p.x && d.x - p.x < 148 && p.y > d.y)) return '跳上货箱'
    if (p.x > 3430 && p.x < 3600) return '吊运区'
    if (p.x > 5510 && p.x < 5660) return '绞盘室外围'
  }
  if (run.pickup) return run.bonus === 'R' ? '快速弹　·　弹速提升' : '获得' + labels[run.bonus ?? 'S']
  if (run.freight && p.x >= 200 && p.x < 435 && run.carriers[0].mode === 'live')
    return run.carriers[0].open ? '跳射打出 M 机枪' : '等军械箱打开'
  if (run.tick < 100) return '拆船滩　/　向右前进'
  if (run.yard) {
    for (const e of run.bots) {
      if (!e.hp || !e.active || e.x <= p.x || e.x - p.x > 315) continue
      if (e.kind === 'hatch' && e.timer % hatchPeriod < hatchShot) return '舱门炮　·　趴下或跳过'
      if (e.kind === 'guard' && e.timer <= railShot) return '斜射　·　起跳或停步'
    }
  }
  if (run.yard && run.bots.some((e) => e.kind === 'saw' && e.hp && e.active && e.x > p.x && e.x - p.x < 248))
    return '切缆锯　·　趴射或跳过'
  if (!run.freight && p.x > lockX - 356) return '击破红色闸锁'
  if (run.broken && p.x < edge && p.x > edge - 143 && run.bridge > 145) return '跳上高台，或从水下通过'
  if (p.x > jetty && p.x < jetty + 100 && run.wetTicks) return '已上岸'
  return ''
}
