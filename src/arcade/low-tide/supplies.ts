export const stock = {
  powder: { name: '炸药', price: 55, detail: '炸掉钩上物品，可跨关' },
  gear: { name: '快卷轴', price: 145, detail: '下关负重收线加快 40%' },
  ore: { name: '选矿册', price: 75, detail: '下关每块石头多卖 95 元' },
  glass: { name: '放大镜', price: 105, detail: '下关每颗宝石多卖 135 元' },
  parcel: { name: '杂货箱', price: 45, detail: '羽毛或小鱼干，随机一件' },
} as const

export const gifts = {
  feather: { name: '羽毛', detail: '第一块大金，拉得和小金一样快' },
  fish: { name: '小鱼干', detail: '首次空钩，海鸥叼回一粒碎金' },
} as const
export type Gift = keyof typeof gifts

export type Supply = keyof typeof stock
export type Wallet = { cash: number; powder: number }
export type Loadout = Wallet & { gear?: boolean; ore?: boolean; glass?: boolean; gift?: Gift }
export type Offer = { wallet: Wallet; items: Supply[]; opened?: Gift }

export function quote(shop: Offer, basket: Supply[]): number | null {
  if (basket.some(key => !shop.items.includes(key)) || new Set(basket).size !== basket.length) return null
  const cash = shop.wallet.cash - basket.reduce((sum, key) => sum + stock[key].price, 0)
  return cash < 0 ? null : cash
}

// Looking at the price never opens a box. An opened item stays on this
// counter even when the player changes their mind on a subsequent visit.
export function checkout(shop: Offer, basket: Supply[], draw = Math.random): Loadout | null {
  const cash = quote(shop, basket)
  if (cash === null) return null
  const gift = basket.includes('parcel') ? shop.opened ?? (draw() < .5 ? 'feather' : 'fish') : undefined
  return {
    ...(gift && { gift }), cash, powder: shop.wallet.powder + Number(basket.includes('powder')),
    gear: basket.includes('gear'), ore: basket.includes('ore'), glass: basket.includes('glass'),
  }
}
