import { type Ink, PI, cos, sin, random, sheet } from '../trial/ink.ts'
import { plume } from './steam.ts'
import { room } from './stage.ts'

// A single continuous backdrop, anchored to the level. Positions here are on
// the distant rail, moving 2 pixels for every 5 on the playable deck.
const start = 870,
  speed = 0.4
const navy = '#222339',
  iron = '#474456',
  sun = '#f29a61',
  rust = '#934940',
  brass = '#bc7051'

function rail(b: Ink, x: number, y: number, w: number) {
  b.block(x, y, w, 1, iron)
  b.block(x, y + 4, w, 1, iron)
  for (let u = 0; u < w; u += 9) b.block(x + u, y, 1, 9, iron)
}

function sunset(b: Ink) {
  const dice = random(197)
  b.block(start, 0, 1600, 212, b.shade(0, 150, '#343458', '#85506a', '#ef815b', '#ffbf76', '#90526a'))
  // Broken, wind-swept cloud banks above the repair slips.
  for (let n = 0; n < 54; n++) {
    const x = start + dice() * 1440,
      y = dice() * 94 - 15
    const w = 30 + dice() * 132
    let ripple = 0
    for (let i = 0; i < w; i++) {
      ripple = 0.87 * ripple + dice() * 2.6 - 1.35
      const v = y - i * 0.17 + ripple,
        h = sin((PI * i) / w) * (4 + sin(i * 0.15) + dice() * 4)
      b.block(x + i, v, 1, h + 2, '#ffad716e')
      b.block(x + i, v, 1, h, '#643f5680')
      if (dice() < 0.26) b.block(x + i, v + h + 3, 3, 1, '#ffba836e')
    }
  }
  b.block(start, 134, 1600, 78, b.shade(134, 78, '#ae6970', '#534563', '#2b354f'))
  for (let x = start; x < 2400; x += 7) {
    const h = dice() * 20
    b.block(x, 134 - h, 10, h, '#6d455dad')
    if (dice() < 0.19) b.block(x, 112 - h, 3, h + 22, '#704961')
  }
  for (let n = 0; n < 780; n++) b.block(start + dice() * 1550, 135 + dice() * 70, dice() * 21, 1, '#ffb47249')
  for (const x of [972, 1221, 1450, 1592, 1870, 2010, 2133, 2254]) {
    const y = 69 + dice() * 29
    b.block(x - 4, y, 10, 136 - y, '#684258')
    b.block(x - 11, y, 25, 10, '#684258')
    b.bar(x, y + 2, x + 85, y - 46, 1, '#684258')
    b.bar(x, y + 7, x + 85, y - 41, 1, '#684258')
    for (let i = 0; i < 85; i += 6)
      b.bar(x + i, y + 2 - i * 0.565, x + i + 2, y + 6 - i * 0.565, 1, '#684258')
    b.bar(x + 6, y - 25, x + 85, y - 46, 1, '#684258')
    b.bar(x + 6, y - 25, x - 8, y, 2, '#684258')
    b.bar(x + 6, y - 25, x + 5, y + 2, 2, '#684258')
    b.block(x + 84, y - 46, 1, 63, '#684258')
    b.block(x + 82, y + 16, 5, 6, '#684258')
  }
}

function freight(b: Ink, x: number, y: number, c: string) {
  b.block(x, y, 55, 24, navy)
  b.block(x + 1, y + 1, 53, 21, c)
  for (let u = 4; u < 52; u += 4) {
    b.block(x + u, y + 4, 2, 16, '#1a19396b')
    b.block(x + u + 2, y + 4, 1, 16, '#ffe59424')
  }
  b.block(x + 1, y + 1, 53, 1, '#ffbd8566')
  b.block(x + 4, y + 4, 8, 4, '#d1986c')
}

function freighter(b: Ink) {
  const dice = random(780)
  // Bridge, bridge wings, funnel and radio aerials.
  for (const x of [1048, 1312, 1350]) {
    b.block(x, 14, 3, 90, navy)
    b.block(x - 9, 26, 21, 2, navy)
    b.bar(x, 20, x + 28, 88, 1, iron)
    b.bar(x, 16, x - 32, 84, 1, iron)
    b.block(x - 1, 12, 5, 2, sun)
  }
  b.bar(1049, 22, 1170, 48, 1, navy)
  b.bar(1170, 48, 1313, 19, 1, navy)
  b.poly(navy, [1383, 93, 1383, 33, 1414, 33, 1428, 93])
  b.block(1384, 40, 30, 15, rust)
  b.block(1385, 44, 30, 4, brass)
  for (let j = 0; j < 3; j++) {
    const x = 1290 - j * 6,
      y = 37 + j * 18
    b.block(x - 3, y, 81, 22, navy)
    b.block(x, y + 2, 67, 15, j === 0 ? '#da9571' : '#ad6f5e')
    b.block(x + 1, y + 3, 65, 4, iron)
    for (let i = 0; i < 8; i++) b.block(x + 4 + i * 8, y + 5, 5, 5, dice() > 0.77 ? '#ffd185' : navy)
    b.block(x + 4, y + 12, 58, 1, '#76474b')
    b.block(x - 5, y, 85, 1, sun)
    rail(b, x - 4, y - 7, 80)
  }
  for (let i = 0; i < 8; i++) {
    const x = 1070 + i * 57
    for (let j = 0; j < [1, 2, 1, 1, 0, 0, 1, 1][i]; j++)
      freight(b, x, 75 - j * 24, [rust, '#51576a', '#635066'][i % 3])
  }
  rail(b, 978, 67, 88)
  rail(b, 1070, 87, 465)
  // Raked bow and the exposed red waterline.
  b.poly(navy, [971, 74, 1067, 74, 1082, 92, 1539, 92, 1518, 158, 1027, 158, 1014, 129])
  b.poly('#653b46', [979, 79, 1060, 79, 1070, 96, 1025, 137])
  b.poly('#a94838', [1007, 122, 1038, 140, 1524, 140, 1517, 158, 1027, 158])
  b.bar(973, 75, 1066, 75, 2, sun)
  b.bar(975, 77, 1027, 154, 2, brass)
  b.block(1080, 92, 459, 3, brass)
  for (let x = 1040; x < 1510; x += 5) {
    const y = 99 + dice() * 38
    b.block(x, y, 3, 2 + dice() * 15, '#c766463b')
    if (x % 20 === 0) b.block(x, 102, 1, 48, '#e9986338')
    if (x % 15 === 0) b.block(x, 99, 5, 3, dice() < 0.32 ? '#daa166' : iron)
  }
  for (let x = 1080; x < 1505; x += 67) b.block(x, 121, 54, 1, iron)
  for (const x of [1005, 1025, 1045]) {
    b.oval(x, 86, 6, 4, brass)
    b.oval(x + 1, 86, 5, 3, navy)
  }
  for (let i = 0; i < 18; i++) {
    b.oval(1005 - i * 1.1, 86 + i * 4, i % 2 ? 3 : 2, 3, navy)
    b.block(1003 - i * 1.1, 85 + i * 4, 1, 2, brass)
  }
  for (let i = 0; i < 8; i++) b.block(1032, 125 + i * 3, i % 2 ? 3 : 7, 1, '#f7b283')
  for (let i = 0; i < 240; i++)
    b.block(1000 + dice() * 535, 157 + dice() * 24, 3 + dice() * 13, 1, i % 3 ? '#40334a' : '#c96f5e')
}

function propeller() {
  const b = sheet(128, 128, 1)
  b.at(64, 64)
  for (let i = 0; i < 5; i++) {
    b.c.rotate((PI * 2) / 5)
    b.poly(
      navy,
      [-10, -6, -15, -18, -17, -30, -11, -45, 1, -54, 17, -57, 29, -51, 31, -42, 22, -29, 6, -15, 5, -7],
    )
    b.poly(
      '#884544',
      [-8, -6, -13, -18, -15, -30, -9, -44, 1, -52, 17, -55, 27, -50, 29, -42, 20, -30, 4, -15, 4, -5],
    )
    b.poly('#ce7550', [-13, -24, -9, -42, 2, -51, 16, -54, 26, -50, 2, -44, -8, -34])
    b.bar(4, -51, 16, -54, 2, '#ffbe79')
    b.poly('#502f40', [-9, -17, -11, -30, -6, -38, -1, -27, 14, -23, 3, -11])
    for (let j = 0; j < 6; j++) b.bar(-8 + j * 3, -32 - j, 1 + j * 3, -27 - j, 1, '#ffab653d')
  }
  for (const [r, c] of [
    [18, navy],
    [16, sun],
    [14, rust],
    [10, navy],
    [6, iron],
  ] as const)
    b.oval(0, 0, r, r, c)
  for (let i = 0; i < 10; i++) b.block(12 * cos(i * 0.628), 12 * sin(i * 0.628), 2, 2, '#e09960')
  b.end()
  b.c.globalCompositeOperation = 'source-atop'
  b.block(0, 0, 128, 128, b.shade(0, 128, '#4f436012', '#89566448', '#51445c71'))
  return b.canvas
}

function gantry(b: Ink) {
  for (const x of [1540, 1930, 2250]) {
    for (const d of [-1, 1]) {
      b.bar(x, 19, x + d * 39, 161, 14, navy)
      b.bar(x, 19, x + d * 39, 161, 9, '#884344')
      b.bar(x - 4, 19, x + d * 39 - 5, 161, 2, brass)
      b.bar(x + d * 10, 56, x + d * 56, 14, 7, navy)
    }
    for (let j = 0; j < 6; j++) b.bar(x - 12 - 3 * j, 62 + 14 * j, x + 16 + 3 * j, 76 + 14 * j, 4, navy)
    b.block(x - 39, 128, 80, 15, navy)
    rail(b, x - 37, 121, 77)
  }
  for (const x of [1601, 1971, 2050, 2182]) {
    b.block(x, 14, 2, 44, navy)
    b.block(x + 6, 14, 2, 44, navy)
    b.block(x - 3, 52, 14, 9, navy)
    b.block(x - 2, 53, 11, 3, rust)
    if (x < 2000) b.bar(x + 3, 61, x + 3, 72, 3, navy)
  }
  // A suspended cross-section with the outer plating stripped down to ribs.
  b.poly(navy, [2017, 63, 2220, 63, 2186, 131, 2056, 131])
  b.poly('#6c3945', [2022, 66, 2214, 66, 2182, 126, 2060, 126])
  for (let i = -4; i <= 4; i++) {
    const x = 2119 + i * 22
    b.bar(x, 66, x - i * 7, 122, 9, navy)
    b.bar(x - 4, 66, x - i * 7 - 4, 122, 2, brass)
  }
  for (const y of [67, 91, 119]) b.block(2020 + (y - 67) * 0.51, y, 198 - (y - 67), 4, navy)
  b.block(2016, 62, 207, 2, sun)
  for (let x = 2033; x < 2214; x += 15) {
    b.block(x, 63, 1, 4, iron)
    b.block(x + 1, 66, 3, 1, brass)
    b.block(x + 3, 71, 2, 5, iron)
  }
  b.block(1466, 0, 880, 22, navy)
  for (let x = 1472; x < 2320; x += 22) {
    b.bar(x, 18, x + 16, 3, 6, rust)
    b.bar(x - 1, 16, x + 14, 2, 1, brass)
    b.block(x, 20, 12, 1, brass)
  }
  for (const x of [1500, 1780, 1850, 2081, 2212]) {
    b.block(x - 13, 13, 27, 16, navy)
    b.block(x - 11, 15, 23, 8, iron)
    b.block(x - 9, 24, 19, 2, sun)
  }
}

const fans = [2385, 2690, 2988]

function rotor() {
  const b = sheet(100, 100, 1)
  b.at(50, 50)
  b.oval(0, 0, 49, 49, '#85aeb9')
  for (let j = 0; j < 12; j++) {
    b.c.rotate(PI / 6)
    b.poly('#2d394e', [-5, 0, -12, -20, -11, -45, 4, -47, 2, -29, 8, -9])
    b.bar(-10, -44, -10, -27, 2, '#526478')
  }
  b.end()
  return b.canvas
}

// Two slings with fixed upper ends. The hoist takes up slack and the
// suspended load follows a short arc, with very little torsion at the hub.
function hoist(b: Ink, wheel: HTMLCanvasElement, t: number) {
  const swing = 0.109 * sin(t * 0.031)
  const length = 68 - 5 * cos(t * 0.019)
  const x = Math.round(1815 + length * sin(swing)),
    y = Math.round(27 + length * cos(swing))
  for (const sign of [-1, 1]) {
    const hook = 1815 + sign * 35
    for (const offset of [-3, 3]) {
      b.bar(hook + offset, 27, x + offset, y, 2, navy)
      b.bar(hook + offset, 27, x + offset, y, 1, '#93635b')
    }
    b.oval(hook, 24, 5, 5, navy)
    b.block(hook - 2, 23, 4, 2, brass)
  }
  b.at(x, y)
  b.c.rotate(-swing * 0.46)
  b.stamp(wheel, -64, -64)
  b.end()
}

// Cutting torch follows the top seam. Gold filings are small, fall in
// short arcs on the far side of the hull and never use the live-round red.
function cutting(b: Ink, t: number) {
  const pass = t % 304
  const travel = pass <= 204 ? pass / 204 : (304 - pass) / 100
  b.at(2067 + travel * 96, 63)
  // Cutter slides back along the overhead beam with the torch off.
  b.block(-10, -46, 20, 12, navy)
  b.block(-7, -42, 14, 5, rust)
  b.block(-4, -34, 7, 23, navy)
  b.block(-3, -33, 2, 20, brass)
  b.block(-6, -17, 11, 7, iron)
  b.block(-2, -10, 4, 8, navy)
  if (pass > 204) return b.end()
  b.c.globalAlpha = Math.min(1, pass / 12, (204 - pass) / 12)
  b.oval(0, 0, 7 + sin(t * 1.3) * 2, 5, '#84f5ff40')
  b.block(-3, -1, 7, 1, '#aee9ee')
  b.block(-1, -2, 2, 4, '#d3efec')
  for (let j = 0; j < 12; j++) {
    const age = (t + 7 * j) % 25
    const v = sin(j * 6.93) * 1.4 - 0.53
    const y = age * (0.088 * age - 0.6 * (j % 3))
    b.block(age * v, y, 1, age > 15 ? 2 : 1, age < 10 ? '#ffcf81' : '#d87f479c')
  }
  b.end()
}

function steamLines(b: Ink, left: number, t: number) {
  for (let x = 2296; x < 3100; x += 151) {
    if (x < left - 64 || x > left + 490) continue
    const y = 46 + (x % 3) * 18
    b.block(x - 10, y - 4, 17, 8, navy)
    b.block(x - 10, y - 3, 15, 4, brass)
    b.block(x + 2, y - 5, 4, 10, navy)
    b.block(x + 3, y - 4, 1, 7, '#a07c6d')
    plume(b, x + 6, y, t + 17 * x, 1)
  }
}

function vents(b: Ink) {
  b.block(2280, 0, 1100, 212, b.shade(0, 200, '#121c34', '#325070', '#4f566a', '#1e2336'))
  // Transom windows and a bank of extractor fans. Pools of cold light
  // are restricted to the background, leaving the warm platform rims intact.
  for (let x = 2285; x < 3210; x += 76) {
    b.block(x, 17, 67, 94, navy)
    b.block(x + 3, 21, 61, 87, b.shade(20, 84, '#22415e', '#84b5ba', '#3a657b', '#27344c'))
    for (let j = 1; j < 6; j++) b.block(x + 3 + j * 10, 20, 2, 92, '#27334c')
    for (let j = 1; j < 5; j++) b.block(x + 2, 20 + j * 18, 63, 3, '#293047')
    b.block(x - 5, 0, 7, 170, navy)
    b.bar(x, 55, x + 27, 9, 6, navy)
    b.block(x + 4, 13, 23, 2, '#9bbabf')
    b.poly('#b2f4ff14', [x + 11, 18, x + 40, 18, x - 7, 134, x - 63, 134])
  }
  for (const x of fans) {
    b.at(x, 72)
    for (const [r, c] of [
      [63, navy],
      [59, iron],
      [56, '#15233b'],
      [51, '#50899c'],
    ] as const)
      b.oval(0, 0, r, r, c)
    // The fan turns behind the fixed guard, pipework and light shafts.
    b.c.globalCompositeOperation = 'destination-out'
    b.oval(0, 0, 47, 47, navy)
    b.c.globalCompositeOperation = 'source-over'
    for (let j = 0; j < 12; j++) {
      b.c.rotate(PI / 6)
      b.block(0, -59, 3, 3, '#81929d')
    }
    b.oval(0, 0, 17, 17, navy)
    b.oval(0, 0, 12, 12, iron)
    b.oval(0, 0, 8, 8, navy)
    for (let j = -4; j <= 4; j++) {
      const w = Math.sqrt(52 ** 2 - (j * 10) ** 2)
      b.block(-w, 10 * j, w * 2, 2, '#1824389c')
    }
    b.end()
  }
  for (let x = 2255; x < 3230; x += 151) {
    for (let dx = 0; dx < 35; dx += 14) {
      b.block(x + dx, 0, 13, 170, navy)
      b.block(x + dx + 1, 0, 9, 170, rust)
      b.block(x + dx + 2, 0, 3, 170, brass)
      for (let y = 0; y < 170; y += 30) b.block(x + dx - 1, y, 15, 5, iron)
    }
  }
  for (let x = 2279; x < 3200; x += 152) {
    b.block(x, 121, 114, 74, navy)
    b.block(x + 2, 124, 110, 60, b.shade(124, 60, '#c65335', '#773243', '#322740'))
    for (let j = 1; j < 13; j++) b.block(x + j * 9, 123, 5, 61, navy)
    rail(b, x, 113, 114)
  }
  b.block(2275, 0, 980, 11, navy)
}

function panorama() {
  const width = Math.ceil(room * speed) + 490 - start
  const b = sheet(width, 212, 1)
  b.at(-start, 0)
  sunset(b)
  freighter(b)
  gantry(b)
  vents(b)
  // A few closer rows frame the ship and the salvage crane.
  for (let i = 0; i < 22; i++) {
    const x = 982 + i * 59
    for (let j = 0; j < 1 + Math.round(1.1 + sin(i * 1.61) + cos(i * 0.67)); j++)
      freight(b, x, 179 - j * 24, [iron, '#494863', '#803f40', '#375368'][(i + j) % 4])
  }
  // Pale scuffs and dark seams break up the broad painted steel plates.
  const dice = random(521)
  for (let i = 0; i < 4800; i++) {
    const x = 955 + dice() * 2100,
      y = 36 + dice() * 150
    b.block(x, y, dice() * 5, 1, i % 2 ? '#ffc48825' : '#1417312e')
  }
  for (const x of [2320, 2607, 2812]) {
    b.poly('#91e5ff14', [x, 10, x + 64, 10, x - 43, 169, x - 163, 169])
    b.poly('#8ce3fa14', [x + 75, 10, x + 83, 10, x - 18, 169, x - 31, 169])
  }
  const haze = b.shade(36, 156, '#51517600', '#72597633', '#735b6b70', '#30284333')
  b.block(start, 36, width, 156, haze)
  const blend = b.c.createLinearGradient(start, 0, 978, 0)
  blend.addColorStop(0, '#0000')
  blend.addColorStop(1, '#000')
  b.c.globalCompositeOperation = 'destination-in'
  b.block(start, 0, width, 212, blend)
  b.end()
  return b.canvas
}

export function shipyard() {
  let strip: HTMLCanvasElement | undefined
  const blades = rotor(),
    wheel = propeller()
  return (b: Ink, camera: number, t: number) => {
    const left = Math.round(camera * speed) - start
    strip ??= panorama()
    if (left <= -480) return
    const x = Math.max(0, left),
      dest = Math.max(0, -left)
    const edge = left + start
    for (const fan of fans) {
      if (fan < edge - 50 || fan > edge + 530) continue
      b.at(fan - edge, 72)
      b.c.rotate(t * (fan === fans[1] ? -0.016 : 0.019))
      b.stamp(blades, -50, -50)
      b.end()
    }
    b.c.drawImage(strip, x, 0, 480 - dest, 212, dest, 0, 480 - dest, 212)
    b.at(-edge, 0)
    if (edge > 880 && edge < 1420) plume(b, 1397, 31, t, -1, true)
    if (edge > 1260 && edge < 1882) hoist(b, wheel, t)
    if (edge > 1540 && edge < 2210) cutting(b, t)
    if (edge > 1790) steamLines(b, edge, t)
    b.end()
  }
}

// The wet lower deck gradually becomes a closed machine bed. These plates
// are baked with the existing trusses, below all collision surfaces.
export function foundations(b: Ink) {
  const dice = random(505)
  for (let x = 3456; x < room + 500; x += 128) {
    const indoor = x >= 5504
    b.at(x, 179)
    b.block(0, 0, 128, indoor ? 34 : 9, '#11172b')
    b.block(0, 1, 128, 1, indoor ? '#49657b' : '#914b42')
    for (let k = 0; k < 4; k++) {
      const u = k * 32
      b.block(u + 1, 3, 29, 4, '#383346')
      for (let j = 0; j < 4; j++) b.block(u + 2 + j * 7, 4, 4, 2, dice() < 0.3 ? '#ad5a36' : '#232237')
    }
    if (indoor) {
      for (const v of [11, 21]) {
        b.block(0, v, 128, 8, '#512f37')
        b.block(0, v, 128, 2, '#a25139')
        b.block(0, v, 128, 1, '#dd8751')
        for (let j = 0; j < 28; j++) b.block(dice() * 126, v + 2 + dice() * 4, 2, 1, '#a6604160')
      }
      for (const u of [4, 75]) {
        b.block(u, 8, 10, 25, '#0e1625')
        b.block(u + 2, 8, 5, 24, '#455168')
        b.block(u + 2, 10, 1, 17, '#857071')
      }
      for (let j = 0; j < 10; j++) b.block(87 + j * 3, 13, 2, 14, '#10192e')
    }
    b.end()
  }
}
