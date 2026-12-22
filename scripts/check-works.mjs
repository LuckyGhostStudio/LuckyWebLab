import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'

const checks = {
  async LowTide(p) {
    await p.getByRole('button', { name: '开始游戏' }).click()
    const canvas = p.locator('canvas')
    await expect(canvas).toHaveAttribute('data-phase', 'arrival')
    await p.locator('.tide-intro').click()
    await expect(canvas).toHaveAttribute('data-phase', 'aim')
    await canvas.click()
    await expect(canvas).toHaveAttribute('data-phase', /^(out|grip|reel)$/)
    await p.keyboard.press('p')
    await p.getByRole('button', { name: '回标题' }).click()
    await expect(p.getByRole('button', { name: '开始游戏' })).toBeVisible()
    await expect(p.getByRole('link')).toHaveCount(0)
  },
  async Compare(p) {
    await expect(p.locator('.overview img')).toHaveCount(3)
    await p.getByText('回看首轮四稿').click()
    await p.getByText('总览', { exact: true }).click()
    await expect(p.locator('.overview img')).toHaveCount(4)
    await p.getByText('看第二轮三稿').click()
    await p.getByText('滑动', { exact: true }).click()
    await expect(p.getByRole('slider')).toBeVisible()
    await p.getByText(/看大图/).click()
    await p.getByText('取色', { exact: true }).click()
    await expect(p.getByLabel('HEX', { exact: true })).toHaveValue(/^#[A-F0-9]{6}$/)
    await expect(p.locator('option')).toHaveCount(8)
    await p.getByRole('combobox').selectOption('C')
    await expect(p.locator('canvas')).toHaveAttribute('width', '1672')
    await p.getByText('返回画册').click()
    await expect(p.getByRole('heading', { name: 'C · 微缩世界' })).toBeVisible()
    await p.locator('.back').click()
    await expect(p.getByRole('heading', { name: '画风对照镜' })).toBeVisible()
  },
  async Palette(p) {
    await expect(p.locator('option')).toHaveText(['纸团与风', '退潮以后', '水庭'])
    const address = p.url()
    await p.getByRole('combobox').selectOption('pond')
    await expect(p.locator('canvas')).toHaveAttribute('width', '840')
    await p.locator('input[type=file]').setInputFiles('public/koi-garden.jpg')
    await expect(p.locator('canvas')).toHaveAttribute('width', '1200')
    expect(p.url()).toBe(address)
    await p.locator('canvas').click()
    await p.locator('canvas').press('ArrowRight')
    await expect(p.getByLabel('HEX', { exact: true })).toHaveValue(/^#[A-F0-9]{6}$/)
    await expect(p.getByRole('link')).toHaveCount(0)
  },
  async Orbit(p) {
    await p.getByText('开始游戏').click()
    await p.getByText('暂停').click()
    await expect(p.getByText('继续游戏')).toBeVisible()
  },
  async Focus(p) {
    await p.getByText('开始计时').click()
    await expect(p.getByText('暂停')).toBeVisible()
  },
  async Pond(p) {
    await p.getByText('投喂鱼食').click()
    await expect(p.getByText(/吃掉了 [1-5] 粒/)).toBeVisible({ timeout: 12000 })
  },
  async Beats(p) {
    const note = p.getByLabel('高音 Do 第1格')
    await note.click()
    await expect(note).toHaveAttribute('aria-pressed', 'true')
  },
  async Pixels(p) {
    await p.locator('canvas').click()
    await expect(p.getByText('撤销')).toBeEnabled()
  },
  async Light(p) {
    const angle = p.getByRole('slider')
    await angle.press('ArrowRight')
    await expect(angle).toHaveValue('56')
  },
  async KoiGarden(p) {
    await p.locator('#pool').click()
    await expect.poll(() => p.locator('#pool').evaluate(c => c.width)).toBeGreaterThan(300)
  },
  async KoiPond(p) {
    await p.locator('#journal').click()
    await expect(p.locator('#book')).toBeVisible()
  },
  async KoiLeap(p) {
    await p.locator('#daily').click()
    await expect(p.getByRole('dialog')).toBeVisible()
  },
}

// Only supply the HTML text to a fresh, offline context. No site, asset directory, or shared storage.
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
const errors = []
try {
  for (const name of Object.keys(checks)) {
    const page = await browser.newPage({ offline: true })
    page.setDefaultTimeout(5000)
    page.on('pageerror', e => errors.push(name + ' ' + e.message))
    page.on('request', r => {
      if (/^(https?|file):/.test(r.url())) {
        errors.push(name + ' unexpected request ' + r.url())
      }
    })
    try {
      await page.setContent(await readFile('offline/works/' + name + '.html', 'utf8'))
      await checks[name](page)
      await expect.poll(() => page.evaluate(() => Array.from(document.images).every(i => i.naturalWidth > 0))).toBe(true)
      console.log(name, await page.title())
    } catch (e) {
      errors.push(name + ' ' + e.message)
    } finally {
      await page.close()
    }
  }
  const built = (await readdir('offline/works')).filter(f => f.endsWith('.html'))
  expect(built.sort()).toEqual(Object.keys(checks).map(key => key + '.html').sort())
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
