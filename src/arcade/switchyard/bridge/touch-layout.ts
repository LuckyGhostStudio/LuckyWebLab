const el = (id: string) => document.getElementById(id)!
const cabinet = el('cabinet')
const area = el('touch')
// Keep the two choices independent. V81's firing preference still applies.
function choice(key: string, first: string, second: string, fallback: boolean, values: [string, string]) {
  const a = el(first), b = el(second)
  function show(selected: boolean) {
    a.setAttribute('aria-pressed', String(selected))
    b.setAttribute('aria-pressed', String(!selected))
    if (first === 'autoFire') area.toggleAttribute('data-auto-fire', selected)
  }
  let selected = fallback
  try {
    const stored = localStorage.getItem(key)
    if (stored === values[0] || stored === values[1]) selected = stored === values[0]
  } catch {
    // Some file URLs and private browsers do not provide storage.
  }
  show(selected)
  function choose(value: boolean) {
    show(value)
    try {
      localStorage.setItem(key, values[value ? 0 : 1])
    } catch {
      // The menu still retains this choice for the session.
    }
  }
  a.onclick = () => choose(true)
  b.onclick = () => choose(false)
}

choice('rust-sea.auto-fire.v1', 'autoFire', 'manualFire', true, ['on', 'off'])
const touchDefault = matchMedia('(pointer: coarse), (hover: none)').matches
choice('rust-sea.difficulty.v1', 'easy', 'classic', touchDefault, ['easy', 'classic'])

// Edit the actual controls while paused so the hit targets match the saved layout.
const buttons = ['pad', 'fire', 'jump'].map(el)
const bar = el('layoutBar')
const portrait = matchMedia('(orientation: portrait)')
const key = () => 'rust-sea.controls.v1.' + (portrait.matches ? 'portrait' : 'landscape')
type Position = { x: number; y: number }
type Layout = Record<string, Position>
const saved = new Map<string, Layout>()
let draft: Layout | undefined
let drag: { id: number; dx: number; dy: number } | undefined
function current(): Layout {
  if (!saved.has(key())) {
    let positions: Layout = {}
    try {
      const data = JSON.parse(localStorage.getItem(key()) || '{}')
      for (const { id } of buttons) {
        const pos = data[id]
        if (pos && [pos.x, pos.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)) positions[id] = pos
      }
    } catch {
      /* Standalone HTML can run without storage. */
    }
    saved.set(key(), positions)
  }
  return saved.get(key())!
}

// Store fractions of each button's available travel, not screen pixels.
// Subtract the same fraction of its own size so 100% remains on-screen.
function place(button: HTMLElement, p?: Position) {
  button.toggleAttribute('data-moved', !!p)
  if (!p) return
  button.style.setProperty('--left', p.x * 100 + '%')
  button.style.setProperty('--top', p.y * 100 + '%')
}
function overlaps(button: HTMLElement) {
  const a = button.getBoundingClientRect()
  return buttons.some((other) => {
    if (other === button) return false
    const b = other.getBoundingClientRect()
    const dx = a.x + a.width / 2 - b.x - b.width / 2,
      dy = a.y + a.height / 2 - b.y - b.height / 2
    return Math.hypot(dx, dy) < (a.width + b.width) / 2 + 6
  })
}
function apply(layout: Layout) {
  for (const b of buttons) place(b, layout[b.id])
  if (area.offsetWidth && buttons.some(overlaps)) {
    for (const b of buttons) place(b)
    return false
  }
  return true
}
// A quick drag can make Chromium suppress the next tap on Save as a
// fling stop. Keep editor drags in the pointer handlers only.
function preventSwipe(e: TouchEvent) {
  if (e.cancelable) e.preventDefault()
}
function finish(save: boolean) {
  area.removeEventListener('touchstart', preventSwipe)
  if (save && draft) {
    saved.set(key(), draft)
    try {
      localStorage.setItem(key(), JSON.stringify(draft))
    } catch {
      /* Session only. */
    }
  }
  drag = undefined
  draft = undefined
  bar.hidden = true
  cabinet.removeAttribute('data-editing')
  apply(current())
}
el('editLayout').onclick = () => {
  area.addEventListener('touchstart', preventSwipe, { passive: false })
  cabinet.setAttribute('data-editing', '')
  bar.hidden = false
  draft = apply(current()) ? { ...current() } : {}
}
el('defaultLayout').onclick = () => {
  draft = {}
  apply(draft)
}
el('cancelLayout').onclick = () => finish(false)
el('saveLayout').onclick = () => finish(true)
window.addEventListener(
  'keydown',
  (e) => {
    if (!draft) return
    e.stopImmediatePropagation()
    if (e.code === 'Escape') finish(false)
  },
  true,
)

for (const button of buttons) {
  button.addEventListener('pointerdown', (e) => {
    if (!draft || drag) return
    e.preventDefault()
    const r = button.getBoundingClientRect()
    drag = { id: e.pointerId, dx: e.clientX - r.x, dy: e.clientY - r.y }
    button.setPointerCapture(e.pointerId)
  })
  button.addEventListener('pointermove', (e) => {
    if (!draft || drag?.id !== e.pointerId) return
    const r = area.getBoundingClientRect()
    const size = button.getBoundingClientRect()
    const fraction = (delta: number, span: number) => Math.max(0, Math.min(1, delta / Math.max(1, span)))
    const p = {
      x: fraction(e.clientX - drag.dx - r.left, r.width - size.width),
      y: fraction(e.clientY - drag.dy - r.top, r.height - size.height),
    }
    place(button, p)
    if (overlaps(button)) place(button, draft[button.id])
    else draft[button.id] = p
  })
  button.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = undefined
  })
}
portrait.addEventListener('change', () => finish(false))
new ResizeObserver(() => {
  if (!apply(draft ?? current()) && draft) draft = {}
}).observe(area)
apply(current())
