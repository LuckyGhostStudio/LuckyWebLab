import { useEffect, useState } from 'react'
import { Check, Link2 } from 'lucide-react'

export function Share({ href: target = location.href, label = '复制链接', onCopy }: {
  href?: string; label?: string; onCopy?: () => void
}) {
  const [state, set] = useState<'ready' | 'copied' | 'manual'>('ready')
  useEffect(() => {
    if (state !== 'copied') return
    const t = setTimeout(() => set('ready'), 2200)
    return () => clearTimeout(t)
  }, [state])
  if (!/^https?:$/.test(location.protocol)) return <span title="部署到网站后即可分享链接">离线版</span>
  const href = new URL(target, location.href).href
  return (
    <>
      <button
        className="button compact"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(href)
            set('copied')
            onCopy?.()
          } catch {
            set('manual')
          }
        }}
      >
        {state === 'copied' ? (
          <>
            <Check />
            已复制
          </>
        ) : (
          <>
            <Link2 />
            {label}
          </>
        )}
      </button>
      {state === 'manual' && (
        <input
          className="manual"
          aria-label="分享地址"
          readOnly
          autoFocus
          onFocus={(e) => e.target.select()}
          value={href}
        />
      )}
    </>
  )
}
