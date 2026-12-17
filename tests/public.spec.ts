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
