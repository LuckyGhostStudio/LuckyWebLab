import './style.css'
import { Channel, edge, jetty, lockX } from './channel.ts'
export { Channel as Run, lockX }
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
    if (run.danger) return '按住下，潜水躲弹'
    return run.wetTicks < 13 ? '' : '沿舷梯上岸'
  }
  if (run.pickup) return '获得散射枪'
  if (run.tick < 100) return '拆船滩　/　向右前进'
  if (p.x > lockX - 356) return '击破红色闸锁'
  if (run.broken && p.x < edge && p.x > edge - 143 && run.bridge > 145) return '跳上高台，或从水下通过'
  if (p.x > jetty && p.x < jetty + 100 && run.wetTicks) return '已上岸'
  return ''
}
