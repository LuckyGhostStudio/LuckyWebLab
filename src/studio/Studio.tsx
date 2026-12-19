import { useEffect, useRef, useState } from 'react'
import { warmTitle } from '../arcade/low-tide/assets'
import LowTide from '../arcade/low-tide/LowTide'
import {
  ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, ChevronRight, CircleHelp, Dices,
  FlaskConical, Gamepad2, House, Images, Info, Menu, Sparkles, Toolbox, X,
} from 'lucide-react'
import Gallery from '../wallpapers/Gallery'
import { Statistics } from '../wallpapers/Statistics'
import { available } from '../wallpapers/analytics'
import { areas, shortlist, route, sky } from './catalog'
import { Arcade, Compare, Concepts } from './Arcade'
import { Palette } from './Palette'
import { PaperBox, Wordmark } from '../Paper'
import garden from '../../public/koi-garden.jpg?url'
import './studio.css'

const links = [{ route: '', title: '首页' }, ...areas]
const navIcons = [House, Gamepad2, Images, FlaskConical, Toolbox]
function Header({ section, pond }: { section: string; pond: React.RefObject<HTMLIFrameElement | null> }) {
  const about = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    const away = (event: Event) => {
      if (!(event.target as Element).closest('.masthead')) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus() }
    }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', escape)
    }
  }, [open])
  return <header className="masthead">
    <div className="shell bar">
      <a href="#/" className="brand" onClick={() => setOpen(false)}><Wordmark/></a>
      <nav id="routes" aria-label="主导航" className={open ? 'shown' : ''}>
        {links.map((item, i) => {
          const Icon = navIcons[i]
          return <a key={item.route} href={'#/' + item.route} onClick={() => setOpen(false)}
            aria-current={section === item.route ? 'page' : undefined}><Icon />{item.title}</a>
        })}
      </nav>
      <button className="about" aria-label="关于" onClick={() => { setOpen(false); about.current?.showModal() }}>
        <Info/><span>关于</span>
      </button>
      <button className="burger" ref={toggle} aria-label={open ? '收起导航' : '展开导航'} aria-controls="routes"
        aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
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

function Home() {
  const game = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    if (!game.current || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        warmTitle()
        observer.disconnect()
      }
    })
    observer.observe(game.current)
    return () => observer.disconnect()
  }, [])
  function surprise() {
    const paths = ['arcade/low-tide', 'wallpapers', 'lab', 'tools']
    location.hash = '/' + paths[Math.floor(Math.random() * paths.length)]
  }
  return <>
    <section className="welcome">
      <img className="sky" src={sky} alt="" fetchPriority="high" />
      <div className="shell">
        <div className="hello">
          <span className="byline"><span/>秦线线的创意网页实验室</span>
          <h1>好奇心，<em>未完待续</em></h1>
          <p>重温童年游戏，逗逗锦鲤，<span>试试新鲜的小发明。</span></p>
          <button className="action dice" onClick={surprise}><Dices/>随便逛逛<ArrowRight/></button>
        </div>
      </div>
    </section>
    <div className="shell">
      <div className="portals" aria-label="探索分区">
        {areas.map(area => <a className={'portal ' + area.route} key={area.route} href={'#/' + area.route}>
          <span className="illustration" aria-hidden="true"/>
          <div><h2>{area.title}</h2><p>{area.line}<ChevronRight/></p></div>
        </a>)}
      </div>
      <div className="shelf-title"><Sparkles aria-hidden="true"/><h2>最近上新</h2><i/></div>
      <section aria-label="最近上新" className="shelf">
        <a ref={game} href="#/arcade/low-tide" className="feature arcade"
          onFocus={warmTitle} onPointerDown={warmTitle}>
          <div><img src={shortlist[0].image} loading="lazy" alt="女孩在木栈桥上转动绞盘"/>
            <span><Gamepad2/>八关试玩</span></div>
          <aside><div><h3>退潮以后</h3><p>看准了再出钩，别把石头捞上来。</p></div><ArrowUpRight/></aside>
        </a>
        <a className="feature wallpapers" href="#/wallpapers">
          <div><img src={garden} loading="lazy" alt="睡莲环绕的碧绿锦鲤池"/><span><Images/>互动壁纸</span></div>
          <aside><div><h3>水庭</h3><p>轻点水面投喂锦鲤，画个大圈唤出月亮。</p></div><ArrowUpRight/></aside>
        </a>
      </section>
    </div>
  </>
}

export default function Studio() {
  const pond = useRef<HTMLIFrameElement>(null)
  const [path, setPath] = useState(route)
  const [section, child, id] = path.split('/')
  useEffect(() => {
    const update = () => {
      setPath(route())
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    const name = section === 'arcade' && child === 'low-tide' ? '退潮以后'
      : section === 'arcade' && child === 'gold' ? '淘金时代 · 概念设计'
      : areas.find(item => item.route === section)?.title
    document.title = name ? name + ' · LuckyWebLab' : 'LuckyWebLab · 秦线线的创意网页实验室'
  }, [section, child])
  let content
  switch (section) {
    case '': content = <Home/>; break
    case 'arcade':
      if (child === 'low-tide') {
        content = <div className="arcade-play">
          <div className="arcade-trail">
            <a href="#/arcade" aria-label="返回童年游戏厅"><ArrowLeft/>童年游戏厅</a>
            <span aria-hidden="true">/</span><h1>退潮以后</h1>
          </div>
          <LowTide/>
        </div>
        break
      }
      content = child === 'gold' ? <Concepts key={id} initial={id}/> : <Arcade page={child}/>
      break
    case 'wallpapers': content = <Gallery frame={pond}/>; break
    case 'lab': content = <Compare key={child} initial={child}/>; break
    case 'tools': content = <Palette key={child} initial={child}/>; break
    default: content = <div className="missing"><CircleHelp/><h1>作品暂未开放</h1><a href="#/" className="action">回首页</a></div>
  }
  return <>
    <Header section={section} pond={pond}/>
    <main tabIndex={-1}>{content}</main>
    <footer className="shell"><a href="#/" className="brand"><Wordmark/></a>
      <span>好奇心未完待续</span>
      <button onClick={() => window.scrollTo({top:0,behavior:'instant'})}>回到顶部 <ArrowUp/></button>
    </footer>
  </>
}
