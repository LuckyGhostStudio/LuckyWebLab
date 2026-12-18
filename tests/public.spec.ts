import { expect, test } from '@playwright/test'
import { existsSync, readdirSync } from 'node:fs'

test('公开构建只发布壁纸馆，旧链接不会启动原型或清除存档', async ({ page, context }) => {
  expect(existsSync('dist/archive.html')).toBe(false)
  expect(readdirSync('dist/assets').filter(file => /^(Orbit|Pond|Beats|Pixels|Light|Focus)-/i.test(file))).toEqual([])
  await page.goto('/')
  await expect(page.getByTitle('水庭互动预览')).toBeVisible()
  await expect(page.getByRole('article')).toHaveCount(0)
  await expect(page.getByText(/随机玩一个|我的收藏|搜索作品/)).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem('lucky.hearts', '["pixels"]'))
  for (const path of ['orbit', 'pond', 'beats?mix=180-0000', 'pixels', 'light', 'focus', 'favorites']) {
    await page.goto('/#/' + path)
    await expect(page.getByRole('heading', { name: '作品暂未开放' })).toBeVisible()
    await expect(page.locator('iframe,.panel,article')).toHaveCount(0)
  }
  await expect(page.evaluate(() => localStorage.getItem('lucky.hearts'))).resolves.toBe('["pixels"]')
  await page.getByRole('link', { name: '去动态壁纸馆' }).click()
  await expect(page.getByTitle('水庭互动预览')).toBeVisible()
  await page.getByRole('link', { name: 'LuckyWebLab' }).click()
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: '复制页面链接' }).click()
  await expect(page.getByText('已复制')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL('/?utm_source=share#/wallpapers', page.url()).href)
})

test('只收到首页也可以投喂，字体、脚本等后续请求均可失败', async ({ page }) => {
  const requests: string[] = []
  await page.route('**/*', route => {
    const request = route.request()
    if (request.isNavigationRequest()) return route.continue()
    requests.push(request.resourceType())
    return route.abort()
  })
  await page.goto('/?utm_source=share#/wallpapers')
  const canvas = page.frameLocator('iframe').locator('canvas')
  await canvas.click()
  expect(await page.frame({ url: 'about:srcdoc' })!.evaluate('feed.length')).toBeGreaterThan(0)
  expect(requests.filter(type => type !== 'font')).toEqual([])
  await expect(page.getByRole('link', { name: /下载 Lively 版/ })).toHaveAttribute('href', /\/assets\/koi-garden-.*\.zip$/)
  await expect(page.getByRole('link', { name: '下载 Windows 版' })).toHaveAttribute('href', /\/downloads\/koi-garden\/[\d.]+\/KoiGarden.exe$/)
})

test('缓存只存一份首页，换分享链接也能离线喂鱼，恢复联网后可以下载', async ({ page, context }) => {
  await page.goto('/?utm_source=friends')
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const urls = await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys()).find(name => name.startsWith('lucky-web-lab:gallery:'))!)
    return (await cache.keys()).map(request => request.url)
  })
  expect(urls).toEqual([new URL('/', page.url()).href])
  await context.setOffline(true)
  const response = await page.goto('/index.html?utm_source=wechat#/wallpapers')
  expect(response?.fromServiceWorker()).toBe(true)
  await page.frameLocator('iframe').locator('canvas').click()
  expect(await page.frame({ url: 'about:srcdoc' })!.evaluate('feed.length')).toBeGreaterThan(0)
  await page.getByRole('link', { name: /下载 Lively 版/ }).click()
  await expect(page.getByRole('status').filter({ hasText: '当前离线' })).toBeVisible()
  await context.setOffline(false)
  await page.waitForFunction(() => navigator.onLine)
  const downloading = page.waitForEvent('download')
  await page.getByRole('link', { name: '重新下载' }).click()
  const download = await downloading
  expect(await download.failure()).toBeNull()
  expect(download.suggestedFilename()).toContain('Lively')
})

test('分享卡在运行脚本前就有标题、说明和可访问的同站大图', async ({ request }) => {
  const response = await request.get('/?utm_source=x')
  const head = (await response.text()).split('</head>')[0]
  const meta = (name: string) => head.match(new RegExp(`(?:name|property)="${name}" content="([^"]+)"`))?.[1]
  expect(meta('twitter:card')).toBe('summary_large_image')
  expect(meta('twitter:title')).toBe('动态壁纸馆')
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    expect(meta('twitter:' + key)).toBeTruthy()
    expect(meta('twitter:' + key)).toEqual(meta('og:' + key))
  }
  const site = new URL(meta('og:url')!)
  expect(site.protocol).toBe('https:')
  expect(meta('twitter:image')).toBe(new URL('koi-garden.jpg', site).href)
  const image = await request.get('/koi-garden.jpg')
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toMatch(/^image\/jpeg/)
})

test('关于页面展示作者署名并保留项目名', async ({ page }) => {
  await page.goto('/?utm_source=x')
  await expect(page.locator('header .paper-logo')).toHaveAttribute('src', /^data:image\/svg\+xml/)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/svg\+xml/)
  await page.getByRole('button', { name: '关于' }).click()
  const dialog = page.getByRole('dialog', { name: '关于 LuckyWebLab' })
  await expect(dialog).toContainText('你好，这里是秦线线的创意网页实验室 LuckyWebLab。')
  await dialog.getByRole('button', { name: '让纸团躲进纸箱' }).click()
  await dialog.getByRole('button', { name: '叫纸团出来' }).click()
  await dialog.getByRole('button', { name: '知道了' }).click()
  await expect(dialog).toBeHidden()
})

test('鱼池适配桌面和手机尺寸，缩放时保留光线和暂停状态', async ({ page }, info) => {
  const desktop = info.project.name === 'desktop'
  const windows = desktop
    ? [[1280, 720], [2048, 1010], [2560, 1262]]
    : [[320, 640], [390, 844], [820, 1180]]
  await page.goto('/')
  const pond = page.getByTitle('水庭互动预览')
  await page.getByRole('button', { name: '暂停预览' }).click()
  await page.getByRole('button', { name: '月夜' }).click()
  const sizes = []
  for (const [width, height] of windows) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    const card = (await page.locator('.garden').boundingBox())!
    const area = (await pond.boundingBox())!
    expect(card.width).toBeGreaterThan(width * 0.9)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(page.getByRole('button', { name: '继续播放' })).toBeInViewport()
    const download = page.getByRole('link', { name: '下载 Windows 版' })
    if (desktop) {
      expect(area.width).toBeGreaterThan(width * 0.6)
      expect(area.height).toBeGreaterThan(height * 0.6)
      expect(card.y + card.height).toBeLessThan(height)
      await expect(page.locator('footer')).toBeInViewport()
      await expect(page.getByText('全屏预览', { exact: true })).toBeVisible()
      await expect(download).toBeInViewport()
    } else {
      expect(area.width).toBeGreaterThan(width * 0.88)
      expect((await download.boundingBox())!.y).toBeGreaterThan(area.y + area.height)
    }
    sizes.push(area)
  }
  expect(sizes[2].width).toBeGreaterThan(sizes[0].width * 2)
  expect(sizes[2].height).toBeGreaterThan(sizes[0].height * 1.6)
  await expect(page.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: '继续播放' })).toBeVisible()
})
