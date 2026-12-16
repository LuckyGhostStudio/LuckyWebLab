import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { strFromU8, unzipSync } from 'fflate'
import release from '../src/wallpapers/windows.json' with { type: 'json' }

test('壁纸馆可互动、暂停和切换光线，下载包使用同一份壁纸', async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '动态壁纸馆' })).toBeVisible()
  const preview = page.getByTitle('水庭互动预览')
  const canvas = preview.contentFrame().locator('canvas')
  await expect(canvas).toBeVisible()
  const frame = page.frame({ url: 'about:srcdoc' })!
  if (test.info().project.name === 'phone') await canvas.tap()
  else await canvas.click()
  await expect.poll(() => frame.evaluate<number>('feed.length')).toBeGreaterThan(0)
  // A bite removes a grain before the 13-second sink time. The rest timer
  // starts only after several bites, so it is a poor measure of first contact.
  await expect
    .poll(() => frame.evaluate<boolean>('feed.length < 5 && t < 13'), { timeout: 10000 })
    .toBe(true)

  await page.getByRole('button', { name: '暂停预览' }).click()
  const frozen = await frame.evaluate<number>('t')
  for (const [i, name] of ['月夜', '晴昼'].entries()) {
    const light = page.getByRole('button', { name })
    await light.click()
    await expect(light).toHaveAttribute('aria-pressed', 'true')
    await expect(light).toHaveCSS('background-color', 'rgb(202, 239, 220)')
    await expect.poll(() => frame.evaluate<number>('light')).toBe(1 - i)
    expect(await frame.evaluate<number>('t')).toEqual(frozen)
  }
  await page.getByRole('button', { name: '继续播放' }).click()
  await expect.poll(() => frame.evaluate<number>('t')).toBeGreaterThan(frozen)

  const waiting = page.waitForEvent('download')
  await page.getByRole('link', { name: /下载 Lively 版/ }).click()
  const zip = await waiting
  const guide = page.getByRole('dialog', { name: '导入 Lively 壁纸库' })
  await expect(guide).toContainText('无需解压')
  await expect(guide.getByRole('link', { name: 'Lively Wallpaper' })).toHaveAttribute('href', 'https://www.rocksdanister.com/lively/')
  await guide.getByRole('button', { name: '关闭使用说明' }).click()
  expect(zip.suggestedFilename()).toBe('Koi-Garden-Lively-1.1.1.zip')
  const entries = unzipSync(await readFile(await zip.path()))
  const info = JSON.parse(strFromU8(entries['LivelyInfo.json']))
  expect(info.Type).toBe(1)
  expect(info.IsAbsolutePath).toBe(false)
  for (const key of [info.Preview, info.Thumbnail, 'LivelyProperties.json'])
    expect(entries[key].length).toBeGreaterThan(0)
  expect(strFromU8(entries[info.FileName])).toBe(await preview.getAttribute('srcdoc'))
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByRole('button', { name: '关于' }).click()
  await expect(page.getByRole('dialog', { name: '关于 LuckyWebLab' })).toBeVisible()
})

test('独立版直接下载、备用包和本机校验使用同一份 Windows 文件', async ({ page }) => {
  await page.goto('/#/wallpapers')
  const main = page.getByRole('link', { name: /下载 Windows 版/ })
  await expect(main).toHaveAttribute('download', release.file)
  await expect(page.getByText(/未签名，系统/)).toBeVisible()
  const guide = page.getByRole('dialog', { name: '让水庭出现在桌面上' })
  await page.getByRole('button', { name: '使用与校验' }).click()
  await expect(guide).toContainText('退出水庭')
  await expect(guide).not.toContainText('已请求下载')
  await guide.getByText('如何核对下载文件？').click()
  await expect(guide.locator('code')).toHaveText(release.sha256)
  const backup = guide.getByRole('link', { name: '独立版备用 ZIP' })
  const path = '/downloads/koi-garden/' + release.version + '/'
  if (!existsSync('windows/releases/' + release.file)) {
    const published = 'https://luckyghoststudio.github.io/LuckyWebLab' + path
    await expect(main).toHaveAttribute('href', published + release.file)
    await expect(backup).toHaveAttribute('href', published + 'KoiGarden.zip')
    return
  }
  await page.keyboard.press('Escape')
  await expect(guide).not.toBeVisible()
  await expect(main).toHaveAttribute('href', new RegExp(path + 'KoiGarden[.]exe$'))
  const [download] = await Promise.all([page.waitForEvent('download'), main.click()])
  expect(download.suggestedFilename()).toBe(release.file)
  const exe = await readFile(await download.path())
  expect(exe.byteLength).toBe(release.bytes)
  expect(createHash('sha256').update(exe).digest('hex')).toBe(release.sha256)
  await expect(guide).toContainText('已请求下载')
  await expect(guide.locator('code')).not.toBeVisible()
  await guide.getByText('如何核对下载文件？').click()
  await page.context().setOffline(true)
  const picker = guide.locator('input[type=file]')
  await picker.setInputFiles(await download.path())
  await expect(guide.getByText(/发布文件一致/)).toBeVisible()
  const changed = Buffer.from(exe)
  changed[5] ^= 1
  await picker.setInputFiles({ name: release.file, mimeType: 'application/octet-stream', buffer: changed })
  await expect(guide.getByText(/文件不匹配/)).toBeVisible()
  await page.context().setOffline(false)
  const [zip] = await Promise.all([page.waitForEvent('download'), backup.click()])
  expect(zip.suggestedFilename()).toBe('KoiGarden.zip')
  const entries = unzipSync(await readFile(await zip.path()))
  expect(Buffer.from(entries[release.file]).equals(exe)).toBe(true)
  expect(strFromU8(entries['KoiGarden.exe.sha256'])).toContain(release.sha256)
  expect(strFromU8(entries['KoiGarden-Guide.txt'])).toContain('退出水庭')
  await expect(guide).toContainText('解压 KoiGarden.zip')
  await expect(guide.getByRole('link', { name: '直接下载 EXE' })).toHaveAttribute('download', release.file)
  await guide.getByRole('button', { name: '关闭使用说明' }).click()
  await page.setViewportSize({ width: 320, height: 680 })
  expect(await main.evaluate((link) => link.scrollWidth <= link.clientWidth && link.clientHeight < 60)).toBe(true)
})

test('连续投喂时分批接近，不争抢同一粒，鱼食散尽后恢复巡游', async ({ page }) => {
  await page.goto('/#/wallpapers')
  await expect(page.frameLocator('iframe').locator('canvas')).toBeVisible()
  const frame = page.frame({ url: 'about:srcdoc' })!
  // Advance just the motion model at a fixed cadence, independent of GPU speed.
  const stats = await frame.evaluate<{ maxVisitors: number; ate: boolean; left: number }>(`(() => {
    cancelAnimationFrame(frame)
    let maxVisitors=0, ate=false
    t=0; dt=1/30; resize()
    for(let i=0; i<30*22; i++) {
      if(i<120 && i%12===0) food(W*.5,H*.5)
      t+=dt; updateFood()
      const count=feed.length
      for(const f of fish) swim(f)
      if(feed.length<count) ate=true
      const visitors=fish.filter(f=>f.patch)
      maxVisitors=Math.max(maxVisitors,visitors.length)
      const active=visitors.map(f=>f.target).filter(Boolean)
      if(new Set(active).size!==active.length) throw Error('multiple fish chose one grain')
      if(fish.some(f=>!(f.x>0 && f.x<W && f.y>0 && f.y<H))) throw Error('fish out of bounds')
    }
    return {maxVisitors,ate,left:feed.length + fish.filter(f=>f.patch||f.target).length}
  })()`)
  expect(stats.maxVisitors).toBeGreaterThan(0)
  expect(stats.maxVisitors).toBeLessThanOrEqual(2)
  expect(stats.ate).toBe(true)
  expect(stats.left).toBe(0)
})

test('月下舞保留剩余鱼食，舞结束后继续进食', async ({ page }) => {
  await page.goto('/#/wallpapers')
  const canvas = page.frameLocator('iframe').locator('canvas')
  await expect(canvas).toBeVisible()
  const frame = page.frame({ url: 'about:srcdoc' })!
  // Stop the clock while drawing with a real pointer. Give the grains enough
  // age that counting the dance against their lifetime would sink them all.
  await frame.evaluate('cancelAnimationFrame(frame)')
  await canvas.click()
  const before = await frame.evaluate(`(() => {
    for (let i = 0; i < 60; i++) { dt = 1/30; t += dt; updateFood() }
    return feed.map(p => [p.x,p.y,p.age])
  })()`)
  expect(before).toHaveLength(5)
  const box = (await canvas.boundingBox())!
  const r = Math.min(box.width, box.height) * 0.24
  for (let i = 0; i <= 24; i++) {
    const a = (i * Math.PI) / 12
    await page.mouse.move(
      box.x + box.width / 2 + r * Math.cos(a),
      box.y + box.height / 2 + r * Math.sin(a),
    )
    if (!i) await page.mouse.down()
  }
  await page.mouse.up()
  expect(await frame.evaluate('!!dance')).toBe(true)
  const during = await frame.evaluate(`(() => {
    for(let i=0; i<357; i++) {
      t+=dt; updateFood()
      for(const f of fish) swim(f)
    }
    return feed.map(p => [p.x,p.y,p.age])
  })()`)
  expect(during).toEqual(before)
  const after = await frame.evaluate<{
    ended: boolean
    visitors: number
    bites: number
    left: number
  }>(`(() => {
    t = dance.start + 12
    draw()
    const visitors = fish.filter(f => f.patch).length
    let bites = 0
    for(let i=0; i<30*14; i++) {
      t+=dt; updateFood()
      const count=feed.length
      for(const f of fish) swim(f)
      bites+=count-feed.length
    }
    return {ended: !dance, visitors, bites, left: feed.length}
  })()`)
  expect(after.ended).toBe(true)
  expect(after.visitors).toBeGreaterThan(0)
  expect(after.visitors).toBeLessThanOrEqual(2)
  expect(after.bites).toBeGreaterThan(0)
  expect(after.left).toBe(0)
})
