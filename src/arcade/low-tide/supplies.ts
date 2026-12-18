export const stock = {
  powder: { name: '炸药', price: 55, detail: '炸掉钩上物品，可跨关' },
  gear: { name: '快卷轴', price: 145, detail: '下关负重收线加快 40%' },
  ore: { name: '选矿册', price: 75, detail: '下关每块石头多卖 95 元' },
  glass: { name: '放大镜', price: 105, detail: '下关每颗宝石多卖 135 元' },
} as const

export type Supply = keyof typeof stock
export type Wallet = { cash: number; powder: number }
export type Loadout = Wallet & { gear?: boolean; ore?: boolean; glass?: boolean }
export type Offer = { wallet: Wallet; target: number; items: Supply[]; reserve: number }

// Show the cost in next round's earnings before paying. A fixed reserve
// leaves a tested route to the target even with no bonuses.
export function checkout(shop: Offer, basket: Supply[]): Loadout | null {
  if (basket.some(key => !shop.items.includes(key)) || new Set(basket).size !== basket.length) return null
  const cash = shop.wallet.cash - basket.reduce((sum, key) => sum + stock[key].price, 0)
  if (cash < shop.reserve) return null
  return {
    cash, powder: shop.wallet.powder + Number(basket.includes('powder')),
    gear: basket.includes('gear'), ore: basket.includes('ore'), glass: basket.includes('glass'),
  }
}
