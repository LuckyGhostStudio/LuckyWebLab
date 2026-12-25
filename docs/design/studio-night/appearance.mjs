// Temporary open state for the design review, without writing a preference.
export async function openAppearance(page, narrow) {
  if (narrow) await page.locator('.burger').click()
  await page.evaluate((mobile) => {
    const panel = document.createElement('section')
    panel.className = 'looks'
    panel.innerHTML = `<strong>网站外观</strong>
      <div><button>跟随系统</button><button>浅色</button><button aria-pressed="true">暗色</button></div>`
    if (mobile) {
      document.querySelector('.bar nav').append(panel)
    } else {
      const about = document.querySelector('.about')
      const group = document.createElement('div')
      group.className = 'look-control'
      group.innerHTML = `<button aria-label="网站外观" aria-expanded="true"><svg viewBox="0 0 24 24" width="21" height="21">
        <path d="M10 2Q7 14 21.5 14Q19 23 9.5 21.5A10 10 0 0 1 10 2Z" stroke="#10192b" fill="#ffdc78"/>
        <path d="m18 2 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#fff3c3"/></svg></button>`
      about.before(group)
      group.append(about,panel)
    }
  }, narrow)
}
