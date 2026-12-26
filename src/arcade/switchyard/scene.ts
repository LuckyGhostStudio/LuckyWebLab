// Default V1 entry. The trial build only swaps paint.ts.
import { Run, lockX } from './world.ts'
export { Run, lockX }
export { makePainter } from './paint.ts'

export const complete = '货场突破'
export const objective = '向右推进，击破出口的红色闸锁'
export const quickRetry = false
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
