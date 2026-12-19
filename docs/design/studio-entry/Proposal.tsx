import { useEffect, useSyncExternalStore, type ComponentType } from 'react'
import {
  ArrowRight, ArrowUpRight, ChevronRight, Dices, FlaskConical, Gamepad2, Images,
  MoveHorizontal, Pipette, Sparkles, Toolbox,
} from 'lucide-react'
import { areas, shortlist, sky } from '../../../src/studio/catalog'
import { warmTitle } from '../../../src/arcade/low-tide/assets'
import pier from './pier.webp'
import caught from './catch.webp'
import pond from './pond.webp'
import island from './island.webp'
import clock from './clock.webp'
import mole from './mole.webp'

type Layout = 'O' | 'A' | 'B' | 'C'
const params = new URLSearchParams(location.search)
let layout = (['O', 'A', 'B', 'C'].find(key => key === params.get('layout')) ?? 'B') as Layout
let cover = params.get('cover') ?? 'mix'
const root = document.documentElement
root.dataset.layout = layout
function subscribe(refresh: () => void) {
  window.addEventListener('review', refresh)
  return () => window.removeEventListener('review', refresh)
}
const useLayout = () => useSyncExternalStore(subscribe, () => layout)
const useCover = () => useSyncExternalStore(subscribe, () => cover)

// Only the local review frame can switch variants. Real studio routes remain intact.
window.addEventListener('message', ({ source, data }) => {
  if (window === parent || source !== parent || data?.kind !== 'entry-review') return
  if (!['O', 'A', 'B', 'C'].includes(data.layout)) return
  layout = data.layout
  root.dataset.layout = layout
  cover = data.cover
  window.dispatchEvent(new Event('review'))
  if (['/', '/arcade', '/lab'].includes(data.route)) {
    if (location.hash !== '#' + data.route) location.hash = data.route
    if (!data.cards) scrollTo(0, 0)
  }
  if (data.cards) requestAnimationFrame(() => requestAnimationFrame(() => {
    document.querySelector('.picks, .shelf')?.scrollIntoView({ block: 'center' })
  }))
})
if (parent !== window) parent.postMessage({ kind: 'entry-ready' }, '*')

export function HallCover() {
  const original = useLayout() === 'O'
  const image = useCover()
  return original ? <img src={shortlist[0].image} alt="进入退潮以后，栈桥上的女孩正在捞金块"/>
    : <img src={image === 'pier' ? pier : caught} width="960" height="720" alt="进入退潮以后"/>
}

// Variable proportions on mobile. Keep the wide three-column layout's common 4:3 mat.
const dimensions: Record<string, string> = { E: '1448 / 1086', F: '1586 / 992', G: '1536 / 1024' }
export function Plate({ art }: { art: { id: string; name: string; image: string } }) {
  const ratio = useLayout() === 'O' ? undefined : dimensions[art.id] ?? '1672 / 941'
  return <img src={art.image} alt={'淘金时代 · ' + art.name} style={ratio ? { '--ratio': ratio } as React.CSSProperties : undefined}/>
}

const works = [
  { name: '退潮以后', path: 'arcade/low-tide', tag: '八关试玩', action: '开始试玩', hint: '看准了再出钩，别把石头捞上来。', Icon: Gamepad2 },
  { name: '水庭', path: 'wallpapers', tag: '互动壁纸', action: '去喂鱼', hint: '轻点水面投喂锦鲤，画个大圈唤出月亮。', Icon: Images },
  { name: '画风对照镜', path: 'lab', Icon: FlaskConical },
  { name: '图片取色器', path: 'tools', Icon: Toolbox },
] as const
const intent = { onFocus: warmTitle, onPointerDown: warmTitle, onPointerEnter: warmTitle }

function Hero({ variant }: { variant: Layout }) {
  useEffect(() => {
    const network = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    const game = document.querySelector('.draft a[href="#/arcade/low-tide"]')
    if (!game || !window.IntersectionObserver || network?.saveData || params.get('warm') === 'off') return
    let active = true
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      const images = Array.from(document.querySelectorAll<HTMLImageElement>('.sky, .draft .artwork'))
      Promise.allSettled(images.map(image => image.decode())).then(() => {
        if (active && !document.hidden) warmTitle()
      })
    })
    observer.observe(game)
    return () => { active = false; observer.disconnect() }
  }, [variant])
  function surprise() {
    location.hash = '/' + works[Math.floor(Math.random() * works.length)].path
  }
  return <section className="welcome">
    <picture>
      <source media="(max-width:670px)" srcSet={island}/>
      <img className="sky" src={sky} alt="" fetchPriority="high" />
    </picture>
    <div className="shell">
      <div className="hello">
        <span className="byline"><span/>秦线线的创意网页实验室</span>
        <h1>好奇心，<em>未完待续</em></h1>
        <p>重温童年游戏，逗逗锦鲤，<span>试试新鲜的小发明。</span></p>
        <button className="action dice" onClick={surprise}><Dices/>随便逛逛<ArrowRight/></button>
      </div>
    </div>
  </section>
}

function Portals({ names = false }) {
  return <nav className="portals" aria-label="探索分区">
    {areas.map((area, i) => <a className={'portal ' + area.route} key={area.route} href={'#/' + area.route}>
      <span className="illustration" aria-hidden="true"/>
      <div><h2>{area.title}</h2><p>{names ? works[i].name : area.line}<ChevronRight/></p></div>
    </a>)}
  </nav>
}

function Heading({ title }: { title: string }) {
  return <div className="shelf-title"><Sparkles aria-hidden="true"/><h2>{title}</h2><i/></div>
}

function Visual({ index }: { index: number }) {
  const image = useCover()
  if (index < 2) return <img className="artwork" src={index ? pond : image === 'catch' ? caught : pier} alt="" fetchPriority="low"/>
  if (index === 2) return <div className="split" aria-hidden="true">
    <img src={mole} alt=""/><img src={clock} alt=""/><MoveHorizontal/>
  </div>
  return <div className="swatches" aria-hidden="true">
    <img src={island} alt=""/><Pipette/>
    <div>{['#24bcec', '#fffdf6', '#ffd543', '#fa7447', '#85c345'].map(color => <i key={color} style={{background:color}}/>)}</div>
  </div>
}

function Shelf() {
  return <section className="shelf" aria-label="最近上新">
    {([0, 1] as const).map(i => {
      const { name, Icon, path, hint, tag } = works[i]
      return <a key={path} href={'#/' + path} className={'feature ' + areas[i].route} {...(i === 0 && intent)}>
        <div><Visual index={i}/></div>
        <aside><div><h3>{name}<span><Icon/>{tag}</span></h3><p>{hint}</p></div><ArrowUpRight/></aside>
      </a>
    })}
  </section>
}

function Pair() {
  return <section className="picks pair" aria-label="推荐作品">
    {([0, 1] as const).map(i => {
      const { name, Icon, path, action, tag } = works[i]
      return <a key={path} href={'#/' + path} className={'feature ' + areas[i].route} {...(i === 0 && intent)}>
        <div><Visual index={i}/></div>
        <section><small><Icon/>{tag}</small><h2>{name}</h2><b>{action}<ArrowRight/></b></section>
      </a>
    })}
  </section>
}

function Four() {
  return <section className="picks four" aria-label="四件作品">
    {works.map(({ name, Icon, path }, i) => <article key={path} className={'feature ' + areas[i].route}>
      <a className="direct" href={'#/' + path} {...(i === 0 && intent)}>
        <div><Visual index={i}/></div>
        <h2>{name}<ArrowUpRight/></h2>
      </a>
      <a className="division" href={'#/' + areas[i].route}><Icon/>{areas[i].title}<ChevronRight/></a>
    </article>)}
  </section>
}

export function Proposal({ Original }: { Original: ComponentType }) {
  const variant = useLayout()
  if (variant === 'O') return <Original/>
  return <><Hero variant={variant}/><div className="shell draft">
    {variant === 'A' ? <><Portals names/><Heading title="最近上新"/><Shelf/></>
      : variant === 'B' ? <><Pair/><Heading title="浏览分区"/><Portals/></> : <Four/>}
  </div></>
}
