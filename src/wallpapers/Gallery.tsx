import { useEffect, useRef, useState } from 'react'
import {
  Clock3,
  Hand,
  Maximize,
  Moon,
  MousePointerClick,
  Pause,
  Play,
  Orbit,
  Sun,
} from 'lucide-react'
import { Share } from '../Share'
import garden from './koi-garden/index.html?raw'
import { Downloads } from './Downloads'
import { track } from './analytics'
import './gallery.css'

type LivelyWindow = Window & {
  livelyPropertyListener?: (name: string, value: number) => void
  livelyWallpaperPlaybackChanged?: (data: { IsPaused: boolean }) => void
}

const lights = [
  { label: '自动', icon: Clock3, event: 'light_auto' },
  { label: '晴昼', icon: Sun, event: 'light_day' },
  { label: '月夜', icon: Moon, event: 'light_night' },
] as const

type PreviewProps = {
  frame: React.RefObject<HTMLIFrameElement | null>
  renderScreen?: (stage: React.RefObject<HTMLDivElement | null>, onNativeEnter: () => void) => React.ReactNode
}

function Preview({ frame, renderScreen }: PreviewProps) {
  const stage = useRef<HTMLDivElement>(null)
  const [light, setLight] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  function sync() {
    const target = frame.current?.contentWindow as LivelyWindow | null
    target?.livelyPropertyListener?.('lighting', light)
    target?.livelyWallpaperPlaybackChanged?.({ IsPaused: paused })
  }
  useEffect(sync, [light, paused])
  return (
    <div className="pond-preview" ref={stage}>
      <iframe ref={frame} title="水庭互动预览" srcDoc={garden} onLoad={sync} allowFullScreen />
      <div className="preview-controls">
        <div role="group" aria-label="预览光线">
          {lights.map(({ label, icon: Icon, event }, i) => (
            <button key={label} aria-pressed={light === i} onClick={() => {
              if (i !== light) track(event)
              setLight(i)
            }}>
              <Icon />
              {label}
            </button>
          ))}
        </div>
        <div>
          <button
            type="button"
            aria-label={paused ? '继续播放' : '暂停预览'}
            title={paused ? '继续播放' : '暂停预览'}
            onClick={() => {
              track(paused ? 'play' : 'pause')
              setPaused(!paused)
            }}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          {renderScreen ? renderScreen(stage, () => track('fullscreen')) : document.fullscreenEnabled && (
            <button
              aria-label="全屏预览"
              title="全屏预览"
              onClick={() => frame.current?.requestFullscreen().then(() => track('fullscreen')).catch(() => {})}
            >
              <Maximize />
              <span className="fullscreen-label">全屏预览</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Gallery({ frame, renderScreen }: Partial<PreviewProps>) {
  const localFrame = useRef<HTMLIFrameElement>(null)
  const preview = <Preview frame={frame ?? localFrame} renderScreen={renderScreen} />
  return (
    <section className="wrap gallery">
      <div className="gallery-heading">
        <h1>动态壁纸馆</h1>
        <Share label="复制页面链接" href={import.meta.env.STUDIO_RELEASE ? './koi.html' : './?utm_source=share#/wallpapers'} onCopy={() => track('copy_link')} />
      </div>
      <section className="garden" aria-label="水庭">
        {renderScreen ? <div className="ws-host">{preview}</div> : preview}
        <div className="garden-info">
          <div className="garden-title">
            <h2>水庭</h2>
            <span>锦鲤</span>
            <small>KOI GARDEN</small>
          </div>
          <p>一池莲叶，五尾锦鲤。晨光随当地时间渐亮，入夜后，流萤在水面上飞舞。</p>
          <ul>
            <li>
              <MousePointerClick />
              轻点投喂
            </li>
            <li>
              <Hand />
              长按引鱼
            </li>
            <li>
              <Orbit />
              画圈唤月
            </li>
          </ul>
          <Downloads />
        </div>
      </section>
    </section>
  )
}
