// Fixed 60 Hz keyboard / stick script with continuous fire. Signed duration
// gives horizontal motion, then aim straight up until the next jump.
export function shaftRoute(lift = false) {
  const commands = []
  for (const [frame, duration] of [
    [0, 29],
    ...(lift
      ? [
          [42, -32],
          [168, 30],
        ]
      : [
          [42, 20],
          [84, -22],
          [126, 22],
          [168, -22],
        ]),
    [210, 24],
    [326, 36],
    [368, 26],
    [410, -24],
    [452, 25],
    [494, -24],
    [536, 6],
    [584, -42],
    [626, -28],
    [668, 23],
    [710, -24],
    [752, 23],
    [794, 0],
    [842, 39],
    [884, 25],
    [926, -23],
    [968, 25],
    [1010, -26],
    [1052, -19],
  ]) {
    const keys = duration < 0 ? 'aw' : duration ? 'dw' : 'w'
    commands.push([frame, keys + 'k'], [frame + 1, keys])
    if (duration && Math.abs(duration) < 42) commands.push([frame + Math.abs(duration), 'w'])
  }
  const swap = lift ? 1233 : 1235
  return [
    ...commands,
    [1094, ''],
    [1154, 'aw'],
    [1170, 'w'],
    [swap, 'dw'],
    [swap + 32, 'w'],
    [swap + 90, 'aw'],
    [swap + 122, 'w'],
  ]
}

// Pulse gun only. Stay on the left for the valve, shoot the cell from mid-deck.
export const pumpRoute = [
  [0, 'a'],
  [16, 'w'],
  [128, 'a'],
  [143, 'w'],
  [159, 'd'],
  [174, 'w'],
  [258, 'd'],
  [274, 'w'],
  [313, 'a'],
  [329, 'w'],
]
