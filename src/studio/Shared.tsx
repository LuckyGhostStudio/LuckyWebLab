import { ChevronRight, House } from 'lucide-react'
import { areas } from './catalog'

export function SectionTitle({ index }: { index: number }) {
  const area = areas[index]
  return <div className={'section-title ' + area.route}>
    <a href="#/" aria-label="返回首页"><House/></a><ChevronRight/><h1>{area.title}</h1>
  </div>
}
