import { expect, test } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'

test.use({ baseURL: 'http://127.0.0.1:4174' })
test.beforeEach(({ page }) => {
  page.on('pageerror', error => { throw error })
})
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('工作室的纸团标志在页头、页脚和关于页保持一致', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /brand\/web\/favicon\.svg/)
  const logos = page.getByRole('link', { name: 'LuckyWebLab', exact: true })
  await expect(logos).toHaveCount(2)
  for (const link of await logos.all()) {
    const mark = link.getByRole('img')
    await expect(mark).toHaveAttribute('src', /^data:image\/svg\+xml/)
    const svg = await mark.evaluate(async (img: HTMLImageElement) => {
      await img.decode()
      return (await fetch(img.src)).text()
    })
    expect(svg).toContain('<title>LuckyWebLab</title>')
    expect(svg).toMatch(/id=["']paper["']/)
  }
  await expect(page.locator('.sky')).toHaveAttribute('src', /brand\/web\/wind\.webp/)
  await page.getByRole('button', { name: '关于' }).click()
  const paper = page.getByRole('img', { name: '纸团' })
  await expect(paper).toBeVisible()
  await paper.evaluate((img: HTMLImageElement) => img.decode())
  await page.getByRole('button', { name: '让纸团躲进纸箱' }).click()
  await page.getByRole('button', { name: '叫纸团出来' }).press('Enter')
  await expect(page.locator('.paper-box')).toHaveAttribute('data-hiding', 'false')
  await page.keyboard.press('Escape')
  await page.locator('.portal.tools').click()
  await expect(page.locator('canvas')).toHaveAttribute('width', '1800')
  await logos.last().click()
  await expect(page.locator('.welcome')).toBeVisible()
})

test('工作室与线上入口独立，旧分享地址直达水庭', async ({ page, isMobile }) => {
  expect(existsSync('dist/studio.html')).toBe(false)
  expect(existsSync('dist/brand')).toBe(false)
  expect(readFileSync('dist/index.html', 'utf8')).not.toMatch(/童年游戏厅|淘金时代|鼹鼠失物所/)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '好奇心，未完待续' })).toBeVisible()
  await expect(page.locator('.portals a')).toHaveCount(3)
  await page.getByRole('button', { name: '关于' }).click()
  await expect(page.getByRole('dialog')).toContainText('秦线线')
  await page.keyboard.press('Escape')
  if (isMobile) await page.getByRole('button', { name: '展开导航' }).click()
  await page.getByRole('navigation', { name: '主导航' }).getByText('童年游戏厅').click()
  await expect(page.getByRole('heading', { name: '退潮以后' })).toBeVisible()
  await expect(page.locator('main nav')).toHaveCount(0)
  await expect(page.locator('main')).not.toContainText(/概念|回看|收藏馆|课间/)
  await expect(page.locator('iframe')).toHaveCount(0)
  for (const url of ['/?utm_source=x', '/?utm_source=share#/wallpapers']) {
    await page.goto(url)
    await expect(page.frameLocator('iframe').locator('canvas').first()).toBeVisible()
    await page.getByRole('button', { name: '月夜' }).click()
    await expect(page.getByRole('button', { name: '月夜' })).toHaveAttribute('aria-pressed', 'true')
    await page.locator('header .brand').click()
    await expect(page.locator('.portals a')).toHaveCount(3)
  }
})

test('明确的作品优先于渠道，新的工作室渠道不误进鱼池，入口异常能重试', async ({ page }) => {
  await page.goto('/?utm_source=launch')
  await expect(page.locator('.portals a')).toHaveCount(3)
  await page.goto('/?utm_source=x#/')
  await expect(page.locator('.portals a')).toHaveCount(3)
  await page.goto('/?utm_source=x#/arcade/low-tide')
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
  await page.route('**/src/studio/index.tsx*', route => route.abort(), { times: 1 })
  await page.reload()
  await expect(page.locator('#arriving')).toContainText('重新载入')
  await page.locator('#arriving a').click({ timeout: 9000 })
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#/arcade/low-tide')
})

test('工具箱支持从成品示例、用户本地图片取色，坏文件可恢复', async ({ page }) => {
  await page.goto('/#/tools/low-tide')
  await expect(page.locator('canvas')).toHaveAttribute('width', '960')
  const select = page.getByRole('combobox')
  await expect(select).toHaveValue('low-tide')
  const file = page.locator('input[type=file]')
  await file.setInputFiles({ name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('bad') })
  await expect(page.getByRole('alert')).toBeVisible()
  await file.setInputFiles('public/koi-garden.jpg')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAttribute('width', '1200')
  const hex = page.getByLabel('HEX', { exact: true })
  await expect(hex).toHaveValue(/^#[0-9A-F]{6}$/)
  const center = await hex.inputValue()
  await canvas.click({ position: {x:10, y:10} })
  await expect(hex).not.toHaveValue(center)
  await canvas.press('ArrowRight')
  await select.selectOption('sky')
  await expect(canvas).toHaveAttribute('width', '1800')
})

test('外层预览设为深色后，首页和三个栏目仍自带不透明纸面', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/studio.html')
  await page.addStyleTag({ content: 'html, body { background-color: #0d1117 !important; color-scheme: dark }' })
  for (const route of ['', 'arcade', 'wallpapers', 'tools']) {
    await page.goto('/studio.html#/' + route)
    await expect(page.getByRole('navigation', { name: '主导航', includeHidden: true })
      .locator('a[aria-current="page"]')).toHaveAttribute('href', '#/' + route)
    await expect(page.locator('#root')).toHaveCSS('background-color', 'rgb(19, 28, 48)')
    await expect(page.locator('footer.shell')).toHaveCSS('color', 'rgb(183, 196, 222)')
  }
})

test('首页主打卡直达作品，分区卡进入游戏厅，游戏卡不会自动开局', async ({ page, isMobile }) => {
  await page.goto('/')
  const cards = page.getByRole('region', { name: '推荐作品' })
  const game = cards.getByRole('link', { name: /锈海快线.*开始游戏/ })
  const pond = cards.getByRole('link', { name: /水庭.*去喂鱼/ })
  for (const card of [game, pond]) await expect(card).toBeInViewport({ ratio: .99 })
  await expect(game.locator('img')).toHaveAttribute('src', /sunset\.webp/)
  expect(await page.locator('.sky').evaluate((img: HTMLImageElement) => img.currentSrc))
    .toMatch(isMobile ? /breeze\.webp/ : /wind\.webp/)
  await game.click()
  await expect(page).toHaveURL(/#\/arcade\/rust-sea$/)
  const frame = page.frameLocator('.rust-play iframe')
  await expect(frame.locator('#primary')).toBeVisible()
  await expect(frame.locator('#screen')).toBeHidden()
  await expect(frame.locator('#cabinet')).toHaveAttribute('data-mode', 'start')
  await page.getByRole('link', { name: '返回童年游戏厅' }).click()
  await expect(page.locator('.spotlight h2')).toHaveText(['锈海快线', '退潮以后'])
  await expect(page.locator('[data-game="low-tide"] img')).toHaveAttribute('src', /catch\.webp/)
  await page.locator('header .brand').click()
  await page.getByRole('navigation', { name: '探索分区' }).getByText('童年游戏厅').click()
  await expect(page).toHaveURL(/#\/arcade$/)
  await expect(page.locator('[data-game="low-tide"]')).toContainText('第一关有半分钟')
  await page.goBack()
  await pond.click()
  await expect(page.frameLocator('iframe').locator('canvas').first()).toBeVisible()
})

test('首页等待插图时不下载游戏，游戏厅聚焦作品才预取标题', async ({ page, isMobile }) => {
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  let requests = 0
  await page.route(/\/art\/title\.webp$/, async route => {
    requests++
    await route.continue()
  })
  await page.route(isMobile ? '**/breeze.webp' : '**/wind.webp', async route => {
    await gate
    await route.continue()
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await page.locator('.feature.arcade').waitFor()
  await page.evaluate(() => Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>('.feature img'), i => i.decode())))
  await page.evaluate(async () => { await document.fonts.ready })
  const layout = () => page.locator('.hello h1, #surprise, .feature, .portal')
    .evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()))
  const before = await layout()
  expect(requests).toBe(0)
  release()
  await page.waitForLoadState('load')
  await page.locator('.sky').evaluate((img: HTMLImageElement) => img.decode())
  expect(await layout()).toEqual(before)
  expect(requests).toBe(0)
  await page.locator('.portal.arcade').click()
  const tide = page.locator('[data-game="low-tide"] .action')
  await tide.focus()
  await expect.poll(() => requests).toBe(1)
  await tide.click()
  await expect(page.locator('.tide-start')).toBeVisible()
  expect(requests).toBe(1)
})

test('首图缺失不阻塞游戏厅，游戏图片失败后可原地重试并用页头返回', async ({ page, isMobile }) => {
  await page.route(isMobile ? '**/breeze.webp' : '**/wind.webp', route => route.abort(), { times: 1 })
  let fail = true
  await page.route('**/art/title.webp', route => fail ? route.abort() : route.continue())
  await page.goto('/')
  expect(await page.locator('.sky').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(0)
  const activate = (selector: string) => isMobile ? page.locator(selector).tap() : page.locator(selector).click()
  await activate('.portal.arcade')
  await activate('[data-game="low-tide"] .action')
  const retry = page.getByRole('button', { name: '加载失败，点此重试' })
  await expect(retry).toBeVisible()
  await expect(page.locator('header .brand')).toBeInViewport()
  fail = false
  await retry.click()
  await expect(page.getByRole('button', { name: '开始游戏' })).toBeVisible()
  await activate('header .brand')
  await page.locator('.sky').evaluate((img: HTMLImageElement) => img.decode())
})

test('窄屏用 Tab 进入导航，反向和 Esc 返回开关，选中栏目关闭菜单', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  const toggle = page.locator('.burger')
  const links = page.locator('#routes a')
  await toggle.press('Enter')
  await page.keyboard.press('Tab')
  await expect(links.first()).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(toggle).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  await expect(toggle).toBeFocused()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await toggle.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('.spotlight')).toHaveCount(2)
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('后退按本次访问恢复作品位置，重新点击首页从头浏览', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const game = page.locator('.feature.arcade')
  await page.evaluate(() => window.scrollTo(0, 220))
  const top = await page.evaluate(() => scrollY)
  expect(top).toBeGreaterThan(0)
  await game.press('Enter')
  await expect(page.locator('.rust-play iframe')).toBeVisible()
  await page.goBack()
  await expect(game).toBeFocused()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(top)
  await page.goForward()
  await expect(page.locator('.rust-play iframe')).toBeVisible()
  await page.locator('header .brand').click()
  await expect(game).toBeVisible()
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test('取色器仅同步公开示例，选本地文件不改地址和历史', async ({ page }) => {
  await page.goto('/#/tools/low-tide')
  const picker = page.getByRole('combobox')
  await picker.selectOption('pond')
  await expect(page).toHaveURL(/#\/tools\/pond$/)
  await page.reload()
  await expect(picker).toHaveValue('pond')
  const state = await page.evaluate(() => [location.href, history.length, history.state])
  await page.locator('input[type=file]').setInputFiles('public/koi-garden.jpg')
  await expect(page.locator('canvas')).toHaveAttribute('width', '1200')
  await page.locator('canvas').click()
  expect(await page.evaluate(() => [location.href, history.length, history.state])).toEqual(state)
  await page.reload()
  await expect(picker).toHaveValue('pond')
  await expect(page.locator('canvas')).toHaveAttribute('width', '840')
  await expect(page.locator('main')).not.toContainText(/返回画册|本地图片/)
})

test('更换示例后从主导航重新进工具箱，前进后退各自对应正确图片', async ({ page, isMobile }) => {
  await page.goto('/#/tools')
  const picker = page.getByRole('combobox')
  await picker.selectOption('pond')
  await expect(page).toHaveURL(/#\/tools\/pond$/)
  if (isMobile) await page.locator('.burger').click()
  await page.locator('#routes a[href="#/tools"]').click()
  await expect(page).toHaveURL(/#\/tools$/)
  await expect(picker).toHaveValue('sky')
  await page.goBack()
  await expect(picker).toHaveValue('pond')
  await page.goForward()
  await expect(picker).toHaveValue('sky')
})

test('页头、分区和随机入口只指向可用内容，后退能再次掷骰子', async ({ page, isMobile }) => {
  await page.goto('/')
  if (isMobile) await page.locator('.burger').click()
  const links = page.locator('#routes a')
  await expect(links).toHaveText(['首页', '童年游戏厅', '动态壁纸馆', '奇妙工具箱'])
  const paths = ['#/arcade', '#/wallpapers', '#/tools']
  expect(await links.evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))).toEqual(['#/', ...paths])
  if (isMobile) await page.keyboard.press('Escape')
  expect(await page.locator('.portal').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))).toEqual(paths)
  const dice = page.getByRole('button', { name: '随便逛逛' })
  for (const [i, path] of ['#/arcade/rust-sea', '#/arcade/low-tide', '#/wallpapers', '#/tools'].entries()) {
    await page.evaluate(value => { Math.random = () => value }, [0, .25, .5, .99999][i])
    await dice.press('Enter')
    await expect(page).toHaveURL(new URL('/' + path, page.url()).href)
    await expect(page.locator('main h1')).toHaveText(['锈海快线', '退潮以后', '动态壁纸馆', '奇妙工具箱'][i])
    await page.goBack()
    await expect(dice).toBeFocused()
  }
})

test('旧画册、研究和实验书签替换为有效页面，刷新与前进后退不回到选稿', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => {
    if (/\/art\/[A-G]\.webp/.test(request.url())) requests.push(request.url())
  })
  const base = '/studio.html?utm_source=x#/'
  const links = [
    ['arcade/gold/A', 'arcade'], ['arcade/gold/G', 'arcade'], ['arcade/gold', 'arcade'],
    ['arcade/recess', 'arcade'], ['arcade/archive', 'arcade'], ['lab', ''], ['lab/A', ''], ['lab/F', ''],
    ...[...'ABCDEFG', 'unknown'].map(id => ['tools/' + id, 'tools/sky']),
  ]
  for (const [old, target] of links) {
    await page.goto(base + old)
    await expect(page).toHaveURL(new URL(base + target, page.url()).href)
    await expect(page.locator('#routes [aria-current]')).toHaveAttribute('href', '#/' + target.split('/')[0])
    await expect(page.locator('main')).not.toContainText(/概念|画册|淘金时代|画风|灵感簿|版本考古|未开放/)
  }
  await page.reload()
  await expect(page.getByRole('combobox')).toHaveValue('sky')
  await page.goto(base + 'arcade/gold/E')
  await expect(page.locator('.spotlight')).toHaveCount(2)
  await page.goBack()
  await expect(page.getByRole('combobox')).toHaveValue('sky')
  await page.goForward()
  await expect(page.locator('.spotlight')).toHaveCount(2)
  await expect(page).toHaveTitle('童年游戏厅 · LuckyWebLab')
  expect(requests).toEqual([])
})

test('取色器只列出成品示例，能复制 HEX 和 RGB，剪贴板受限时选中文本', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#/tools')
  await expect(page.locator('option')).toHaveText(['纸团与风', '退潮以后', '水庭'])
  await expect(page.locator('canvas')).toHaveAttribute('width', '1800')
  const sky = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) =>
    [...canvas.getContext('2d')!.getImageData(0, 0, 1, 1).data])
  expect(sky[3]).toBe(255)
  expect(sky[2]).toBeGreaterThan(sky[0])
  for (const type of ['HEX', 'RGB']) {
    const value = await page.getByLabel(type, { exact: true }).inputValue()
    await page.getByRole('button', { name: '复制 ' + type }).click()
    await expect(page.getByRole('status')).toHaveText('已复制 ' + value)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value)
  }
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.getByRole('button', { name: '复制 HEX' }).click()
  await expect(page.getByRole('status')).toHaveText('已选中颜色值，可手动复制')
  await expect(page.getByLabel('HEX', { exact: true })).toBeFocused()
})

test('两个入口指向同一作品时，后退仍聚焦实际使用的入口', async ({ page, isMobile }) => {
  await page.goto('/#/')
  // Include a second visit to the same URL, which does not emit hashchange.
  for (const [origin, selector, target] of [
    ['#/', '.portal.wallpapers', 'iframe'],
    ['#/', '.feature.wallpapers', 'iframe'],
    ['#/arcade', '[data-game="rust-sea"] .action', '.rust-play iframe'],
    ['#/arcade', '[data-game="rust-sea"] > a', '.rust-play iframe'],
    ['#/arcade', '[data-game="low-tide"] .action', '.tide-start'],
    ['#/arcade', '[data-game="low-tide"] > a', '.tide-start'],
  ]) {
    await page.goto('/' + origin)
    const link = page.locator(selector)
    if (isMobile) await link.tap()
    else await link.press('Enter')
    await expect(page.locator(target)).toBeVisible()
    await page.goBack()
    await expect(link).toBeFocused()
  }
})

test('从关于弹窗后退不会遮住上页，缩回窄屏不会重开菜单', async ({ page }) => {
  await page.goto('/#/')
  await page.locator('.feature.arcade').click()
  await expect(page.locator('.rust-play iframe')).toBeVisible()
  await page.locator('.about').click()
  await expect(page.locator('.bio')).toBeVisible()
  await page.goBack()
  await expect(page.locator('.bio')).toBeHidden()
  await expect(page.locator('.feature.arcade')).toBeFocused()
  await page.setViewportSize({ width: 375, height: 667 })
  await page.locator('.burger').click()
  await expect(page.locator('#routes')).toBeVisible()
  await page.setViewportSize({ width: 1024, height: 720 })
  await expect(page.locator('.burger')).toHaveAttribute('aria-expanded', 'false')
  await page.setViewportSize({ width: 375, height: 667 })
  await expect(page.locator('#routes')).toBeHidden()
})

test('已在首页时，页脚标志和回到顶部都能返回页头', async ({ page }) => {
  await page.goto('/#/')
  const length = await page.evaluate(() => history.length)
  for (const selector of ['footer .brand', 'footer button']) {
    const action = page.locator(selector)
    await action.scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
    await action.press('Enter')
    await expect(page.locator('header .brand')).toBeFocused()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    expect(await page.evaluate(() => history.length)).toBe(length)
  }
})

test('取色器后退等示例图撑开页面再恢复滚动，用户已操作则不抢位置', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('/#/tools/low-tide')
  const top = () => page.evaluate(() => scrollY)
  const canvas = page.locator('canvas')
  for (const cancel of [false, true]) {
    await expect(canvas).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const position = await top()
    expect(position).toBeGreaterThan(0)
    await page.locator('footer .brand').click()
    await expect(page.locator('.portal.tools')).toBeVisible()
    const response = page.waitForRequest('**/pier.webp')
    let release!: () => void
    const held = new Promise<void>(resolve => { release = resolve })
    await page.route('**/pier.webp', async request => {
      await held
      await request.continue()
    }, { times: 1 })
    await page.goBack()
    await response
    await expect(canvas).toBeHidden()
    if (cancel) await page.keyboard.press('Home')
    release()
    await expect(canvas).toBeVisible()
    await expect.poll(top).toBe(cancel ? 0 : position)
  }
})

test('小屏取色不截断半透明颜色值，复制按钮可用，文件名留在本机', async ({ page, context, isMobile }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/#/tools')
  await expect(page.locator('canvas')).toBeVisible()
  const png = await page.evaluate(() => {
    const image = document.createElement('canvas')
    image.width = image.height = 40
    const ctx = image.getContext('2d')!
    ctx.fillStyle = 'rgba(255, 255, 255, .125)'
    ctx.fillRect(0, 0, 40, 40)
    return image.toDataURL().split(',')[1]
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'private-test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  })
  const rgb = page.getByLabel('RGB', { exact: true })
  await expect(rgb).toHaveValue('rgba(255, 255, 255, 0.125)')
  await page.evaluate(async () => { await document.fonts.ready })
  for (const width of [1440, 941, 671, 431, 430, 390, 375, 360, 320]) {
    await page.setViewportSize({ width, height: 812 })
    expect(await rgb.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'width ' + width).toBe(true)
  }
  const copy = page.getByRole('button', { name: '复制 RGB' })
  if (isMobile) await copy.tap()
  else await copy.click()
  await expect(page.getByRole('status')).toHaveText('已复制 rgba(255, 255, 255, 0.125)')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await rgb.inputValue())
  await expect(page).toHaveURL(/#\/tools$/)
  expect(await page.evaluate(() => JSON.stringify(history.state))).not.toMatch(/private-test|blob:|rgba/)
})

test('工作室的全屏入口支持网页模式，退出后留在当前作品', async ({ page, isMobile }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
  await page.goto('/#/')
  const enter = page.getByRole('button', { name: '全屏', exact: true })
  for (const section of ['arcade', 'wallpapers']) {
    const origin = page.locator('.feature.' + section)
    await origin.click()
    await expect(enter).toHaveCount(1)
    const original = page.url()
    if (isMobile) await enter.tap()
    else await enter.press('Enter')
    await expect(page.getByRole('group', { name: '全屏导航' })).toBeVisible()
    await expect(page.locator('header')).toHaveAttribute('inert', '')
    await expect(page.locator('.ws-surface')).toBeInViewport({ ratio: .99 })
    if (isMobile) await page.getByRole('button', { name: '退出全屏' }).tap()
    else await page.keyboard.press('Escape')
    await expect(enter).toBeVisible()
    await expect(page.locator('header')).not.toHaveAttribute('inert', '')
    await expect(page).toHaveURL(original)
    await page.goBack()
    await expect(origin).toBeFocused()
  }
})

test('锁在竖屏的窗口能手动横屏、换边出钩，浏览器转向后自动还原', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', { value: false }))
  await page.goto('/#/arcade/low-tide')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('全屏').click()
  await button('横屏').click()
  await button('开始游戏').click()
  const canvas = page.locator('.tide-stage canvas')
  await expect(button('出钩')).toBeEnabled()
  await expect.poll(() => canvas.evaluate(c => {
    const node = c as HTMLCanvasElement
    return [node.width, node.height === node.clientHeight, innerWidth, innerHeight]
  })).toEqual([480, true, 360, 740])
  await button('换边').click()
  await canvas.click()
  await expect(canvas).not.toHaveAttribute('data-phase', 'aim')
  await page.locator('.tide-pause').click()
  const paused = page.getByRole('dialog', { name: '暂停' })
  await expect(paused).toBeVisible()
  await page.setViewportSize({ width: 740, height: 360 })
  await expect(button('竖屏')).toBeHidden()
  await expect(page.locator('.ws-stage')).toHaveCSS('transform', 'none')
  await page.setViewportSize({ width: 360, height: 740 })
  await button('横屏').click()
  await button('退出全屏').click()
  await expect(paused).toBeVisible()
  await button('全屏').click()
  await expect(button('横屏')).toBeVisible()
})

test('手动横屏两种朝向的日历都沿画面横向翻页', async ({ page, isMobile, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => localStorage.setItem('low-tide.next-route.v1', 'alternate'))
  await page.goto('/#/arcade/low-tide')
  await page.locator('.ws-open').click()
  await page.locator('.ws-turn').click()
  await page.locator('.tide-start').click()
  const book = page.locator('.tide-book')
  await expect(book).toHaveAttribute('data-day', '2')
  const touch = isMobile && browserName === 'chromium' ? await page.context().newCDPSession(page) : null
  for (const day of ['1', '2']) {
    if (day === '2') {
      await book.locator('.day-1').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)))
      if (touch) await page.locator('.ws-flip').tap()
      else await page.locator('.ws-flip').click()
    }
    await expect(page.locator('.ws-stage')).toHaveAttribute('data-turn', day === '1' ? '1' : '-1')
    const box = (await book.boundingBox())!
    const x = box.x + box.width * .5
    // A downward stroke is rightward clockwise and leftward after flipping.
    if (touch) {
      // Exercise the browser's scroll arbitration, which mouse drags skip.
      for (let i = 0; i <= 8; i++) {
        await touch.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x, y: box.y + box.height * (.3 + i * .05) }],
        })
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.mouse.move(x, box.y + box.height * .3)
      await page.mouse.down()
      await page.mouse.move(x, box.y + box.height * .7, { steps: 6 })
      await page.mouse.up()
    }
    await expect(book).toHaveAttribute('data-day', day)
  }
  await touch?.detach()
})
