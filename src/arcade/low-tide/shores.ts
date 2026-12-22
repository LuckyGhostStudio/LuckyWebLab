// Original scenery in the game's coordinate system. Terrain and actors never share hitboxes.
import { drawing } from './ink'
import { scenery, type Round } from './game'

export type Pen = CanvasRenderingContext2D
const palette = [
  ['#add9f8', '#d8effe', '#79b9c5', '#a2bfae', '#c9aa83', '#bb9069'],
  ['#a6dfe4', '#e5f1e0', '#71b1b6', '#95b2ab', '#b9a488', '#a88970'],
  ['#f2b499', '#ffd99e', '#829fad', '#b99289', '#d3a37c', '#be8861'],
  ['#9dceee', '#d5f2f2', '#64b2c1', '#8fbaaa', '#d4bc9e', '#c6a284'],
  ['#9ddfd9', '#def4dc', '#5ba6ae', '#7da59d', '#beb08a', '#ac946c'],
  ['#a5abd2', '#efbac3', '#7c98ad', '#988fa8', '#bca293', '#ab867a'],
  ['#9dccdb', '#ffe5b3', '#85b8b4', '#adb69c', '#dbb377', '#c89c60'],
  ['#aeaada', '#ffb89a', '#759dab', '#a995a5', '#cea28c', '#bc8872'],
  ['#94c8d6', '#ffe8bb', '#6aa9ab', '#89a69d', '#d8b890', '#c49b71'],
  ['#d99da0', '#ffe4ac', '#79a9b3', '#b58885', '#d4ae87', '#be906b'],
  ['#91d2ee', '#fff4d8', '#61b5bc', '#90bda4', '#e0bf96', '#cda077'],
  ['#93c8d9', '#f9e6ce', '#69a8b7', '#849fab', '#cfb6a3', '#b2998c'],
]
export function pen(c: Pen, ink = '#484345') {
  function stroke(d: string, fill?: string, w = 2.55, color = ink) {
    const p = drawing(d, w)
    if (fill) {
      c.fillStyle = fill
      c.fill(p.shape)
    }
    if (w) {
      c.fillStyle = color
      c.fill(p.line)
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, fill: string, w = 0, line = ink) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
    if (w) {
      c.strokeStyle = line
      c.lineWidth = w
      c.stroke()
    }
  }
  function group(x: number, y: number, size: number, draw: () => void, tilt = 0) {
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    c.rotate(tilt)
    draw()
    c.restore()
  }
  return { stroke, oval, group }
}

export function sea(c: Pen, r: Round) {
  landscape(c, scenery(r.index), r.time)
}

export function landscape(c: Pen, n: number, t: number) {
  const { stroke: p, oval, group: g } = pen(c)
  const [sky, rim, water, ridge, sand, deep] = palette[n]
  const horizon = 223
  const light = c.createLinearGradient(0, 0, 0, 245)
  light.addColorStop(0, sky)
  light.addColorStop(1, rim)
  c.fillStyle = light
  c.fillRect(-155, 0, 1758, 266)
  const late = n === 2 || n === 5 || n === 7 || n === 9
  const thin = '#ffffffa0',
    white = late ? '#fff0dc' : '#fffdfa'
  if (n === 2 || n === 7) oval(n === 2 ? 1253 : 995, n === 2 ? 170 : 191, n === 2 ? 52 : 49, 51, '#fff1bd')
  if (n === 9) {
    oval(926, 151, 43, 43, '#fff2b8')
    p('M850 133L900 134M946 163L1008 161M786 83L855 85',undefined,3.2,'#ffe8c9')
  }
  if (n === 5) {
    oval(876, 92, 29, 29, '#ffedce')
    oval(887, 84, 26, 26, '#c1b2cd')
    p('M787 62v12M782 68h11M1283 132v11M1278 137h10M954 48v8M950 52h8', undefined, 2.4, '#fffae1')
  }
  function cloud(x: number, y: number, s: number) {
    g(x + Math.sin(t * 0.095 + x) * 19, y, s, () => {
      p(
        'M0 18C-7 9 11 1 31 3Q40-12 57-9C69-40 105-35 117-19Q142-29 151-10Q175-14 175 2C211 3 206 25 171 22Q155 30 127 24Q104 32 84 26Q74 31 44 24C20 29 3 24 0 18Z',
        white,
        2.65,
        '#645958'
      )
    })
  }
  if (!late) cloud(664 + n * 17, 56 + (n % 3) * 9, 0.62 + 0.12 * (n % 3))
  else cloud(646, 83, 0.48)
  if ([0, 1, 3, 4, 6].includes(n)) cloud(n === 3 ? 977 : 1142, n === 4 ? 60 : 97, n === 6 ? 0.52 : 0.61)
  if (n === 2 || n === 7) {
    p('M785 145Q885 138 938 142T1012 138M1190 183Q1256 187 1364 180', undefined, 4, '#fff0d4bd')
  }
  if (n === 7) cloud(965, 67, 0.47)
  const hills = [
    'M-155 208Q102 192 223 220T661 203Q736 171 797 192T934 213Q1014 181 1097 202Q1195 220 1314 180T1603 156V237H-155Z',
    'M-155 207Q203 175 378 204T654 212Q736 196 764 201Q842 219 997 227T1387 211L1603 152V230H-155Z',
    'M-155 174Q228 129 396 193Q538 175 662 205Q752 209 814 228H-155Z',
  ]
  p(hills[n === 0 ? 0 : n % 2 === 1 ? 1 : 2], ridge, 1.9, '#675c60')
  c.fillStyle = water
  c.fillRect(-155, horizon, 1758, 92)
  p('M-155 223Q356 221 614 224T1603 223', undefined, 2.3, '#4b5457')
  for (let i = 0; i < 13; i++) {
    g(581 + 76 * i + 10 * Math.sin(t * 0.65 + i), 233 + ((i * 7) % 19), 0.45 + 0.2 * (i % 4), () => {
      p('M-20 0q11 -3 23 0t21 -1', undefined, 2.45, thin)
    })
  }
  if (n === 2 || n === 7)
    g(n === 2 ? 1253 : 995, 229, 1, () => {
      p('M-49 0l97 -1M-23 6l64 -1M-36 12l47 1M-13 19h32', undefined, 3.4, '#ffda98')
    })
  function flies(x: number, y: number, size: number) {
    g(x + 11 * Math.sin(0.27 * t + x), y + 3 * Math.sin(t * 0.86 + x), size, () => {
      p('M-16 -5Q-7 -5 0 1Q8 -9 15 -9', undefined, 3.9, '#574d4b')
    })
  }
  function crag(x: number, y: number, size: number, fill: string) {
    g(x, y, size, () => {
      p('M-53 0L-46 -16L-28 -34L-13 -38L-6 -46Q7 -50 18 -40L32 -36L53 -1Q9 2 -53 0Z', fill, 2.6)
      p('M-45 -16L-22 -23L-13 -38M-21 -21L-15 -15M18 -40L13 -27L28 -12', undefined, 1.8, '#675e59')
      p('M-61 1q14 -6 21 1h49m7 1q17 -5 40 -2', undefined, 3.3, white)
    })
  }
  switch (n) {
    case 0:
      g(
        999,
        244 + 2 * Math.sin(1.52 * t),
        0.86,
        () => {
          p('M-13 -20L-9 -48L9 -47L12 -19Z', '#fcf5e5')
          p('M-10 -37L9 -36L11 -26L-12 -26Z', '#cd624d', 0)
          p('M-22 -7L-12 -21L14 -21L23 -8L18 0H-18Z', '#e26851')
          p('M0 -48V-76M-13 -48L12 -47', undefined, 3.8)
          p('M0 -77L30 -70L0 -62Z', '#cc5543')
          p('M-38 1q10 -3 15 1h55', undefined, 3.7, white)
        },
        0.09 * Math.sin(t * 1.4)
      )
      flies(1300, 130, 0.85)
      flies(1341, 118, 0.61)
      break
    case 1:
      crag(924, 231, 0.49, '#99938a')
      crag(1094, 231, 1.34, '#857e78')
      crag(1006, 244, 0.77, '#ad9e87')
      crag(1189, 244, 0.51, '#958675')
      crag(1342, 236, 1.11, '#908886')
      g(1063, 238, 1, () => {
        const swell = (1 + Math.sin(t * 2.3)) / 2
        p('M-135 0Q-113 -6 -96 0L-58 -1Q-27 -9 -3 -3Q30 -9 57 -2L103 -4Q122 -1 159 -3', undefined, 4, white)
        c.translate(0, 6 - 18 * swell)
        c.globalAlpha = 0.38 + 0.62 * swell
        p('M-30 -33q-19 -23 -32 -21M-25 -39q1 -13 -9 -20M74 -24q11 -21 27 -26', undefined, 4, white)
        oval(-68, -40, 4, 4, white)
        oval(114, -48, 3, 3, white)
      })
      break
    case 2:
      g(
        941 - 24 * Math.sin(0.16 * t),
        234 + 0.88 * Math.sin(t * 1.2),
        1.03,
        () => {
          p('M-82 -24Q-5 -15 64 -21L49 -3Q-18 5 -64 -3Z', '#b85944')
          p('M-72 -17Q0 -11 57 -16', undefined, 4, '#f9e2bc')
          p('M-25 -20L-23 -53L19 -54L25 -19Z', '#fff2d5')
          p('M-16 -48L-4 -48L-4 -34L-16 -35ZM1 -47L12 -47L16 -35L2 -34Z', '#54777a', 2)
          p('M-29 -53H25L23 -61L-29 -60Z', '#568381')
          p('M-2 -61L-2 -89M-68 -23L-9 -74H8L54 -20M22 -69H-10', undefined, 2.1)
          p('M-2 -88L20 -83L-2 -77Z', '#db5444')
          oval(32, -18, 7, 7, '#fbeed0', 2)
          p('M-75 1L82 -1M61 -4L121 -7', undefined, 2.7, white)
        },
        0.014 * Math.sin(t)
      )
      flies(836, 132, 0.87)
      flies(1076, 113, 0.68)
      break
    case 3:
      p(
        'M944 233L994 207L1033 199L1047 171L1088 169L1095 125L1166 119L1189 144L1215 141L1226 163L1271 154L1297 134L1374 129L1390 148L1428 132L1542 105L1603 113V232Z',
        '#f4ead5'
      )
      p(
        'M1095 124L1130 108L1146 110L1188 132L1206 134L1226 152L1250 156L1219 169L1187 151L1169 134L1128 129L1094 137ZM1270 155L1301 124L1331 129L1376 114L1391 130L1437 111L1520 88L1603 91V119L1518 115L1428 135L1392 151L1374 136L1329 144L1297 144Z',
        '#98b38d',
        2.1
      )
      p(
        'M1046 171L1082 182L1076 201L1092 233M1131 131L1124 173L1136 207M1171 151L1181 174L1174 178L1183 213M1270 157L1265 201L1249 217M1344 153L1341 199L1352 221M1390 152L1401 178',
        undefined,
        2,
        '#a69d85'
      )
      crag(1016, 243, 0.5, '#e4d9be')
      crag(1300, 239, 0.42, '#ece4d4')
      flies(874, 122, 0.8)
      break
    case 4:
      g(1020, 235, 1, () => {
        p('M-107 1L-85 -19L-74 -52L-53 -68L-42 -97L-19 -106L7 -91L13 -74L38 -53L51 -24L70 -3Z', '#817d72')
        p('M-42 -97L-26 -71L-33 -43L-58 -31L-72 -10M-27 -69L-13 -64L-4 -30L22 -13', undefined, 2)
        p('M-50 -87Q-32 -129 -6 -102Q8 -108 15 -79Q4 -84 -9 -82L-27 -95Z', '#789569')
        p('M110 1L124 -20L142 -36L157 -71L178 -76L195 -58L200 -27L224 -12L238 3Z', '#98917e')
        p('M156 -71L172 -45L164 -25L178 -5M173 -43L191 -33', undefined, 2)
        p('M65 -2Q77 -7 95 -4', undefined, 2.6, white)
        p('M-104 2Q-86 -4 -72 1H58M105 2l131 2', undefined, 3.7, white)
      })
      crag(1090, 242, 0.36, '#999480')
      flies(1258, 108, 0.86)
      flies(1290, 92, 0.56)
      break
    case 5:
      g(1155, 229, 0.98, () => {
        c.save()
        c.globalAlpha = 0.19 + 0.16 * (1 + Math.sin(0.82 * t))
        p('M-8 -134L-38 -134L-210 -103L-201 -61L-11 -122Z', '#fff8c8', 0)
        c.restore()
        p('M-170 2L-114 -11L-93 -28L-56 -32L-22 -45L18 -35L74 -26L151 -10L211 4Z', '#655e6b')
        p('M-29 -27L-18 -115L16 -114L26 -26Z', '#eee7d4')
        p('M-23 -76L-20 -97L18 -96L20 -77Z', '#cb6958', 1.4)
        p('M-15 -117L-15 -143H13L15 -116Z', '#ffe2a1')
        p('M-23 -141L-1 -157L22 -141Z', '#9d4a47')
        p('M-1 -167V-156M-27 -116H27M-23 -114V-125H-15M22 -115V-125H15M-4 -47V-30', undefined, 3.1)
        oval(-2, -66, 4, 6, '#515669')
        p('M24 -29L25 -52L64 -54L64 -26Z', '#eccfa5')
        p('M20 -50L33 -64L58 -64L70 -51Z', '#b25e4b')
        p('M34 -43h8v8h-8Z', '#ffda82', 1.9)
        p('M-187 3L112 6', undefined, 3.7, white)
      })
      break
    case 6:
      p(
        'M801 231Q916 221 974 202T1110 188Q1155 187 1204 159Q1271 137 1320 171Q1384 189 1463 152L1603 157V234Z',
        '#e6bd78'
      )
      p('M984 215Q1022 203 1083 205M1206 187Q1218 172 1241 172M1378 208L1424 198', undefined, 2.1, '#a57b58')
      for (const [x, y, s] of [
        [1081, 191, 1.1],
        [1120, 191, 0.69],
        [1286, 168, 0.83],
        [1414, 172, 0.79],
      ])
        g(
          x,
          y,
          s,
          () => {
            p(
              'M0 0Q-3 -30 -39 -57M5 0Q10 -28 -9 -66M3 0Q-21 -20 -32 -20M12 0Q14 -17 31 -31',
              undefined,
              3.4,
              '#78643d'
            )
            p(
              'M-37 -49Q-57 -53 -58 -69Q-35 -65 -34 -51ZM-12 -58Q-31 -71 -24 -86Q-4 -75 -10 -59ZM24 -23Q19 -39 42 -49Q38 -31 24 -23Z',
              '#f9e3ac',
              2.1,
              '#88683f'
            )
          },
          0.055 * Math.sin(t * 1.43 + x)
        )
      flies(833, 130, 0.73)
      flies(883, 111, 0.87)
      flies(867, 148, 0.53)
      break
    case 10:
      // A shell collector's skiff and shallow sand spits.
      cloud(1210, 72, .62)
      flies(995, 82, .83)
      flies(1050, 111, .6)
      p('M1043 229Q1094 203 1163 218Q1208 191 1272 206T1392 228Z','#efd2a5')
      g(1202, 214, .9, () => {
        p('M-5 1L4-96L10-98L1 2Z','#b6805e')
        p('M-74-74Q-54-115 8-114Q62-111 87-66L79-60Q54-66 39-57Q19-68 2-61Q-19-71-39-64Q-53-76-74-67Z','#fff1cd')
        p('M-73-74Q-48-114 8-114Q-30-109-39-64Q-57-74-74-67ZM2-61L8-114Q46-100 39-57Q21-67 2-61Z','#ea795e')
        p('M8-114L10-121M-31-13L-17-16L-14 0L-30 0Z', '#e7ac40')
        p('M-29-13Q-26-28-18-16',undefined,2.4)
      })
      g(868, 236 + Math.sin(1.6*t)*1.5, 1, () => {
        p('M-59-19Q-4-10 55-23L38 0L-38-1Z','#ca7355')
        p('M-58-18Q-4-10 55-22M-7-32L30-7',undefined,4,'#674e42')
        p('M-53 0L-32 0M9 2L64 1',undefined,3,white)
      }, .04*Math.sin(t))
      break
    case 11:
      flies(872, 111, .86)
      flies(826, 142, .57)
      for (const [x,y,size] of [[1174,225,1.42],[1102,228,.88],[1276,230,1.07],[1341,234,.65]]) {
        g(x,y,size,() => {
          p('M-46-3L-31-71L-5-98L19-83L34-46L41-2Z','#8c9eac')
          p('M-31-71L-5-98L6-65L-3-48L-18-7L-44-3Z','#c5d1d3',1.7)
          p('M-5-98L19-83L6-65Z','#f2dfcf',1.6)
          p('M6-65L24-39L33-8M-21-57L-34-19',undefined,2.3,'#656379')
          p('M-54 0Q-29-6-9-3L30 0L51-3',undefined,3,white)
        }, (x%7-3)*.038)
      }
      for (const x of [1033,1134,1239,1371]) {
        g(x, 70+x%57, .9 + .28*Math.sin(t*1.9+x), () => {
          p('M0-13Q2-1 9 0Q1 1 0 13Q-1 1-9 0Q-2-1 0-13Z','#fff9da',0)
        })
      }
      break
    case 9:
      // The stranded boat leans against the shoal. Only the rag and water move.
      flies(755, 142, .79)
      flies(810, 120, .56)
      crag(1349, 229, .76, '#876e76')
      crag(992, 236, .58, '#967f7d')
      g(1144, 231, .97, () => {
        const rope = '#674a43'
        p('M-65-42L-45-173L-37-172L-55-40Z', '#ad7c59')
        p('M-99-127L21-150L25-144L-98-121Z', '#a67756')
        p('M-152-47Q-64-131-42-167M-40-166Q6-100 122-85M-50-129Q-8-56 55-71', undefined, 2.6, rope)
        p('M-46-138L15-148Q46-118 85-104L68-91L54-96L52-86L19-96L10-105L11-95Q-19-105-40-126Z', '#fae2be')
        p('M-29-130Q-9-111 19-105M31-123L58-108', undefined, 2, '#ae8569')
        g(-40, -168, 1, () => {
          p('M0 0Q18 7 39-1L31 8L44 14Q17 24-2 14Z', '#bd5441')
        }, .06 * Math.sin(2.6*t))
        // Crooked wheelhouse, missing boards and a faded red waterline.
        p('M-152-35L-148-86L-92-88L-87-41Z', '#dca97d')
        p('M-160-86L-156-94L-86-96L-80-88Z', '#975548')
        p('M-138-78L-122-79L-121-59L-139-60ZM-111-79L-99-80L-98-62L-110-61Z', '#57464a')
        p('M-177-58L-103-56L-63-61L-48-49L-38-61L-21-58L-28-43L-1-56L14-53Q106-75 157-105Q151-48 103-5L-130 35Z', '#b97454')
        p('M-149-15Q40-29 131-61L106-7L-130 35Z', '#934d43')
        p('M-178-66L-75-65L-60-56L-174-56ZM9-60Q91-73 158-110L160-99Q98-69 16-51Z', '#f3cca2')
        p('M-154-35L-76-39M-134-8L-58-15M-53-32L-32-26L-45-13M-6-29L36-38M71-51L115-66', undefined, 2.3, rope)
        for (const x of [53, 86, 119]) {
          const y = -39 - (x-53)*.34
          oval(x,y,9,9,'#e7b580',2.4)
          oval(x,y,5,5,'#514549')
        }
      }, .22)
      p('M943 237Q1021 226 1097 230L1178 235Q1262 221 1370 236L1382 255H940Z',water,0)
      p('M955 236Q1040 227 1097 231L1162 235M1194 235Q1273 222 1369 236M1083 244L1127 245M1255 240L1292 238',undefined,3.2,white)
      break
    case 8:
      flies(850, 113, .85)
      flies(902, 136, .6)
      // Broken trestles, a winch and a loose pennant above the water line.
      g(1145, 233, .96, () => {
        const wood = '#99705a', rope = '#5d4540'
        for (const x of [-130, -74, 55, 146, 212]) {
          g(x, 0, 1, () => {
            p('M-8 0L-9-66L7-68L9 0Z',wood)
            p('M-10-50L10-52M-10-45L9-47',undefined,3,rope)
            p('M-24 1Q-19-3-6 0L24-1',undefined,3.3,white)
          },x * .00055)
        }
        p('M-176-26L-166-37L-43-38L-32-31L-17-35L-22-24L-53-19L-69-24Z', '#c49c76')
        p('M-72-25L-19-4L-24 3L-87-23ZM31-12L71-34L240-37L247-24L84-22L31-3Z', '#ad8468')
        p('M-98-30L-85-136L-72-133L-83-30ZM-152-117L-149-129L-30-106L-35-96Z',wood)
        p('M-141-122L-141-83Q-153-76-141-71Q-133-72-134-80M-142-127L-82-146L-24-105M-80-141L-74-174', undefined,3,rope)
        g(-74,-174,1,() => {
          p('M0 0Q18 5 28-1L53 2L39 12L48 20Q30 14 20 19L-2 17Z','#cd5942')
        },.06 * Math.sin(3 * t))
        p('M53-61Q85-26 145-62M147-59Q178-37 210-59',undefined,2.8,rope)
        oval(154,-28,14,17,'#564845',3)
        oval(154,-28,7,9,wood,2)
        p('M154-56L154-43M-102-9L-90-16M-125-29L-98-29',undefined,2.2)
      })
      break
    case 7:
      p('M708 225L790 214L831 208L880 215L936 225Z', '#806d83', 2)
      g(
        1229 + 32 * Math.sin(t * 0.16),
        235 + 1.8 * Math.sin(1.3 * t),
        0.96,
        () => {
          p('M-62 -13L61 -18L42 -2L-37 0Z', '#825752')
          p('M-3 -17L-6 -128', undefined, 3.3)
          p('M-12 -105Q-50 -68 -53 -25L-8 -28Z', '#fff0ce')
          p('M1 -113Q48 -59 48 -29L3 -26Z', '#ffdfb0')
          p('M-6 -128L-30 -123L-6 -116Z', '#b34e48', 1.8)
          p('M-66 1L73 -2', undefined, 2.8, white)
        },
        0.033 * Math.sin(0.94 * t)
      )
      flies(809, 147, 0.7)
      flies(763, 129, 0.6)
  }
  // Low-contrast strata stay behind the ore. No decoration can be caught.
  p('M-155 255L0 255Q125 249 310 256Q519 250 705 257T1045 254Q1225 249 1308 255L1603 251V1090H-155Z', sand, 0)
  const contours = [
    'M-155 613L-2 610Q137 586 238 600T419 606Q503 594 598 601T797 588Q886 570 998 588T1190 592Q1329 581 1603 595',
    'M-155 574L104 582L204 570L352 596L408 590L520 626L731 677L829 662L924 689L1191 621L1312 625L1603 579',
    'M-155 674Q230 698 414 647T854 600Q1083 599 1167 564T1603 555',
    'M-155 499Q135 487 231 532L277 575L355 574L572 638L619 672L905 676L1025 709L1603 698',
    'M-155 640Q169 477 363 583T685 646Q905 527 1070 559T1603 675',
    'M-155 629Q405 728 677 615T1269 613L1603 593',
    'M-155 664Q18 623 238 569Q481 506 697 587T1034 651Q1278 628 1603 596',
    'M-155 593Q134 566 399 619T789 651Q1128 564 1402 601L1603 621',
    'M-155 649Q95 684 293 624T572 620Q810 656 1006 588T1603 661',
    'M-155 662Q118 617 229 643T594 673Q872 624 1048 631T1603 574',
    'M-155 644Q120 581 281 626T687 631Q981 592 1112 655T1603 630',
    'M-155 671L135 649L240 661L443 598L645 638L857 615L998 631L1167 587L1391 630L1603 617',
  ]
  p(contours[n] + 'V1090H-155Z', deep, 0)
  for (let i = 0; i < 23; i++) {
    const x = (i * 461 + n * 26 + 63) % 1450,
      y = 330 + ((i * 211 + n * 57) % 720)
    oval(x, y, 2 + (i % 4), 1.8, '#6238172d')
    if (i % 4 === 0) oval(x + 10, y - 5, 2, 2, '#62381725')
    if (n === 6) oval(x + 5, y + 6, 4, 2, '#fff4947c')
  }
}
