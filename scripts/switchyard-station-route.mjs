// Absolute input edges at 60 Hz. Hold fire throughout. Neither route
// needs a pickup. The optional supply run catches all five deliveries.
export function trainRoute(siding, supplies = false) {
  if (supplies && !siding) throw new Error('The supply replay takes the siding')
  const fork = supplies ? 1776 : 1802
  const light = supplies ? 2402 : siding ? 2365 : 2220
  const tunnel = light + (supplies ? 338 : 306)
  const exit = tunnel + 960
  const jump = (t, key = 's') => [
    [t, key + 'k'],
    [t + 1, key],
  ]
  return [
    [0, 'd'],
    [27, ''],
    [155, 'a'],
    [182, ''],
    ...(supplies
      ? [
          [404, 'd'],
          [430, 's'],
          [536, 'a'],
          [562, 's'],
          [664, 'a'],
          [690, 's'],
          [819, 'd'],
          [845, 's'],
          [944, 'd'],
          ...jump(965, 'd'),
          [970, 's'],
          ...jump(1108),
          [1134, 'a'],
          [1160, 's'],
        ]
      : [[404, 's'], ...jump(965), ...jump(1108)]),
    // Draw the first crate to the right. Break the left lock first.
    [1287, 'd'],
    [1308, 'a'],
    [1355, 's'],
    [1526, 'd'],
    [1578, 's'],
    ...(siding
      ? [
          [fork, ''],
          [supplies ? 2044 : 2031, 'a'],
          [supplies ? 2046 : 2033, ''],
          [supplies ? 2124 : 2096, 'a'],
          [supplies ? 2174 : 2146, ''],
        ]
      : [
          [fork, 'a'],
          [fork + 26, ''],
          [fork + 168, 'a'],
          [fork + 194, ''],
        ]),
    [light, 'd'],
    [light + 50, 's'],
    ...jump(light + 132),
    [tunnel, 'a'],
    [tunnel + 24, 's'],
    ...(supplies
      ? [
          [tunnel + 95, 'a'],
          ...jump(tunnel + 116, 'a'),
          [tunnel + 119, 's'],
          ...jump(tunnel + 259),
          [tunnel + 262, 'd'],
          [tunnel + 286, 's'],
        ]
      : [...jump(tunnel + 116), ...jump(tunnel + 259)]),
    ...jump(tunnel + 305),
    ...jump(tunnel + 432),
    ...(supplies
      ? [
          [tunnel + 470, 'd'],
          [tunnel + 495, 's'],
          ...jump(tunnel + 574),
          [tunnel + 665, 'a'],
          [tunnel + 690, 's'],
        ]
      : jump(tunnel + 574)),
    ...jump(tunnel + 760),
    ...jump(tunnel + 901),
    ...[141, 351, 561].flatMap((t) => jump(exit + t)),
    [exit + 730, ''],
  ]
}
