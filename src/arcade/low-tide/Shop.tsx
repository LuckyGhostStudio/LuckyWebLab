import { useState } from 'react'
import { background, texture } from './assets'
import { SoundButton, type SoundProps } from './Screens'
import { Paper } from './Paper'
import { Digits } from './Digits'
import { stock, checkout, type Loadout, type Offer, type Supply } from './supplies'

export type Stop = { index: number; shop: Offer }
type Props = {
  shop: Offer; depart: (loadout: Loadout) => void
  sound: SoundProps; pick: (adding: boolean) => void
}

export function Shop({ shop, depart, sound, pick }: Props) {
  const [basket, setBasket] = useState<Supply[]>([])
  const [inspected, inspect] = useState<Supply>()
  const next = checkout(shop, basket)!
  return <section className="tide-shop" style={background('shop')} role="dialog" aria-label="关间小卖部" tabIndex={-1} data-entry>
    <SoundButton {...sound}/>
    <div className="tide-wallet" aria-live="polite">
      <span className="tide-sr">余额 {next.cash} 元</span>
      <svg className="tide-symbol" viewBox="245 96 120 60" aria-hidden="true"><image width="432" height="200" href={texture('controls').src}/></svg>
      <Digits value={next.cash}/>
    </div>
    <div className="tide-shelf">
      {shop.items.map(item => {
        const { name, detail, price } = stock[item]
        const selected = basket.includes(item)
        const toggle = selected ? basket.filter(x => x !== item) : [...basket, item]
        return <button key={item} className={'tide-goods ' + item} aria-pressed={selected}
          aria-label={name + ' ' + price + ' 元，' + detail} disabled={!checkout(shop, toggle)}
          onFocus={() => inspect(item)} onBlur={() => inspect(undefined)}
          onPointerEnter={e => { if (e.pointerType === 'mouse') inspect(item) }}
          onPointerLeave={e => { if (e.pointerType === 'mouse') inspect(undefined) }}
          onClick={() => { inspect(item); setBasket(toggle); pick(!selected) }}>
          <span className="tide-item" style={background('goods')}/>
          <span className="tide-tag" style={background('goods')}/>
          <span className="tide-price"><Digits value={price}/></span>
          {selected && <svg className="tide-check" viewBox="0 0 66 60" aria-hidden="true">
            <path fill="#ffda56" stroke="#29201e" strokeWidth="3" d="M6 30Q4 16 16 10C36 -3 59 8 59 24Q65 43 47 50Q35 59 18 52Q5 48 6 30Z"/>
            <path d="M16 29Q19 30 28 41Q41 21 53 15" fill="none" stroke="#28221d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>}
        </button>
      })}
    </div>
    {inspected && <div className="tide-detail" aria-hidden="true">
      <Paper/><b>{stock[inspected].name}</b> {stock[inspected].detail}
    </div>}
    <button className="tide-depart" onClick={() => depart(next)}>
      <span className="tide-sr">下一关</span>
      <svg aria-hidden="true" viewBox="0 0 70 40">
        <path d="M6 22Q22 22 62 20M48 5L62 20L48 35" stroke="#201b18" strokeWidth="4.4"
          fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </button>
  </section>
}
