// Show the actual WebP files at desktop and minimum card sizes.
import { existsSync } from 'node:fs'
import { chromium } from '@playwright/test'

const browser = await chromium.launch(existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {})
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 830 } })
  await page.route('https://art.test/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (!name) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-CN"></html>' })
    return route.fulfill({ path: 'brand/web/' + name })
  })
  await page.goto('https://art.test/')
  const colors = ['#222839', '#FFFAF0', '#CE4828', '#FFCF43', '#B7E4F7', '#5689A2']
  const labels = ['童年游戏厅', '动态壁纸馆', '创意实验室 · 预留', '奇妙工具箱']
  const tints = ['#ffddb8', '#b1f1df', '#dedaff', '#ffe892']
  const icons = labels.map((title, i) => `<div style="--tint:${tints[i]}"><i style="background-position:${i % 2 * 100}% ${i > 1 ? 100 : 0}%"></i><span>${title}</span></div>`).join('')
  await page.setContent(`<!doctype html><html lang="zh-CN">
    <style>
      * { box-sizing:border-box }
      body { margin:0; padding:0 40px 14px; background:#fffbef; color:#182747; font:bold 18px "Noto Sans CJK SC",sans-serif }
      header,section,div,.row,small { display:flex; align-items:center; justify-content:space-between }
      header { height:106px; font-size:29px; gap:24px }
      header img { width:255px; padding-right:22px; border-right:2px solid }
      small { margin-left:auto; font-size:18px; letter-spacing:2px }
      .row { gap:28px; align-items:stretch; margin-bottom:30px }
      .art, .cards div, .mini { border-radius:20px; border:2px solid; box-shadow:0 4px #182747 }
      .art,article { width:844px }
      .art { background:linear-gradient(168deg,#b7e4f7,#cdeffb 78%,#e0f4fa); display:block }
      .cards,aside { width:408px }
      .cards { display:grid; align-items:stretch; grid-template-columns:1fr 1fr; gap:20px }
      .cards div { background:var(--tint); flex-direction:column; justify-content:center; gap:5px }
      i { display:block; width:137px; aspect-ratio:1; background:url(sections.webp) no-repeat 0 0 / 200% 200% }
      h2 { margin:0 0 18px; font-size:22px; display:flex; align-items:center; gap:16px }
      h2:after { content:""; height:1px; background:#d8d2bf; flex:1 }
      figure { margin:0; font:bold 18px monospace; text-align:center }
      figure:before { content:""; display:block; background:var(--swatch); height:67px; width:124px; border:2px solid #182747; border-radius:13px; margin-bottom:10px }
      .mini { background:white; padding:17px 24px }
      .mini i { width:64px }
      .mini span { display:none }
    </style>
    <header><img src="LuckyWebLab.svg">纸团与风<small>首页插画与分区图标　/　A</small></header>
    <main class="row"><img class="art" src="wind.webp"><section class="cards">${icons}</section></main>
    <div class="row"><article><h2>插画用色</h2><section>${colors.map(c => '<figure style="--swatch:' + c + '">' + c + '</figure>').join('')}</section></article>
    <aside><h2>小尺寸　64 px</h2><section class="mini">${icons}</section></aside></div></html>`)
  await page.evaluate(async () => {
    const icon = new Image()
    icon.src = 'sections.webp'
    await Promise.all([...document.images, icon].map(img => img.decode()))
    await document.fonts.ready
  })
  await page.locator('body').screenshot({ path: 'docs/reviews/studio-wind/sheet.jpg', quality: 94 })
} finally {
  await browser.close()
}
