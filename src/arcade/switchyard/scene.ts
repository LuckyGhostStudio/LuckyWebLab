// Default V1 entry. The trial build only swaps paint.ts.
import type { Mode } from './effects.ts'
import { Run, lockX, hz } from './world.ts'
export { Run, lockX }
export { makePainter } from './paint.ts'

export const complete = '货场突破'
export const objective = '向右推进，击破出口的红色闸锁'
export const quickRetry = false
export function animateMenu(mode: Mode) {
  return mode === 'start'
}
export function showMenu(mode: Mode, run: Run) {
  const el = (id: string) => document.getElementById(id)!
  const primary = el('primary')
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
}
export function message(run: Run) {
  const p = run.player
  const msg = run.finish
    ? '闸锁已破坏'
    : p.respawn
      ? p.lives
        ? '重新出发'
        : ''
      : run.scanners[0].timer > 0 && p.y > 200
        ? '红线预警，趴下或跳起'
        : run.pickup
          ? '获得散射枪'
          : run.tick < 152
            ? '向右推进，击破红色闸锁'
            : p.x > lockX - 365
              ? '击破闸锁'
              : ''
  return msg
}

export { Effects as Mixer } from './effects.ts'
