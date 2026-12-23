import { dayTwo, dayTwoStart, shopAfter, stages, type Route } from './game'
import { checkout, type Gift, type Offer, type Supply, type Wallet } from './supplies'

export type Day = 1 | 2
export type Checkpoint = {
  index: number
  route: Route
  wallet: Wallet // Always before shopping, including a re-selection after failure.
  opened?: Gift
  basket: Supply[]
  place: 'shop' | 'read' | 'play' | 'lost'
}
export type Bookmarks = Partial<Record<Day, Checkpoint & { at: number }>>

export const dayOf = (index: number): Day => index < dayTwoStart ? 1 : 2
export const shore = (point: Checkpoint) => point.index - (dayOf(point.index) === 1 ? 0 : dayTwoStart)
export const chapter = (day: Day) => day === 1 ? stages : dayTwo
export function counter(point: Checkpoint): Offer {
  return { ...shopAfter(point.index - 1, point.wallet.cash, point.wallet.powder), opened: point.opened }
}

// Never let a damaged or outdated record select a trial, roll a new parcel,
// unlock a day, or inject a paid balance. Rebuild the order from today's stock.
function decode(raw: string | null, day: Day, route: Route | null): Bookmarks[Day] {
  if (!raw || (day === 2 && !route)) return
  try {
    const p = JSON.parse(raw)
    if (!p || p.day !== day || !Number.isSafeInteger(p.at) || p.at <= 0 ||
      !Number.isInteger(p.index) || dayOf(p.index) !== day ||
      p.route !== (day === 1 && route ? route : 'original')) return
    const i = shore(p)
    const list = chapter(day)
    if (i < 1 || i >= list.length || !p.wallet ||
      !Number.isSafeInteger(p.wallet.cash) || p.wallet.cash < list[i-1].target || p.wallet.cash > 99999 ||
      !Number.isSafeInteger(p.wallet.powder) || p.wallet.powder < 0 || p.wallet.powder > 99 ||
      !['shop','read','play','lost'].includes(p.place) ||
      !Array.isArray(p.basket) || p.basket.length > 4) return
    const shop = counter(p)
    if (p.opened !== undefined && (!['feather','fish'].includes(p.opened) || !shop.items.includes('parcel'))) return
    if (p.place === 'shop' && p.basket.length) return
    if (p.place === 'read' && !p.basket.includes('parcel')) return
    if (p.basket.includes('parcel') && !p.opened) return
    if (checkout(shop, p.basket) === null) return
    return p
  } catch { return }
}

const key = (day: Day) => 'low-tide.resume.v1.' + day
export const routeKey = 'low-tide.next-route.v1'
export const moonKey = 'low-tide.moon.v1'

// The in-memory fallback survives navigation within this page. A trial has
// its own journal and never reads or writes the ordinary checkpoints.
const volatile = new Map<string, string>()
export function readItem(name: string) {
  if (volatile.has(name)) return volatile.get(name)!
  try { return localStorage.getItem(name) } catch { return null }
}
function writeItem(name: string, raw: string) {
  try {
    localStorage.setItem(name, raw)
    volatile.delete(name)
    return true
  } catch {
    volatile.set(name, raw)
    return false
  }
}

export class Journal {
  private seen: Record<Day, string | null> = { 1: null, 2: null }
  constructor(private readonly preview: boolean) {}

  // Take a snapshot when opening the book, not during an active trip.
  open(route: Route | null): Bookmarks {
    if (this.preview) return {}
    this.seen = { 1: readItem(key(1)), 2: readItem(key(2)) }
    return { 1: decode(this.seen[1], 1, route), 2: decode(this.seen[2], 2, route) }
  }

  write(day: Day, point: Checkpoint | null, completed?: Route | 'complete') {
    if (this.preview) return
    const name = key(day)
    // A closed trip leaves a revision, so an older tab cannot resurrect it.
    if (readItem(name) !== this.seen[day]) return 'stale'
    const raw = JSON.stringify({ ...point, day, at: Date.now(), revision: performance.now() })
    this.seen[day] = raw
    const persisted = writeItem(name, raw)
    const marked = !completed || writeItem(day === 1 ? routeKey : moonKey, completed)
    if (!persisted || !marked) return 'memory'
  }
}
