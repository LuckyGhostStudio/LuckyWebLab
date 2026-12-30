import { type Ink, sheet } from './ink.ts'
export { revival } from '../difficulty.ts'

const layers = new WeakMap<Ink, { sprite: Ink; mask: Ink }>()

// Local coordinates relative to the feet. Leave room for a raised gun,
// a full somersault and the larger rear-view figure. Never read back pixels.
export function figure(b: Ink, outlined: boolean, draw: (layer: Ink) => void) {
  if (!outlined) return draw(b)
  const w = 80, h = 96, x = 40, y = 64
  let pair = layers.get(b)
  if (!pair) {
    pair = { sprite: sheet(w, h, b.scale), mask: sheet(w, h, b.scale) }
    pair.sprite.px = b.px
    layers.set(b, pair)
  }
  const { sprite, mask } = pair
  sprite.c.clearRect(0, 0, w, h)
  sprite.at(x, y)
  draw(sprite)
  sprite.end()

  mask.c.clearRect(0, 0, w, h)
  mask.stamp(sprite.canvas, 0, 0)
  mask.c.globalCompositeOperation = 'source-in'
  mask.block(0, 0, w, h, '#91fff5')
  mask.c.globalCompositeOperation = 'source-over'
  for (const d of [-1, 1]) {
    b.stamp(mask.canvas, -x + d, -y)
    b.stamp(mask.canvas, -x, -y + d)
  }
  b.stamp(sprite.canvas, -x, -y)
}
