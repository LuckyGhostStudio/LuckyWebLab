// Static geometry only. Use the current prototype's collisions and input without enemies.
import { Run } from '../../../../src/arcade/switchyard/world.ts'

export const edge = 124,
  deckY = 151,
  gap = 56,
  rise = 32,
  platform = 96
export const startX = edge + gap,
  rackX = startX + 56
export function trace(beforeEdge, height = rise) {
  const run = new Run()
  const top = deckY - height
  run.decks = [
    { x: 0, w: edge, y: deckY, base: deckY, lift: false },
    { x: startX, w: platform, y: top, base: top, lift: false },
  ]
  run.bots = []
  run.scanners = []
  run.items = [{ x: rackX, y: top - 17 }]
  const p = run.player
  p.x = edge - beforeEdge
  p.y = deckY
  const frames = [{ ...p }]
  for (let t = 0; t < 90; t++) {
    run.step({ x: 1, y: 0, jump: t === 0, fire: false })
    frames.push({ ...p })
    if (p.support >= 0 || p.y > deckY) break
  }
  return { run, frames }
}
