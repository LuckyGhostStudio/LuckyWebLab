// This script is only injected by the standalone host, into the bundled garden.
(() => {
  const channel = window.chrome.webview
  channel.addEventListener('message', ({data}) => {
    if (data.kind === 'state') {
      for (const [key, value] of Object.entries(data.properties)) {
        window.livelyPropertyListener(key, value)
      }
      window.livelyWallpaperPlaybackChanged({IsPaused: data.paused})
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
