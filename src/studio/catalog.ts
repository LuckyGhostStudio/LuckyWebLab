import { Gamepad2, Images, Toolbox } from 'lucide-react'
import sky from '../../brand/web/sky-wind.webp'
import pier from './art/pier.webp'
import pond from './art/pond.webp'

export { sky, pier, pond }

export const areas = [
  { route: 'arcade', title: '童年游戏厅', line: '介绍与试玩', icon: Gamepad2 },
  { route: 'wallpapers', title: '动态壁纸馆', line: '互动与下载', icon: Images },
  { route: 'tools', title: '奇妙工具箱', line: '图片取色器', icon: Toolbox },
] as const

// Only the private studio and local dev server have the standalone game directory.
// The release rehearsal and all-in-one export must never point at a missing game.
export const rustSeaEntry = import.meta.env.DEV
  ? './offline/rust-sea-bridge/index.html?route=stage'
  : import.meta.env.STUDIO_PRIVATE ? './rust-sea-bridge/?route=stage' : ''
export const games = [
  ...(rustSeaEntry ? [{ id: 'rust-sea', name: '锈海快线' } as const] : []),
  { id: 'low-tide', name: '退潮以后' } as const,
]
export const works = [...games.map(game => 'arcade/' + game.id), 'wallpapers', 'tools']

export const samples = [
  { id: 'sky', name: '纸团与风', image: sky },
  { id: 'low-tide', name: '退潮以后', image: pier },
  { id: 'pond', name: '水庭', image: pond },
]

const pondSources = ['x', 'friends', 'community', 'wechat', 'qq', 'xiaohongshu', 'bilibili', 'weibo', 'share', 'qa']

export function route() {
  // New campaigns should land at the studio. Keep the known pond links and
  // let explicit hash routes (including #/ for home) override attribution.
  const source = new URLSearchParams(location.search).get('utm_source')
  if (!location.hash && source && pondSources.includes(source)) return 'wallpapers'
  return location.hash.split('?')[0].slice(2)
}

// Only the studio resolves old review links. Compare.html owns those same
// fragments in its own document and keeps both rounds of artwork available.
export function visitorPath(path: string) {
  const [section, id] = path.split('/')
  if (section === 'lab') return ''
  if (section === 'arcade' && !games.some(game => game.id === id)) return 'arcade'
  if (section === 'tools' && id !== undefined && !samples.some(sample => sample.id === id)) return 'tools/sky'
  return path
}
