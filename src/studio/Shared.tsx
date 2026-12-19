import { ChevronRight, House } from 'lucide-react'
import { areas } from './catalog'

export function SectionTitle({ route }: { route: typeof areas[number]['route'] }) {
  const area = areas.find(item => item.route === route)!
  return <div className={'section-title ' + area.route}>
    <a href="#/" aria-label="返回首页"><House/></a><ChevronRight/><h1>{area.title}</h1>
  </div>
}
