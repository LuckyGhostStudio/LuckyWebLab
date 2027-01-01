import type { Score } from './campaign.ts'
import { duration, scoreBook } from './records.ts'
import './records.css'

const trophy = `<svg aria-hidden="true" viewBox="0 0 24 24">
  <path d="M6 3h12v3h4v5h-2v2h-4v2h-2v3h4v3H6v-3h4v-3H8v-2H4v-2H2V6h4zm0 5H4v3h3zm12 0-1 3h3V8z" fill-rule="evenodd"/>
  <path d="M9 5h2v5H9z" fill="#fff6cc"/></svg>`

function stats({ ticks, kills, deaths, continuesUsed }: Score) {
  return `<div class="totals">
    <span>总用时<b>${duration(ticks)}</b></span><span>击破<b>${kills}</b></span>
    <span>死亡<b>${deaths}</b></span><span>续关<b>${continuesUsed}</b></span>
  </div>`
}

type End = { score: Score; easy: boolean; won: boolean }

export function recordsPanel() {
  const book = scoreBook()
  const cabinet = document.getElementById('cabinet')!
  const button = document.createElement('button')
  button.id = 'records'
  button.setAttribute('aria-haspopup', 'dialog')
  button.innerHTML = trophy + '战绩'
  document.getElementById('tools')!.prepend(button)
  const result = document.createElement('div')
  result.id = 'debrief'
  document.getElementById('summary')!.after(result)
  const dialog = document.createElement('dialog')
  dialog.id = 'recordBook'
  dialog.setAttribute('aria-labelledby', 'recordsTitle')
  dialog.innerHTML = `<header>${trophy}<h2 id="recordsTitle">本机最佳战绩</h2>
    <button aria-label="关闭战绩" autofocus>×</button></header>
    <section></section><section></section>
    <footer>仅记录八关通关成绩。先比续关次数，再比死亡次数，最后比用时。</footer>`
  cabinet.append(dialog)
  dialog.querySelector('button')!.onclick = () => dialog.close()
  const name = (easy: boolean) => easy ? '轻松模式' : '经典模式'
  button.onclick = () => {
    dialog.querySelectorAll('section').forEach((row, i) => {
      const easy = i === 1
      const best = book.read(easy)
      row.innerHTML = `<h3>${name(easy)}</h3>` + (best ? stats(best) : '<p>尚未通关</p>')
    })
    button.blur()
    dialog.showModal()
  }
  return {
    show(start: boolean, end?: End) {
      button.hidden = !start && !end
      result.hidden = !end
      cabinet.toggleAttribute('data-debrief', !!end)
      if (!end) return
      const { easy, score, won } = end
      const status = won ? book.submit(easy, score) : undefined
      const note = status === 'temporary' ? '最佳成绩仅本次打开有效'
        : status === 'first' ? '首次通关 · 本机最佳'
        : status === 'improved' ? '刷新本机最佳'
        : won ? '已通关 · 可查看最佳战绩' : '续关已用完，从第一关重来'
      const badge = won && !score.continuesUsed ? '零续关通关' : won ? '八关通关' : '本局结束'
      result.innerHTML = `<strong>${name(easy)}　·　${badge}</strong>${stats(score)}
        <div class="recordNote">${won && status !== 'unchanged' ? trophy : ''}${note}</div>`
    },
  }
}
