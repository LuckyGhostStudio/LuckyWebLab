// Try the fourth section on the built homepage only. No live route or work is bundled.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { FlaskConical } from 'lucide-react'

const icon = renderToStaticMarkup(createElement(FlaskConical))
const origin = 'https://studio.test/'
const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ locale: 'zh-CN', offline: true })
  await page.route('**/*', route => {
    const { origin: host, pathname } = new URL(route.request().url())
    if (host + '/' !== origin || !/^\/(assets\/[\w.-]+)?$/.test(pathname)) return route.abort()
    return route.fulfill({ path: 'dist-studio/' + (pathname.slice(1) || 'index.html') })
  })
  for (const theme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme: theme })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(origin + '?' + theme)
    await expect(page.locator('.portal')).toHaveCount(3)
    await page.addStyleTag({ content: `
      .lab .illustration { background-position: 0 100% }
      .lab { --tint: #e9d9ff }
      [data-theme="dark"] .lab { --tint: #383455; --lit: #e0ceff; --edge: #76649a }
      @media (min-width: 941px) {
        .portals { grid-template-columns: repeat(4, minmax(0,1fr)); gap: clamp(12px,1.18vw,20px) }
        .portal { gap: 3%; padding: 4% 3% }
        .portal h2 { font-size: clamp(17px,1.4vw,24px) }
        .bar nav { gap: 1.55vw }
      }
      @media (min-width: 941px) and (max-width: 1210px) { .bar nav svg {display:none} }
      @media (min-width: 671px) and (max-width: 940px) { .portals {grid-template-columns:1fr 1fr} }
    ` })
    await page.evaluate(icon => {
      const tools = document.querySelector('.portal.tools')
      const lab = tools.cloneNode(true)
      lab.className = 'portal lab'
      lab.removeAttribute('href')
      lab.querySelector('h2').textContent = '创意实验室'
      lab.querySelector('p').firstChild.textContent = '一刀两半'
      tools.before(lab)
      const entry = document.createElement('a')
      entry.innerHTML = icon + '创意实验室'
      document.querySelector('#routes a:last-child').before(entry)
    }, icon)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(i => i.decode()))
    })
    for (const width of [1440, 1211, 1101, 941, 940, 671, 670, 375, 320]) {
      await page.setViewportSize({ width, height: width <= 670 ? 812 : 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        Array.from(document.querySelectorAll('.portal h2, .portal p, #routes a')).every(el =>
          el.offsetHeight < parseFloat(getComputedStyle(el).fontSize) * (el.matches('a') ? 3.2 : 1.6))),
        'check headings ' + width).toBe(true)
      if (width === 1440 || width === 375) {
        await page.locator('.sky').evaluate(img => img.decode())
        const path = fileURLToPath(new URL(theme + '-' + width + '.jpg', import.meta.url))
        await page.screenshot({ path, fullPage: true, quality: 90, animations: 'disabled' })
      }
    }
    console.log(theme, 'four-section layout OK')
  }
} finally { await browser.close() }
