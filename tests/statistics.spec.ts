import { test, expect, type Page } from '@playwright/test'

test.use({ serviceWorkers: 'block' })

async function toggleStats(page: Page, enable = true) {
  await page.getByRole('button', { name: '关于', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '关于 LuckyWebLab' })
  if (!await dialog.locator('details').evaluate(el => el.hasAttribute('open'))) {
    await dialog.getByText('隐私设置', { exact: true }).click()
  }
  await expect(dialog).toContainText('不含这项统计')
  await dialog.getByRole('button', { name: enable ? '开启访问统计' : '停止访问统计' }).click()
  await dialog.getByRole('button', { name: '知道了' }).click()
}

const live = 'https://luckyghoststudio.github.io/LuckyWebLab/'
type Hit = { name?: string; url: string; website: string; data?: { visible_s: number; active_s: number; gestures: number } }

async function simulate(page: Page, query = '?utm_source=friends&secret=PRIVATE#/wallpapers?draft=PRIVATE', offline = false) {
  const hits: Hit[] = []
  await page.route('**/*', async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.href.startsWith(live)) {
      const path = url.pathname.slice('/LuckyWebLab/'.length)
      if (path && !/^assets\/[\w.-]+$/.test(path)) return route.abort()
      return route.fulfill({ path: 'dist/' + (path || 'index.html') })
    }
    if (url.href !== 'https://gateway.umami.is/api/send') return route.abort()
    if (request.method() !== 'POST') return route.fulfill({ status: 204 })
    const { payload } = request.postDataJSON()
    expect(request.headers()['referer']).toBeUndefined()
    expect(request.headers()['cookie']).toBeUndefined()
    expect(JSON.stringify(payload)).not.toContain('PRIVATE')
    hits.push(payload)
    if (offline) return route.abort()
    return route.fulfill({ json: { cache: 'test' }, headers: { 'Access-Control-Allow-Origin': '*' } })
  })
  await page.goto(live + query)
  await expect(page.frameLocator('iframe').locator('canvas')).toBeVisible()
  return hits
}

test('先同意再统计，真实手势分类、再次互动、导引和复制各计一次，撤回立即停用', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const hits = await simulate(page)
  const events = () => hits.map(hit => hit.name)
  const canvas = page.frameLocator('iframe').locator('canvas')
  await canvas.click()
  await expect(page.getByText('隐私设置')).toBeHidden()
  await expect(page.locator('main')).not.toContainText(/统计|同意|Umami/)
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('lucky.koi.analytics.v1'))).toBeNull()
  expect(hits).toEqual([])
  await page.evaluate(() => localStorage.setItem('lucky.koi.analytics.v1', 'no'))
  await page.reload()
  await expect(canvas).toBeVisible()
  await canvas.click()
  expect(hits).toEqual([])
  await toggleStats(page)
  await expect.poll(() => hits.length).toBe(1)
  expect(hits[0]).toMatchObject({ website: '42a4ce00-791d-44da-a68e-8b61b8d17a96', url: '/LuckyWebLab/?utm_source=friends' })
  expect(hits[0].name).toBeUndefined()
  expect(Object.keys(hits[0]).sort()).toEqual(['hostname', 'title', 'url', 'website'])
  if (test.info().project.name === 'phone') await canvas.tap()
  else await canvas.click()
  await expect.poll(events).toContain('feed')
  expect(events()).toContain('pond_start')
  expect(events()).not.toContain('pond_again')
  await canvas.click()
  await expect.poll(events).toContain('pond_again')
  await canvas.click()
  await canvas.hover()
  await page.mouse.down()
  await expect.poll(() => page.frame({ url: 'about:srcdoc' })!.evaluate('!!tip?.held')).toBe(true)
  await page.mouse.up()
  await expect.poll(events).toContain('hold')
  const box = (await canvas.boundingBox())!
  const radius = Math.min(box.width, box.height) * 0.26
  for (const steps of [12, 24]) {
    for (let i = 0; i <= steps; i++) {
      const angle = Math.PI * i / 12
      await page.mouse.move(box.x + box.width / 2 + radius * Math.cos(angle), box.y + box.height / 2 + radius * Math.sin(angle))
      if (!i) await page.mouse.down()
    }
    await page.mouse.up()
    if (steps === 12) expect(events()).not.toContain('moon')
  }
  await expect.poll(events).toContain('moon')
  await expect.poll(events).toContain('pond_all')
  await page.getByRole('button', { name: '月夜' }).click()
  await page.getByRole('button', { name: '使用与校验' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '复制页面链接' }).click()
  await expect.poll(events).toContain('copy_link')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(live + '?utm_source=share#/wallpapers')
  expect(events()).toEqual(expect.arrayContaining(['light_night', 'guide']))
  expect(events().filter(name => name?.startsWith('download'))).toHaveLength(0)
  for (const event of ['feed', 'pond_start', 'pond_again']) expect(events().filter(name => name === event)).toHaveLength(1)
  await toggleStats(page, false)
  const count = hits.length
  await canvas.click()
  await page.getByRole('button', { name: '晴昼' }).click()
  await page.reload()
  await expect(canvas).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('lucky.koi.analytics.v1'))).toBe('no')
  expect(hits).toHaveLength(count)
})

test('同意后刷新和下载只统计有效访问和请求，不透传参数或校验文件', async ({ page }) => {
  const hits = await simulate(page, '?utm_source=PRIVATE&token=PRIVATE')
  await toggleStats(page)
  await expect.poll(() => hits.length).toBe(1)
  await page.reload()
  await expect.poll(() => hits.length).toBe(2)
  await expect(page.getByText('隐私设置')).toBeHidden()
  await page.frameLocator('iframe').locator('canvas').click()
  await expect.poll(() => hits.map(hit => hit.name)).toContain('feed')
  // Keep downloads local to this test, even in a checkout without a staged Windows binary.
  await page.evaluate(() => document.addEventListener('click', e => {
    if ((e.target as Element).closest('a[download]')) e.preventDefault()
  }))
  await page.getByRole('link', { name: '下载 Windows 版' }).click()
  await page.getByText('如何核对下载文件？').click()
  await page.locator('input[type=file]').setInputFiles({ name: 'PRIVATE.exe', mimeType: 'application/octet-stream', buffer: Buffer.from('PRIVATE') })
  await page.getByRole('link', { name: '重新下载' }).click()
  await page.getByRole('link', { name: '独立版备用 ZIP' }).click()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: /下载 Lively 版/ }).click()
  await expect.poll(() => hits.map(hit => hit.name)).toContain('download_lively')
  expect(hits.map(hit => hit.name).filter(n => n?.startsWith('download')).sort()).toEqual(['download_lively', 'download_windows', 'download_zip'])
  expect(hits.every(hit => hit.url === '/LuckyWebLab/')).toBe(true)
})

test('可见时间排除后台，互动间隔过长或切后台不算活跃', async ({ page }) => {
  await page.clock.install()
  const hits = await simulate(page)
  await page.getByRole('button', { name: '暂停预览' }).click()
  await toggleStats(page)
  await page.getByRole('button', { name: '月夜' }).click()
  await page.clock.fastForward(11200)
  await page.getByRole('button', { name: '晴昼' }).click()
  const hide = async (hidden: boolean) => page.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await hide(true)
  await page.clock.fastForward(80000)
  await hide(false)
  await page.getByRole('button', { name: '月夜' }).click()
  await page.clock.fastForward(37000)
  await page.getByRole('button', { name: '自动' }).click()
  await hide(true)
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect.poll(() => hits.filter(h => h.name === 'pond_time')).toHaveLength(2)
  const latest = hits.filter(h => h.name === 'pond_time').at(-1)!.data!
  expect(latest.visible_s).toBeGreaterThanOrEqual(48)
  expect(latest.visible_s).toBeLessThan(55)
  expect(latest.active_s).toBeGreaterThanOrEqual(11)
  expect(latest.active_s).toBeLessThan(16)
  expect(hits.map(h => h.name)).toEqual(expect.arrayContaining(['view_30s', 'active_10s']))
  expect(hits.map(h => h.name)).not.toContain('active_30s')
  expect(hits.map(h => h.name)).not.toContain('view_60s')
})

test('自测链接和隐私信号禁用统计，统计服务不可用时仍能玩', async ({ page }) => {
  const hits = await simulate(page, '?stats=off', true)
  await expect(page.locator('.stats-settings')).toHaveCount(0)
  await page.goto(live)
  await toggleStats(page)
  await expect.poll(() => hits.length).toBe(1)
  await page.frameLocator('iframe').locator('canvas').click()
  expect(await page.frame({ url: 'about:srcdoc' })!.evaluate('feed.length')).toBeGreaterThan(0)
  await page.goto(live + '?stats=off')
  await expect(page.getByTitle('水庭互动预览')).toBeVisible()
  await expect(page.locator('.stats-settings')).toHaveCount(0)
  await page.addInitScript(() => Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }))
  await page.goto(live)
  await expect(page.getByTitle('水庭互动预览')).toBeVisible()
  await expect(page.locator('.stats-settings')).toHaveCount(0)
  expect(hits).toHaveLength(1)
})

test('X 分享链接可直接试玩，仅在开启统计后保留来源并丢弃其他参数', async ({ page }) => {
  const hits = await simulate(page, '?utm_source=x&ref=PRIVATE')
  await page.frameLocator('iframe').locator('canvas').click()
  expect(hits).toEqual([])
  await toggleStats(page)
  await expect.poll(() => hits.length).toBe(1)
  expect(hits[0].url).toBe('/LuckyWebLab/?utm_source=x')
})
