// Frame numbers at 16 ms per frame. Only elapsed time and the cast button
// are supplied, without changing the pieces, the aim or the clock limit.
export const routes = [
  [35, 232, 340, 630],
  [19, 215, 529, 789, 1010, 1317, 1530, 1709],
  [12, 417, 667, 803, 1001, 1219, 1511, 1662],
  [154, 348, 519, 723, 1149, 1529, 1838],
  [98, 234, 398, 591, 910, 1142, 1402, 1647],
  [71, 214, 384, 713, 890, 1011, 1153, 1422],
  [152, 362, 562, 764, 882, 1032, 1363, 1570],
  [136, 217, 403, 527, 854, 1117, 1340, 1790],
]

// Alternate route. Only the fifth and seventh shores move their pieces.
export const replayRoutes = routes.slice()
replayRoutes[4] = [89, 453, 628, 786, 1015, 1171, 1279]
replayRoutes[6] = [90, 334, 546, 649, 816, 993, 1285, 1433, 1570]

// Day two uses the .5 control draw for bag weight and reward.
export const secondRoutes = [
  [120,213,597,826,1039],
  [142,335,467,561,833,914,1103,1339,1591],
  [111,180,307,558,842,1029,1253],
  [160,320,414,513,678,808],
  [17,194,291,367,578,887,1153,1445,1739,1935],
  [7,206,288,420,778,937,1100,1250,1723],
  [29,209,331,496,658,918,1183,1578],
  [29,198,326,433,505,702,976,1343,1614,1908],
]
