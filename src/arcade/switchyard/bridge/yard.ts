// Shared timings for the animated tells and the bullets that follow.
import { bot, type Bot, type Deck } from '../world.ts'

export const railHeight = 48
export const railShot = 41
export const dropTicks = 24
export const railRound = { vx: -2.45, vy: 1.16 }
export const hatchShot = 44
export const hatchPeriod = 145
export const hatchOpen = (e: Bot) =>
  e.active && e.timer % hatchPeriod >= hatchShot && e.timer % hatchPeriod < hatchShot + 56

// Each squad has its own finite queue. Walking backwards cannot reset it.
// Use the actual platform lip for takeoff, even if a platform is resized.
const doorOffset = 56
export class Squad {
  readonly deck: Deck
  age = 0
  constructor(deck: Deck) {
    this.deck = deck
  }
  get door() {
    return this.deck.x + doorOffset
  }
  advance(x: number) {
    const distance = this.door - x
    if (distance > 310 || this.age > 110) return
    if (distance < 80) {
      this.age = 111
      return
    }
    // A pair, plus a single reinforcement only if the player stays in this bay.
    const now = this.age++
    if (now !== 0 && now !== 22 && !(now === 110 && distance > 185)) return
    const runner = bot(this.door, this.deck.y - 13, 'runner')
    runner.active = true
    runner.timer = 0
    return runner
  }
}

export function rush(e: Bot, ground: number) {
  e.x -= 1.78
  if (e.x >= e.anchor - doorOffset + 28) return
  e.timer++
  // Hop off the lip, then land at ground level. Never teleport onto the player.
  e.y = Math.min(ground - 13, e.base - 1.42 * e.timer + 0.145 * e.timer ** 2)
}
