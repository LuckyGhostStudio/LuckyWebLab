const $ = (q) => document.querySelector(q)
const $$ = (q) => [...document.querySelectorAll(q)]
const canvas = $('canvas'),
  c = canvas.getContext('2d'),
  ink = '#2a231e'
c.scale(2, 2)
c.lineCap = c.lineJoin = 'round'
function art(d, fill, stroke = ink, w = 1.9) {
  const path = new Path2D(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (stroke) {
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke(path)
  }
}
function dot(x, y, rx, ry, color, edge = false) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = ink
    c.lineWidth = 1.7
    c.stroke()
  }
}
const rockPath = 'M-24 4L-12 -9Q-5 -15 8 -14Q17 -12 23 -2L26 7Q24 12 14 11L-6 14L-20 13Q-28 11 -24 4Z'
const goldPath =
  'M-26 5Q-26 -7 -19 -9L-15 -10Q-10 -18 0 -16L8 -15Q16 -17 20 -6L25 -2Q30 11 21 13L4 15Q-4 17 -12 14L-19 14Q-29 14 -26 5Z'
function prize(type, x, y, s = 1) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  if (type === 'rock') {
    art(rockPath, '#99877c')
    art('M-13 10L1 6L18 3L21 6L18 8L0 10Z', '#796457', null)
  } else {
    art(goldPath, '#ffd72f')
    dot(-8, -9, 6, 3, '#fff6a8')
    dot(1, -7, 2, 2, '#fff6a8')
  }
  c.restore()
}
function coast(moving) {
  c.fillStyle = '#abd7f5'
  c.fillRect(0, 0, 850, 254)
  art(
    'M0 81Q58 69 91 73Q179 50 254 75Q313 44 390 73Q447 77 493 67Q527 60 550 62Q604 26 669 60Q751 71 769 67Q826 56 850 61V103H0Z',
    '#91b3a7',
    ink,
    1.3,
  )
  art('M0 84Q217 83 364 85Q612 83 850 84V154H0Z', '#7ab7bf', ink, 1.45)
  for (const [x, y] of [
    [408, 106],
    [468, 95],
    [605, 117],
    [751, 100],
    [545, 110],
    [28, 121],
    [695, 97],
    [126, 110],
    [775, 119],
  ]) {
    art('M' + x + ' ' + y + 'q8 3 18 0l7 1', null, '#fcfaf0', 1.6)
  }
  for (const [x, y, s] of [
    [21, 32, 0.68],
    [415, 28, 0.79],
    [711, 23, 0.96],
    [608, 37, 0.39],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    art(
      'M0 12Q-2 3 18 2Q29 -13 47 -8Q61 -13 70 1Q91 0 92 12Q92 22 73 20Q55 27 37 20Q25 24 19 20Q0 22 0 12Z',
      '#fffaf5',
    )
    c.restore()
  }
  art('M0 132Q89 128 156 133Q292 127 380 130T570 131Q682 127 850 131V255H0Z', '#d2af88', ink, 1.45)
  art('M0 214Q116 216 202 207T402 213Q573 219 713 210T854 213V255H0Z', '#be946e', null)
  for (let i = 0; i < 52; i++) {
    const x = (i * 197 + 36) % 850,
      y = ((i * 73 + 39) % 107) + 138
    dot(x, y, 1.1 + (i % 2), 0.86, '#74553438')
    if (i % 4 === 0) dot(x + 4, y + 2, 0.8, 0.9, '#74553443')
  }
  prize('gold', 76, 176, 0.7)
  prize('rock', 262, 198, 0.88)
  prize('gold', 665, 175, 1.46)
  prize('rock', 774, 228, 0.64)
  const wood = '#bba998'
  art('M0 85L93 84L350 85L336 101H0Z', wood)
  art('M20 106H40V152H21ZM144 104H161L159 152H144ZM284 107L301 105L301 155H283Z', '#968373')
  // A resting gull and the drawn player from the approved second sheet.
  art('M92 83L92 96L87 96M100 83V96L104 96', null)
  art('M54 74Q77 70 85 60C94 39 112 40 112 59Q124 77 103 83Q83 90 54 74Z', '#fffdf8')
  art('M61 75Q82 68 96 71Q81 86 61 75Z', '#e3e3df')
  art('M113 54Q122 53 134 60L113 60Z', '#ffbc34')
  dot(102, 54, 2.6, 2.8, ink)
  art('M80 133L79 98Q89 94 112 97L113 133Z', wood)
  art('M278 113L280 83Q290 77 298 87L300 115ZM321 115L327 86Q334 79 340 87L340 116Z', '#917f70')
  art('M293 69L329 68Q344 77 333 95L290 96Z', '#928377')
  for (let x = 293; x < 331; x += 5) art('M' + x + ' 69q8 12 0 26', null)
  dot(293, 82, 10, 14, '#b9a999', true)
  const ax = 263 + Math.sin(moving) * 4,
    ay = 83 + Math.cos(moving) * 9
  for (const [color, w] of [
    [ink, 7],
    ['#aa5740', 4],
  ])
    art('M292 83L280 83L' + ax + ' ' + ay, null, color, w)
  // Anchor the arm at the sleeve and the handle.
  for (const [color, w] of [
    [ink, 13],
    ['#fbdcc2', 9],
  ])
    art('M222 86Q241 106 249 90L' + ax + ' ' + ay, null, color, w)
  dot(ax, ay, 7, 6, '#fbdcc2', true)
  c.drawImage(girl, 151, -1, 130, 113)
  art('M0 108L49 109L124 108Q226 109 255 107L353 108L353 123L220 124L143 123L0 124Z', wood)
  art(
    'M0 112L33 113M138 117L174 116M276 112L296 113M36 139L35 145M117 108L116 122M242 108L243 123',
    null,
    '#6b5346',
    1,
  )
  for (const x of [28, 98, 156, 291, 343]) dot(x, 116, 2.2, 2.2, '#877468', true)
}
function boom(x, y, t) {
  const f = t / 0.44
  if (f < 0 || f >= 1) return
  c.save()
  c.translate(x, y)
  c.globalAlpha = 1 - f ** 2
  if (f < 0.27) {
    c.save()
    c.scale(0.7 + f * 2, 0.7 + f * 2)
    art(
      'M-36 -3L-15 -10L-20 -31L0 -17L22 -35L18 -12L41 -7L23 4L26 24L8 14L-2 33L-13 13L-33 20L-20 1Z',
      '#ffbc38',
    )
    dot(0, 0, 16, 15, '#fff6c4')
    c.restore()
  }
  for (let k = 0; k < 9; k++) {
    const a = (k * 2 * Math.PI) / 9 + 0.15
    const dx = Math.cos(a),
      dy = Math.sin(a)
    const drift = 14 + Math.sqrt(f) * 36
    const size = 6 + Math.sin(f * Math.PI) * (6 + (k % 5))
    dot(dx * drift, dy * drift * 0.69 - 19 * f, size, size * 0.84, k % 2 ? '#f3dec0' : '#fff0cb', true)
    dot(dx * drift - 2, dy * drift * 0.69 - 19 * f - 3, size * 0.69, size * 0.56, '#fff0ce')
    dot(dx * (21 + f * 76), dy * (34 + f * 65) + 36 * f * f, 2.3, 2.7, '#74442c')
  }
  c.restore()
}
function scene(kind = 'idle', t = 0) {
  const blast = kind === 'blast',
    stone = kind === 'rock',
    idle = kind === 'idle',
    miss = kind === 'miss'
  const contact = stone ? 0.537 : miss ? 0.55 : 0.262
  const end = stone ? 4.42 : miss ? 0.96 : 1.796
  const retract = Math.max(0, Math.min(1, (t - contact - 0.15) / (end - contact - 0.15)))
  const resting = 0.33
  const extension = Math.min(1, t / contact)
  const reach = idle
    ? resting
    : blast
      ? 1 - Math.min(1, Math.max(0, (t - 0.19) * 3.4)) * (1 - resting)
      : resting + (1 - resting) * extension * (1 - retract)
  const deflection = miss ? extension * (1 - retract) : 0
  const dx = 119 + 91 * deflection,
    dy = 96 - 51 * deflection
  const x = 339 + dx * reach,
    y = 78 + dy * reach
  coast(retract * 34)
  if (!blast && (idle || miss || t < contact)) prize(stone ? 'rock' : 'gold', 483, 198)
  if ((!idle && !miss && t >= contact && t < end && !blast) || (blast && t < 0.19)) {
    prize(blast || stone ? 'rock' : 'gold', x + 25, y + 24, blast ? 1 : Math.min(1, (1 - retract) * 6))
  }
  art('M339 78L' + x + ' ' + y, null, ink, 2)
  c.save()
  c.translate(x, y)
  c.rotate(-Math.atan2(dx, dy))
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign, 1)
    art('M0 4Q23 11 14 34Q29 24 25 12Q21 2 2 1Z', '#adadac', ink, 1.6)
    c.restore()
  }
  dot(0, 1, 6, 6, '#bdbbb3', true)
  dot(0, 1, 2, 2, ink)
  c.restore()
  if (blast) {
    if (t < 0.19) {
      const f = t / 0.19
      c.save()
      c.translate(339 + f * 140, 78 + f * 116)
      c.rotate(0.68)
      art('M-17 -5H16V6H-17Z', '#cb4e3d')
      dot(16, 0.5, 3.6, 5.6, '#f07c60', true)
      art('M-17 0Q-21 -5 -28 -2', null)
      dot(-28, -2, 4, 3, '#ffb421')
      c.restore()
    } else boom(483, 198, t - 0.19)
  }
}
girl.decode().then(() => scene())
let ctx,
  channels = {},
  request = 0,
  lastKind = 'gold',
  selected = 1
const ids = { gold: '出钩抓金', rock: '抓到石头', miss: '空钩', blast: '炸药滑落' }
const gainMatch = {
  music: [5, 2.81, 3.47],
  gold: [3.94, 6.25],
  rock: [3.09, 4.55],
  miss: [2.26, 6.66],
  blast: [1.86, 1.35],
}
function init() {
  if (!ctx) ctx = new AudioContext()
  if (ctx.state !== 'running') void ctx.resume()
}
function finish(name) {
  const old = channels[name]
  if (old?.src) {
    old.amp.gain.cancelScheduledValues(ctx.currentTime)
    old.amp.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
    old.src.stop(ctx.currentTime + 0.08)
  }
  delete channels[name]
}
function setVolume(name) {
  const value = $('#' + name).value
  $('#' + name).nextElementSibling.textContent = value + '%'
  const active = channels[name]
  if (active?.amp) active.amp.gain.setTargetAtTime((value / 100) * active.gain, ctx.currentTime, 0.015)
}
function choose(q, index) {
  $$(q + ' [data-index]').forEach((b) => {
    const active = +b.dataset.index === index
    b.classList.toggle('on', active)
    b.setAttribute('aria-pressed', active)
  })
}
function musicUI(index) {
  choose('.tracks', index)
  $$('.disc').forEach((node, i) => (node.textContent = index === i ? 'Ⅱ' : 'ABC'[i]))
  $('#off').classList.toggle('on', index === -1)
}
function resetFX() {
  cancelAnimationFrame(request)
  $$('.rail button').forEach((b) => b.classList.remove('playing'))
  scene()
}
function stopAll() {
  finish('music')
  finish('effects')
  resetFX()
  musicUI(-1)
  $('.sign')
    .getAnimations()
    .forEach((a) => a.cancel())
  $('#status').textContent = '点木条上的动作试听。切换音效，会用同一个动作再演一遍。'
}
async function play(kind, index) {
  init()
  const loop = kind === 'music',
    name = loop ? 'music' : 'effects'
  const pause = loop && channels.music?.index === index
  finish(name)
  if (loop) musicUI(pause ? -1 : index)
  if (pause) return
  const next = { index, gain: gainMatch[kind][index] }
  channels[name] = next
  if (!loop) {
    resetFX()
    lastKind = kind
    $('.sign')
      .getAnimations()
      .forEach((a) => a.cancel())
    $('#status').textContent =
      ids[kind] + ' · ' + (index ? '新小样' : '游戏现版') + '　切换音效可重听同一个动作。'
    $('[data-fx="' + kind + '"]').classList.add('playing')
  }
  const buffer = await sample(kind, index)
  if (channels[name] !== next) return
  const src = (next.src = ctx.createBufferSource()),
    amp = (next.amp = ctx.createGain())
  amp.gain.value = loop ? 0 : (next.gain * $('#effects').value) / 100
  src.buffer = buffer
  src.loop = loop
  src.connect(amp).connect(ctx.destination)
  setVolume(name)
  const start = ctx.currentTime
  src.start(start)
  if (!loop) {
    const animate = () => {
      if (channels.effects !== next) return
      const t = ctx.currentTime - start
      if (t >= buffer.duration) {
        resetFX()
        delete channels.effects
        return
      }
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) scene(kind, t)
      request = requestAnimationFrame(animate)
    }
    animate()
  }
}
$$('.tracks button').forEach((b) => (b.onclick = () => play('music', +b.dataset.index)))
$$('.rail button').forEach((b) => (b.onclick = () => play(b.dataset.fx, selected)))
$$('#fx button').forEach(
  (b) =>
    (b.onclick = () => {
      selected = +b.dataset.index
      choose('#fx', selected)
      play(lastKind, selected)
    }),
)
$$('[data-duration]').forEach(
  (b) =>
    (b.onclick = () => {
      finish('effects')
      resetFX()
      const brief = +b.dataset.duration === 1150
      const sign = $('.sign')
      sign.getAnimations().forEach((a) => a.cancel())
      sign.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: brief ? 0.15 : 0.075 },
          { opacity: 1, offset: brief ? 0.74 : 0.9 },
          { opacity: 0 },
        ],
        +b.dataset.duration,
      )
      $('#status').textContent = '开局提示 · ' + b.textContent
    }),
)
$$('.mix input').forEach((el) => (el.oninput = () => setVolume(el.id)))
$('#stop').onclick = stopAll
$('#off').onclick = () => {
  finish('music')
  musicUI(-1)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAll()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') stopAll()
})
choose('#fx', selected)
musicUI(-1)
