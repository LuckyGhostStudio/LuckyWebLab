// This local, classic script runs in the web preview only. The standalone
// drawing code has lexical state, not window properties. Compare that state
// either side of the garden's existing pointerup handler, without changing it.
/* global canvas, tip, dance, feed */
(() => {
  const observer = document.currentScript
  function beforeRelease(event) {
    if (!tip || event.pointerId !== tip.id) return
    const previousDance = dance
    const previousFeed = feed
    const held = tip.held && !tip.flick
    canvas.addEventListener('pointerup', () => {
      // closeCircle creates a new dance and food replaces the feed array.
      const action = dance && dance !== previousDance ? 'moon'
        : feed !== previousFeed ? 'feed' : held ? 'hold' : null
      if (action) observer.dispatchEvent(new Event(action))
    }, { once: true })
  }
  canvas.addEventListener('pointerup', beforeRelease, true)
  observer.addEventListener('dispose', () =>
    canvas.removeEventListener('pointerup', beforeRelease, true), { once: true })
})()
