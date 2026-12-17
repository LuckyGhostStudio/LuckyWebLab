import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('Windows 壁纸接收托盘设置、节能暂停和桌面手势', async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.context().setOffline(true)
  await page.clock.install()
  await page.setContent(await readFile('src/wallpapers/koi-garden/index.html', 'utf8'))
  // Applying the viewport meta tag can schedule a resize on mobile. Let the
  // pond's 140 ms resize handler finish before dispatching desktop gestures.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
  await page.clock.fastForward(150)
  await page.evaluate('window.chrome.webview = new EventTarget()')
  await page.addScriptTag({ path: 'windows/KoiGarden/bridge.js' })

  const send = (data: object) =>
    page.evaluate((message) => {
      const host = window as unknown as Window & { chrome: { webview: EventTarget } }
      host.chrome.webview.dispatchEvent(new MessageEvent('message', { data: message }))
    }, data)
  const pointer = (action: string, x = 0.5, y = 0.5) =>
    send({ kind: 'pointer', action, pressed: action === 'down' || action === 'move', x, y })
  const state = (paused: boolean, interact: boolean) =>
    send({ kind: 'state', paused, properties: { lighting: 2, brightness: 65, rate: 0, interact } })

  await state(false, true)
  expect(await page.evaluate('[settings.lighting, settings.brightness, settings.rate]')).toEqual([
    2, 65, 0,
  ])
  await pointer('down', 0.27, 0.4)
  expect(await page.evaluate('Math.abs(tip.x/W-.27)<.01 && Math.abs(tip.y/H-.4)<.01')).toBe(true)
  await pointer('up', 0.27, 0.4)
  expect(await page.evaluate('feed.length')).toBe(5)
  await pointer('down')
  await state(true, true)
  expect(await page.evaluate('!tip && !frame && paused')).toBe(true)
  await pointer('up')
  await state(false, false)
  await pointer('down')
  expect(await page.evaluate('tip')).toBeNull()
  await state(false, true)
  await pointer('down')
  await pointer('cancel')
  expect(await page.evaluate('tip')).toBeNull()

  const [u, v] = await page.evaluate<number[]>('[Math.min(W,H)/W*.24,Math.min(W,H)/H*.24]')
  for (let i = 0; i <= 32; i++) {
    const a = (i * Math.PI) / 16
    await pointer(i ? 'move' : 'down', 0.5 + u * Math.cos(a), 0.5 + v * Math.sin(a))
  }
  await pointer('up', 0.5 + u, 0.5)
  expect(await page.evaluate('!!dance && !tip')).toBe(true)
})

test('智能模式按互动切换帧率，保留游速、节能上限和固定帧率设置', async ({ page }) => {
  await page.context().setOffline(true)
  await page.setContent(await readFile('src/wallpapers/koi-garden/index.html', 'utf8'))
  await page.evaluate('window.chrome.webview = new EventTarget()')
  await page.addScriptTag({ path: 'windows/KoiGarden/bridge.js' })
  const states = await page.evaluate(`(() => {
    const send = data => chrome.webview.dispatchEvent(new MessageEvent('message', {data}))
    const set = (adaptive, rate, paused = false) =>
      send({kind:'state', properties:{adaptive,rate}, paused})
    const pointer = action =>
      send({kind:'pointer', action, pressed:action==='down', x:.5, y:.5})
    const fps = (offset = 0) => targetFps(performance.now() + offset)
    const web = fps()
    set(true, 2)
    const rest = fps()
    pointer('move')
    const hover = fps()
    pointer('down')
    const press = fps(5000)
    pointer('up')
    const afterClick = fps(), feeding = fps(3000)
    set(false, 0)
    pointer('down')
    const battery = fps()
    pointer('cancel')
    const fixed = [0,1,2,3].map(i => { set(false, i); return fps() })
    set(true, 2, true)
    const frozen = window.koiFrameStats()
    set(true, 2)
    const resumed = window.koiFrameStats()
    return {web,rest,hover,press,afterClick,feeding,battery,fixed,frozen,resumed,speed:settings.speed}
  })()`)
  expect(states).toEqual({
    web: 30, rest: 20, hover: 30, press: 60, afterClick: 60, feeding: 30, battery: 15,
    fixed: [15, 24, 30, 60], frozen: [0, 0], resumed: [null, 30], speed: 85,
  })
  await expect.poll(() => page.evaluate('window.koiFrameStats()[0]')).toBeGreaterThan(0)
})

test('巡游和互动帧率不同，同一秒内的鱼池时间一致', async ({ page }) => {
  await page.setContent(await readFile('src/wallpapers/koi-garden/index.html', 'utf8'))
  const runs = await page.evaluate(`(() => {
    settings.adaptive = true
    cancelAnimationFrame(frame)
    return [0, 30, 60].map(mode => {
      let draws = 0
      t = lastTime = deadline = lastFps = 0
      activeUntil = mode === 30 ? 5000 : 0
      fastUntil = mode === 60 ? 5000 : 0
      window.koiFrameSample = () => { draws++ }
      for (let i = 0; i <= 60; i++) {
        loop(1000 + i * 1000 / 60)
        cancelAnimationFrame(frame)
      }
      return [draws - 1, Math.round(t * 1000)]
    })
  })()`)
  expect(runs).toEqual([[20, 850], [30, 850], [60, 850]])
})

test('仅在按首批设置绘制鱼池后发出一次首帧信号', async ({ page }) => {
  await page.context().setOffline(true)
  await page.setContent(await readFile('src/wallpapers/koi-garden/index.html', 'utf8'))
  await page.evaluate(`{
    window.paintSignals = []
    window.chrome.webview = new EventTarget()
    window.chrome.webview.postMessage = message => {
      window.paintSignals.push([message, settings.rate, lastFps, paused, fish.length])
    }
  }`)
  await page.addScriptTag({ path: 'windows/KoiGarden/bridge.js' })
  const apply = (paused: boolean, rate: number) =>
    page.evaluate(`{
      chrome.webview.dispatchEvent(new MessageEvent('message', {
        data: {kind:'state', paused:${paused}, properties:{rate:${rate},adaptive:false}}
      }))
    }`)
  const twoFrames = () =>
    page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  await twoFrames()
  await apply(true, 3)
  await twoFrames()
  expect(await page.evaluate('window.paintSignals')).toEqual([])
  await apply(false, 3)
  await expect.poll(() => page.evaluate('window.paintSignals')).toEqual([
    ['garden-painted', 3, 60, false, 5],
  ])
  await apply(true, 3)
  await apply(false, 0)
  await twoFrames()
  expect(await page.evaluate('window.paintSignals.length')).toBe(1)
})
