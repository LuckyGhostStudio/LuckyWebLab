import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowUp, ArrowUpRight, ChevronRight, CircleHelp, Dices,
  FlaskConical, Gamepad2, House, Images, Info, Menu, Sparkles, Toolbox, X,
} from 'lucide-react'
import Gallery from '../wallpapers/Gallery'
import { areas, concepts, route, sky } from './catalog'
import { Arcade, Compare, Concepts } from './Arcade'
import { Palette } from './Palette'
import paper from '../../brand/web/paper-p6.webp'
import wordmark from '../../brand/web/LuckyWebLab.svg'
import garden from '/koi-garden.jpg?url&inline'
import './studio.css'

function Wordmark() {
  return <img src={wordmark} width={883} height={124} alt="LuckyWebLab" />
}

const links = [{ route: '', title: '首页' }, ...areas]
const navIcons = [House, Gamepad2, Images, FlaskConical, Toolbox]
function Header({ section }: { section: string }) {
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
        <img className="mascot" src={paper} width={1591} height={989} alt="纸团" />
        <h2>关于 LuckyWebLab</h2>
        <p>你好，这里是<strong>秦线线</strong>的创意网页实验室 LuckyWebLab。</p>
        <p>我把小时候爱玩的游戏、想放在桌面上的风景，还有偶尔冒出来的点子，做成可以分享的网页。</p>
        <p>这份本地预览不收集访问数据。你选取的图片只在当前浏览器中处理。</p>
        <button className="action" onClick={() => about.current?.close()}>知道了</button>
      </div>
    </dialog>
  </header>
}

function Home() {
  function surprise() {
    const paths = ['arcade/gold', 'wallpapers', 'lab', 'tools']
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
        <a href="#/arcade/gold" className="feature arcade">
          <div><img src={concepts[1].image} loading="lazy" alt="淘金人摇动绞盘，机械爪正要抓住金块"/>
            <span><Gamepad2/>概念设计</span></div>
          <aside><div><h3>淘金时代</h3><p>同一座矿山，四种画风。你最想玩哪一版？</p></div><ArrowUpRight/></aside>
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
    const name = section === 'arcade' && child === 'gold' ? '淘金时代 · 概念设计'
      : areas.find(item => item.route === section)?.title
    document.title = name ? name + ' · LuckyWebLab' : 'LuckyWebLab · 秦线线的创意网页实验室'
  }, [section, child])
  let content
  switch (section) {
    case '': content = <Home/>; break
    case 'arcade': content = child === 'gold' ? <Concepts key={id} initial={id}/> : <Arcade page={child}/>; break
    case 'wallpapers': content = <Gallery/>; break
    case 'lab': content = <Compare key={child} initial={child}/>; break
    case 'tools': content = <Palette key={child} initial={child}/>; break
    default: content = <div className="missing"><CircleHelp/><h1>作品暂未开放</h1><a href="#/" className="action">回首页</a></div>
  }
  return <>
    <Header section={section}/>
    <main tabIndex={-1}>{content}</main>
    <footer className="shell"><a href="#/" className="brand"><Wordmark/></a>
      <span>好奇心未完待续</span>
      <button onClick={() => window.scrollTo({top:0,behavior:'instant'})}>回到顶部 <ArrowUp/></button>
    </footer>
  </>
}
