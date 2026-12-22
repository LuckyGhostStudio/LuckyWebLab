import { gullFlight, height, pivot, rest, width, flightTime, loadPose, type Piece, type Round } from './game'
import { pen, sea } from './shores'
import { hermit } from './hermit'
import { drawing } from './ink'
import { texture } from './assets'
import { glyphs } from './numerals'

const ink = '#292322', wood = '#ab9786', skin = '#ffe1c8'
const paths = new Map<string, Path2D>()
type Ctx = CanvasRenderingContext2D

// Fixed ink contours at the illustration's resolution. Only the moving joints
// and the rope use frame-dependent geometry.
function path(c: Ctx, d: string, fill?: string, weight = 3, stroke = ink) {
  if (weight) {
    const art = drawing(d, weight)
    if (fill) { c.fillStyle = fill; c.fill(art.shape) }
    c.fillStyle = stroke
    c.fill(art.line)
    return
  }
  let p = paths.get(d)
  if (!p) { p = new Path2D(d); paths.set(d, p) }
  if (fill) { c.fillStyle = fill; c.fill(p) }
}

function dot(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, outline = 0, tilt = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, 2 * Math.PI)
  c.fillStyle = color
  c.fill()
  if (outline) { c.strokeStyle = ink; c.lineWidth = outline; c.stroke() }
}

function line(c: Ctx, x: number, y: number, u: number, v: number, w: number, color = ink) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke()
}

function pier(c: Ctx, gullOffset: number) {
  path(c, 'M64 285L184 202H216L69 311ZM245 285L374 202H407L248 306ZM543 282L604 222H624L543 306Z', wood)
  for (const x of [61, 381, 531]) {
    c.save()
    c.translate(x, 0)
    path(c, 'M1 220H27L25 308H3L0 276Z', '#99897a')
    path(c, 'M8 255L7 277M20 292L19 299', undefined, 2, '#665549')
    c.restore()
  }
  path(c, 'M-155 204L77 208L156 204L345 206L487 209L567 211L632 212L631 232L550 234L321 231L138 229L-155 231Z', '#baa99a')
  path(c, 'M103 208L102 226M186 210L208 210M334 209L332 223L335 228M425 224L477 226M293 212L302 211M-155 306L0 302L33 306L72 304L100 308L183 306L285 308L369 304L457 306L567 304L582 307', undefined, 2.5)
  for (const x of [73, 177, 266, 394, 543, 618]) dot(c, x, 218 + x % 7, 2.6, 3.3, '#897769', 1.8)
  for (const x of [20, 230 + gullOffset]) {
    c.save()
    c.translate(x, 0)
    path(c, 'M0 305L-2 234L1 167Q12 164 32 166L30 230L28 306Z', '#b4a393')
    path(c, 'M7 171L7 199M25 259L22 289M9 276L10 287M18 188L19 182', undefined, 2, '#836b5b')
    dot(c, 13, 219, 3.4, 3.5, '#776356', 2)
    c.restore()
  }
}

function gull(c: Ctx, r: Round, offset: number) {
  if (r.delivery && r.time - r.delivery.at < gullFlight.home) return
  const hop = r.reward && !r.reward.piece.rock ? Math.max(0, 1 - (r.time - r.reward.at) * 3) : 0
  c.save()
  c.translate(offset, -18 * Math.sin(hop * Math.PI))
  if (offset) {
    c.translate(245, 165)
    c.scale(.86, .86)
    c.translate(-245, -165)
  }
  path(c, 'M240 146V164H235M249 146L250 164H255', undefined, 3.3)
  c.translate(0, Math.sin(r.time * 2.3) * 1.1)
  path(c, 'M201 138Q222 131 238 119Q239 102 251 102C267 103 261 118 262 129Q263 151 240 149L214 147Z', '#fffefa', 2.8)
  path(c, 'M207 140Q226 132 239 132Q234 144 213 144', '#e4e4e1', 1.9)
  path(c, 'M261 111Q278 111 283 115L261 118Z', '#ffbe24', 2.5)
  dot(c, 253, 112, 2.2, Math.sin(r.time * 2.8) > .98 ? .55 : 2.6, ink)
  c.restore()
}

function smooth(n: number) {
  const u = Math.max(0, Math.min(1, n))
  return u * u * (3 - 2 * u)
}

function mix(a: number, b: number, u: number) { return a + (b - a) * u }

// Carry the reserved chip from its actual position. Return to the same
// post that the compact layout uses, even after a mid-flight resize.
function courier(c: Ctx, r: Round, offset: number) {
  const { pickup, drop, home: end } = gullFlight
  if (!r.delivery) return
  const { piece: chip, at } = r.delivery
  const age = r.time - at
  if (age >= end) return
  const { stroke: p, oval, group: g } = pen(c, ink)
  const to = smooth(age / pickup), back = smooth((age - pickup) / (drop - pickup))
  const perch = 246 + offset
  const x = mix(mix(perch, chip.x - 54, to), 317, back)
  const y = mix(mix(129, chip.y - 8, to), 154, back) - Math.sin(to * Math.PI) * 58 - Math.sin(back * Math.PI) * 32
  const pitch = Math.sin(to * Math.PI) * 0.64 - Math.sin(back * Math.PI) * 0.38
  if (age < pickup) item(c, chip, chip.x, chip.y)
  else if (age < drop)
    item(c, chip, mix(x + 54, 399, back ** 9), y + 8 + 54 * Math.sin(pitch) + 68 * back ** 9)
  const home = smooth((age - drop) / (end - drop))
  const face = age > drop ? -1 : 1
  g(
    mix(x, perch, home),
    mix(y, 129, home) - Math.sin(home * Math.PI) * 54,
    1.27 - (offset ? .41 : .27) * home,
    () => {
      c.scale(face, 1)
      p('M-34 6Q-13 -1 -8 -9Q-1 -32 12 -24C23 -20 17 -7 18 2Q19 20 -15 13L-43 12Z', '#fffef7', 3.2)
      g(
        -8,
        1,
        1,
        () => {
          p('M9 -1Q-14 -19 -46 -12Q-26 -2 -18 8Q-6 13 9 -1Z', '#fffcf3', 3.1)
          p('M-28 -9L-12 -2', undefined, 2, '#958172')
        },
        0.98 * Math.sin(age * 21)
      )
      p('M18 -14L37 -9L18 -6Z', '#ffc441', 2.3)
      oval(10, -16, 2.8, 2.8, ink)
    },
    pitch
  )
}

function feathers(c: Ctx, r: Round) {
  if (r.featherAt === undefined || !r.held) return
  const age = r.time - r.featherAt
  if (age >= 1.12) return
  const { x, y } = loadPose(r.held, r.length, r.angle, r.grip)
  const { group, stroke } = pen(c, ink)
  for (let i = 0; i < 3; i++) {
    const t = (age - .08 * i) / .91
    if (t < 0 || t > 1) continue
    group(x + (129 + 42 * t) * (i === 1 ? -1 : 1), y + 25 + 115 * t + i * 32, .65 - i * .09, () => {
      c.globalAlpha = Math.sin(t * Math.PI)
      stroke('M-28 36Q-55 -3 -18 -26L-17 -16L-10 -34Q12 -46 48 -48Q43 -21 27 -2L9 1L21 6Q5 32 -28 36Z', '#fff9e9', 3.7)
      stroke('M-40 52Q-12 6 26 -28M-11 11L-14 -5M4 -4L14 -5', undefined, 3.2)
    }, t * 2 + i)
  }
}

function winch(c: Ctx, reel: number) {
  path(c, 'M598 215L601 167Q607 141 619 155L624 167L622 214Z', '#968a7a')
  path(c, 'M555 149L608 148C631 145 632 202 613 198L555 197Z', '#73655b')
  for (let i = 0; i < 7; i++) {
    c.save()
    c.translate(558 + i * 8, 0)
    path(c, 'M0 150C15 156 13 190 2 197', undefined, 3.4)
    const u = (reel + i * .34) % (Math.PI * 2)
    if (Math.cos(u) > 0) dot(c, 10 * Math.cos(u) - 3, 174 + 21 * Math.sin(u), 2, 4, '#b7a18d')
    c.restore()
  }
  dot(c, 557, 173, 16, 26, '#b0a397', 3)
  path(c, 'M542 212L543 178C543 163 562 163 562 181L562 213Z', '#ab9e8f')
  dot(c, 552, 181, 6, 6, '#726258', 2.6)
}

function girl(c: Ctx, r: Round) {
  const hauling = r.phase === 'reel' && r.held
  const heavy = hauling && r.held!.speed < 300
  const spin = (rest - r.length) / 28
  const turn = spin - 1.64
  const handX = 504 + 12 * Math.cos(turn), handY = 181 + 21 * Math.sin(turn)
  const elbowX = 464 + (handX - 503) * .48, elbowY = 194 + (handY - 160) * .29
  winch(c, spin)
  // Rotating crank and two-segment winding arm, anchored at the grip.
  for (const [w, color] of [[10, ink], [5, '#a24e38']] as const) {
    line(c, 551, 181, 528, 181, w, color)
    line(c, 528, 181, handX + 24, handY, w, color)
    line(c, handX + 24, handY, handX - 3, handY, w, color)
  }
  for (const [w, color] of [[20, ink], [14, skin]] as const) {
    c.beginPath()
    c.moveTo(453, 171)
    c.lineTo(elbowX - 4, elbowY)
    c.quadraticCurveTo(elbowX + 2, elbowY + 10, elbowX + 9, elbowY - 3)
    c.lineTo(handX - 12, handY + 4)
    c.quadraticCurveTo(handX - 5, handY - 14, handX + 9, handY - 3)
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke()
  }
  c.save()
  c.translate(handX, handY)
  path(c, 'M-14 3Q-8-18 11-11Q20-7 18 4Q16 9 12 5Q9 11 5 6Q1 11-3 6L-4 2L-10 2', skin, 2.8)
  path(c, 'M-4 2L-6-1M5 6L3 0M12 5L10-1', undefined, 2.3)
  dot(c, -5, 5, 3.6, 3.8, '#c75f44', 2)
  c.restore()
  c.drawImage(texture('girl'), 338, 12)
  // Hold the half-lidded gaze between blinks. The fingers and winch above
  // move independently of the fixed elbow resting on the pier.
  if (r.time % 4.4 > 4.24) {
    path(c, 'M428 100L464 97V116L431 119ZM473 98L497 96V115L474 114Z', '#fad9c1', 0)
    path(c, 'M432 106Q448 110 460 104M476 104Q485 108 496 103', undefined, 3.3)
  }
  if (heavy) dot(c, 469, 131, 4.2, 3.4, ink)
}

export function item(c: Ctx, p: Piece, x = p.x, y = p.y) {
  c.save()
  c.translate(x, y)
  const size = p.radius / 100
  const seed = p.carrier?.home ?? p.x
  c.scale(size * (seed % 3 === 0 ? -1 : 1), size)
  c.rotate((seed % 7 - 3) * .044)
  const w = 2.85 / size
  if (p.kind === 'barrel') {
    // A sun-bleached warning mark painted across separate red staves.
    path(c, 'M-78-92Q-101-10-78 87Q-72 105 1 105Q65 106 76 87Q99-5 77-90Z', '#c84936', w)
    path(c, 'M-76-85L-51-82Q-67 18-45 92L-71 88Q-97 14-76-85Z', '#e7714b', 0)
    path(c, 'M45-80Q67 14 43 93L71 87Q96-7 73-90Z', '#9f392c', 0)
    path(c, 'M-48-80Q-62 11-45 99M-13-79Q-19 0-12 100M27-79Q36 0 24 101M53-76Q65 0 53 96', undefined, w * .6, '#722f27')
    dot(c,0,-91,78,17,'#eca06c',w)
    path(c, 'M-60-90Q-5-97 59-89M5-93Q-2-119 22-124', undefined, w * 1.28)
    for (const y of [-63, 60]) {
      c.save()
      c.translate(0, y)
      path(c,'M-86-16Q-8 1 84-15L87 5Q4 25-88 6Z','#817972',w)
      for (const u of [-59,44]) dot(c,u,0,4.9,5.2,'#ffe3a1',w * .55)
      c.restore()
    }
    path(c,'M-44-20L-17-15L-10-44L8-18L36-30L27-5L50 9L24 17L27 40L1 26L-22 44L-23 20L-51 17L-32-1Z','#ffe9ac',w * .64)
    path(c,'M-7-17L8 2L-2 13M-1-2L13-8', undefined, w * .84, '#a03829')
  } else if (p.kind === 'wood') {
    path(c,'M-94-13L-44-17L-70-39L75-51L49-20L91-24L71 2L96 22L-71 49L-55 20L-99 29Z','#bd7850',w)
    path(c,'M-57-12L22-25L10-11L72-15L39 4L-65 16Z','#df563d',0)
    path(c,'M-24 29L37 18M-45-28L1-34',undefined,w * .55,'#633e2d')
    dot(c,41,-3,9,8,'#665043',w * .45)
  } else if (p.kind === 'bone') {
    const ivory = '#fff3d9'
    path(c,'M49 1L93-26L86-1L99 20Z',ivory,w)
    for (let i = 0; i < 4; i++) {
      const u = i * 18 - 22, h = 31 - 4 * i
      const spine = 'M' + (u + 11) + ' ' + -h + 'L' + u + ' 1l14 ' + (h - 3)
      path(c,spine,undefined,w * 4)
      path(c,spine,undefined,w * 2,ivory)
    }
    path(c,'M-55-4Q4-2 59-7L58 5Q-8 11-55 7Z',ivory,w * .85)
    path(c,'M-93-4Q-75-36-40-29Q-30-6-40 28Q-75 33-95 12L-76 4Z',ivory,w)
    dot(c,-62,-9,7,7,ink)
  } else if (p.kind === 'boulder') {
    path(c,'M-99 25L-86-10L-61-39L-26-59L10-61L55-47L73-22Q98 0 99 38L69 55L17 52L-7 58L-70 53Q-94 49-99 25Z','#877d78',w)
    path(c,'M-95 28L-81-8L-58-35L-27-56L7-59L-7-39L-46-11L-60 17Z','#aa9b8d',0)
    path(c,'M-59 48L-1 31L40 34L71 13L71-15L94 14L96 36L67 52L17 49L-8 54Z','#726762',0)
    path(c,'M10-60L-4-37L-22-29L-24-18M-4-37L10-14M-84 26L-70 17M72-21L61 0L46 6M-6 56L-4 46L8 37',undefined,w * .86,'#4f4644')
  } else if (p.kind === 'gem') {
    path(c, 'M-97-16L-61-61L54-61L96-15L3 74Z', '#76e2e3', w)
    path(c, 'M-90-14L-30-11L3 67L-7 60Z M39-13L89-14L5 65Z', '#3085a4', 0)
    path(c, 'M-47-54L-17-54L-37-23L-74-24Z M-22-2L1 44L7-2Z', '#f2ffff', 0)
    path(c, 'M-92-14L90-14M-27-57L-37-13L4 68L37-14L19-57', undefined, w * .56, '#275e7b')
  } else if (p.kind === 'bag') {
    path(c, 'M-32-39L-60-84L-16-73L28-92L53-82L32-40C70-17 104 35 66 62Q13 90-65 64C-95 42-81-18-32-39Z', '#f6d594', w)
    path(c, 'M-35-43L39-43L35-29L-35-32Z', '#b23e32', w * .72)
    path(c, 'M-19 3C-10-23 31-12 19 6Q-2 17 1 26', undefined, 12)
    dot(c, 1, 43, 7, 7, ink)
  } else if (p.rock) {
    path(c, 'M-98 27Q-93 13-68-7L-23-42Q-5-58 32-52L66-43Q79-39 83-14L96 11Q100 33 73 36L37 39Q3 61-72 52Q-103 51-98 27Z', '#948477', w)
    path(c, 'M-76 43L-9 36L43 14L81 13L76 27L32 32L-6 47Z', '#806e60', 0)
  } else if (p.kind === 'large') {
    path(c, 'M-99 23Q-98 10-88 5Q-81-23-67-24L-50-25Q-39-42-20-45Q-6-63 9-60Q42-63 54-50L63-38Q92-35 92-15L101 12Q103 34 88 45Q81 58 50 53L22 56Q-4 61-19 52Q-34 47-60 52Q-83 55-87 45Z', '#ffd909', w)
    dot(c, -23, -29, 15, 7, '#fff7a6', 0, -.5)
    dot(c, -46, -10, 8, 5, '#fff7a6', 0, -.66)
  } else if (seed % 2) {
    path(c, 'M-97 29L-86 7Q-84-26-65-32L-20-46Q-7-65 17-62C51-64 74-53 78-31L92-12Q105 15 94 34L48 51Q10 51-5 57L-46 61Q-76 66-84 52Q-101 50-97 29Z', '#ffd909', w)
    dot(c, 27, -35, 17, 9, '#fff7a6', 0, .2)
  } else {
    path(c, 'M-98 27Q-92 13-81 5Q-80-20-52-22L-28-30Q-5-74 31-61Q50-60 61-39Q63-31 80-24Q96-17 95 6Q106 29 94 42Q81 57 52 53Q26 64-15 57L-30 52Q-72 59-85 50Q-102 45-98 27Z', '#ffdb0a', w)
    dot(c, 24, -37, 18, 9, '#fff7a6', 0, .37)
    if (p.radius >= 65) dot(c, 52, -17, 7, 5, '#fff7a6', 0, .66)
  }
  c.restore()
}

function bin(c: Ctx, r: Round) {
  const catchUp = r.reward
  const t = catchUp ? r.time - catchUp.at : Infinity
  const duration = catchUp ? flightTime(catchUp.piece) : 0
  const bump = Math.max(0, 1 - Math.abs(t - duration) / .07)
  c.save()
  c.translate(0, 4 * bump)
  path(c, 'M319 234L339 216L543 218L566 234L550 267H328Z', '#765644')
  path(c, 'M319 234L339 216L543 218L566 234L556 236L539 224L344 223L328 237Z', '#c09b76', 2.5)
  c.restore()
  if (catchUp && t < duration) {
    const p = catchUp.piece
    const from = loadPose(p, 0, catchUp.angle, 1)
    const f = t / duration
    const heavy = p.kind === 'large' || (p.bag?.weight ?? 1) >= 1.5
    const x = 442 + (from.x - 442) * (1 - f) ** (heavy ? 1.8 : 1.18)
    const lift = heavy ? 315 : p.rock ? 440 : 502
    const y = from.y + (316 - from.y) * f - lift * f * (1 - f)
    c.save()
    // Only mask the falling half, behind the lip. Nothing scales away.
    if (f > .74) {
      c.beginPath()
      c.rect(-155, -50, 1800, 300)
      c.clip()
    }
    c.translate(x, y)
    const spin = heavy ? -.13 * Math.sin(Math.PI * f) : -Math.PI * f * (p.rock ? .29 : p.radius > 50 ? .23 : 1.04)
    c.rotate(spin - from.wrist * (1 - f))
    item(c, p, 0, 0)
    c.restore()
  }
  c.save()
  c.translate(0, 4 * bump)
  path(c, 'M324 237L562 236L554 307Q479 309 409 306L330 308Z', '#b48e69')
  path(c, 'M327 271L431 272L475 270L557 271M347 256L376 255L367 258L399 257M482 289Q499 286 528 288M341 297L366 296', undefined, 2.1, '#77543e')
  path(c, 'M319 232Q380 235 418 233L566 232L565 247L470 248L401 246L320 248Z', '#d1af8c')
  path(c, 'M350 249L368 248L369 308L351 308ZM516 247L534 248L533 307L514 307Z', '#c7a580', 2.4)
  for (const x of [359, 524]) for (const y of [257, 297]) dot(c,x,y,2.6,2.4,'#59453a')
  c.restore()
}

const openJaw = -.37
function biteAngle(p: Piece) {
  return Math.max(-.22, .17 - (p.radius - 28) * .007)
}

function hook(c: Ctx, r: Round, compact: boolean) {
  const shot = r.blast
  const since = shot ? r.time - shot.at : Infinity
  const frozen = shot && since < shot.delay ? shot : undefined
  const angle = frozen?.angle ?? r.angle
  let length = frozen?.length ?? r.length
  if (r.done && r.reward && r.time - r.reward.at < .65) {
    length = rest * (1 - Math.max(0, 1 - (r.time - r.reward.at) / .22) ** 2)
  }
  if (shot && !r.held && !frozen && r.phase === 'reel' && since < shot.delay + .09) {
    length += (shot.length - length) * (1 - (since - shot.delay) / .09)
  }
  const p = frozen?.piece ?? r.held
  const pose = frozen?.pose ?? (p && loadPose(p, length, angle, r.grip))
  const fold = pose?.grip ?? r.grip
  const close = smooth(fold)
  const spread = r.phase === 'out' ? smooth(r.age / .05) : p || r.phase === 'grip' ? 1 - close : 0
  // Opening the rigid jaws shortens their reach. Advance only the drawn pin,
  // leaving the contact point and the load's path in world space untouched.
  const pin = length + 11 * spread
  const x = pivot.x + Math.sin(angle) * pin, y = pivot.y + Math.cos(angle) * pin
  const kick = r.reward ? Math.max(0, 1 - (r.time - r.reward.at) / .19) : 0
  // The empty jaws spring apart on impact and settle on the way back.
  const release = shot && !frozen && r.phase === 'reel' && !p
    ? Math.max(0, 1 - (since - shot.delay) / .16) : 0
  line(c, pivot.x, pivot.y, x, y, compact ? 4.2 : 2.55)
  if (pose && p) {
    c.save()
    c.translate(pose.x, pose.y)
    c.rotate(-pose.wrist * close)
    item(c, p, 0, 0)
    c.restore()
  }
  c.save()
  c.translate(x, y)
  // Resume from the last loaded angle as the charge releases the jaws.
  const free = shot && release ? mix(angle, shot.pose.wrist, release) : angle
  c.rotate(-(pose?.wrist ?? free + (.18 - free) * kick - Math.sin(kick * Math.PI) * .85))
  // Move both jaws around one pin. Even the widest load gets a visible bite.
  let turn: number
  if (p) {
    const settle = .015 * Math.sin(Math.PI * smooth((fold - .8) / .2))
    turn = mix(openJaw, biteAngle(p), close) + settle
  } else if (kick && r.reward) {
    turn = mix(biteAngle(r.reward.piece), openJaw, smooth((1 - kick) / .2)) * smooth(kick / .8)
  } else {
    // A miss stays shut until home. A new cast can interrupt the reopening.
    const home = 1 - smooth((r.time - r.emptyReturnAt) / .08)
    turn = .425 * Math.max(close, home * (1 - spread)) + openJaw * spread - .38 * release ** 2
  }
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(0, 5)
    c.scale(sign, 1)
    c.rotate(turn)
    path(c, 'M-2-2Q31-2 35 24Q39 44 26 55Q29 23 6 15L-2 11Z', '#b8bab9', compact ? 4.2 : 3.15)
    c.restore()
  }
  dot(c, 0, 5, 12, 12, '#b1afaa', 3.4)
  dot(c, .5, 4.5, 4, 4, '#f3d997', 2.2)
  c.restore()
}

// A few broad lobes, followed by uneven wisps and ballistic debris.
// Offsets and drift stay fixed between frames, including a pause or resize.
const smoke = [
  [-46, -21, 1.18, 0], [34, -43, .96, .024], [65, 9, .72, .05],
  [-11, 32, .85, .012], [-72, 28, .59, .084], [-5, -53, .72, .062],
  [21, -4, 1.2, .008], [-30, -6, .86, .036], [96, -34, .38, .098],
]
function powder(c: Ctx, r: Round) {
  const b = r.blast
  if (!b) return
  const t = r.time - b.at - b.delay
  if (t > .61 || (r.done && !r.settling)) return
  const { x, y } = b.pose
  c.save()
  if (t < 0) {
    const f = 1 + t / b.delay
    const d = b.length * f
    c.translate(pivot.x + Math.sin(b.angle) * d, pivot.y + Math.cos(b.angle) * d)
    c.rotate(-b.angle + .08 * Math.sin(f * 14))
    path(c,'M-13 -21L-12 20Q-4 25 12 20L13 -22Z','#c74a33')
    dot(c,0,-21,13,5,'#ff9763',2.4)
    path(c,'M-13-8H13L13 6L-13 7Z','#ffe9ac',2)
    path(c,'M0-21Q-9-41 2-44',undefined,3)
    dot(c,2,-44,7,6,'#ffb51a',1.4)
    dot(c,2,-44,3,3,'#fff8b3')
  } else {
    burst(c, x, y, t, b.piece)
  }
  c.restore()
}

function burst(c: Ctx, x: number, y: number, t: number, piece: Piece) {
  const barrel = piece.kind === 'barrel'
  c.save()
  c.translate(x,y)
  if (barrel) {
    c.rotate(piece.x % 5 * .13 - .26)
    c.scale(1.53,1.53)
  }
  c.scale(piece.x % 2 ? 1 : -1, 1)
  if (t < .18) {
    c.save()
    const progress = t / .18
    const s = .52 + .63 * Math.sin(Math.PI * progress ** .76)
    c.scale(s, s)
    c.rotate(-.09 + progress * .17)
    c.globalAlpha = Math.min(1, (1 - progress) * 4)
    // Round scallops alternate with broken strokes, like the ink on the pier.
    path(c, 'M-110 16Q-92 3-67-8Q-84-28-57-36L-77-69L-33-48Q-29-68-15-62L-3-100Q5-66 19-49Q29-56 36-43L85-63L61-29Q80-25 68-7L102 4L66 16Q79 41 49 44L54 80L21 58Q14 73-5 57L-48 89L-40 48Q-63 52-63 34L-94 40L-79 19Z', '#ffad3e', 3.2)
    path(c, 'M-65 8L-35-8Q-50-25-27-25L-34-46L-6-29L4-57L15-30Q31-42 29-24L57-33L34-7L70 5L32 16Q47 25 24 34L24 46L5 32L-26 54L-22 26Q-40 35-42 16Z', '#ffe485', 0)
    path(c, 'M-42 1Q-21-3-24-21L-6-14L5-29L18-8L41 2L18 10L20 25L-4 16L-24 27L-19 10Z', '#fffbdc', 0)
    path(c, 'M-83-28L-99-35M38-60L47-79M88 38L103 44M-2 76L-6 91', undefined, 4.2, '#603823')
    c.restore()
  }
  for (const [u,v,size,lag] of smoke) {
    const f = (t - lag - .082) / (.32 + size * .12)
    if (f <= 0 || f >= 1) continue
    const d = Math.sqrt(f) * 1.38
    const s = size * (.55 + Math.sin(f * Math.PI) * .58)
    c.save()
    c.globalAlpha = Math.min(1, f * 10, (1-f)*2.2)
    c.translate(u*d + f*f*26, v*d - f*f*58)
    c.rotate(v*.05+f*.45)
    c.scale(s,s)
    path(c,'M-36 1Q-39-17-25-21C-19-42 10-39 14-27Q34-29 35-9C56 6 32 35 18 27Q-6 43-18 28Q-39 27-36 1Z','#ead2b0',2.6)
    path(c,'M-31 2Q-35-14-22-18C-15-37 8-36 12-23Q31-26 31-7Q29 7 14 9Q-1 21-12 11Q-30 19-31 2Z','#fff0ce',0)
    c.restore()
  }
  for(let i=0;i<13;i++) {
    const f=t/(.35 + .05*(i%6))
    if (f >= 1) continue
    c.save()
    c.globalAlpha = Math.min(1, t * 20, (1-f)*3)
    c.translate(Math.cos(i*2.4)*(92+13*(i%7))*f,(-74-i*16)*f+220*f*f)
    c.rotate(i+f*(i%2 ? -8 : 9))
    const size=.5+(i%4)*.24
    c.scale(size,size)
    if (barrel) {
      path(c,'M-16-4L5-6L2-2L19-3L10 4L-9 6L-6 2L-14 3Z', i%2 ? '#c04b31' : '#d9a366',1.9)
    } else path(c,'M-8 2L-5-6L5-4L8 1L1 6Z',piece.rock ? '#907665' : '#ffc842',1.7)
    c.restore()
  }
  c.restore()
}

const numbers = glyphs.map(d => new Path2D(d))
const plus = new Path2D('M3 16Q12 15 21 16M12 6L11 26')

// The knot pops at the lip of the crate. Only the packing paper shows
// during the toss, so a heavy bag and a light bag look equally mysterious.
function unpack(c: Ctx, dt: number, powder: boolean) {
  if (dt > .48) return
  c.save()
  c.translate(452, 239)
  c.globalAlpha = Math.min(1, (.48 - dt) * 6)
  for (const [i, dx] of [-91, -55, -34, 19, 53, 102].entries()) {
    const t = Math.max(0, (dt - (i % 3) * .024) / .48)
    const y = t * (215 * t - 215 - i % 3 * 45)
    c.save()
    c.translate(dx * t, y)
    c.rotate(dx * .03 + t * (i % 2 ? 7 : -6))
    if (powder || i % 2 === 0) {
      path(c, 'M-7-2Q-3-6 8-4L5 4L-5 3Z', i % 2 ? '#e26042' : '#fff0b8', 1.6)
    } else dot(c, 0, 0, 8.4, 5.2, '#ffd44f', 2.3)
    c.restore()
  }
  c.restore()
}

function prize(c: Ctx, powder: boolean) {
  c.save()
  c.translate(-28, 16)
  if (powder) {
    c.rotate(-.48)
    path(c, 'M0-10Q-4-19 6-20', undefined, 2.3)
    for (const [x, y] of [[-5, 3], [5, -3], [5, 6]]) {
      c.save()
      c.translate(x, y)
      path(c, 'M-5-13L-5 11Q0 16 5 11L5-13Z', '#dc5738', 1.7)
      dot(c, 0, -13, 5, 2.8, '#ff996f', 1.5)
      c.restore()
    }
    path(c, 'M-11-2L10-3L11 4L-10 5Z', '#ffe49a', 1.6)
  } else {
    dot(c, 0, 0, 14, 14.5, '#efac36', 2)
    dot(c, -2, -1, 11, 13, '#ffe35f', 1.4)
    path(c, 'M-7-5L-4-8M-3 6L1-6', undefined, 2.6, '#fff9cf')
  }
  c.restore()
}

function amount(c: Ctx, digits: Path2D[], rock: boolean) {
  for (const shape of digits) {
    c.strokeStyle = '#fff5d9'
    c.lineWidth = 6.1
    c.stroke(shape)
    c.strokeStyle = rock ? '#58433b' : '#8a460d'
    c.lineWidth = 3.6
    c.stroke(shape)
    c.translate(25, 0)
  }
}

function reward(c: Ctx, r: Round, compact: boolean) {
  if (r.delivery?.paid) {
    const dt = r.time - r.delivery.at - gullFlight.drop
    if (dt < .9) {
      const digits = [plus, ...Array.from(String(r.delivery.piece.points), n => numbers[+n])]
      c.save()
      c.globalAlpha = Math.min(1, (.9 - dt) * 3)
      c.translate(436, 383 - 70 * dt)
      const scale = compact ? 1.92 : 1.48
      c.scale(scale, scale)
      c.translate(-digits.length * 12.5, 0)
      amount(c, digits, false)
      c.restore()
    }
  }
  if (r.reward && (!r.done || r.settling)) {
    const { piece, at } = r.reward
    const dt = r.time - at - (piece.bag ? flightTime(piece) : 0)
    if (dt < 0 || dt > .95) return
    const powder = piece.bag?.reward === 'powder'
    if (piece.bag) unpack(c, dt, powder)
    c.save()
    c.globalAlpha = Math.min(1, (.95 - dt) * 3)
    const digits = [plus, ...Array.from(String(powder ? 1 : piece.points), n => numbers[+n])]
    c.save()
    c.translate(piece.bag ? 823 : 787, 124 - 80 * dt)
    const pop = piece.bag && dt < .24 ? 1 + .15 * Math.sin(dt * Math.PI / .24) : 1
    const scale = (compact ? 2.1 : 1.5) * pop
    c.scale(scale, scale)
    c.translate(-digits.length * 12.5, 0)
    if (piece.bag) prize(c, powder)
    amount(c, digits, piece.rock)
    c.restore()
    if (!piece.rock && !piece.bag && dt < .48) {
      for (let k = 0; k < 6; k++) {
        const a = k * (Math.PI / 3) + .42
        const d = 34 + dt * 140
        const x = pivot.x + d * Math.cos(a), y = pivot.y + d * Math.sin(a)
        line(c, x, y, x + Math.cos(a) * 17, y + Math.sin(a) * 17, 6 * (1 - dt / .48), '#ffed73')
      }
    }
    c.restore()
  }
}

// A subtle, fixed paper grain breaks up the perfectly flat sand and sky.
const paper = new WeakMap<Ctx, CanvasPattern>()
export function grain(c: Ctx) {
  let pattern = paper.get(c)
  if (!pattern) {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 192
    const ctx = tile.getContext('2d')!
    const pixels = ctx.createImageData(tile.width, tile.height)
    let seed = 2117
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      pixels.data.fill(seed & 0x80000000 ? 255 : 0, i, i + 3)
      pixels.data[i + 3] = (seed >>> 26) % 6
    }
    ctx.putImageData(pixels, 0, 0)
    pattern = c.createPattern(tile, 'repeat')!
    paper.set(c, pattern)
  }
  c.fillStyle = pattern
  c.fillRect(-155, 0, width + 310, height)
}

export function paint(c: Ctx, r: Round, compact: boolean) {
  // The controls have a separate rail below the canvas. Expand only the scenery at either
  // side of the 4:3 world, keeping angles, hitboxes and distances intact.
  const scale = c.canvas.height / height
  c.setTransform(scale, 0, 0, scale, (c.canvas.width - width * scale) / 2, 0)
  c.lineCap = c.lineJoin = 'round'
  sea(c, r)
  girl(c, r)
  const gullOffset = compact ? 60 : 0
  pier(c, gullOffset)
  gull(c, r, gullOffset)
  bin(c, r)
  for (const { body, cargo } of r.crabs) hermit(c, body, r.time, cargo.kind === 'bag')
  for (const p of r.pieces) item(c, p)
  feathers(c, r)
  hook(c, r, compact)
  courier(c, r, gullOffset)
  powder(c, r)
  for (const { piece, at } of r.bursts) {
    if (r.time - at < .62) burst(c, piece.x, piece.y, r.time - at, piece)
  }
  grain(c)
  reward(c, r, compact)
}
