import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Info, X } from 'lucide-react'
import { PaperBox, Wordmark } from './Paper'
import badge from '../brand/web/favicon.svg?inline'
import './style.css'
import { Statistics } from './wallpapers/Statistics'
import Gallery from './wallpapers/Gallery'

function isGallery() {
  return ['', '#/', '#/wallpapers'].includes(location.hash.split('?')[0])
}

function App() {
  const [gallery, showGallery] = useState(isGallery)
  const frame = useRef<HTMLIFrameElement>(null)
  const about = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    function routeChanged() {
      showGallery(isGallery())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', routeChanged)
    return () => window.removeEventListener('hashchange', routeChanged)
  }, [])
  useEffect(() => {
    document.title = (gallery ? '水庭 · 动态壁纸馆' : '作品暂未开放') + ' · LuckyWebLab'
  }, [gallery])

  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="brand" href="#/">
            <Wordmark />
          </a>
          <nav>
            <button aria-label="关于" onClick={() => about.current?.showModal()}>
              <Info />
              <span>关于</span>
            </button>
          </nav>
        </div>
      </header>
      <main>
        {gallery ? (
          <Gallery frame={frame} />
        ) : (
          <section className="wrap empty">
            <img className="paper-badge" src={badge} alt="" />
            <h1>作品暂未开放</h1>
            <p>旧版作品已下架。原有的草稿和记录仍保留在你的浏览器中。</p>
            <a className="button" href="#/wallpapers">去动态壁纸馆</a>
          </section>
        )}
      </main>
      <footer>
        <img className="paper-badge" src={badge} alt="" />
        LuckyWebLab <span>·</span> 好奇心未完待续
      </footer>
      <dialog
        ref={about}
        aria-label="关于 LuckyWebLab"
        onClick={(event) => {
          if (event.target === event.currentTarget) about.current?.close()
        }}
      >
        <div className="intro">
          <button className="close" aria-label="关闭" onClick={() => about.current?.close()}>
            <X />
          </button>
          <PaperBox />
          <h2>关于 LuckyWebLab</h2>
          <p>你好，这里是<strong>秦线线</strong>的创意网页实验室 LuckyWebLab。</p>
          <p>《水庭》里住着五尾锦鲤。你可以在这里喂鱼、画圈唤月，也可以让它们游上你的 Windows 桌面。</p>
          <p>预览和文件校验均在本机完成。</p>
          {gallery && <Statistics frame={frame} />}
          <button className="button" onClick={() => about.current?.close()}>
            知道了
          </button>
        </div>
      </dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

// Keep local HTML exports and development builds independent of the web cache.
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Offline access is optional, e.g. in a private browser session.
    })
  }, { once: true })
}
