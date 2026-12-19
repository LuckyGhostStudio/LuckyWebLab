// Compose plates in Chromium. The comparison pages use the unaltered full-page captures.
export async function boards(context, dir, sizes) {
  const page = await context.newPage()
  await page.route('**/plate', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="zh-CN"></html>' }))
  await page.goto('https://studio.test/plate')
  const plates = { art: 1380, phone: 1600, desktop: 1740, icons: 1340 }
  for (const [type, width] of Object.entries(plates)) {
    await page.setViewportSize({ width, height: 800 })
    await page.evaluate(async ({ type, sizes, dir }) => {
      const { names, scene, icons, skies } = await import('/' + dir + 'compare.mjs')
      const ids = Object.keys(names)
      const labels = ['童年游戏厅', '动态壁纸馆', '创意实验室', '奇妙工具箱']
      const notes = {
        A: '纸飞机兜了个圈，纸团还没睡醒。',
        B: '画着画着，纸团趴上了铅笔。',
        C: '岛上起了风。纸团在等袜子晾干。',
      }
      const art = type === 'art'
      const sets = type === 'icons'
      const mobile = type === 'phone'
      const headings = {
        art: '首页插画与分区图标', icons: '分区图标的实际尺寸',
        desktop: '桌面首页　1440 px', phone: '手机首页　375 px',
      }
      document.head.innerHTML = `<style>
        * { box-sizing:border-box }
        body { margin:0; font:18px "Noto Sans CJK SC",sans-serif; color:#182747; background:#f9f6ec }
        article { padding:0 ${mobile ? 26 : 36}px 34px }
        header,h2,.icons,section { display:flex; align-items:center }
        header { height:100px; gap:24px; font-size:26px; font-weight:700 }
        header img { width:234px; padding-right:23px; border-right:2px solid }
        small { margin-left:auto; font-size:17px; letter-spacing:2px }
        main { display:grid; grid-template-columns:repeat(${mobile ? 4 : art || sets ? 1 : 2}, 1fr); gap:${mobile ? 16 : 28}px }
        main>div { min-width:0 }
        section { justify-content:space-between; gap:18px }
        h2 { min-height:39px; margin:0 0 14px; line-height:1.4; font-size:25px; gap:14px }
        b { font:bold 25px Arial; display:grid; place-content:center; min-width:41px; height:39px; border-radius:10px; background:#ffda47; transform:rotate(-4deg) }
        aside { width:662px }
        p { margin:-6px 0 18px; color:#475267; font-size:19px }
        .art,.shot,.tile { border:2px solid; border-radius:19px; box-shadow:0 4px #182747; overflow:hidden; display:block }
        .art { width:623px; height:314px }
        .art img { width:100%; height:100% }
        .B { background:radial-gradient(#eadfc58f 1px,transparent 1.6px) center / 16px 16px #fffbef }
        .shot { width:100%; border-radius:9px; box-sizing:content-box; outline:1.5px solid; border:none }
        .icons { gap:16px; justify-content:space-between }
        .tile { background:var(--tint); margin:0 auto 12px; padding:6px }
        .tile i { display:block; width:var(--size); height:var(--size); background:var(--sprite) var(--pos) / 200% 200% no-repeat }
        .icons div { font-weight:bold; text-align:center }
        .samples { padding-block:10px; border-top:1px solid #18274740 }
        .samples h2 { width:80px; margin:0 }
        .samples .icons:last-child .tile { padding:8px; border-radius:13px }
        .samples .tile { margin-bottom:0 }
      </style>`
      const iconRow = (id, width) => {
        const colors = ['#ffddb8', '#b1f1df', '#dedaff', '#ffe892']
        return `<div class="icons" style="--size:${sizes[width]}px;--sprite:url('${icons(id)}')">` +
          labels.map((label, i) => `<div>
            <span class="tile" style="--tint:${colors[i]};--pos:${i % 2 * 100}% ${i > 1 ? 100 : 0}%"><i></i></span>
            ${art ? label : ''}
          </div>`).join('') + '</div>'
      }
      const items = []
      for (const id of ids) {
        const title = id === 'base' ? '现版' : '<b>' + id + '</b>' + names[id]
        if (art) {
          if (id === 'base') continue
          const url = await scene(id)
          items.push(`<section>
            <div class="art ${id}" style="${id === 'B' ? '' : 'background:' + skies[id]}"><img src="${url}"></div>
            <aside><h2>${title}</h2><p>${notes[id]}</p>${iconRow(id,1440)}</aside>
          </section>`)
        } else if (sets) {
          items.push(`<section class="samples"><h2>${id === 'base' ? '现版' : '<b>' + id + '</b>'}</h2>
            ${iconRow(id,1440)}${iconRow(id,375)}</section>`)
        } else {
          const width = mobile ? 375 : 1440
          const path = id === 'base' ? 'docs/reviews/studio-cleanup/' + width + '-home' : dir + width + '-' + id
          items.push(`<div><h2>${title}</h2><img class="shot" src="/${path}.jpg"></div>`)
        }
      }
      const caption = sets ? '左侧为桌面尺寸　右侧为手机尺寸' : art ? '视觉提案　/　待选稿' : '现版与候选　/　实际网页截图'
      document.body.innerHTML = `<article><header><img src="/brand/web/LuckyWebLab.svg">${headings[type]}<small>${caption}</small></header><main>${items.join('')}</main></article>`
      const images = [...document.images]
      for (const id of ids) {
        const img = new Image()
        img.src = icons(id)
        images.push(img)
      }
      await Promise.all(images.map(img => img.decode()))
      await document.fonts.ready
      if (document.documentElement.scrollWidth > innerWidth) throw Error('Plate overflow: ' + type)
    }, { type, sizes, dir })
    await page.locator('article').screenshot({ path: dir + type + '.jpg', quality: 94 })
  }
  await page.close()
}
