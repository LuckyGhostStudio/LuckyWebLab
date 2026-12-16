import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Retired labs run only on Vite's development server.
test.use({ baseURL: 'http://127.0.0.1:4174' })

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('搜索、分类、收藏与随机访问', async ({ page }) => {
  await page.goto('/archive.html')
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(6)
  await expect
    .poll(() => page.evaluate(() => [...document.images].every((image) => image.naturalWidth > 0)))
    .toBe(true)
  await page.getByRole('button', { name: '互动玩具' }).click()
  await expect(cards).toHaveCount(2)
  await page.getByRole('searchbox').fill('锦鲤')
  await expect(cards).toHaveCount(1)
  await page.getByRole('button', { name: '收藏口袋锦鲤池' }).click()
  await page.getByRole('link', { name: '我的收藏' }).click()
  await page.reload()
  await expect(cards).toHaveCount(1)
  await page.getByRole('button', { name: '取消收藏口袋锦鲤池' }).click()
  await expect(cards).toHaveCount(0)
  await page.getByText('去探索').click()
  await page.getByRole('button', { name: '和 Lucky 打招呼' }).click()
  await expect(page.getByRole('status')).toBeVisible()
  await page.getByText('随机玩一个').click()
  await expect(page.locator('.panel')).toBeVisible()
  await page.getByText('返回探索').click()
  await expect(cards).toHaveCount(6)
})

test('接星、暂停、完成一局并保存记录', async ({ page }) => {
  await page.clock.install()
  await page.addInitScript(() => {
    Math.random = () => 0.5
  })
  await page.goto('/archive.html#/orbit')
  await page.getByText('开始游戏').click()
  await page.clock.runFor(2400)
  await expect(page.getByText(/星星 ★ [1-9]/)).toBeVisible()
  await page.getByText('暂停').click()
  await page.getByText('继续游戏').click()
  await page.clock.fastForward(31000)
  await expect(page.getByText('再来一局')).toBeVisible()
  await page.reload()
  await expect(page.getByText(/最高 [1-9]/)).toBeVisible()
})

test('锦鲤找到并吃掉投喂的鱼食', async ({ page }) => {
  await page.goto('/archive.html#/pond')
  await page.locator('canvas').click()
  await expect(page.getByText(/吃掉了 [1-5] 粒/)).toBeVisible({ timeout: 8000 })
})

test('节拍开关、播放进度和本地存储', async ({ page }) => {
  await page.goto('/archive.html#/beats')
  await page.getByText('清空').click()
  const note = page.getByRole('button', { name: '高音 Do 第1格', exact: true })
  await note.click()
  await page.reload()
  await expect(note).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '播放' }).click()
  await expect(page.locator('.track').first().locator('.current:not(:nth-child(2))')).toBeVisible()
  await page.getByRole('button', { name: '静音' }).click()
  await expect(page.getByRole('status')).toContainText('静音')
  await page.getByText('停止').click()
  await expect(page.locator('.current')).toHaveCount(0)
})

test('画布绘制、撤销、恢复草稿和导出透明 PNG', async ({ page }) => {
  await page.goto('/archive.html#/pixels')
  const canvas = page.locator('canvas')
  const pixels = () =>
    canvas.evaluate(
      (el: HTMLCanvasElement) =>
        el
          .getContext('2d')!
          .getImageData(0, 0, 16, 16)
          .data.filter((v, i) => i % 4 === 3 && v !== 0).length,
    )
  if (test.info().project.name === 'phone') await canvas.tap()
  else await canvas.click()
  await expect.poll(pixels).toBe(1)
  await page.getByText('清空').click()
  await expect.poll(pixels).toBe(0)
  await page.getByText('撤销').click()
  await page.reload()
  await expect.poll(pixels).toBe(1)
  const download = page.waitForEvent('download')
  await page.getByText('导出 PNG').click()
  const data = await readFile(await (await download).path())
  expect(data.toString('ascii', 1, 4)).toBe('PNG')
  expect(data.readUInt32BE(16)).toBe(512)
  expect(data.readUInt32BE(20)).toBe(512)
})

test('三棱镜入射角和材料改变色散', async ({ page }) => {
  await page.goto('/archive.html#/light')
  const result = page.getByText(/红光偏向/)
  await expect(result).toContainText('47.7°')
  await page.getByRole('slider').press('End')
  await expect(result).not.toContainText('47.7°')
  const before = await result.innerText()
  await page.getByRole('button', { name: '冕牌玻璃' }).click()
  await expect(result).not.toHaveText(before)
  await page.getByText('紫光', { exact: true }).click()
  await expect(page.getByRole('status')).toContainText('答对了')
})

test('倒计时暂停、刷新恢复及完成', async ({ page }) => {
  await page.clock.install()
  await page.goto('/archive.html#/focus')
  await page.getByText('短休息').click()
  await page.getByText('开始计时').click()
  await page.clock.fastForward(61000)
  await page.reload()
  const clock = page.getByRole('timer')
  await expect(clock).toHaveText(/03:5\d/)
  await page.getByText('暂停').click()
  const paused = await clock.textContent()
  await page.clock.fastForward(60000)
  await expect(clock).toHaveText(paused!)
  await page.getByText('继续', { exact: true }).click()
  await page.clock.fastForward(240000)
  await expect(clock).toHaveText('00:00')
  await page.getByText('重置').click()
  await expect(clock).toHaveText('05:00')
})

test('复制旋律后可直接分享，不覆盖本机作品', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/archive.html#/beats')
  await page.getByText('清空').click()
  const note = page.getByRole('button', { name: 'Mi 第1格', exact: true })
  await note.click()
  await page.getByRole('slider').press('End')
  await page.getByText('复制旋律链接').click()
  await expect(page.getByText('已复制')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain('#/beats?mix=180-')
  await page.getByText('清空').click()
  await page.goto(link)
  await expect(page.getByText('回到我的旋律')).toBeVisible()
  await expect(note).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('slider')).toHaveValue('180')
  await page.getByText('回到我的旋律').click()
  await expect(note).toHaveAttribute('aria-pressed', 'false')
})
