import { extend } from '../micro'
import { launch, type Chapter } from '../main'
import { loadMaterials } from '../materials'
import { terrain } from '../terrain'
import { spiral, web } from './shapes'
import { scan, anchor } from './anchors'
import { models } from './model'
import { renderer, backdrop } from './render'
import './space.css'

async function journey():Promise<Chapter[]> {
  const [textures,land]=await Promise.all([models(),loadMaterials()])
  const targets=textures.map((texture,i)=>scan(texture.top,i===2))
  const locate=(i:number):NonNullable<Chapter['stages'][number]['locate']> =>
    (piece,aim,avoid)=>({point:anchor(piece,targets[i],aim,avoid,i===1),mineral:false})
  return [{
    space:true,backdrop,
    renderer:(canvas,surface)=>renderer(canvas,surface,textures,land[0].image),
    stages:[
      {id:'web',title:'可观测宇宙',subject:'星空',size:'直径约 930 亿光年',outline:web,locate:locate(0)},
      {id:'galaxy',title:'螺旋星系',subject:'星系',size:'直径约 10 万光年',
        origin:'刚才宇宙网里的那一点光',outline:spiral,locate:locate(1)},
      {id:'planet',title:'蓝色星球',subject:'星球',size:'直径约 1.3 万千米',
        origin:'围绕那颗恒星运行的行星',outline:web,locate:locate(2)},
    ],
  },await extend(await terrain(land),land)]
}

launch(journey())
