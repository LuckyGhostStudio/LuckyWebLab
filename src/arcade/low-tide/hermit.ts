import type { Hermit } from './game'
import { pen, type Pen } from './shores'
const red = '#d85d3f',
  cream = '#fff0cc',
  black = '#352a26'
function shell(c: Pen, time: number, hiding: number, jade: boolean) {
  const { group: g, oval, stroke: p } = pen(c, black)
  oval(-7, 9, 61, 6, '#653c252e')
  const step = Math.sin(time * 13),
    high = 1 - hiding
  // Three pairs of jointed feet take alternating steps under a rigid shell.
  if (high > 0.05)
    g(0, -2, 1, () => {
      c.scale(0.3 + 0.7 * high, high)
      for (let i = 0; i < 3; i++) {
        const s = i % 2 === 0 ? step : -step
        g(
          -29 + i * 20,
          -17,
          1,
          () => {
            p('M-8 1Q-6 17 9 18Q5 11 7 -3Z', red, 2.7)
          },
          s * 0.39
        )
      }
    })
  g(-3, -16 - (6 + Math.abs(step) * 3) * high, 1, () => {
    if (high > 0.05)
      g(1, 4, 1, () => {
        c.scale(high, high)
        p('M-26 3Q-9 -21 35 -15L50 -10Q51 -1 42 9Q16 20 -22 12Z', red, 3)
        for (const x of [30, 48])
          g(
            x,
            -7,
            1,
            () => {
              p('M-2 0L-4 -13L1 -15L3 -2Z', red)
              oval(0, -18, 6, 8, '#fff9e5', 2.4)
              oval(2, -18, 3.4, 4, black)
            },
            0.04 * Math.cos(time * 4 + x)
          )
        g(
          42,
          4,
          1,
          () => {
            p('M-3 3Q7 -16 22 -10L16 -2L26 -1Q18 17 5 12Z', '#ed7755', 2.8)
            p('M6 -3L10 -6', undefined, 2, cream)
          },
          -0.25 + 0.32 * Math.sin(time * 5)
        )
      })
    p('M-58 8Q-65 -3 -51 -14Q-53 -29 -34 -32Q-21 -59 5 -46Q28 -39 28 -5L23 6Q-9 15 -58 8Z', jade ? '#89b9b2' : '#e8c19a', 3.3)
    p(
      'M-49 -14Q-39 -11 -41 7M-33 -33Q-21 -21 -24 8M-15 -34C-3 -52 22 -31 12 -15C5 -2 -11 -9 -8 -19Q-7 -25 1 -21',
      undefined,
      2.4,
      jade ? '#3d6969' : '#96634d'
    )
    p('M-21 -39L-16 -42M-24 -35L-20 -36', undefined, 3.5, cream)
    p('M-61 1Q-16 6 26 -5L25 5Q-24 20 -58 9Z', cream, 2.8)
  })
}

// The load hooks off the shell. The crab ducks, then burrows under the sand.
export function hermit(c: Pen, crab: Hermit, now: number, jade: boolean) {
  const since = now - (crab.caughtAt ?? Infinity)
  if (since >= 1.05) return
  const tuck = Math.max(0, Math.min(1, since / .19))
  const dig = Math.max(0, Math.min(1, (since - .34) / .54))
  c.save()
  c.translate(crab.x, crab.y + 71)
  c.scale(crab.facesLeft ? -.79 : .79, .79)
  c.save()
  if (dig) {
    c.beginPath()
    c.rect(-100, -105, 200, 116)
    c.clip()
    c.translate(Math.sin(35 * since) * 3, 66 * dig * dig)
  }
  shell(c, crab.time, tuck, jade)
  c.restore()
  if (dig) {
    c.globalAlpha = Math.min(1, (1.05 - since) * 6)
    const { oval } = pen(c)
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const t = Math.max(0, Math.min(1, 2 * dig - i * .31))
        oval(sign * (26 + 48 * t), 10 - (78 + i * 17) * t * (1 - t), 4, 3, '#d9b68b', 1.3, '#926647')
      }
    }
  }
  c.restore()
}
