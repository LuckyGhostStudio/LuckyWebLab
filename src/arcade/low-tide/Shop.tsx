import { useState } from 'react'
import controls from './art/controls.webp'
import { Digits } from './Digits'
import { stock, checkout, type Loadout, type Offer, type Supply } from './supplies'

export type Stop = { index: number; shop: Offer }
type Props = { shop: Offer; depart: (loadout: Loadout) => void }

export function Shop({ shop, depart }: Props) {
  const [basket, setBasket] = useState<Supply[]>([])
  const [inspected, inspect] = useState<Supply>()
  const next = checkout(shop, basket)!
  return <section className="tide-shop" role="dialog" aria-label="关间小卖部" tabIndex={-1} data-entry>
    <div className="tide-wallet" aria-live="polite">
      <span className="tide-sr">余额 {next.cash} 元</span>
      <svg className="tide-symbol" viewBox="245 96 120 60" aria-hidden="true"><image width="432" height="200" href={controls}/></svg>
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
          onClick={() => { inspect(item); setBasket(toggle) }}>
          <span className="tide-price"><Digits value={price}/></span>
          {selected && <svg className="tide-check" viewBox="0 0 66 60" aria-hidden="true">
            <path fill="#ffda56" stroke="#29201e" strokeWidth="3" d="M5 31Q5 3 31 5Q59 3 60 28Q61 54 32 55Q3 55 5 31Z"/>
            <path d="M17 30L27 41L50 16" fill="none" stroke="#28221d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>}
        </button>
      })}
    </div>
    {inspected && <div className="tide-detail" aria-hidden="true">
      <b>{stock[inspected].name}</b>　{stock[inspected].detail}
    </div>}
    <button className="tide-depart" onClick={() => depart(next)}><span className="tide-sr">下一关</span></button>
  </section>
}
