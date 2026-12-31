import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Maximize, Minimize, RefreshCw, RotateCwSquare, Smartphone } from 'lucide-react'
import './work-screen.css'

type ScreenProps = {
  /** .ws-host > stage > surface. Never move or recreate the work. */
  stage: React.RefObject<HTMLElement | null>
  surface: React.RefObject<HTMLElement | null>
  onNativeEnter?: () => void
  back: { href: string; label: string }
  /** Width / height. Leave unset for a fluid work. */
  ratio?: number
  /** A running keyboard game pauses when focus leaves its browsing context. */
  keepFrameFocus?: boolean
}

function isolate(stage: HTMLElement) {
  const hidden: HTMLElement[] = []
  for (let node = stage; node.parentElement && node !== document.body; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) {
        sibling.inert = true
        hidden.push(sibling)
      }
    }
  }
  document.documentElement.classList.add('ws-lock')
  return () => {
    document.documentElement.classList.remove('ws-lock')
    for (const item of hidden) item.inert = false
  }
}

// Measure inside the safe insets. Keep controls off a fixed-format work even
// when a tablet or split window has no room for buttons on either side.
function fit(area: HTMLElement, stage: HTMLElement, ratio: number) {
  // The visual bounding box swaps axes after a quarter turn.
  const { clientWidth: width, clientHeight: height } = area
  const rail = 58
  const sides = (width - 2 * rail) / ratio >= height - rail
  const w = Math.min(width - (sides ? 2 * rail : 0), (height - (sides ? 0 : rail)) * ratio)
  const y = Math.max(sides ? 0 : rail, (height - w / ratio) / 2)
  stage.style.setProperty('--ws-width', w + 'px')
  stage.style.setProperty('--ws-y', y + 'px')
  area.style.setProperty('--ws-gap', (width - w) / 2 + 'px')
  area.dataset.art = String(sides && (width - w) / 2 >= 98)
  area.dataset.wide = String(sides && (width - w) / 2 >= 112 || !sides)
  area.dataset.sides = String(sides)
}

/** Mount the trigger in the site's toolbar. The keyboard and sound inside
 * the work stay with its existing DOM nodes throughout a mode change. */
export function WorkScreen({ stage: frame, surface: work, back, ratio, onNativeEnter, keepFrameFocus }: ScreenProps) {
  const [open, setOpen] = useState<{ host: HTMLElement; stage: HTMLElement; surface: HTMLElement } | null>(null)
  const [turn, setTurn] = useState<0 | 1 | -1>(0)
  const enter = useRef<HTMLButtonElement>(null)
  const leave = useRef<HTMLButtonElement>(null)
  const safe = useRef<HTMLDivElement>(null)
  const active = useRef(false)
  const focus = useRef<HTMLElement | null>(null)

  function expand() {
    const stage = frame.current
    // Browsers force the fullscreen element to fill the viewport without
    // transforms. Keep that layer still and turn the entire layout inside it.
    const host = stage?.parentElement
    const surface = work.current
    if (!host || !stage || !surface || open) return
    active.current = true
    setTurn(0)
    setOpen({ host, stage, surface })
    // Request directly in the trusted click. The CSS mode works on its own
    // on iPhone and in hosts where fullscreen is disallowed.
    if (!document.fullscreenEnabled || document.fullscreenElement) return
    try {
      void host.requestFullscreen({ navigationUI: 'hide' }).then(() => {
        if (document.fullscreenElement !== host) return
        if (active.current) onNativeEnter?.()
        else void document.exitFullscreen().catch(() => {})
      }).catch(() => {})
    } catch { /* Native support is optional. */ }
  }

  function close() {
    // A native fullscreen element stays out of flow until the browser has
    // actually exited. Restore the document after that, not on the click.
    if (open && document.fullscreenElement === open.host) {
      void document.exitFullscreen().catch(() => setOpen(null))
    } else setOpen(null)
  }

  useLayoutEffect(() => {
    if (!open) return
    const { host, stage, surface } = open
    const area = safe.current!
    const trigger = enter.current!
    const path = location.href
    const scroll = [window.scrollX, window.scrollY] as const
    const restore = isolate(stage)
    stage.classList.add('ws-stage', ratio ? 'ws-fixed' : 'ws-fluid')
    surface.classList.add('ws-surface')
    const resize = () => { if (ratio) fit(area, stage, ratio) }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(area)
    function dismiss() { setOpen(null) }
    function changed() {
      if (document.fullscreenElement !== host) dismiss()
    }
    function key(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    // Same-origin embeds receive their own keyboard events.
    const embedded = surface instanceof HTMLIFrameElement ? surface.contentDocument : null
    embedded?.addEventListener('keydown', key, true)
    document.addEventListener('keydown', key, true)
    document.addEventListener('fullscreenchange', changed)
    window.addEventListener('hashchange', dismiss)
    window.addEventListener('popstate', dismiss)
    const current = focus.current
    const target = current && surface.contains(current) && current.getClientRects().length ? current : leave.current
    if (!keepFrameFocus || document.activeElement !== surface) target?.focus({ preventScroll: true })
    return () => {
      active.current = false
      document.removeEventListener('fullscreenchange', changed)
      document.removeEventListener('keydown', key, true)
      embedded?.removeEventListener('keydown', key, true)
      window.removeEventListener('hashchange', dismiss)
      window.removeEventListener('popstate', dismiss)
      if (document.fullscreenElement === host) void document.exitFullscreen().catch(() => {})
      observer.disconnect()
      stage.classList.remove('ws-stage', 'ws-fixed', 'ws-fluid')
      stage.style.removeProperty('--ws-width')
      stage.style.removeProperty('--ws-y')
      surface.classList.remove('ws-surface')
      restore()
      if (location.href === path && trigger.isConnected) {
        window.scrollTo(...scroll)
        const last = focus.current
        const target = last && surface.contains(last) && last.getClientRects().length ? last : trigger
        if (!keepFrameFocus || document.activeElement !== surface) target.focus({ preventScroll: true })
      }
    }
  }, [open, ratio, keepFrameFocus])

  useLayoutEffect(() => {
    if (!open || !turn) return
    const landscape = matchMedia('(orientation: landscape)')
    // Some hosts deliver the actual viewport rotation after a delay.
    function followViewport() { if (landscape.matches) setTurn(0) }
    followViewport()
    landscape.addEventListener('change', followViewport)
    open.stage.dataset.turn = String(turn)
    return () => {
      landscape.removeEventListener('change', followViewport)
      delete open.stage.dataset.turn
    }
  }, [open, turn])

  useEffect(() => {
    const surface = work.current
    if (!surface) return
    const remember = (event: FocusEvent) => {
      if (event.target instanceof HTMLElement) focus.current = event.target
    }
    if (document.activeElement instanceof HTMLElement && surface.contains(document.activeElement)) {
      focus.current = document.activeElement
    }
    surface.addEventListener('focusin', remember)
    return () => surface.removeEventListener('focusin', remember)
  }, [work])

  // Changing presentation with the pointer should not blur a focused work.
  function keepFocus(event: React.PointerEvent) {
    if (work.current?.contains(document.activeElement)) event.preventDefault()
  }

  return <>
    <button className="ws-open" type="button" aria-label="全屏" title="全屏" ref={enter}
      onPointerDown={keepFocus} onClick={expand} hidden={!!open}><Maximize/><span>全屏</span></button>
    {open && createPortal(<div ref={safe} className="ws-safe" role="group" aria-label="全屏导航">
      <a className="ws-action ws-back" href={back.href} aria-label={back.label} title={back.label}>
        <ArrowLeft/><span>{back.label}</span>
      </a>
      <button ref={leave} className="ws-action ws-close" type="button" title="退出全屏" aria-label="退出全屏"
        onPointerDown={keepFocus} onClick={close}><Minimize/><span>退出全屏</span></button>
      <div className="ws-orientation">
        <button type="button" className="ws-action ws-turn" onPointerDown={keepFocus}
          onClick={() => setTurn(turn ? 0 : 1)}>
          {turn ? <Smartphone/> : <RotateCwSquare/>}<span>{turn ? '竖屏' : '横屏'}</span>
        </button>
        {turn !== 0 && <button type="button" className="ws-action ws-flip" onPointerDown={keepFocus}
          onClick={() => setTurn(turn === 1 ? -1 : 1)}><RefreshCw/><span>换边</span></button>}
      </div>
    </div>, open.stage)}
  </>
}
