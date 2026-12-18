import { height, pivot, width, type Piece, type Round } from './game'
import { drawing } from './ink'

const ink = '#292322', wood = '#ab9786', skin = '#ffe1c8', hair = '#45342e'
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

function sea(c: Ctx, r: Round) {
  const light = [0,1,2,0,1,2,0,2][r.index]
  c.fillStyle = ['#afd6f8', '#a4dfe8', '#ffc9aa'][light]
  c.fillRect(0, 0, width, height)
  if (light === 2) dot(c, 1160, 184, 61, 60, '#ffebaf')
  for (const [x, y, size] of [[773, 56, .93], [1126, 125, .8]]) {
    c.save()
    c.translate(x + 38 * Math.sin(r.time * .09 + size * 11), y)
    c.scale(size, size)
    path(c, 'M0 18Q1 7 24 4Q30-12 49-11C61-40 102-31 112-18Q133-27 149-10C175-11 209 8 194 22Q183 33 157 32C144 43 111 42 97 40Q59 50 38 36Q-1 36 0 18Z', '#fffcfa', 2.6)
    c.restore()
  }
  path(c, 'M0 235Q107 222 204 231T593 242Q674 245 758 211T908 202Q974 219 1045 200T1201 204Q1299 223 1365 201T1460 202V274H0Z', ['#96bba7','#91b8a2','#ba9e8f'][light], 2)
  path(c, 'M0 241Q701 237 835 234T1195 233L1451 231V300H0Z', light === 2 ? '#dfad92' : '#81aec0', 1.65)
  for (let i = 0; i < 9; i++) {
    const x = 611 + i * 98 + 11 * Math.sin(r.time + i)
    line(c, x, 240 + (i % 3) * 6, x + 18 + (i * 17 % 31), 240 + (i % 3) * 6, 2.5, '#ffffff99')
  }
  path(c, 'M0 255Q125 249 310 256Q519 250 705 257T1045 254Q1225 249 1450 254V1090H-1Z', '#c3a37c', 0)
  path(c, 'M-2 610Q137 586 238 600T419 606Q503 594 598 601T797 588Q886 570 998 588T1190 592Q1329 581 1450 595V1090H-2Z', '#b7885c', 0)
  // A few quiet sand marks, deliberately much fainter than any target.
  for (let i = 0; i < 14; i++) {
    const x = (i * 461 + 37) % width, y = 327 + i * 211 % 746
    dot(c, x, y, 2 + i % 4, 1.8, '#6238172e')
    if (!(i % 3)) dot(c, x + 9, y - 4, 2, 1.6, '#6238172e')
  }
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
  path(c, 'M-3 207L77 208L156 204L345 206L487 209L567 211L632 212L631 232L550 234L321 231L138 229L-3 231Z', '#baa99a')
  path(c, 'M103 208L102 226M186 210L208 210M334 209L332 223L335 228M425 224L477 226M293 212L302 211M0 302L33 306L72 304L100 308L183 306L285 308L369 304L457 306L567 304L582 307', undefined, 2.5)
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
  const hop = r.reward && !r.reward.rock ? Math.max(0, 1 - (r.time - r.reward.at) * 3) : 0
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
  const spin = (193 - r.length) / 28
  const bob = heavy ? 2.5 * Math.sin(spin) : 0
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
  // Red striped tee and the supporting elbow.
  path(c, 'M352 205Q366 158 398 127L430 119Q459 137 468 181L447 185L442 173L438 207Z', '#c34b46')
  path(c, 'M367 170L429 181L433 176L371 164ZM357 192L438 203V197L359 186ZM384 146L461 161L459 155L389 140Z', '#edbcaa', 0)
  path(c, 'M381 162L385 181L409 177L406 160M443 162L448 185L468 181', '#c34b46', 2.7)
  path(c, 'M385 173L408 170L408 175L386 179ZM446 176L464 172L466 178L448 181Z', '#f5baa0', 0)
  c.save()
  c.translate(0, bob + 1.2 * Math.sin(r.time * 2.5))
  // Pigtails and the strand under the cap.
  path(c, 'M388 99Q367 95 350 114L362 113L352 127L368 119L363 134Q384 122 391 107M494 98Q517 96 531 112L517 109L527 124L513 118L518 130L493 109', hair)
  path(c, 'M378 100L386 96L394 108L386 112ZM494 98L502 98L506 107L496 110Z', '#cf4235', 2)
  path(c, 'M388 80Q410 35 476 54Q503 63 501 99Q507 135 476 141Q447 147 411 128L399 119Z', skin)
  path(c, 'M382 83Q379 105 402 122L414 122L417 83L422 101Q432 86 436 65Q441 77 439 91Q447 83 453 64Q459 74 460 90Q466 82 469 65L478 81L478 63Q488 69 491 91L493 74L500 90L499 58L427 42Z', hair)
  path(c, 'M408 111Q399 101 394 111Q390 123 406 126', skin, 2.6)
  const blink = r.time % 4.4 > 4.23
  for (const [x, wide] of [[446, 16], [486, 12]]) {
    const y = x === 446 ? 103 : 101
    const look = Math.sin(r.angle) * 3
    c.save()
    c.translate(x, y)
    if (!blink) {
      const k = heavy ? 1.23 : 1
      dot(c, 0, 4, wide, 8 * k, '#fffcf8')
      dot(c, 5 + look, 1.3, 4.4, 5.1, ink)
      if (!heavy) {
        c.beginPath()
        c.moveTo(-wide * .61, 11)
        c.quadraticCurveTo(wide * .55, 13, wide * .9, 6.6)
        c.lineWidth = 1.75
        c.strokeStyle = '#5b4840'
        c.stroke()
      }
      c.fillStyle = skin
      c.fillRect(-wide - 1, -9, wide * 2 + 2, 9)
    }
    line(c, -wide, heavy ? -3 : 1, wide - 1, 0, 2.9)
    c.restore()
  }
  path(c, 'M428 117L433 117M482 116L487 116', undefined, 2.5, '#e8b29b')
  if (heavy) dot(c, 468, 131, 4, 3.5, ink)
  else path(c, 'M465 132Q469 129 473 131', undefined, 2.6)
  path(c, 'M381 94Q371 51 406 35Q465 5 492 54Q525 50 555 60Q565 65 556 69Q532 74 482 66Q450 55 381 94Z', '#82b6a4', 3.8)
  path(c, 'M390 89Q446 59 493 54M431 26Q450 35 432 52L414 59L409 73', undefined, 2.3, '#466e65')
  path(c, 'M429 48L437 54M424 52L430 59M410 56L418 64M405 64L413 69', undefined, 1.7, '#43695e')
  c.restore()
  path(c, 'M392 182Q394 207 409 209Q420 212 428 203L448 148Q452 133 438 133L420 132Q414 129 412 124Q405 119 407 132Q409 145 428 146L409 192L408 178Z', skin, 3.2)
  path(c, 'M412 128Q415 137 425 138M408 180L409 193', undefined, 2.3)
}

function item(c: Ctx, p: Piece, x = p.x, y = p.y, scale = 1) {
  if (scale < .01) return
  c.save()
  c.translate(x, y)
  const size = p.radius / 100
  c.scale(size * scale * (p.x % 3 === 0 ? -1 : 1), size * scale)
  c.rotate((p.x % 7 - 3) * .044)
  const w = 2.85 / size
  if (p.kind === 'gem') {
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
  } else if (p.x % 2) {
    path(c, 'M-97 29L-86 7Q-84-26-65-32L-20-46Q-7-65 17-62C51-64 74-53 78-31L92-12Q105 15 94 34L48 51Q10 51-5 57L-46 61Q-76 66-84 52Q-101 50-97 29Z', '#ffd909', w)
    dot(c, 27, -35, 17, 9, '#fff7a6', 0, .2)
  } else {
    path(c, 'M-98 27Q-92 13-81 5Q-80-20-52-22L-28-30Q-5-74 31-61Q50-60 61-39Q63-31 80-24Q96-17 95 6Q106 29 94 42Q81 57 52 53Q26 64-15 57L-30 52Q-72 59-85 50Q-102 45-98 27Z', '#ffdb0a', w)
    dot(c, 24, -37, 18, 9, '#fff7a6', 0, .37)
    if (p.radius >= 65) dot(c, 52, -17, 7, 5, '#fff7a6', 0, .66)
  }
  c.restore()
}

function trail(c: Ctx, r: Round) {
  const m = r.miss
  if (!m) return
  const fade = (r.time - m.at) / 1.05
  if (fade >= 1) return
  c.save()
  c.globalAlpha = .64 * (1 - fade)
  c.setLineDash([9, 16])
  line(c, pivot.x, pivot.y, pivot.x + m.distance * Math.sin(m.angle),
    pivot.y + m.distance * Math.cos(m.angle), 4, '#fff5cb')
  c.restore()
}

function hook(c: Ctx, r: Round) {
  const dx = Math.sin(r.angle), dy = Math.cos(r.angle)
  const x = pivot.x + dx * r.length, y = pivot.y + dy * r.length
  const fold = r.grip
  const size = Math.min(1, r.length / 120)
  if (size < .01) return
  line(c, pivot.x, pivot.y, x, y, 2.55)
  const p = r.held
  // Close around the actual contact point before bringing the load in line.
  if (p) {
    const offset = (32 + .47 * p.radius) * size
    const mix = fold * fold * (3 - 2 * fold)
    item(c, p, p.x + (x + dx * offset - p.x) * mix, p.y + (y + dy * offset - p.y) * mix, size)
  }
  c.save()
  c.translate(x, y)
  c.rotate(-r.angle)
  c.scale(size, size)
  for (const sign of [-1, 1]) {
    c.save()
    const gap = p ? Math.min(p.radius * .96 + 5, 78) : 6
    c.scale(sign * (1 + fold * (gap / 30 - 1)), 1 + fold * ((p?.radius ?? 24) - 28) / 115)
    c.rotate(fold * (p ? .075 : .26))
    path(c, 'M-2 3Q31 3 35 29Q38 43 29 58Q31 26 6 20L-2 16Z', '#b8bab9', 3.15)
    c.restore()
  }
  dot(c, 0, 5, 12, 12, '#b1afaa', 3.4)
  dot(c, .5, 4.5, 4, 4, '#f3d997', 2.2)
  c.restore()
}

function lettering(c: Ctx, text: string, x: number, y: number, size: number, color = ink, edge = false) {
  c.font = '600 ' + size + 'px "Nunito Variable", "PingFang SC", "Microsoft YaHei", sans-serif'
  if (edge) {
    c.lineWidth = 7
    c.strokeStyle = '#fff8dc'
    c.strokeText(text, x, y)
  }
  c.fillStyle = color
  c.fillText(text, x, y, /^\d+$/.test(text) ? 144 : 300)
}

function hud(c: Ctx, r: Round, compact: boolean) {
  c.save()
  const pulse = r.reward ? Math.max(0, 1 - (r.time - r.reward.at) / .23) : 0
  const font = compact ? 52 : 41
  const left = compact ? 23 : 34
  const numbers = left + font * 2 + 15
  lettering(c, '余额', left, 20 + font, font)
  lettering(c, String(r.score), numbers, 20 + font, font + 2 + pulse * 6, r.qualified ? '#155a46' : ink)
  lettering(c, '目标', left, 30 + font * 2, font - 3)
  lettering(c, String(r.stage.target), numbers, 30 + font * 2, font)
  c.textAlign = 'right'
  const last = r.remaining === 0 && !r.done
  const color = r.remaining <= 5 ? '#a6301c' : ink
  lettering(c, last ? '最后一钩' : Math.ceil(r.remaining) + ' 秒', width - 34, 29 + font, font + 4, color)
  if (!last) {
    c.translate(width - 50 - font * 3.1, font * .64 + 26)
    const radius = font * .46
    dot(c, 0, 0, radius, radius, '#fffae9', 3.4)
    line(c, 0, -radius - 1, 0, -radius - 7, 4)
    line(c, -6, -radius - 8, 6, -radius - 8, 5)
    line(c, 0, 0, -radius * .45, -2, 3.4)
    c.rotate(r.elapsed * 2 * Math.PI / r.stage.seconds)
    line(c, 0, 3, 0, -radius * .76, 3.8, '#bd4331')
  }
  c.restore()
  if (r.reward) {
    const dt = r.time - r.reward.at
    if (dt > .95) return
    c.save()
    c.globalAlpha = Math.min(1, (.95 - dt) * 3)
    c.textAlign = 'center'
    lettering(c, '+' + r.reward.points, 712, 162 - 85 * dt, compact ? 66 : 48, r.reward.rock ? '#705949' : '#a04c04', true)
    if (!r.reward.rock && dt < .48) {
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
function grain(c: Ctx) {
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
  c.fillRect(0, 0, width, height)
}

export function paint(c: Ctx, r: Round, compact: boolean) {
  c.setTransform(c.canvas.width / width, 0, 0, c.canvas.height / height, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  sea(c, r)
  girl(c, r)
  const gullOffset = compact ? 62 : r.stage.target >= 10000 ? 24 : 0
  pier(c, gullOffset)
  gull(c, r, gullOffset)
  trail(c, r)
  for (const p of r.pieces) item(c, p)
  hook(c, r)
  if (r.blast && r.time - r.blast.at < .36) {
    const f = (r.time - r.blast.at) / .36
    c.save()
    c.translate(r.blast.x, r.blast.y)
    c.globalAlpha = 1 - f * f
    c.scale(.35 + f, .35 + f)
    path(c, 'M-98 13L-54-12L-80-69L-32-43L-12-88L19-39L80-76L46-13L93 13L44 25L62 83L12 50L-33 90L-34 47L-91 62L-60 25Z', '#f57139', 3)
    dot(c, 0, 0, 48, 47, '#ffe985')
    c.restore()
  }
  grain(c)
  hud(c, r, compact)
}
