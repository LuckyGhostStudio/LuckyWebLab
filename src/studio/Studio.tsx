import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { warmTitle } from '../arcade/low-tide/assets'
import LowTide from '../arcade/low-tide/LowTide'
import {
  ArrowLeft, ArrowRight, ArrowUp, ChevronRight, CircleHelp, Dices,
  Gamepad2, House, Images, Info, Menu, MoonStar, Sparkles, Sun, X,
} from 'lucide-react'
import Gallery from '../wallpapers/Gallery'
import { Statistics } from '../wallpapers/Statistics'
import { available } from '../wallpapers/analytics'
import { areas, pier, pond as pondCover, route, visitorPath } from './catalog'
import { ThemeOptions, useAppearance, type Appearance } from './Appearance'
import { Arcade } from './Arcade'
import { Palette } from './Palette'
import { usePage } from './usePage'
import { WorkScreen } from './WorkScreen'
import { PaperBox, Wordmark } from '../Paper'
import wind from '../../brand/web/wind.webp'
import breeze from '../../brand/web/breeze.webp'
import windNight from '../../brand/web/wind-night.webp'
import breezeNight from '../../brand/web/breeze-night.webp'
import './studio.css'
import './appearance.css'

const links = [{ route: '', title: '首页', icon: House }, ...areas]

type HeaderProps = {
  appearance: Appearance
  section: string
  visit: number
  pond: React.RefObject<HTMLIFrameElement | null>
}

function Header({ appearance, section, pond, visit }: HeaderProps) {
  const about = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const routes = useRef<HTMLElement>(null)
  const look = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState<'routes' | 'appearance' | null>(null)
  const open = menu === 'routes'
  const choosing = menu === 'appearance'
  useLayoutEffect(() => {
    // Close before the parent restores focus on back/forward navigation.
    about.current?.close()
    setMenu(null)
  }, [visit])
  useEffect(() => {
    if (!open && !choosing) return
    const away = (event: Event) => {
      if (!(event.target as Element).closest(open ? '.burger, #routes' : '.appearance')) setMenu(null)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenu(null); (open ? toggle : look).current?.focus() }
    }
    const close = () => setMenu(null)
    const narrow = window.matchMedia('(max-width: 940px)')
    narrow.addEventListener('change', close)
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', escape)
    return () => {
      narrow.removeEventListener('change', close)
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open, choosing])
  return <header className="masthead">
    <div className="shell bar">
      <a href="#/" className="brand" onClick={() => setMenu(null)}><Wordmark dark={appearance.dark}/></a>
      <nav id="routes" ref={routes} aria-label="主导航" className={open ? 'shown' : ''}
        onKeyDown={e => {
          if (open && e.key === 'Tab' && e.shiftKey && e.target === routes.current?.firstElementChild) {
            e.preventDefault()
            toggle.current?.focus()
          }
        }}>
        {links.map(item => {
          const Icon = item.icon
          return <a key={item.route} href={'#/' + item.route} onClick={() => setMenu(null)}
            aria-current={section === item.route ? 'page' : undefined}><Icon />{item.title}</a>
        })}
        {open && <ThemeOptions appearance={appearance}/>}
      </nav>
      <div className="header-actions">
        <div className="appearance">
          <button className="look-toggle" ref={look} aria-label="网站外观" title="网站外观"
            aria-expanded={choosing} aria-controls={choosing ? 'theme-options' : undefined}
            onClick={() => setMenu(choosing ? null : 'appearance')}>
            {appearance.dark ? <MoonStar/> : <Sun/>}
          </button>
          {choosing && <ThemeOptions id="theme-options" appearance={appearance}/>}
        </div>
        <button className="about" aria-label="关于" onClick={() => { setMenu(null); about.current?.showModal() }}>
          <Info/><span>关于</span>
        </button>
      </div>
      <button className="burger" ref={toggle} aria-label={open ? '收起导航' : '展开导航'} aria-controls="routes"
        aria-expanded={open} onKeyDown={e => {
          if (open && e.key === 'Tab' && !e.shiftKey) {
            e.preventDefault()
            routes.current?.querySelector('a')?.focus()
          }
        }} onClick={() => setMenu(open ? null : 'routes')}>{open ? <X/> : <Menu/>}</button>
    </div>
    <dialog className="bio" ref={about} aria-label="关于 LuckyWebLab"
      onClick={e => { if (e.currentTarget === e.target) about.current?.close() }}>
      <div>
        <button className="close" onClick={() => about.current?.close()} aria-label="关闭"><X/></button>
        <PaperBox/>
        <h2>关于 LuckyWebLab</h2>
        <p>你好，这里是<strong>秦线线</strong>的创意网页实验室 LuckyWebLab。</p>
        <p>我把小时候爱玩的游戏、想放在桌面上的风景，还有偶尔冒出来的点子，做成可以分享的网页。</p>
        <p>你选取的图片只在当前浏览器中处理。{available
          ? '访问统计仅限《水庭》，需主动开启。'
          : '当前页面未启用 Umami 访问统计。'}</p>
        {available && <Statistics frame={pond} viewing={section === 'wallpapers'}/>}
        <button className="action" onClick={() => about.current?.close()}>知道了</button>
      </div>
    </dialog>
  </header>
}

function Home({ dark }: { dark: boolean }) {
  const skyImage = useRef<HTMLImageElement>(null)
  const picks = useRef<HTMLElement>(null)
  useEffect(() => {
    const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const game = picks.current?.querySelector('.arcade')
    const hero = skyImage.current
    if (!game || !hero || !picks.current || !window.IntersectionObserver || network?.saveData) return
    const images = [hero, ...picks.current.querySelectorAll('img')]
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      // Don't compete with the hero and both covers. Explicit input can skip the wait.
      Promise.allSettled(images.map(image => image.decode())).then(() => {
        if (active && !document.hidden) warmTitle()
      })
    })
    observer.observe(game)
    return () => { active = false; observer.disconnect() }
  }, [])
  function surprise() {
    location.hash = '/' + areas[Math.floor(Math.random() * areas.length)].work
  }
  return <>
    <section className="welcome">
      <picture>
        <source media="(max-width:670px)" srcSet={dark ? breezeNight : breeze}/>
        <img className="sky" ref={skyImage} src={dark ? windNight : wind} alt="" fetchPriority="high"/>
      </picture>
      <div className="shell">
        <div className="hello">
          <span className="byline"><span/>秦线线的创意网页实验室</span>
          <h1>好奇心，<em>未完待续</em></h1>
          <p>重温童年游戏，逗逗锦鲤，<span>从图片里挑个颜色。</span></p>
          <button id="surprise" className="action dice" onClick={surprise}><Dices/>随便逛逛<ArrowRight/></button>
        </div>
      </div>
    </section>
    <div className="shell">
      <section className="picks" ref={picks} aria-label="推荐作品">
        <a href="#/arcade/low-tide" className="feature arcade"
          onFocus={warmTitle} onPointerEnter={warmTitle} onPointerDown={warmTitle}>
          <img src={pier} alt="" fetchPriority="low"/>
          <div><small><Gamepad2/>两天十六关</small><h2>退潮以后</h2><b>开始试玩<ArrowRight/></b></div>
        </a>
        <a href="#/wallpapers" className="feature wallpapers">
          <img src={pondCover} alt="" fetchPriority="low"/>
          <div><small><Images/>互动壁纸</small><h2>水庭</h2><b>去喂鱼<ArrowRight/></b></div>
        </a>
      </section>
      <div className="shelf-title"><Sparkles aria-hidden="true"/><h2>浏览分区</h2><i/></div>
      <nav className="portals" aria-label="探索分区">
        {areas.map(area => <a className={'portal ' + area.route} key={area.route} href={'#/' + area.route}>
          <span className="illustration" aria-hidden="true"/>
          <div><h2>{area.title}</h2><p>{area.line}<ChevronRight/></p></div>
        </a>)}
      </nav>
    </div>
  </>
}

function ArcadePlay() {
  const stage = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  return <div className="arcade-play" ref={stage}>
    <div className="arcade-trail">
      <a href="#/arcade" aria-label="返回童年游戏厅"><ArrowLeft/>童年游戏厅</a>
      <span aria-hidden="true">/</span><h1>退潮以后</h1>
      <WorkScreen stage={stage} surface={surface} ratio={4 / 3}
        back={{ href: '#/arcade', label: '游戏厅' }}/>
    </div>
    <div ref={surface}><LowTide/></div>
  </div>
}

function backToTop() {
  document.querySelector<HTMLElement>('header .brand')?.focus({ preventScroll: true })
  window.scrollTo({ top: 0, behavior: 'instant' })
}

export default function Studio() {
  const pond = useRef<HTMLIFrameElement>(null)
  const appearance = useAppearance()
  const { path, visit } = usePage(route)
  const target = visitorPath(path)
  const [section, child] = target.split('/')
  useLayoutEffect(() => {
    if (target !== path) history.replaceState(history.state, '', '#/' + target)
  }, [path, target, visit])
  useEffect(() => {
    const name = section === 'arcade' && child === 'low-tide' ? '退潮以后'
      : areas.find(item => item.route === section)?.title
    document.title = name ? name + ' · LuckyWebLab' : 'LuckyWebLab · 秦线线的创意网页实验室'
  }, [section, child])
  let content
  switch (section) {
    case '': content = <Home dark={appearance.dark}/>; break
    case 'arcade':
      content = child === 'low-tide' ? <div className="ws-host"><ArcadePlay/></div> : <Arcade/>
      break
    case 'wallpapers':
      content = <Gallery frame={pond} renderScreen={(stage, onNativeEnter) =>
        <WorkScreen stage={stage} surface={pond} back={{ href: '#/', label: '首页' }} onNativeEnter={onNativeEnter}/>}/>
      break
    case 'tools': content = <Palette key={visit} initial={child}/>; break
    default: content = <div className="missing"><CircleHelp/><h1>作品暂未开放</h1><a href="#/" className="action">回首页</a></div>
  }
  return <>
    <Header appearance={appearance} section={section} pond={pond} visit={visit}/>
    <main tabIndex={-1}>{content}</main>
    <footer className="shell">
      <a href="#/" className="brand" onClick={event => {
        if (section || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        backToTop()
      }}><Wordmark dark={appearance.dark}/></a>
      <span>好奇心未完待续</span>
      <button onClick={backToTop}>回到顶部 <ArrowUp/></button>
    </footer>
  </>
}
