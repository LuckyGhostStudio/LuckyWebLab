// Use the real dist-studio build without writing to it or starting a server.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'
import { names } from './compare.mjs'
import { boards } from './boards.mjs'

const dir = 'docs/design/studio-scenes/'
const site = 'https://studio.test/'
const save = process.argv.includes('--save')
const ids = Object.keys(names)
const assets = await readdir('dist-studio/assets')
const reviewFiles = await readdir(dir)
assert(!assets.some(file => reviewFiles.includes(file)))
for (const file of assets.filter(name => /\.(js|css)$/.test(name))) {
  assert.doesNotMatch(await readFile('dist-studio/assets/' + file, 'utf8'), /studio-scenes|art-review|纸团与风|纸团的涂鸦本|纸团的小世界/)
}
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
const errors = []
async function studioFiles(route) {
  const { origin, pathname } = new URL(route.request().url())
  const path = pathname.slice(1)
  if (origin + '/' === site) {
    if (path === 'studio.html') return route.fulfill({ path: 'dist-studio/index.html' })
    if (path.startsWith('assets/') && assets.includes(path.slice(7))) return route.fulfill({ path: 'dist-studio/' + path })
    if (path.startsWith(dir) || /^docs\/reviews\/studio-cleanup\/(375|1440)-home\.jpg$/.test(path)
      || path === 'brand/web/LuckyWebLab.svg' || path === 'brand/web/paper-p6.webp' || path === 'src/studio/art/icons.webp') return route.fulfill({ path })
  }
  errors.push(path)
  return route.abort()
}

async function start(width) {
  const context = await browser.newContext({ locale: 'zh-CN', offline: true, isMobile: width === 375, hasTouch: width === 375,
    viewport: { width, height: width === 375 ? 812 : 900 } })
  context.setDefaultTimeout(8000)
  context.on('weberror', error => errors.push(error.error().message))
  await context.route('**/*', studioFiles)
  return context
}

async function inspect(page, id, width) {
  await page.setViewportSize({ width, height: width === 375 ? 812 : 900 })
  const result = await page.evaluate(async id => {
    const { paint } = await import('/docs/design/studio-scenes/compare.mjs')
    await paint(document, id, id)
    const select = selector => document.querySelector(selector)
    const all = selector => [...document.querySelectorAll(selector)]
    const urls = [getComputedStyle(select('.welcome'), '::before').backgroundImage, getComputedStyle(select('.illustration')).backgroundImage]
    const layers = urls.filter(url => url !== 'none').map(url => {
      const img = new Image()
      img.src = url.slice(5, -2)
      return img
    })
    await new Promise(resolve => requestAnimationFrame(resolve))
    await document.fonts.ready
    await Promise.all([...document.images, ...layers].map(image => image.decode().catch(() => {
      throw Error([id, innerWidth, (image.currentSrc || image.src).slice(0, 90)].join(' '))
    })))
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const boxes = all('.bar, .welcome, .hello h1, #surprise, .feature, .feature img, .portal, .illustration, footer')
    return {
      width: document.documentElement.scrollWidth,
      text: document.body.innerText,
      boxes: boxes.map(el => el.getBoundingClientRect().toJSON()),
      covers: all('.feature img').map(img => img.currentSrc),
      iconWidth: select('.illustration').getBoundingClientRect().width,
      layers: layers.length,
      links: all('.feature, .portal').map(el => el.hash),
    }
  }, id)
  const { layers, ...layout } = result
  assert.equal(layers, id === 'base' ? 1 : 2)
  assert.equal(layout.width, width)
  assert.deepEqual(layout.links, ['#/arcade/low-tide', '#/wallpapers', '#/arcade', '#/wallpapers', '#/tools'])
  return layout
}

async function paths(page) {
  const press = async selector => page.viewportSize().width === 375 ? page.locator(selector).tap() : page.locator(selector).click()
  const game = page.getByRole('button', { name: '开始游戏' })
  const pond = page.frameLocator('iframe').locator('canvas').first()
  for (const [link, target] of [
    ['.feature.arcade', game], ['.feature.wallpapers', pond], ['.portal.arcade', page.locator('.spotlight')],
    ['.portal.wallpapers', pond], ['.portal.tools', page.getByRole('combobox')],
  ]) {
    await press(link)
    await expect(target).toBeVisible()
    await press('header .brand')
    await expect(page.locator('.portal')).toHaveCount(3)
  }
  await press('#surprise')
  await expect(page).toHaveURL(/#\/(arcade\/low-tide|wallpapers|tools)$/)
}

async function switcher(context) {
  const page = await context.newPage()
  await page.goto(site + dir + 'index.html')
  const frame = page.frameLocator('iframe')
  await frame.locator('.welcome').waitFor()
  await page.locator('[data-set=A]').click()
  await expect(frame.locator('.illustration').first()).toHaveCSS('background-image', /A-icons\.svg/)
  await page.locator('#icons').selectOption('B')
  await expect(frame.locator('.illustration').first()).toHaveCSS('background-image', /B-icons\.svg/)
  await page.locator('#size').selectOption('375px')
  await expect(page.locator('iframe')).toHaveCSS('width', '375px')
  await frame.locator('.portal.tools').click()
  await expect(frame.getByRole('combobox')).toBeVisible()
  await page.locator('#home').click()
  await expect(frame.locator('.welcome')).toBeVisible()
  await page.locator('[data-set=base]').click()
  await expect(frame.locator('.sky')).toBeVisible()
  await expect(frame.locator('.illustration').first()).toHaveCSS('background-image', /icons-.*webp/)
  await page.close()
}

try {
  const sizes = {}
  const context = await start(1440)
  for (const width of [1440, 375]) {
    const device = width === 1440 ? context : await start(375)
    const layouts = new Map()
    for (const id of ids) {
      const page = await device.newPage()
      await page.goto(site + 'studio.html#/')
      await expect(page.locator('.portal')).toHaveCount(3)
      const widths = width === 1440 ? [320, 360, 390, 670, 671, 768, 940, 941, 1024, 1920, width] : [width]
      for (const w of widths) {
        const layout = await inspect(page, id, w)
        if (id === 'base') layouts.set(w, layout)
        else assert.deepEqual(layout, layouts.get(w))
      }
      sizes[width] = layouts.get(width).iconWidth
      if (save) {
        const buffer = await page.screenshot({ fullPage: true, animations: 'disabled', type: 'jpeg', quality: 90,
          path: id === 'base' ? undefined : dir + width + '-' + id + '.jpg' })
        if (id === 'base') {
          const before = await readFile('docs/reviews/studio-cleanup/' + width + '-home.jpg')
          if (!before.equals(buffer)) console.warn('Baseline changed. Check the archived screenshot for', width)
        }
      }
      await paths(page)
      console.log(width, id, 'layout and clicks OK')
      await page.close()
    }
  }
  await switcher(context)
  if (save) await boards(context, dir, sizes)
  assert.deepEqual(errors, [])
  console.log('Switcher OK. Icon widths in CSS px:', sizes)
} finally {
  await browser.close()
}
