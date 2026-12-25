import './style.css'
import { Channel, edge, jetty, lockX as shortExit, yardExit } from './channel.ts'
import { railShot, hatchShot, hatchPeriod } from './yard.ts'
import type { Cue } from '../world.ts'

let extended = new URLSearchParams(location.search).get('route') === 'yard'
export let lockX = extended ? yardExit : shortExit
export class Run extends Channel {
  constructor(cue: (c: Cue) => void) {
    super(cue, extended)
  }
}

const choice = document.getElementById('variant')!
const primary = document.getElementById('primary')!
function setLabels() {
  if (document.getElementById('cabinet')!.dataset.mode === 'start') {
    primary.querySelector('span')!.textContent = extended ? '货台试战' : '断桥试玩'
  }
  choice.textContent = extended ? '断桥短段' : '货台试战'
}
setLabels()
choice.onclick = () => {
  extended = !extended
  lockX = extended ? yardExit : shortExit
  const url = new URL(location.href)
  if (extended) url.searchParams.set('route', 'yard')
  else url.searchParams.delete('route')
  history.replaceState(null, '', url)
  setLabels()
  primary.click()
}
export { makePainter } from './paint.ts'

export const complete = '抵达绞盘室'
export const objective = '向右过桥，击破绞盘室外的红色闸锁'
export const quickRetry = true

export function message(run: Channel) {
  const p = run.player
  if (run.finish) return '闸锁已破坏'
  if (p.respawn) return p.lives ? '重新出发' : ''
  if (run.mode === 'ramp') return '向右上岸'
  if (run.mode === 'swim') {
    if (run.submerged) return '潜水中　·　向右游'
    if (run.aiming) return '平射拆炮，或按下潜水'
    if (run.danger) return '来弹！按下潜水'
    if (!run.turret.hp) return '炮塔已毁　·　向右上岸'
    return run.wetTicks < 13 ? '' : '沿舷梯上岸'
  }
  if (run.pickup) return '获得散射枪'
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
  if (p.x > lockX - 356) return '击破红色闸锁'
  if (run.broken && p.x < edge && p.x > edge - 143 && run.bridge > 145) return '跳上高台，或从水下通过'
  if (p.x > jetty && p.x < jetty + 100 && run.wetTicks) return '已上岸'
  return ''
}
