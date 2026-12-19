import { pen, type Pen } from './shores'
const red = '#d85d3f',
  cream = '#fff0cc',
  black = '#352a26'
export function crab(c: Pen, time: number, hiding: number) {
  const { group: g, oval, stroke: p } = pen(c, black)
  oval(-7, 1, 61, 6, '#653c252e')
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
    p('M-58 8Q-65 -3 -51 -14Q-53 -29 -34 -32Q-21 -59 5 -46Q28 -39 28 -5L23 6Q-9 15 -58 8Z', '#e8c19a', 3.3)
    p(
      'M-49 -14Q-39 -11 -41 7M-33 -33Q-21 -21 -24 8M-15 -34C-3 -52 22 -31 12 -15C5 -2 -11 -9 -8 -19Q-7 -25 1 -21',
      undefined,
      2.4,
      '#96634d'
    )
    p('M-21 -39L-16 -42M-24 -35L-20 -36', undefined, 3.5, cream)
    p('M-61 1Q-16 6 26 -5L25 5Q-24 20 -58 9Z', cream, 2.8)
  })
}
export const objects = ['小磁铁', '羽毛', '小鱼']
export const effects = [
  '捞到碎金，顺带吸起旁边的一粒。',
  '下一件重物，收线时轻如羽毛。',
  '海鸥吃了鱼，帮忙捎回一件小东西。',
]
export function gift(c: Pen, index: number) {
  const { stroke: p, oval, group: g } = pen(c, black)
  g(
    0,
    0,
    1,
    () => {
      if (index === 0) {
        p('M-45 -34L-20 -35L-21 10C-21 39 21 39 20 11L18 -36H44L45 9C47 71 -46 71 -46 8Z', '#d85842', 3.8)
        p('M-46 -17L-46 -36L-19 -36L-20 -16ZM18 -15L17 -37H44V-16Z', '#d6d6c4', 3.6)
        p('M-37 -4L-37 11L-33 20M-29 27L-26 29', undefined, 3.2, cream)
      } else if (index === 1) {
        p(
          'M-28 36Q-55 -3 -18 -26L-17 -16L-10 -34Q12 -46 48 -48Q43 -21 27 -2L9 1L21 6Q5 32 -28 36Z',
          '#fff9e9',
          3.7
        )
        p('M-40 52Q-12 6 26 -28M-11 11L-14 -5M4 -4L14 -5', undefined, 3.2)
      } else {
        p('M-58 -24L-27 -10Q14 -47 54 -3Q25 37 -25 10L-55 25L-49 0Z', '#86bebb', 3.4)
        p('M-23 3Q10 12 51 -5Q23 33 -23 9Z', cream, 0)
        p('M20 -17Q7 -5 19 14M0 -4l-18 2 13 8M-8 -22L5 -34L20 -21', undefined, 3.2)
        oval(31, -6, 3.6, 3.6, black)
      }
    },
    index === 0 ? -0.22 : index === 1 ? 0.07 : -0.14
  )
}
export function parcel(c: Pen, opening: number, index: number, time: number) {
  const { stroke: p, oval, group: g } = pen(c, black)
  const corner = '#e8bc84'
  oval(0, 4, 106, 10, '#74380f2f')
  p('M-85 -101L-52 -124L78 -123L95 -99L90 -3L-47 4L-84 -13Z', '#b48158', 3.6)
  p('M-46 -87L-86 -100L-53 -126L95 -100L90 -3L-47 4Z', corner, 3.3)
  p('M-48 -87L-88 -104L-60 -129L94 -101Z', '#785138', 3.5)
  if (opening > 0)
    g(
      4,
      -92 - 96 * opening,
      opening,
      () => {
        gift(c, index)
        p('M-43 -37L-56 -44M-33 -47L-41 -64M54 -18L72 -22M48 -32L59 -42', undefined, 5, '#bd5b34')
      },
      0.05 * Math.sin(3 * time)
    )
  p('M-47 -87L94 -102L91 -2L-46 3Z', corner, 3.5)
  p('M7 -93L35 -96L36 -60L28 -63L21 -57L15 -61L6 -55Z', '#f6d99d', 1.8, '#9d7451')
  p('M-71 -50L-61 -55M-74 -40L-62 -44M68 -18L82 -22', undefined, 2.3, '#7e563f')
  p('M-14 -62L53 -71L59 -13L-10 -6Z', '#fff3d7', 2.3)
  p('M7 -47C9 -68 46 -63 33 -43Q19 -37 23 -30', undefined, 6.4)
  oval(24, -21, 3.5, 4, black)
  if (opening < 0.85)
    g(
      -85,
      -100,
      1,
      () => {
        p('M-7 -6L23 -32L162 -38L187 -8L186 9L39 25L-8 10Z', '#c99562', 3.6)
        p('M-6 -8L21 -32L161 -38L187 -8L39 6Z', '#edc596', 3)
        p('M55 -34L85 -35L121 -2L93 1Z', '#f7ddaa', 1.9, '#86573d')
        p('M39 7L40 23', undefined, 2.7)
      },
      -opening * 1.68
    )
  else {
    p('M-47 -87L-87 -104L-121 -82L-79 -63Z', '#dbad73', 3.6)
    p('M-47 -87L94 -102L125 -77L-23 -63Z', '#f2cf96', 3.5)
  }
}
