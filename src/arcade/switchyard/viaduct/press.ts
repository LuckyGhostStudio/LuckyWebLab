import { clamp } from '../world.ts'

// A single pose drives the drop, collision and the projected landing mark.
// Once the ratchet clicks, even a turn or a jump cannot retarget this stroke.
export class Press {
  x: number
  frame = 0
  lock: number
  impact: number
  constructor(x: number, fast: boolean) {
    this.x = x
    this.lock = fast ? 16 : 22
    this.impact = fast ? 46 : 58
  }
  get locked() {
    return this.frame >= this.lock
  }
  get striking() {
    return this.frame >= this.impact && this.frame < this.impact + 12
  }
  get done() {
    return this.frame >= this.impact + 29
  }
  get reach() {
    const s = this.frame - this.impact
    if (s < 0) return Math.pow(clamp(1 + s / 10, 0, 1), 2)
    return 1 - clamp((s - 11) / 17, 0, 1)
  }
  get slide() {
    return Math.min(1, this.frame / 14, Math.max(0, (this.impact + 29 - this.frame) / 16))
  }
  advance(target: number) {
    if (!this.locked) this.x = target
    this.frame++
  }
  hits(x: number, y: number, deck: number) {
    return this.striking && Math.abs(x - this.x) < 20 && y > deck - 96 && y <= deck + 12
  }
}
