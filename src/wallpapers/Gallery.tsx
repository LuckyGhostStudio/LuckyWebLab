import { useEffect, useRef, useState } from 'react'
import {
  Clock3,
  Download,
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
import archive from './koi-garden.zip?url'
import './gallery.css'

type LivelyWindow = Window & {
  livelyPropertyListener?: (name: string, value: number) => void
  livelyWallpaperPlaybackChanged?: (data: { IsPaused: boolean }) => void
}

const lights = [
  { label: '自动', icon: Clock3 },
  { label: '晴昼', icon: Sun },
  { label: '月夜', icon: Moon },
]

function Preview() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [light, setLight] = useState(0)
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  function sync() {
    const target = frame.current?.contentWindow as LivelyWindow | null
    target?.livelyPropertyListener?.('lighting', light)
    target?.livelyWallpaperPlaybackChanged?.({ IsPaused: paused })
  }
  useEffect(sync, [light, paused])
  return (
    <div className="pond-preview">
      <iframe ref={frame} title="水庭互动预览" srcDoc={garden} onLoad={sync} allowFullScreen />
      <div className="preview-controls">
        <div role="group" aria-label="预览光线">
          {lights.map(({ label, icon: Icon }, i) => (
            <button key={label} aria-pressed={light === i} onClick={() => setLight(i)}>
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
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
          {document.fullscreenEnabled && (
            <button
              aria-label="全屏预览"
              title="全屏预览"
              onClick={() => frame.current?.requestFullscreen()}
            >
              <Maximize />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Gallery() {
  return (
    <section className="wrap gallery">
      <div className="gallery-heading">
        <h1>动态壁纸馆</h1>
        <Share />
      </div>
      <section className="garden" aria-label="水庭">
        <Preview />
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
              轻点水面，撒一把鱼食
            </li>
            <li>
              <Hand />
              按住慢移，带丹顶锦鲤游一段
            </li>
            <li>
              <Orbit />
              画个大圈再松开，邀鱼绕月起舞
            </li>
          </ul>
          <a className="garden-download" download="Koi-Garden-Lively-1.1.1.zip" href={archive}>
            <Download size={20} />
            下载动态壁纸 <span>ZIP · v1.1.1</span>
          </a>
          <p className="garden-install">
            在 Windows 上安装免费的{' '}
            <a href="https://www.rocksdanister.com/lively/" target="_blank" rel="noreferrer">
              Lively Wallpaper
            </a>
            ，把 ZIP 拖入壁纸库即可，无需解压。
          </p>
        </div>
      </section>
    </section>
  )
}
