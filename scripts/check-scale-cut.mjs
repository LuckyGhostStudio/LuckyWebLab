// Node 24. Test the actual standalone HTML on two nested paths with no network.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'
import { labels, slice } from '../src/lab/scale-cut/geometry.ts'
import { island, sand } from '../src/lab/scale-cut/art.ts'

const square = [[0, 0], [10, 0], [10, 10], [0, 10]]
const horizontal = (y, x = -1, end = 11) => ({ from: [x, y], to: [end, y] })
assert.deepEqual(slice(square, horizontal(5)).shares, [500, 500])
assert.deepEqual(slice(square, horizontal(2)).shares, [200, 800])
assert.deepEqual(slice(square, horizontal(2, 11, -1)).shares, [800, 200])
assert.deepEqual(slice(square, { from: [0,0], to: [10,10] }).shares, [500, 500])
assert.deepEqual(slice(square, horizontal(.01)).shares, [1, 999])
for (const line of [horizontal(0), horizontal(10), horizontal(-1), horizontal(5, 1),
  horizontal(2, -1, 6), horizontal(4, 4, 4), horizontal(.0001)]) assert.equal(slice(square, line), null)
// A U with two separate 3x5 arms above the line and 40 square units below.
const bays = [[0,0], [3,0], [3,7.5], [7,7.5], [7,0], [10,0], [10,10], [0,10]]
assert.deepEqual(slice(bays, horizontal(5)).shares, [429,571])
assert.equal(slice(bays, horizontal(5, -1, 4)), null)
const near = [-.2,.2].map(y => slice(island, { from: [-175,0], to: [175,y] }).entry)
assert.ok(Math.abs(near[0][0] - near[1][0]) < 2)
let valid = 0
for (const shape of [island, sand]) {
  for (let i = 0; i < 36; i++) {
    const t = Math.PI * i / 18, x = Math.cos(t), y = Math.sin(t)
    for (let d = -145; d <= 145; d += 5) {
      const from = [-180 * x - d * y, -180 * y + d * x]
      const to = [180 * x - d * y, 180 * y + d * x]
      const result = slice(shape, { from, to })
      if (!result) continue
      valid++
      assert.equal(result.shares[0] + result.shares[1], 1000)
      assert.deepEqual(slice(shape, { from: to, to: from }).shares.reverse(), result.shares)
      const [a, b] = labels(result, 11, shape === island, 58, 27)
      assert.ok(Math.abs(a[0] - b[0]) >= 116 || Math.abs(a[1] - b[1]) >= 54)
      if (shape === island) for (const [px, py] of [a, b])
        assert.ok(Math.abs(px - result.entry[0]) >= 82 || Math.abs(py - result.entry[1]) >= 51)
    }
  }
}
console.log('Geometry, entry and labels:', valid, 'valid strokes plus symmetry and edge cases')

const html = await readFile('offline/scale-cut/index.html', 'utf8')
const proofs = 'docs/design/scale-cut/prototype'
const save = process.argv.includes('--proof')
if (save) await mkdir(proofs, { recursive: true })
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  for (const phone of [false, true]) {
    const width = phone ? 375 : 1366
    const page = await browser.newPage({
      offline: true, locale: 'zh-CN', hasTouch: phone, isMobile: phone, deviceScaleFactor: phone ? 2 : 1,
      viewport: { width, height: phone ? 812 : 800 }, reducedMotion: phone ? 'reduce' : 'no-preference',
    })
    const errors = []
    const url = 'https://cut.test/' + (phone ? 'a/second/folder/' : 'scale-cut/')
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', request => { if (request.url() !== url) errors.push(request.url()) })
    await page.route(url, route => route.fulfill({ body: html, contentType: 'text/html' }))
    await page.goto(url)
    page.setDefaultTimeout(8000)
    const dial = page.locator('.dial'), results = page.locator('output').first(), glint = page.locator('.glint')
    const cdp = await page.context().newCDPSession(page)
    async function swipe(x, y, endX, endY, cancel = false) {
      const rect = await dial.boundingBox()
      const pt = (a, b) => ({ x: rect.x + a * rect.width, y: rect.y + b * rect.height })
      const start = pt(x, y), end = pt(endX, endY)
      const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
      if (phone) {
        await touch('touchStart', start)
        await touch('touchMove', end)
      } else {
        await page.mouse.move(start.x, start.y)
        await page.mouse.down()
        await page.mouse.move(end.x, end.y, { steps: 4 })
      }
      await expect(results).toBeHidden()
      if (phone) await touch(cancel ? 'touchCancel' : 'touchEnd')
      else {
        if (cancel) await page.evaluate(() => window.dispatchEvent(new Event('blur')))
        await page.mouse.up()
      }
    }
    async function check() {
      await expect(results).toBeVisible()
      const nums = (await page.locator('output').allTextContents()).map(x => Math.round(parseFloat(x) * 10))
      assert.equal(nums[0] + nums[1], 1000)
      const diff = Math.abs(500 - nums[0])
      await expect(page.locator('.score p')).toHaveText(diff ? '距平分差 ' + (diff / 10).toFixed(1) + ' 个百分点' : '正好平分！')
      return nums
    }
    async function shot(name) {
      if (!save) return
      await page.screenshot({ path: proofs + '/' + width + '-' + name + '.jpg', animations: 'disabled', quality: 92 })
    }
    async function fits() {
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const clipped = await page.evaluate(() => [...document.querySelectorAll('h1, .field, output, button, .hint, .score')]
        .filter(e => e.offsetWidth > 0).filter(e => {
          const b = e.getBoundingClientRect()
          return b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1
        }).map(e => e.className))
      assert.deepEqual(clipped, [], JSON.stringify(page.viewportSize()) + ' clipped ' + clipped.join(','))
    }
    const click = selector => phone ? page.locator(selector).tap() : page.locator(selector).click()
    await expect(page.locator('h1')).toHaveText('一座小岛')
    await shot('island')
    await swipe(.04, .05, .96, .05)
    await expect(page.locator('.hint strong')).toContainText('再试一次')
    await swipe(.05, .52, .46, .52)
    await expect(results).toBeHidden()
    await swipe(.05, .52, .97, .52, true)
    await expect(results).toBeHidden()
    await swipe(.05, .52, .97, .52)
    const first = await check()
    const point = () => glint.evaluate(e => [parseFloat(e.style.left), parseFloat(e.style.top)])
    const start = await point()
    assert.ok(start[0] < 35)
    await click('.retry')
    await expect(page.locator('.hint p')).toContainText((first[0] / 10).toFixed(1))
    await page.waitForTimeout(350)
    await shot('retry')
    await swipe(.18, .85, .85, .12)
    await check()
    await shot('result')
    const second = await point()
    assert.ok(second[1] > 68 && Math.abs(second[1] - start[1]) > 15)
    for (const [w, h] of [[320,568],[375,667],[568,320],[667,375],[820,480],[768,1024],[1280,720],[width,phone ? 812 : 800]]) {
      await page.setViewportSize({ width: w, height: h })
      await fits()
      assert.deepEqual(await point(), second)
    }
    await click(phone ? '.glint' : '.next')
    await expect(page.locator('#scale-cut')).toHaveClass(/diving/)
    await page.locator('.next').evaluate(e => e.click())
    await expect(page.locator('h1')).toHaveText('一粒沙')
    await expect(results).toBeHidden()
    await expect(page.locator('.hint p')).toContainText('海滩')
    await page.waitForTimeout(320)
    await shot('sand')
    await swipe(.08,.55,.92,.49)
    const final = await check()
    await shot('finish')
    await expect(glint).toBeHidden()
    await click('.retry')
    await page.waitForTimeout(350)
    await swipe(.92,.49,.08,.55)
    assert.deepEqual((await check()).reverse(), final)
    await click('.next')
    await expect(page.locator('h1')).toHaveText('一座小岛')
    await swipe(.855,.07,.855,.93)
    await check()
    await fits()
    await click('.reset')
    await dial.press('ArrowDown')
    await dial.press('Enter')
    await check()
    await click('.next')
    await click('.reset')
    await page.waitForTimeout(1400)
    await expect(page.locator('h1')).toHaveText('一座小岛')
    await page.reload()
    await expect(page.locator('.hint strong')).toContainText('划过小岛')
    assert.deepEqual(errors, [])
    console.log(phone ? 'Touch, reduced motion' : 'Mouse, full motion', { start, second, first, final }, 'No external requests')
    await page.close()
  }
} finally {
  await browser.close()
}
