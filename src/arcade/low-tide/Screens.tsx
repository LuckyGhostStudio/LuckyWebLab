import type { MouseEventHandler } from 'react'
import { Moonlight } from './Moonlight'
import type { Levels } from './sound'
import { Digits } from './Digits'
import { background, texture } from './assets'
import { Brush, Paper, Timber } from './Paper'

export type SoundProps = { muted: boolean; toggle: () => void; settings: () => void }

export function SoundButton({ muted, toggle, settings }: SoundProps) {
  return <><button className="tide-sound" aria-label={muted ? '打开声音' : '静音'} onClick={toggle}>
    <svg viewBox="0 0 78 60" stroke="#211e1c" strokeWidth="4" strokeLinecap="round"
      strokeLinejoin="round" fill="none" aria-hidden="true">
      <path d="M6 23L20 22L39 8Q40 28 38 50L19 39L5 40Z"/>
      {muted ? <path d="M51 19L69 39M69 19L51 39"/> :
        <path d="M49 17Q61 28 50 40M57 8C73 15 74 40 57 49"/>}
    </svg>
  </button>
    <button className="tide-settings" aria-label="声音设置" onClick={settings} aria-haspopup="dialog">
      <svg viewBox="0 0 64 60" stroke="#211e1c" strokeWidth="3.8" strokeLinecap="round" fill="none" aria-hidden="true">
        <path d="M7 13Q35 14 56 12M7 30L57 29M8 47Q40 45 57 47"/>
        <path fill="#ffda65" d="M17 13C16 5 29 5 29 13C30 21 16 22 17 13ZM38 30C38 21 52 21 51 30C51 38 38 39 38 30ZM22 47C21 38 36 39 35 47C34 55 21 55 22 47Z"/>
      </svg>
    </button>
  </>
}

type MixerProps = { levels: Levels; change: (v: Levels) => void; preview: (key: 'music' | 'effects') => void; close: () => void }

export function Mixer({ levels, change, preview, close }: MixerProps) {
  return <div className="tide-mix-shade" onClick={e => { if (e.target === e.currentTarget) close() }}
    onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }}>
    <section role="dialog" aria-label="声音设置" className="tide-mixer">
      <Paper/>
      <h2>声音设置</h2>
      {(['music','effects'] as const).map(key => {
        const name = key === 'music' ? '音乐' : '音效'
        return <label key={key}>{name}
          <input type="range" min="0" max="100" step="1" aria-label={name} value={levels[key]}
            aria-valuetext={levels[key] + '%'}
            onChange={e => {
              change({ ...levels, [key]: +e.target.value })
              if (key === 'music') preview(key)
            }}
            onKeyUp={e => { if (key === 'effects' && /^(Arrow|Home|End|Page)/.test(e.key)) preview(key) }}
            onPointerUp={() => { if (key === 'effects') preview(key) }}/>
          <span><Digits value={levels[key]}/>%</span>
        </label>
      })}
      <div>
        <button onClick={() => change({ ...levels, muted: !levels.muted })}>
          {levels.muted ? '打开声音' : '静音'}
        </button>
        <button onClick={close}><Brush>完成</Brush></button>
      </div>
    </section>
  </div>
}

function SignArt({ viewBox, className }: { viewBox: string; className?: string }) {
  return <svg className={className} viewBox={viewBox} aria-hidden="true">
    <image href={texture('signs').src} width="600" height="874"/>
  </svg>
}

function HowLabel() {
  return <SignArt viewBox="0 784 250 90"/>
}

export function Title({ trial, start, help, sound }: { trial?: string; start: () => void; help: () => void; sound: SoundProps }) {
  return <section className="tide-title" style={background('title')} data-entry tabIndex={-1} aria-label="退潮以后">
    {trial && <span className="tide-trial-label"><Brush>{trial}</Brush></span>}
    <svg className="tide-blink" viewBox="0 0 1448 1086" aria-hidden="true">
      <path fill="#fdd4bb" d="M305 364L431 345L433 385L385 409L322 402ZM463 339L544 330L542 371L504 385L466 376Z"/>
      <path stroke="#211e1c" fill="none" strokeWidth="5" strokeLinecap="round" d="M316 382Q373 383 421 363M474 361Q515 362 539 347"/>
    </svg>
    <SignArt className="tide-bracket" viewBox="0 0 600 524"/>
    <button className="tide-start" aria-label="开始游戏" onClick={start}>
      <SignArt viewBox="0 530 420 246"/>
    </button>
    <button className="tide-how" aria-label="怎么玩" onClick={help}>
      <HowLabel/>
    </button>
    <SoundButton {...sound}/>
  </section>
}

export function Help({ trial, close }: { trial?: string; close: () => void }) {
  return <section className="tide-instructions" style={background('title')} role="dialog" aria-label="怎么玩">
    <div>
      <Paper/>
      <h2><span className="tide-sr">怎么玩</span><HowLabel/></h2>
      <p>看准方向，点画面或按空格、↓ 出钩。第一钩开始计时，抓到东西自动收线。</p>
      {trial ? <p>{trial}</p>
        : <p>时间到，最后一钩收完再结算。达标后去小卖部，余款带到下一关。</p>}
      <p>点炸药或按 ↑ 炸掉钩上的东西。<br/>P 或 Esc 暂停，R 重试本关。</p>
      <button data-entry onClick={close}><Brush>回标题</Brush></button>
    </div>
  </section>
}

type TicketProps = {
  trial: boolean
  kind: 'pause' | 'won' | 'lost'
  score: number
  sound: SoundProps
  accept: MouseEventHandler<HTMLButtonElement>
  home: () => void
  reselect?: () => void
}

export function Ticket({ trial, kind, score, sound, accept, home, reselect }: TicketProps) {
  const paused = kind === 'pause'
  const won = kind === 'won'
  const label = paused ? '暂停' : won ? '过关啦' : '时间到'
  const action = paused ? '继续' : won && !trial ? '去小卖部' : '再来一次'
  return <section className={'tide-shade ' + kind} data-entry tabIndex={-1} role="dialog" aria-label={label}>
    <Timber/>
    <div className={'tide-ticket ' + kind} style={background('tickets')}>
      <h2 className="tide-sr">{label}</h2>
      {!paused && <div className="tide-total" aria-live="polite">
        <span className="tide-sr">余额 {score} 元</span><Digits value={score}/>
      </div>}
      <button className="tide-accept" onClick={accept}>
        <Brush>{action}</Brush>
      </button>
      {!won && <div className={'tide-options' + (reselect ? ' two' : '')}>
        {reselect && <button onClick={reselect}>重选道具</button>}
        <button onClick={home}>回标题</button>
      </div>}
    </div>
    {paused && <SoundButton {...sound}/>}
  </section>
}

type EndingProps = { moon: boolean; proceed: () => void; score: number; again: () => void; home: () => void }

export function Ending({ score, again, home, moon, proceed }: EndingProps) {
  return <section className={moon ? 'tide-ending tide-night' : 'tide-ending'} style={moon ? undefined : background('ending')}
    role="dialog" aria-label={moon ? '晚安啦，第二天八关全通' : '收工啦，八关全通'}
    data-entry tabIndex={-1}>
    {moon ? <Moonlight/> : <svg className="tide-reflections" viewBox="0 0 1448 1086" aria-hidden="true" fill="#fff9df">
      <path d="M768 633Q784 633 794 631T827 634Q810 636 796 635T768 633Z"/>
      <path d="M843 655Q875 652 919 656L906 658Q875 656 843 655Z"/>
      <path d="M823 689Q840 685 857 689Q841 692 823 689Z"/>
      <path className="tide-glint" d="M684 652Q686 676 705 679Q686 682 683 704Q680 682 662 679Q681 677 684 652Z"/>
    </svg>}
    <div className="tide-finish">
      <div className="tide-caption">
        <strong>{moon ? '晚安啦' : '收工啦'}</strong>
        <span className="tide-seal">八关<br/>全通</span>
        <svg aria-hidden="true" viewBox="0 0 440 42" fill="none">
          <path fill="#e6a331" d="M6 29Q36 15 126 13Q231 3 282 8L306 9L300 12L312 14L303 16Q228 14 121 24L50 30L54 28L4 33Z"/>
          <path d="M314 23C340 23 351 1 353 10Q333 36 375 17C413 -5 370 29 404 23L426 17" stroke="#306869" strokeWidth="4.2" strokeLinecap="round"/>
        </svg>
      </div>
      <div className="tide-sum">余额<Digits value={score}/><span className="tide-sr">{score} 元</span></div>
    </div>
    <div className="tide-exits">
      <button onClick={proceed}><Brush>{moon ? '回日历' : '第二天'}</Brush></button>
      <div className="tide-end-links">
        <button className="tide-home" onClick={again}>{moon ? '重玩第二天' : '重玩第一天'}</button>
        <button className="tide-home" onClick={home}>回标题</button>
      </div>
    </div>
  </section>
}

export function Loading({ failed, retry }: { failed: boolean; retry: () => void }) {
  return <div className="tide-loading" role="status">
    <svg aria-hidden="true" viewBox="0 0 160 88" stroke="#2b241f" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M45 58L46 66M57 58L56 66M40 66H46M51 66H56" fill="none"/>
      <path d="M13 45Q36 40 45 25C58 3 76 15 75 30Q85 57 58 60Q31 62 13 45Z" fill="#fffdfa"/>
      <path d="M77 25Q92 25 96 33L77 32Z" fill="#ffcc4c"/>
      <path d="M18 46Q35 39 57 42Q45 58 18 46Z" fill="#dddeda"/>
      <path d="M62 26L68 26M11 67Q55 65 145 67M113 24Q123 16 129 24Q135 16 143 20" fill="none"/>
    </svg>
    {failed ? <button data-entry onClick={retry}><Brush>加载失败，点此重试</Brush></button>
      : <span>准备中…</span>}
  </div>
}

export function Arrival({ index, name, target }: {
  index?: number; name: string; target: number
}) {
  return <div className="tide-arrival" aria-hidden="true">
    <Paper/>
    <div>{index !== undefined && <>第<Digits value={index + 1}/>关 · </>}{name}</div>
    <div>目标金额 <Digits value={target}/></div>
  </div>
}
