import { useEffect } from 'react'
import { ArrowRight } from 'lucide-react'
import { warmTitle } from '../arcade/low-tide/assets'
import { Share } from '../Share'
import { SectionTitle } from './Shared'
import catchCover from './art/catch.webp'

export function Arcade() {
  useEffect(() => { warmTitle() }, [])
  return <section className="shell page">
    <SectionTitle route="arcade"/>
    <article className="panel spotlight">
      <a href="#/arcade/low-tide"><img src={catchCover} width="960" height="720" alt="进入退潮以后，第一关旧栈桥上钩子抓住了金块"/></a>
      <div>
        <span className="label">单人 · 两章十六关</span>
        <h2>退潮以后</h2>
        <p>一只海鸥、一架旧绞盘，第一关有半分钟。海滩最深处那块金子，来得及捞上来吗？</p>
        <p>轻点画面或按空格出钩。第一钩才开始计时。</p>
        <div className="actions">
          <a className="action" href="#/arcade/low-tide">开始试玩<ArrowRight/></a>
          {import.meta.env.STUDIO_RELEASE && <Share label="复制游戏链接" href="./low-tide.html"/>}
        </div>
      </div>
    </article>
  </section>
}
