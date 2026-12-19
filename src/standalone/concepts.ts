import A from '../studio/art/A.webp'
import B from '../studio/art/B.webp'
import C from '../studio/art/C.webp'
import D from '../studio/art/D.webp'
import E from '../studio/art/E.webp'
import F from '../studio/art/F.webp'
import G from '../studio/art/G.webp'
import sky from '../../brand/web/sky-p6.webp'

const firstRound = [
  { id: 'A', name: '怀旧手绘', image: A, width: 1672, height: 941, note: '明快的色块、清楚的轮廓，像微机课上打开的 Flash 小游戏。' },
  { id: 'B', name: '现代动画', image: B, width: 1672, height: 941, note: '阳光照亮峡谷，金块在钩尖下闪光。看看第一眼能不能找到最值钱的那一块。' },
  { id: 'C', name: '微缩世界', image: C, width: 1672, height: 941, note: '捏出一座掌心大的矿山。棉花云、麻绳和玻璃钻石，每一件都像能拿在手里。' },
  { id: 'D', name: '西部绘本', image: D, width: 1672, height: 941, note: '暖橙的落日，岩层里的化石。像翻开一本讲西部冒险故事的旧画册。' },
] as const

export const shortlist = [
  { id: 'E', name: '退潮以后', image: E, width: 1448, height: 1086, note: '女孩托着腮，海鸥站在旁边。你会先抓那对小金块，还是直奔最底下那一大块？' },
  { id: 'F', name: '鼹鼠失物所', image: F, width: 1586, height: 992, note: '两把勺子夹得住金牙吗？鼹鼠踩起踏板，地下还藏着一只破袜子和一顶眼熟的小皇冠。' },
  { id: 'G', name: '发条金矿', image: G, width: 1536, height: 1024, note: '沿滑轨挪动绞盘，黄铜爪咔哒一声合拢。左下角的发条机器人，能不能也抓出来？' },
] as const

export const reviewSamples = [
  { id: 'sky', name: '云端小岛', image: sky },
  ...[...shortlist, ...firstRound].map(({ id, name, image }) => ({ id, name: id + ' · ' + name, image })),
]

export function collection(id?: string) {
  const original = firstRound.some(item => item.id === id)
  const concepts = original ? firstRound : shortlist
  const start = Math.max(0, concepts.findIndex(item => item.id === id))
  return { concepts, start, original }
}
