import { useState } from 'react'
import { ArrowRight, Check, Store } from 'lucide-react'
import { stock, checkout, type Loadout, type Offer, type Supply } from './supplies'

function Goods({ item }: { item: Supply }) {
  return <svg aria-hidden="true" viewBox="0 0 80 80" stroke="#292322" strokeWidth="2.6"
    strokeLinecap="round" strokeLinejoin="round" fill="none">
    {item === 'powder' && <g transform="rotate(20 40 40)">
      <path d="M41 27Q37 12 52 13T60 4"/>
      <path fill="#ef5b40" d="M24 24Q27 20 36 21L43 20Q57 15 60 23L61 63Q54 71 42 69L26 71Z"/>
      <path d="M25 25Q32 29 38 24Q45 27 49 23L60 23M38 24V68M49 24L50 69"/>
      <path fill="#ffe5ab" d="M24 38L60 36L62 49L25 52Z"/>
      <path d="M56 4L51 1M64 6L71 5M63 10L67 15" stroke="#dd7400"/>
    </g>}
    {item === 'gear' && <>
      <path fill="#997354" d="M10 28L17 62L56 52L50 17Z"/>
      <path d="M16 36L54 29M26 32L30 54M36 26L42 54M20 31L26 58"/>
      <ellipse cx="14" cy="44" rx="8" ry="20" fill="#f1be68" transform="rotate(-14 14 44)"/>
      <ellipse cx="52" cy="36" rx="13" ry="24" fill="#ffcf62" transform="rotate(-14 52 36)"/>
      <path d="M52 36L60 34L63 53L74 51" strokeWidth="6"/>
      <path d="M65 53L74 51" stroke="#de714d" strokeWidth="5"/>
      <path d="M22 9L34 6M15 16L37 11"/>
    </>}
    {item === 'ore' && <g transform="rotate(-12 40 40)">
      <path fill="#ffe2b1" d="M19 11H60L65 69H20Q14 68 14 63Z"/>
      <path fill="#5da48a" d="M15 62Q14 58 20 58H63L60 8L20 9Q13 10 14 16Z"/>
      <path d="M22 10L23 57M25 63H59"/>
      <path fill="#fff4c5" d="M28 41L35 28L48 24L56 37L46 44L32 45Z"/>
      <path d="M35 28L41 38L56 37M41 38L38 44"/>
    </g>}
    {item === 'glass' && <>
      <path d="M43 43L67 68" strokeWidth="13"/><path d="M43 43L67 68" stroke="#ca7654" strokeWidth="8"/>
      <circle cx="32" cy="31" r="24" fill="#f4ca71"/>
      <circle cx="32" cy="31" r="18" fill="#a6e8f5"/>
      <path d="M21 29Q22 21 31 20" stroke="white" strokeWidth="4"/>
      <path d="M55 12L60 7M60 20L69 19"/>
    </>}
  </svg>
}

export type Stop = { index: number; shop: Offer }
type Props = { shop: Offer; depart: (loadout: Loadout) => void }

export function Shop({ shop, depart }: Props) {
  const [basket, setBasket] = useState<Supply[]>([])
  const next = checkout(shop, basket)!
  const spent = shop.wallet.cash - next.cash
  return <section className="tide-shop" role="dialog" aria-label="关间小卖部">
    <header><h2><Store/>小卖部</h2><strong aria-live="polite">余额 {next.cash} 元</strong></header>
    <div className="tide-shelf">
      {shop.items.map(item => {
        const { name, detail, price } = stock[item]
        const selected = basket.includes(item)
        const toggle = selected ? basket.filter(x => x !== item) : [...basket, item]
        return <button key={item} autoFocus={shop.items[0] === item} aria-pressed={selected} disabled={!checkout(shop, toggle)}
          onClick={() => setBasket(toggle)}>
          <Goods item={item}/>
          <span><b>{name} <em>{price} 元</em></b><small>{detail}</small></span>
          {selected && <Check/>}
        </button>
      })}
    </div>
    <div className="tide-pay">
      {spent > 0 && <button onClick={() => setBasket([])}>清空</button>}
      <button className="tide-primary" onClick={() => depart(next)}>
        下一关<ArrowRight/>
      </button>
    </div>
  </section>
}
