// This script is only injected by the standalone host, into the bundled garden.
(() => {
  const channel = window.chrome.webview
  // Count completed canvas draws, not display refresh callbacks. No timer or history.
  let start = null, count = 0, measured = null
  let awaitingFirstDraw = false, configured = false
  function resetSample() {
    start = measured = null
    count = 0
  }
  window.koiFrameSample = (now) => {
    // Allow the configured pond to reach the compositor before revealing the host.
    if (awaitingFirstDraw) {
      awaitingFirstDraw = false
      requestAnimationFrame(() => channel.postMessage?.('garden-painted'))
    }
    if (start === null) {
      start = now
    } else {
      count++
      if (now - start >= 1000) {
        measured = Math.round(count * 1000 / (now - start))
        count = 0
        start = now
      }
    }
  }
  document.addEventListener('visibilitychange', resetSample)
  window.koiFrameStats = () => {
    if (paused || document.hidden) return [0, 0]
    const now = performance.now()
    return [start === null || now - start > 2000 ? null : measured, targetFps(now)]
  }
  channel.addEventListener('message', ({data}) => {
    if (data.kind === 'state') {
      if (data.paused) resetSample()
      for (const [key, value] of Object.entries(data.properties)) {
        window.livelyPropertyListener(key, value)
      }
      window.livelyWallpaperPlaybackChanged({IsPaused: data.paused})
      if (!configured && !data.paused) {
        configured = awaitingFirstDraw = true
      }
      return
    }
    if (data.kind !== 'pointer') return
    const canvas = document.getElementById('pool')
    const box = canvas.getBoundingClientRect()
    canvas.dispatchEvent(new PointerEvent('pointer' + data.action, {
      pointerId: 17,
      pointerType: 'mouse',
      isPrimary: true,
      clientX: box.left + data.x * box.width,
      clientY: box.top + data.y * box.height,
      buttons: data.pressed ? 1 : 0,
      button: 0
    }))
  })
})()
