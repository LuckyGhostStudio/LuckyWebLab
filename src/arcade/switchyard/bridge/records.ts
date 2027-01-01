import { hz } from '../world.ts'
import type { Score } from './campaign.ts'

export function duration(ticks: number) {
  const seconds = Math.floor(ticks / hz)
  const two = (value: number) => String(value).padStart(2, '0')
  return two(Math.floor(seconds / 60)) + ':' + two(seconds % 60) + '.' + two(Math.floor(ticks % hz * 100 / hz))
}

function valid(s: Score) {
  return s && [s.continuesUsed, s.deaths, s.ticks, s.kills].every(n => Number.isSafeInteger(n) && n >= 0)
    && s.ticks > 0 && s.deaths >= s.continuesUsed
}

function better(a: Score, b: Score) {
  return (a.continuesUsed - b.continuesUsed || a.deaths - b.deaths || a.ticks - b.ticks) < 0
}

// The offline HTML may run with an opaque origin. Keep its best runs for
// the life of the tab even when accessing localStorage itself throws.
export function scoreBook(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage) {
  const memory = new Map<string, Score>()
  const key = (easy: boolean) => 'rust-sea.best.v1.' + (easy ? 'easy' : 'classic')
  function read(easy: boolean) {
    const id = key(easy)
    const local = memory.get(id)
    try {
      const saved = JSON.parse(storage().getItem(id) ?? 'null')
      if (valid(saved) && (!local || better(saved, local))) return saved as Score
    } catch { /* Unavailable or damaged storage. */ }
    return local
  }
  function submit(easy: boolean, score: Score) {
    const best = read(easy)
    if (best && !better(score, best)) return 'unchanged'
    const id = key(easy)
    try {
      storage().setItem(id, JSON.stringify(score))
      memory.delete(id)
      return best ? 'improved' : 'first'
    } catch {
      memory.set(id, score)
      return 'temporary'
    }
  }
  return { read, submit }
}
