import { Digits } from './Digits'
import signs from './art/signs.webp'

type SoundProps = { muted: boolean; toggle: () => void }

function SoundButton({ muted, toggle }: SoundProps) {
  return <button className="tide-sound" aria-label={muted ? '打开声音' : '静音'} onClick={toggle}>
    <svg viewBox="0 0 78 60" stroke="#211e1c" strokeWidth="4" strokeLinecap="round"
      strokeLinejoin="round" fill="none" aria-hidden="true">
      <path d="M6 23L20 22L39 8Q40 28 38 50L19 39L5 40Z"/>
      {muted ? <path d="M51 19L69 39M69 19L51 39"/> :
        <path d="M49 17Q61 28 50 40M57 8C73 15 74 40 57 49"/>}
    </svg>
  </button>
}

export function Title({ start, help, sound }: { start: () => void; help: () => void; sound: SoundProps }) {
  return <section className="tide-title" data-entry tabIndex={-1} aria-label="退潮以后">
    <svg className="tide-blink" viewBox="0 0 1448 1086" aria-hidden="true">
      <path fill="#fad6bf" d="M293 440L425 420L427 467L381 484L301 478ZM468 413L550 404L549 452L476 459Z"/>
      <path stroke="#211e1c" fill="none" strokeWidth="5" strokeLinecap="round" d="M310 452Q370 454 417 432M478 433Q525 434 548 420"/>
    </svg>
    <button className="tide-start" aria-label="开始游戏" onClick={start}>
      <svg viewBox="0 0 436 180" aria-hidden="true"><image href={signs} width="448" height="274"/></svg>
    </button>
    <button className="tide-how" aria-label="怎么玩" onClick={help}>
      <svg viewBox="0 184 200 90" aria-hidden="true"><image href={signs} width="448" height="274"/></svg>
    </button>
    <SoundButton {...sound}/>
  </section>
}

export function Help({ close }: { close: () => void }) {
  return <section className="tide-instructions" role="dialog" aria-label="怎么玩">
    <div>
      <h2>怎么玩</h2>
      <p>看准方向，点画面或按空格、↓ 出钩。第一钩开始计时，抓到东西会自动收线。</p>
      <p>时间到时，最后一钩收完再看余额。达标就过关。可在小卖部买道具，余款带到下一关。</p>
      <p>有炸药时，点炸药或按 ↑ 炸掉钩上的东西。按 P 或 Esc 暂停，R 重试本关。</p>
      <button data-entry onClick={close}>回标题</button>
    </div>
  </section>
}

type TicketProps = {
  kind: 'pause' | 'won' | 'lost'
  score: number
  final: boolean
  sound: SoundProps
  accept: () => void
  home: () => void
  reselect?: () => void
}

export function Ticket({ kind, score, final, sound, accept, home, reselect }: TicketProps) {
  const paused = kind === 'pause'
  const won = kind === 'won'
  const again = won && final
  const label = paused ? '暂停' : won ? '过关啦' : '时间到'
  const action = paused ? '继续' : again ? '从头再玩' : won ? '去小卖部' : '再来一次'
  return <section className="tide-shade" data-entry tabIndex={-1} role="dialog" aria-label={label}>
    <div className={'tide-ticket ' + kind}>
      <h2 className="tide-sr">{label}</h2>
      {!paused && <div className="tide-total" aria-live="polite">
        <span className="tide-sr">余额 {score} 元</span><Digits value={score}/>
      </div>}
      <button className="tide-accept" onClick={accept}>
        <span className={again ? 'tide-again' : 'tide-sr'}>{action}</span>
      </button>
      {!won && <div className={'tide-options' + (reselect ? ' two' : '')}>
        {reselect && <button onClick={reselect}>重选道具</button>}
        <button onClick={home}><span className={reselect ? '' : 'tide-sr'}>回标题</span></button>
      </div>}
    </div>
    {paused && <SoundButton {...sound}/>}
  </section>
}
