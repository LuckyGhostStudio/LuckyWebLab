import { art } from './art'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeft,
  Compass,
  Dice5,
  Heart,
  Info,
  Search,
  Volume2,
  VolumeX,
  Wallpaper,
  X,
} from 'lucide-react'
import { categories, labs, type Category, type Lab } from './catalog'
import { read, setSound, tone, useSaved } from './shared'
import './style.css'
import { Share } from './Share'

const Wallpapers = lazy(() => import('./wallpapers/Gallery'))

function Hero() {
  const [message, say] = useState('')
  const timer = useRef<number>(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  function greet() {
    const words = [
      '今天也要开心！',
      '嘘，锦鲤在睡觉。',
      '要去摘星星吗？',
      '叮！灵感 +1',
      '我叫 Lucky！',
    ]
    say(words[Math.floor(Math.random() * words.length)])
    tone(660)
    tone(988, 0.32, 0.06, 'sine', 0.1)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => say(''), 2000)
  }
  return (
    <section className="hero">
      <div className="wrap splash">
        <h1>
          <img src={art('title')} alt="Lucky Web Lab" />
        </h1>
        <p>把奇思妙想，做成可以玩的网页。</p>
        <button
          className="button random"
          onClick={() => {
            tone(784)
            location.hash = '/' + labs[Math.floor(Math.random() * labs.length)].id
          }}
        >
          <Dice5 size={23} strokeWidth={2.6} />
          随机玩一个
        </button>
      </div>
      <button aria-label="和 Lucky 打招呼" className="ghost" onClick={greet}>
        {message && <span role="status">{message}</span>}
        <img src={art('ghost')} alt="" />
      </button>
      {[1, 2, 3, 4].map((n) => (
        <img key={n} className={'spark s' + n} src={art('spark')} alt="" />
      ))}
    </section>
  )
}

function Favorite({ lab, saved, toggle }: { lab: Lab; saved: boolean; toggle: () => void }) {
  return (
    <button
      aria-label={(saved ? '取消收藏' : '收藏') + lab.title}
      aria-pressed={saved}
      className="icon favorite"
      onClick={toggle}
    >
      <Heart size={20} fill={saved ? '#ff6f88' : 'none'} />
    </button>
  )
}

function App() {
  const [route, navigate] = useState(location.hash)
  const [category, filter] = useState<Category>('all')
  const [query, search] = useState('')
  const [favorites, save] = useSaved<string[]>('hearts', [])
  const [sound, change] = useState(() => read('sound', true))
  const about = useRef<HTMLDialogElement>(null)
  const lab = labs.find((item) => '#/' + item.id === route.split('?')[0])
  const hearts = route === '#/favorites'
  const gallery = route === '#/wallpapers'
  const visible = labs.filter(
    (item) =>
      (!hearts || favorites.includes(item.id)) &&
      (category === 'all' || item.category === category) &&
      [item.title, item.description, item.keywords, categories[item.category].label, item.id]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  function reset() {
    filter('all')
    search('')
  }
  function favorite(item: Lab) {
    const saved = favorites.includes(item.id)
    return (
      <Favorite
        lab={item}
        saved={saved}
        toggle={() => {
          tone(saved ? 392 : 880)
          save(saved ? favorites.filter((id) => id !== item.id) : [...favorites, item.id])
        }}
      />
    )
  }
  useEffect(() => {
    function routeChanged() {
      navigate(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', routeChanged)
    return () => window.removeEventListener('hashchange', routeChanged)
  }, [])
  useEffect(() => {
    document.title =
      (lab?.title ?? (hearts ? '我的收藏' : gallery ? '动态壁纸馆' : '创意网页实验室')) +
      ' · Lucky Web Lab'
  }, [lab, hearts, gallery])
  return (
    <>
      <header>
        <div className="wrap bar">
          <a className="brand" href="#/" onClick={reset}>
            <img src={art('ghost')} alt="" />
            LuckyWebLab
          </a>
          <nav>
            <a
              href="#/"
              aria-label="探索"
              aria-current={!lab && !hearts && !gallery ? 'page' : undefined}
              onClick={reset}
            >
              <Compass />
              <span>探索</span>
            </a>
            <a
              href="#/wallpapers"
              aria-label="动态壁纸馆"
              title="动态壁纸馆"
              aria-current={gallery ? 'page' : undefined}
            >
              <Wallpaper />
              <span>动态壁纸馆</span>
            </a>
            <a
              href="#/favorites"
              aria-label="我的收藏"
              aria-current={hearts ? 'page' : undefined}
              onClick={reset}
            >
              <Heart />
              <span>我的收藏</span>
            </a>
            <button aria-label="关于" onClick={() => about.current?.showModal()}>
              <Info />
              <span>关于</span>
            </button>
            <i />
            <button
              className="sound"
              aria-label={sound ? '静音' : '开启声音'}
              title={sound ? '静音' : '开启声音'}
              onClick={() => {
                setSound(!sound)
                change(!sound)
                tone(659)
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
          </nav>
        </div>
      </header>
      <main>
        {gallery ? (
          <Suspense fallback={<p className="wrap">正在加载壁纸…</p>}>
            <Wallpapers />
          </Suspense>
        ) : lab ? (
          <div className="wrap detail">
            <div className="lab-bar">
              <a className="back" href="#/">
                <ArrowLeft size={19} />
                返回探索
              </a>
              {lab.id !== 'beats' && <Share key={route} />}
              {favorite(lab)}
            </div>
            <h1>{lab.title}</h1>
            <Suspense fallback={<p>正在加载…</p>}>
              <lab.component key={route} sound={sound} />
            </Suspense>
          </div>
        ) : (
          <>
            {!hearts && <Hero />}
            <div className="wrap library">
              {hearts && <h1>我的收藏</h1>}
              <div className="toolbar">
                <div className="filters" aria-label="作品分类">
                  {(Object.keys(categories) as Category[]).map((key) => {
                    const { icon: Icon, label } = categories[key]
                    return (
                      <button key={key} aria-pressed={category === key} onClick={() => filter(key)}>
                        <Icon size={19} strokeWidth={2.4} />
                        {label}
                      </button>
                    )
                  })}
                </div>
                <label className="search">
                  <Search size={19} />
                  <input
                    type="search"
                    aria-label="搜索作品"
                    placeholder="搜索作品..."
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
              </div>
              <div className="cards">
                {visible.map((item) => (
                  <article key={item.id}>
                    <a href={'#/' + item.id}>
                      <div className="cover">
                        <img width="168" height="88" src={art(item.id)} alt="" />
                      </div>
                      <div className="caption">
                        <h2>
                          {item.title}
                          <small className={item.category}>{categories[item.category].label}</small>
                        </h2>
                        <p>{item.description}</p>
                      </div>
                    </a>
                    {favorite(item)}
                  </article>
                ))}
              </div>
              {!visible.length && (
                <div className="empty">
                  <img src={art('ghost')} alt="" />
                  {hearts && !favorites.length ? (
                    <>
                      <p>还没有收藏，点作品上的爱心就能把它留在这里。</p>
                      <a className="button" href="#/" onClick={reset}>
                        去探索
                      </a>
                    </>
                  ) : (
                    <>
                      <p>没有找到匹配的作品</p>
                      <button className="button" onClick={reset}>
                        清除筛选
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>
      <footer>
        <img src={art('ghost')} alt="" />
        LuckyWebLab <span>·</span> 好奇心未完待续
      </footer>
      <dialog
        ref={about}
        aria-label="关于 LuckyWebLab"
        onClick={(e) => {
          if (e.target === e.currentTarget) about.current?.close()
        }}
      >
        <div className="intro">
          <button className="close" aria-label="关闭" onClick={() => about.current?.close()}>
            <X />
          </button>
          <img src={art('ghost')} alt="" />
          <h2>嗨，这里是 LuckyWebLab</h2>
          <p>
            我是
            Lucky，这间网页实验室的守门幽灵。这里收藏着一些可以上手玩的想法，从一池小鱼到一束会分家的光。
          </p>
          <p>每件作品都有独立链接。你的收藏、画作和记录只保存在当前浏览器里。</p>
          <button className="button" onClick={() => about.current?.close()}>
            知道了
          </button>
        </div>
      </dialog>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
