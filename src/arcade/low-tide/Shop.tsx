import { useEffect, useRef, useState } from 'react'
import { background, texture } from './assets'
import { SoundButton, type SoundProps } from './Screens'
import { Paper } from './Paper'
import { Digits } from './Digits'
import { Carton, Reveal } from './Parcel'
import { gifts, stock, checkout, quote, type Loadout, type Offer, type Supply } from './supplies'

export type Stop = { index: number; shop: Offer; read?: Supply[] }
type Props = {
  read?: Supply[]; pay: (items: Supply[], loadout: Loadout, reveal: boolean) => boolean
  shop: Offer; depart: (loadout: Loadout) => void
  sound: SoundProps; pick: (adding: boolean) => void; unpack: () => void
}

type Mood = 'idle' | 'hopeful' | 'happy' | 'sour'

// Registered to the original tilted head on sheet 03. Keep the hand, nose,
// hat, cheeks and silhouette in place between these ink drawings.
function Keeper({ mood }: { mood: Mood }) {
  if (mood === 'idle') return null
  const happy = mood === 'happy'
  const waiting = mood === 'hopeful'
  return <svg aria-hidden="true" viewBox="0 0 1448 1086" className="tide-keeper" key={mood}
    stroke="#1f1614" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
    <path stroke="none" fill="#f6d0b0" d="M1051 452L1061 431L1087 434L1086 458L1080 472L1068 480L1048 475ZM1094 479L1114 442L1146 455L1139 490L1113 497L1097 489Z"/>
    {waiting ? <>
      <path d="M1065 439Q1071 432 1084 436M1116 449Q1130 448 1139 458"/>
      <path fill="#fffdf8" strokeWidth="2.5" d="M1054 454Q1072 453 1082 463Q1060 490 1054 454ZM1103 466Q1122 467 1135 478C1123 500 1097 487 1103 466Z"/>
      <path strokeWidth="7" d="M1061 459L1061 461M1109 473L1109 475"/>
    </> : <>
      <path stroke="none" fill="#f6d0b0" d="M1047 494Q1077 485 1101 502L1103 517L1092 532L1057 524L1046 512Z"/>
      {happy ? <>
        <path d="M1064 441Q1074 434 1083 440M1115 450Q1130 447 1137 460M1054 466Q1067 449 1078 469M1101 476Q1119 463 1131 486"/>
        <path stroke="#db8668" strokeWidth="2.7" d="M1055 477L1051 481M1061 479L1057 484M1113 490L1109 495M1120 492L1116 497"/>
        <path fill="#843f34" strokeWidth="2.6" d="M1060 505Q1076 514 1089 511C1081 530 1062 526 1060 505Z"/>
        <path fill="#564036" strokeWidth="2.5" d="M1075 496Q1058 499 1051 490C1049 504 1061 507 1069 504L1068 508L1075 505Q1083 515 1086 511Q1100 518 1105 502Q1094 510 1083 499Z"/>
        <path stroke="#28201c" strokeWidth="7" d="M1217 405L1233 389M1225 425L1249 421M1196 379L1199 361"/>
        <path stroke="#ffcb42" strokeWidth="4" d="M1217 405L1233 389M1225 425L1249 421M1196 379L1199 361"/>
      </> : <>
        <path d="M1060 443Q1072 454 1081 455M1110 464Q1121 467 1140 463"/>
        <path fill="#fffdf8" strokeWidth="2.4" d="M1052 465L1079 472Q1059 486 1052 465ZM1102 476L1136 484Q1111 502 1102 476Z"/>
        <path strokeWidth="5.5" d="M1058 468L1058 469M1109 479L1109 480"/>
        <path fill="#564338" strokeWidth="2.6" d="M1050 508Q1060 490 1075 499Q1094 501 1098 520L1087 513L1087 516L1078 510L1074 512L1069 507L1061 510L1062 506Z"/>
        <path d="M1060 522Q1072 515 1083 527M1131 498L1129 506M1138 495L1136 502"/>
        <path stroke="#4d4445" strokeWidth="4" d="M1212 398L1210 425M1223 403L1221 421M1233 407L1232 418"/>
      </>}
    </>}
  </svg>
}

export function Shop({ shop, read, pay, depart, sound, pick, unpack }: Props) {
  const [basket, setBasket] = useState<Supply[]>(read ?? [])
  const [inspected, inspect] = useState<Supply>()
  const [phase, setPhase] = useState<'shopping' | 'opening' | 'read' | 'leaving'>(read ? 'read' : 'shopping')
  const [paid, setPaid] = useState<Loadout | undefined>(() => read ? checkout(shop, read)! : undefined)
  const timer = useRef<number | undefined>(undefined)
  const unseal = basket.includes('parcel') && !shop.opened
  const balance = quote(shop, basket)!
  const locked = phase !== 'shopping'
  const revealing = phase === 'opening' || phase === 'read'
  const gift = paid?.gift
  const mood = locked ? (basket.length ? 'happy' : 'sour') : (basket.length ? 'hopeful' : 'idle')
  const describe = (item: Supply) => item === 'parcel' && shop.opened ? gifts[shop.opened] : stock[item]
  const label = revealing && gift ? gifts[gift] : inspected && describe(inspected)
  function leave() {
    if (timer.current !== undefined) return
    if (phase === 'read') {
      depart(paid!)
      return
    }
    const next = checkout(shop, basket)!
    if (!pay(basket, next, unseal)) return
    inspect(undefined)
    if (unseal) {
      setPaid(next)
      setPhase('opening')
      unpack()
      timer.current = window.setTimeout(() => {
        timer.current = undefined
        setPhase('read')
      }, 980)
    } else {
      setPhase('leaving')
      timer.current = window.setTimeout(() => depart(next), 620)
    }
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return <section className="tide-shop" data-mood={mood} data-sale={phase} style={background('shop')} role="dialog" aria-label="关间小卖部" tabIndex={-1} data-entry>
    <Keeper mood={mood}/>
    <div inert={phase === 'leaving'}>
      <SoundButton {...sound}/>
      <div className="tide-wallet" aria-live="polite">
        <span className="tide-sr">余额 {balance} 元</span>
        <svg className="tide-symbol" viewBox="245 96 120 60" aria-hidden="true"><image width="432" height="200" href={texture('controls').src}/></svg>
        <Digits value={balance}/>
      </div>
      <div className="tide-shelf" inert={locked}>
        {shop.items.map(item => {
          const { name, detail } = describe(item)
          const { price } = stock[item]
          const selected = basket.includes(item)
          const toggle = selected ? basket.filter(x => x !== item) : [...basket, item]
          return <button key={item} className={'tide-goods ' + item} aria-pressed={selected}
            aria-label={name + ' ' + price + ' 元，' + detail} disabled={quote(shop, toggle) === null}
            onFocus={() => inspect(item)} onBlur={() => inspect(undefined)}
            onPointerEnter={e => { if (e.pointerType === 'mouse') inspect(item) }}
            onPointerLeave={e => { if (e.pointerType === 'mouse') inspect(undefined) }}
            onClick={() => { inspect(item); setBasket(toggle); pick(!selected) }}>
            {item === 'parcel' ? <Carton opened={shop.opened} unpack={revealing}/> : <span className="tide-item" style={background('goods')}/>}
            <span className="tide-tag" style={background('goods')}/>
            <span className="tide-price"><Digits value={price}/></span>
            {selected && <svg className="tide-check" viewBox="0 0 66 60" aria-hidden="true">
              <path fill="#ffda56" stroke="#29201e" strokeWidth="3" d="M6 30Q4 16 16 10C36 -3 59 8 59 24Q65 43 47 50Q35 59 18 52Q5 48 6 30Z"/>
              <path d="M16 29Q19 30 28 41Q41 21 53 15" fill="none" stroke="#28221d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>}
          </button>
        })}
      </div>
      {revealing && gift && <Reveal gift={gift}/>}
      <div role="status" aria-atomic="true">
        {phase !== 'opening' && label && <div className="tide-detail" aria-hidden={phase !== 'read'}>
          <Paper/><b>{label.name}</b> {label.detail}
        </div>}
      </div>
      <button className="tide-depart" onClick={leave} aria-disabled={phase === 'opening'}
        onKeyDown={e => { if (e.repeat) e.preventDefault() }}>
        {unseal && phase !== 'read' ? <span className="tide-pay">
          <svg aria-hidden="true" viewBox="0 0 206 82" preserveAspectRatio="none">
            <path fill="#ffda68" stroke="#463126" strokeWidth="2.6" strokeLinejoin="round"
              d="M4 7L25 5L62 6L95 4L125 5L148 3L197 5Q204 6 203 14L202 33L204 56L202 75L165 78L139 76L88 78L69 76L25 78L4 76L3 52L5 28Z"/>
          </svg>结账
        </span> : <span className="tide-sr">下一关</span>}
        <svg aria-hidden="true" viewBox="0 0 70 40">
          <path d="M6 22Q22 22 62 20M48 5L62 20L48 35" stroke="#201b18" strokeWidth="4.4"
            fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
    </div>
  </section>
}
