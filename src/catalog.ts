import { lazy } from 'react'
import { Blocks, Gamepad2, Wrench, BookOpen, LayoutGrid } from 'lucide-react'

export const categories = {
  all: { label: '全部', icon: LayoutGrid },
  game: { label: '小游戏', icon: Gamepad2 },
  toy: { label: '互动玩具', icon: Blocks },
  tool: { label: '小工具', icon: Wrench },
  learn: { label: '涨知识', icon: BookOpen },
}
export type Category = keyof typeof categories

export const labs = [
  {
    id: 'orbit',
    title: '星际喵喵',
    category: 'game',
    description: '带小猫穿越星海，接住掉落的星星。',
    keywords: 'cat 宇宙 太空',
    component: lazy(() => import('./labs/Orbit')),
  },
  {
    id: 'pond',
    title: '口袋锦鲤池',
    category: 'toy',
    description: '点一点水面，给悠闲的锦鲤喂点食。',
    keywords: '鱼 放松 治愈 koi',
    component: lazy(() => import('./labs/Pond')),
  },
  {
    id: 'beats',
    title: '像素节拍机',
    category: 'toy',
    description: '点亮小方格，编一段自己的循环旋律。',
    keywords: '音乐 乐器 音序器 music',
    component: lazy(() => import('./labs/Beats')),
  },
  {
    id: 'pixels',
    title: '方格画室',
    category: 'tool',
    description: '画一枚 16 × 16 的像素头像，带走它。',
    keywords: '像素画板 图标 绘画 png',
    component: lazy(() => import('./labs/Pixels')),
  },
  {
    id: 'light',
    title: '彩虹制造所',
    category: 'learn',
    description: '调一调入射角，看看白光里藏着什么。',
    keywords: '光学 物理 科学 折射 色散',
    component: lazy(() => import('./labs/Light')),
  },
  {
    id: 'focus',
    title: '番茄专注屋',
    category: 'tool',
    description: '给自己一段专心做一件事的时间。',
    keywords: '计时器 番茄钟 学习 focus',
    component: lazy(() => import('./labs/Focus')),
  },
] as const

export type Lab = (typeof labs)[number]
