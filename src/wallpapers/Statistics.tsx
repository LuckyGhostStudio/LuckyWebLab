import { useEffect, useRef, useState } from 'react'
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

export function Statistics({ frame, viewing = true }: { frame: React.RefObject<HTMLIFrameElement | null>; viewing?: boolean }) {
  const [choice, change] = useState(preference)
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
    if (!available || !viewing || choice !== 'yes') return
    const iframe = frame.current
    if (!iframe) return
    const stop = startVisit()
    let detach = watchPreview(iframe)
    const loaded = () => {
      detach?.()
      detach = watchPreview(iframe)
    }
    iframe.addEventListener('load', loaded)
    return () => {
      iframe.removeEventListener('load', loaded)
      detach?.()
      stop?.(withdrawn.current)
    }
  }, [choice, frame, viewing])

  if (!available) return null
  function select(value: NonNullable<Choice>) {
    withdrawn.current = value === 'no'
    try {
      localStorage.setItem(choiceKey, value)
    } catch {
      // In private mode the choice lasts only for this page.
    }
    change(value)
  }

  const enabled = choice === 'yes'
  return (
    <details className="stats-settings">
      <summary>隐私设置</summary>
      <p>访问统计默认关闭。开启后，Umami Cloud 会在境外处理来源标签、浏览器信息、IP 地址、前台时长、投喂、唤月、复制链接和下载点击等信息，用于估算访客人数和了解使用情况。</p>
      <p>统计记录不保存原始 IP，保留期由服务套餐决定。本站不录屏，不上传手势轨迹和校验文件。下载后的壁纸不含这项统计。</p>
      <p>选择保存在当前浏览器，随时可以在这里关闭。<a href="https://umami.is/privacy" target="_blank" rel="noreferrer">查看 Umami 隐私政策</a></p>
      <button onClick={() => select(enabled ? 'no' : 'yes')}>
        {enabled ? '停止访问统计' : '开启访问统计'}
      </button>
    </details>
  )
}
