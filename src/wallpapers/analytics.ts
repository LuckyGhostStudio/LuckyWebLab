// Only the public web gallery participates. Never imported by the wallpaper itself.
const website = document.querySelector<HTMLMetaElement>('meta[name="umami-website-id"]')?.content
const parameters = new URLSearchParams(location.search)
const channels = ['x', 'friends', 'community', 'share', 'wechat', 'qq', 'xiaohongshu', 'bilibili', 'weibo', 'qa']
const source = parameters.get('utm_source') ?? ''
const url = '/LuckyWebLab/' + (channels.includes(source) ? '?utm_source=' + source : '')

export const available = !!website &&
  location.origin === 'https://luckyghoststudio.github.io' &&
  ['/LuckyWebLab/', '/LuckyWebLab/index.html'].includes(location.pathname) &&
  window.top === window && parameters.get('stats') !== 'off' &&
  navigator.doNotTrack !== '1' && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl

export const choiceKey = 'lucky.koi.analytics.v1'
export type Choice = 'yes' | 'no' | null

export function preference(): Choice {
  if (!available) return null
  try {
    const saved = localStorage.getItem(choiceKey)
    return saved === 'yes' || saved === 'no' ? saved : null
  } catch {
    return null
  }
}

type Action = 'feed' | 'moon' | 'hold' | 'light_day' | 'light_night' | 'light_auto' |
  'fullscreen' | 'play' | 'pause' | 'copy_link' | 'guide' |
  'download_windows' | 'download_lively' | 'download_zip'
type Times = { visible_s: number; active_s: number; gestures: number }
type Metric = Action | 'pond_start' | 'pond_again' | 'pond_all' | 'pond_time' |
  `view_${number}s` | `active_${number}s`

// Umami's public /api/send endpoint accepts a custom payload. Do not give third-party
// scripts access to the page or to the local file picker. Do not forward raw URLs.
function sender() {
  let cache: string | undefined
  let disabled = false
  return async (name?: Metric, data?: Times) => {
    if (!available || !website || disabled) return
    try {
      const result = await fetch('https://gateway.umami.is/api/send', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'x-umami-website-id': website,
          'x-umami-hostname': location.hostname,
          ...(cache && { 'x-umami-cache': cache }),
        },
        body: JSON.stringify({
          type: 'event',
          payload: { website, hostname: location.hostname, url, title: '水庭', name, data },
        }),
      })
      if (!result.ok) {
        disabled = true
        return
      }
      const reply = await result.json()
      if (reply.disabled) disabled = true
      if (typeof reply.cache === 'string') cache = reply.cache
    } catch {
      // An unavailable tracker should not interfere with the garden or prompt retries.
      disabled = true
    }
  }
}

let record: ((action: Action) => void) | undefined
export function track(action: Action) {
  record?.(action)
}

export function startVisit() {
  if (!available) return
  const send = sender()
  const sent = new Set<Metric>()
  const once = (name: Metric) => {
    if (sent.has(name)) return
    sent.add(name)
    void send(name)
  }

  let foreground = !document.hidden && document.hasFocus()
  let previous = performance.now()
  let lastAction: number | undefined
  let visible = 0
  let active = 0
  let gestures = 0
  let saved = ''
  let viewed = false

  function clock() {
    const now = performance.now()
    if (foreground) visible += now - previous
    previous = now
    if (document.hidden || !document.hasFocus()) {
      foreground = false
      lastAction = undefined
    } else {
      foreground = true
      if (!viewed) {
        viewed = true
        void send()
      }
    }
    for (const s of [10, 30, 60, 120]) {
      if (visible >= s * 1000) once(`view_${s}s`)
      if (active >= s * 1000) once(`active_${s}s`)
    }
  }

  function action(name: Action) {
    clock()
    if (!foreground) return
    // Count only intervals bounded by two deliberate actions. A single tap
    // followed by 30 seconds of looking at the fish contributes no active time.
    if (lastAction !== undefined && previous - lastAction <= 30_000) active += previous - lastAction
    lastAction = previous
    if (name === 'feed' || name === 'moon' || name === 'hold') {
      gestures++
      if (gestures === 1) once('pond_start')
      if (gestures === 2) once('pond_again')
    }
    once(name)
    if (sent.has('feed') && sent.has('moon') && sent.has('hold')) once('pond_all')
  }

  function snapshot() {
    clock()
    const data = {
      visible_s: Math.round(visible / 1000), active_s: Math.round(active / 1000), gestures,
    }
    const serialized = JSON.stringify(data)
    if (!viewed || serialized === saved) return
    saved = serialized
    void send('pond_time', data)
  }

  function visibility() {
    if (document.hidden) snapshot()
    else clock()
  }

  clock()
  record = action
  const interval = window.setInterval(clock, 1000)
  const events = new AbortController()
  const options = { signal: events.signal }
  document.addEventListener('visibilitychange', visibility, options)
  window.addEventListener('pagehide', snapshot, options)
  window.addEventListener('pageshow', clock, options)
  window.addEventListener('focus', clock, options)
  window.addEventListener('blur', clock, options)
  return (withdrawn: boolean) => {
    if (!withdrawn) snapshot()
    clearInterval(interval)
    events.abort()
    record = undefined
  }
}
