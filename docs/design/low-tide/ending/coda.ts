import { coda as play } from '../../../../src/arcade/low-tide/coda'

// The standalone listening study has its own volume bus.
export function coda(ctx: AudioContext) {
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  return { bus, sea: play(ctx, bus) }
}
