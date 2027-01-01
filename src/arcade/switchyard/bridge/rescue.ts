import type { Channel } from './channel.ts'
import { platformY } from './stage.ts'
import { floor as deckY } from '../anchor/deck.ts'
import { floor as cabinY } from '../pilot/helm.ts'
import { nearY } from '../viaduct/fleet.ts'

export const startingLives = 8
export const recoveryLimit = 4
export const flashTicks = 84

export function chance(lives: number) {
  if (lives <= 0 || lives >= startingLives) return 0
  if (lives <= 3) return 1
  return lives <= 5 ? 0.3 : 0.15
}

// These are world coordinates. Use fixed orange cars, clear roofs and
// unbroken quays so a late landing never leaves a crate over open water.
const beach = [[3432, platformY], [5540, platformY], [6960, platformY]]
const train = [[2834, nearY], [5980, nearY], [6900, nearY]]
const roofs = [[1650, 150], [2845, 116], [4480, 150]]
const quays = [[1360, deckY], [2210, deckY], [3750, deckY]]
const cabin = [[1760, cabinY], [2420, cabinY], [3240, cabinY]]
const rows = [9, 13, 21]
const passages = ['freight', 'light', 'tunnel']
const machines = [1, 2, 3]

type Drop =
  | { kind: 'air' | 'step' | 'cache'; x: number; floor: number; y: number }
  | { kind: 'lane'; x: number; z: number }

function atBoss(r: Channel) {
  return r.winch?.engaged || r.rail?.section === 'exit' || r.shaft?.age || r.mill?.room.boss ||
    r.fleet?.encounter || (r.street && r.camera + 480 >= r.street.valve.x) ||
    r.anchor?.engaged || r.pilot?.engaged
}

export class Rescue {
  // A missed offer closes this attempt. A pickup closes the whole stage.
  takenHere = false
  collected = 0
  private next = 0
  box?: Drop
  flash = 0
  roll = () => Math.random()

  private offer(r: Channel, index: number) {
    if (index < this.next) return false
    this.next = index + 1
    const probability = chance(r.player.lives)
    if (!r.rules.lifeBoxes || !probability || (probability < 1 && this.roll() >= probability)) return false
    this.next = Infinity
    return true
  }

  private approach(r: Channel) {
    const { rail, mill, shaft, player: p } = r
    if (rail || mill) {
      // Use the quiet crossing after a passage or machine has been cleared.
      // Unlike the weapon drops, these do not compete with live traffic.
      const shift = rail?.shift ?? mill!.room.shift
      if (shift !== 1) return
      const index = rail ? passages.indexOf(rail.section) : machines.indexOf(mill!.room.index)
      if (index >= 0 && this.offer(r, index)) {
        const lane = Math.round((rail ?? mill!).x / 90) * 90
        this.box = { kind: 'lane', x: lane, z: 312 }
      }
      return
    }
    if (shaft) {
      let i = rows.length - 1
      while (i >= this.next && shaft.highest < rows[i] - 1) i--
      if (!this.offer(r, i)) return
      const d = shaft.steps[rows[i]]
      this.box = { kind: 'step', x: d.x + d.w / 2, floor: d.y, y: d.y - 13 }
      return
    }

    const sites = r.winch ? beach : r.fleet ? train : r.street ? roofs : r.anchor ? quays : r.pilot ? cabin : null
    if (!sites) return // Short demo and yard.
    let i = sites.length - 1
    while (i >= this.next && p.x < sites[i][0] - 200) i--
    if (!this.offer(r, i)) return
    const [x, floor] = sites[i]
    this.box = { kind: r.pilot ? 'cache' : 'air', x, floor, y: floor - (r.pilot ? 13 : 91) }
  }

  step(r: Channel) {
    const p = r.player
    if (this.flash) this.flash = p.respawn || !r.rules.lifeBoxes ? 0 : this.flash - 1
    if (!p.lives || r.finish || r.result || this.takenHere || this.collected >= recoveryLimit || atBoss(r)) {
      this.box = undefined
      return false
    }
    if (!this.box && this.next !== Infinity) this.approach(r)
    if (!r.rules.lifeBoxes) this.box = undefined
    const box = this.box
    if (!box) return false
    if (box.kind === 'lane') {
      const lane = r.rail ?? r.mill!
      if (!(r.rail?.shift ?? r.mill!.room.shift)) {
        this.box = undefined
        return false
      }
      box.z = Math.max(0, box.z - 5)
      if (box.z > 42 || Math.abs(box.x - lane.x) > 48 || lane.height > 46) return false
    } else {
      if (box.kind === 'air') box.y = Math.min(box.floor - 13, box.y + 1.5)
      if (Math.abs(p.x - box.x) > 20 || Math.abs(p.y - 13 - box.y) > 23) return false
    }
    if (p.respawn || p.lives >= startingLives) return false
    this.box = undefined
    this.takenHere = true
    this.collected++
    p.lives++
    this.flash = flashTicks
    return true
  }
}
