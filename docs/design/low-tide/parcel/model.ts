// Design bench only. A new visit belongs to a new clearance of 碎石滩.
import { Round, shopAfter, type Piece } from '../../../../src/arcade/low-tide/game.ts'
import { checkout, type Loadout, type Supply } from '../../../../src/arcade/low-tide/supplies.ts'

export const price = 45
export const finds = ['羽毛', '小磁铁', '小鱼干']
export const hint = [
  '第一块大金块，拉得像小金块一样快',
  '抓金块时，吸来附近一粒碎金',
  '第一次空钩，海鸥叼回一粒碎金',
]
export type Find = 0 | 1 | 2
type Bill = { loadout: Loadout; find?: Find }

export class Visit {
  readonly shop
  private bill?: Bill
  opened?: Find
  constructor(
    cash: number,
    powder = 0,
    private draw = Math.random
  ) {
    this.shop = shopAfter(1, cash, powder)
  }
  quote(basket: Supply[], box: boolean) {
    const next = checkout(this.shop, basket)
    if (!next || (box && next.cash < price)) return null
    if (box) next.cash -= price
    return next
  }
  pay(basket: Supply[], box: boolean) {
    if (this.bill) return this.bill
    const loadout = this.quote(basket, box)
    if (!loadout) return null
    if (box) this.opened ??= Math.floor(this.draw() * 3) as Find
    this.bill = { loadout, find: box ? this.opened : undefined }
    return this.bill
  }
  retry() {
    if (!this.bill) throw Error('Settle the counter before sailing')
    return new Bay(this.bill)
  }
  reselect() {
    this.bill = undefined // Original wallet, but an opened carton stays open.
  }
}

// A deterministic slice of the live third round. Emit events on real grip
// boundaries. No changes to hitboxes, level data, target, clock or token values.
export class Bay {
  readonly r: Round
  readonly find?: Find
  activated?: number
  delivered?: number
  shard?: Piece
  private fraction = 0
  private flightTicks = 0
  // Only this wrapper knows about a delivery after the base round has
  // frozen. A real implementation would settle it like the final bag.
  get verdict() {
    if (!this.r.done || (this.find === 2 && this.shard && this.delivered === undefined)) return undefined
    return this.r.qualified ? 'won' : 'lost'
  }
  constructor(bill: Bill) {
    this.r = new Round(2, undefined, bill.loadout)
    this.find = bill.find
  }
  advance(dt: number) {
    const r = this.r
    if (r.paused || dt <= 0) return
    this.fraction += dt * 240
    const ticks = Math.floor(this.fraction + 1e-8)
    this.fraction -= ticks
    for (let i = 0; i < ticks; i++) {
      if (this.r.done && this.verdict) break
      if (
        this.find === 2 &&
        this.activated !== undefined &&
        this.delivered === undefined &&
        this.shard &&
        ++this.flightTicks >= Math.ceil(1.34 * 240)
      ) {
        r.score += this.shard.points
        this.delivered = this.activated + this.flightTicks / 240
      }
      const before = r.phase
      r.advance(1 / 240)
      if (before === 'out' && r.phase === 'grip' && this.activated === undefined) this.contact()
    }
  }
  private contact() {
    const r = this.r,
      p = r.held
    if (this.find === 0 && p?.kind === 'large') {
      p.speed = new Round(2, undefined, r.loadout).pieces.find((q) => q.kind === 'small')!.speed
    } else if (this.find === 1 && p && ['large', 'gold', 'small'].includes(p.kind)) {
      const dist = (q: Piece) => Math.hypot(q.x - p.x, q.y - p.y)
      const chip = r.pieces.filter((q) => q.kind === 'chip' && dist(q) <= 260).sort((a, b) => dist(a) - dist(b))[0]
      if (!chip) return
      this.shard = chip
      p.points += chip.points
    } else if (this.find === 2 && !p) {
      const chip = r.pieces.filter((q) => q.kind === 'chip').sort((a, b) => a.x - b.x)[0]
      if (!chip) return
      this.shard = chip
    } else return
    if (this.shard) r.pieces.splice(r.pieces.indexOf(this.shard), 1)
    this.activated = r.time
  }
}

// All three casts can be made in V9. Only the player's input time changes.
export const casts = [52, 26, 104]
export function trial(find: Find) {
  const stop = new Visit(2150, 0, () => (find + 0.5) / 3)
  stop.pay([], true)
  return stop.retry()
}
