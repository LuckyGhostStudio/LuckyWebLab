import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { available, choiceKey, preference, startVisit, track, type Choice } from './analytics'
import signals from './previewSignals.js?raw'

function watchPreview(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument
  if (!doc?.getElementById('pool')) return
  const observer = doc.createElement('script')
  observer.textContent = signals
  for (const action of ['feed', 'hold', 'moon'] as const) {
    observer.addEventListener(action, () => track(action))
  }
  doc.body.appendChild(observer)
  return () => {
    observer.dispatchEvent(new Event('dispose'))
    observer.remove()
  }
}

export function Statistics({ frame }: { frame: React.RefObject<HTMLIFrameElement | null> }) {
  const [choice, change] = useState(preference)
  const dialog = useRef<HTMLDialogElement>(null)
  const withdrawn = useRef(false)

  useEffect(() => {
    if (!available) return
    function sync(event: StorageEvent) {
      if (event.key !== choiceKey && event.key !== null) return
      const saved = preference()
      withdrawn.current = saved !== 'yes'
      change(saved)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  useEffect(() => {
    if (!available || choice !== 'yes') return
    const stop = startVisit()
    const iframe = frame.current!
    let detach = watchPreview(iframe)
    function loaded() {
      detach?.()
      detach = watchPreview(iframe)
    }
    iframe.addEventListener('load', loaded)
    return () => {
      iframe.removeEventListener('load', loaded)
      detach?.()
      stop?.(withdrawn.current)
    }
  }, [choice, frame])

  if (!available) return null
  function select(value: NonNullable<Choice>) {
    withdrawn.current = value === 'no'
    try {
      localStorage.setItem(choiceKey, value)
    } catch {
      // In private mode the choice lasts only for this page.
    }
    change(value)
    dialog.current?.close()
  }
  const actions = (
    <div className="stats-actions">
      <button onClick={() => select('no')}>{choice === 'yes' ? '停止统计' : '不同意'}</button>
      <button onClick={() => select('yes')}>{choice === 'yes' ? '保持开启' : '同意'}</button>
    </div>
  )
  return (
    <>
      {choice === null ? (
        <aside className="stats-notice" aria-label="可选的访问统计">
          <p>允许 Umami 统计访问时长、互动和下载点击吗？<button className="stats-more" onClick={() => dialog.current?.showModal()}>了解详情</button></p>
          {actions}
        </aside>
      ) : (
        <button className="stats-settings" onClick={() => dialog.current?.showModal()}>
          统计设置 · {choice === 'yes' ? '已开启' : '已关闭'}
        </button>
      )}
      <dialog className="garden-dialog" aria-label="访问统计设置" ref={dialog}>
        <div className="garden-guide">
          <button className="garden-close" aria-label="关闭统计设置" onClick={() => dialog.current?.close()}><X size={19}/></button>
          <h2>访问统计设置</h2>
          <p>帮助我们了解大家会玩多久、喜欢哪些互动。拒绝或不选择都能正常试玩和下载。</p>
          <p>同意后，Umami Cloud 会在境外处理访问来源标签、浏览器信息、IP 地址、前台时长，以及投喂、唤月、复制链接和下载等操作的统计数据。服务会用 IP 等信息估算访客数，统计记录中不保存原始 IP。保留期由服务套餐决定。</p>
          <p>本站不会录屏、上传手势轨迹或校验文件。选择保存在当前浏览器，随时可在“统计设置”中停止后续统计。下载后的壁纸不含这项统计。</p>
          <p><a href="https://umami.is/privacy" target="_blank" rel="noreferrer">查看 Umami 隐私政策</a></p>
          {actions}
        </div>
      </dialog>
    </>
  )
}
