import A from './art/A.webp'
import B from './art/B.webp'
import C from './art/C.webp'
import D from './art/D.webp'
import sky from '../../brand/web/sky-p6.webp'

export { sky }

export const areas = [
  { route: 'arcade', title: '童年游戏厅', line: '经典与新作' },
  { route: 'wallpapers', title: '动态壁纸馆', line: '让桌面动起来' },
  { route: 'lab', title: '创意实验室', line: '动手做个实验' },
  { route: 'tools', title: '奇妙工具箱', line: '顺手的小工具' },
] as const

export const concepts = [
  { id: 'A', name: '怀旧手绘', image: A, note: '明快的色块、清楚的轮廓，像微机课上打开的 Flash 小游戏。' },
  { id: 'B', name: '现代动画', image: B, note: '阳光照亮峡谷，金块在钩尖下闪光。看看第一眼能不能找到最值钱的那一块。' },
  { id: 'C', name: '微缩世界', image: C, note: '捏出一座掌心大的矿山。棉花云、麻绳和玻璃钻石，每一件都像能拿在手里。' },
  { id: 'D', name: '西部绘本', image: D, note: '暖橙的落日，岩层里的化石。像翻开一本讲西部冒险故事的旧画册。' },
] as const

export const samples = [{ id: 'sky', name: '云端小岛', image: sky }, ...concepts]

export function conceptIndex(id?: string) {
  return Math.max(0, concepts.findIndex(item => item.id === id))
}

export function route() {
  // Links already shared on X should keep leading straight to the pond.
  if (!location.hash && new URLSearchParams(location.search).has('utm_source')) return 'wallpapers'
  return location.hash.split('?')[0].slice(2)
}
