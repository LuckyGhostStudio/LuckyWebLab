import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('Windows 壁纸接收托盘设置、节能暂停和桌面手势', async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.context().setOffline(true)
  await page.setContent(await readFile('src/wallpapers/koi-garden/index.html', 'utf8'))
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
