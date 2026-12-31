import { useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { warmTitle } from '../arcade/low-tide/assets'
import { Share } from '../Share'
import { games, rustSeaEntry } from './catalog'
import { SectionTitle } from './Shared'
import { WorkScreen } from './WorkScreen'
import catchCover from './art/catch.webp'
import flyby from '../../docs/design/switchyard/bridge/flyby-keys.png'

const details = {
  'rust-sea': {
    label: '单人 · 八关', image: flyby,
    description: '桥在脚下炸开了！跳上货台，还是潜进水里？从拆船滩一路打到领航室。',
    controls: '键盘或触屏操作。手机默认自动射击。',
  },
  'low-tide': {
    label: '单人 · 两章十六关', image: catchCover,
    description: '一只海鸥、一架旧绞盘，第一关有半分钟。海滩最深处那块金子，来得及捞上来吗？',
    controls: '轻点画面或按空格出钩。第一钩才开始计时。',
  },
}

export function Arcade() {
  return <section className="shell page">
    <SectionTitle route="arcade"/>
    <div className={rustSeaEntry ? "game-pair" : undefined}>
      {games.map(({ id, name }) => {
        const game = details[id]
        const warm = id === 'low-tide' ? warmTitle : undefined
        return <article key={id} className="panel spotlight" data-game={id}
          onPointerEnter={warm} onFocus={warm} onPointerDown={warm}>
          <a href={'#/arcade/' + id} aria-label={'进入' + name}>
            <img src={game.image} alt=""/>
          </a>
          <div>
            <span className="label">{game.label}</span>
            <h2>{name}</h2>
            <p>{game.description}</p>
            <p>{game.controls}</p>
            <div className="actions">
              <a className="action" href={'#/arcade/' + id}>{rustSeaEntry ? '开始游戏' : '开始试玩'}<ArrowRight/></a>
              {import.meta.env.STUDIO_RELEASE && id === 'low-tide' && <Share label="复制游戏链接" href="./low-tide.html"/>}
            </div>
          </div>
        </article>
      })}
    </div>
  </section>
}

export function RustSea() {
  const stage = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLIFrameElement>(null)
  return <div className="arcade-play rust-play" ref={stage}>
    <div className="arcade-trail">
      <a href="#/arcade" aria-label="返回童年游戏厅"><ArrowLeft/>童年游戏厅</a>
      <span aria-hidden="true">/</span><h1>锈海快线</h1>
      <WorkScreen stage={stage} surface={surface} keepFrameFocus back={{ href: '#/arcade', label: '游戏厅' }}/>
    </div>
    {/* Only the site owns fullscreen here. The same game still offers it standalone. */}
    <iframe ref={surface} title="锈海快线"
      onLoad={e => {
        if (document.activeElement === document.body || document.activeElement === document.querySelector('main')) {
          e.currentTarget.focus({ preventScroll: true })
        }
      }}
      allow="fullscreen 'none'" src={rustSeaEntry}/>
  </div>
}
