// Node 24, from the repository root. No site build or network access.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const base = 'https://identity.test/docs/design/identity/h1/'
const output = file => fileURLToPath(new URL(file, import.meta.url))
const root = output('../../../../')
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
const errors = []
const ids = ['A','B','C']
try {
  async function reviewPage(options) {
    const page = await browser.newPage({ offline:true, ...options })
    page.on('pageerror', e => errors.push(e.message))
    page.on('requestfailed', req => errors.push(req.url()))
    await page.route('**/*', serve)
    return page
  }
  function serve(route) {
    const { origin, pathname } = new URL(route.request().url())
    if (origin !== new URL(base).origin || !/^\/(docs\/design\/identity\/h1\/(portrait|index)\.html|brand\/(avatars\/(h1\/)?|web\/|masters\/)[\w-]+\.(png|svg)|src\/studio\/art\/(pier|pond)\.webp)$/.test(pathname)) return route.abort()
    return route.fulfill({path:root + pathname.slice(1)})
  }
  const decode = page => page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => img.decode()))
  })

  const page = await reviewPage({ viewport: { width:1254, height:1254 } })
  const paper = await readFile(root + 'brand/masters/paper-p6.png', 'base64')
  for (const id of ids) {
    await page.goto(base + 'portrait.html?id=' + id)
    await decode(page)
    // Inspect the transparent foreground separately, with all three rays and wind marks.
    // No measuring guides, mask or printed border in the exported file.
    const stats = await page.evaluate(async paper => {
      const side = 1254
      const svg = document.querySelector('svg').cloneNode(true)
      svg.setAttribute('width', side)
      svg.setAttribute('height', side)
      svg.querySelector('image').setAttribute('href', 'data:image/png;base64,' + paper)
      for (const path of svg.querySelectorAll('[id]')) {
        if (getComputedStyle(document.getElementById(path.id)).display === 'none') path.remove()
      }
      const layer = new Image()
      layer.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], {type:'image/svg+xml'}))
      await layer.decode()
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = side
      const ctx = canvas.getContext('2d')
      ctx.drawImage(layer, 0, 0)
      URL.revokeObjectURL(layer.src)
      const data = ctx.getImageData(0,0,side,side).data
      let radius2 = 0, left = side, right = 0, pixels = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i+3] < 128) continue
        const x = i/4 % side, y = Math.floor(i/4/side)
        radius2 = Math.max(radius2, (x+.5-side/2)**2 + (y+.5-side/2)**2)
        left = Math.min(left, x)
        right = Math.max(right, x)
        pixels++
      }
      return { pixels, width: right-left+1, clearance: Math.floor(side/2 - Math.sqrt(radius2)) }
    }, paper)
    console.log(id, stats)
    expect(stats.pixels).toBeGreaterThan(400000)
    expect(stats.clearance).toBeGreaterThanOrEqual(20)
    await page.locator('main').screenshot({path:root + 'brand/avatars/h1/H1-' + id + '.png'})
  }
  await page.goto(base + 'index.html')
  const compare = page.locator('#compare')
  const social = page.locator('#social')
  await decode(page)
  const exported = await compare.locator('.pair .square img').evaluateAll(imgs => imgs.map(img => [img.naturalWidth, img.naturalHeight]))
  expect(exported).toEqual(ids.map(() => [1254,1254]))
  for (const width of [1032, 768, 701, 390, 320]) {
    await page.setViewportSize({width,height:880})
    for (const id of ['H1','X1',...ids]) {
      const code = ids.includes(id) ? 'H1-' + id : id
      const button = page.getByRole('button',{ name: new RegExp('^' + code + ' ') })
      if (width === 1032) await button.press('Enter')
      else await button.click()
      await decode(page)
      await expect(button).toHaveAttribute('aria-pressed','true')
      await expect(social.locator('[aria-pressed=true]')).toHaveCount(1)
      await expect(social.locator('h2')).toContainText(code)
      const file = code === 'H1' ? 'sky-wind' : code
      const sources = await social.locator('.face img').evaluateAll(imgs => imgs.map(img => img.src.split('/').pop()))
      expect(sources).toEqual(Array(5).fill(file + '.png'))
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await button.blur()
      if (width === 1032 && ids.includes(id)) {
        if (id === 'A') await compare.screenshot({path:output('compare.png')})
        await social.screenshot({path:output('social-' + id + '.png')})
      }
    }
    const sizes = await compare.locator('.samples .face').evaluateAll(els => els.map(el => el.offsetWidth))
    expect(sizes).toEqual(Array(6).fill([24,32,48,48]).flat())
    console.log(width,'px · checked all five avatars')
  }
  const phone = await reviewPage({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:2})
  await phone.goto(base + 'index.html')
  await decode(phone)
  const panel = phone.locator('#social')
  await panel.evaluate(el => el.scrollIntoView({block:'start'}))
  await expect.poll(() => panel.evaluate(el => el.firstElementChild.getBoundingClientRect().top - el.getBoundingClientRect().top)).toBeLessThan(1)
  // Chromium scrolls a tall locator to the middle during capture. Keep the sticky
  // toolbar at the start of the full-length image, clear of the card text.
  await panel.screenshot({path:output('phone.png'), style:'#social header { position:static }'})
  for (const id of ['B','C','A']) {
    const button = phone.getByRole('button', {name:new RegExp('^H1-' + id)})
    await button.tap()
    await decode(phone)
    await expect(phone.locator('#social h2')).toContainText('H1-' + id)
  }
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
