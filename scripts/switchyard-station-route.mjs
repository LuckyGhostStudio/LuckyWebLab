// Absolute frame numbers. Start with the pulse rifle, holding fire.
// Duck under the aimed shots and jump early enough to land before the next one.
export function trainRoute(siding) {
  const light = siding ? 988 : 822
  const exit = light + 306
  return [
    [0, 'd'],
    [27, ''],
    [155, 'a'],
    [182, ''],
    ...(siding
      ? [
          [404, 'd'],
          [430, ''],
          [654, 'a'],
          [656, ''],
          [719, 'a'],
          [769, ''],
        ]
      : [
          [572, 'a'],
          [598, ''],
        ]),
    [light, 'd'],
    [light + 50, 's'],
    [light + 132, 'sk'],
    [light + 133, 's'],
    [exit, 'a'],
    [exit + 24, 's'],
    ...[141, 351, 561].flatMap((t) => [
      [exit + t, 'sk'],
      [exit + t + 1, 's'],
    ]),
    [exit + 712, ''],
  ]
}
