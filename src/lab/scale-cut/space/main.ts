import { launch } from '../main'
import { spiral, web } from './shapes'
import { scan, anchor } from './anchors'
import { models } from './model'
import { renderer, backdrop } from './render'
import './space.css'

launch(models().then(textures=>{
  const knots=scan(textures[0].top)
  return {
    space:true,
    outlines:[web,spiral],
    backdrop,
    renderer:(canvas,surface)=>renderer(canvas,surface,textures),
    locate:(piece,aim,avoid)=>({point:anchor(piece,knots,aim,avoid),mineral:false}),
  }
}))
