import { island, sand } from './art'
import { backdrop, renderer } from './render'
import { loadMaterials } from './materials'
import { locate } from './shore'
import { pose } from './pieces'
import { launch } from './main'

launch(loadMaterials().then(materials=>({
  outlines:[island,sand],
  backdrop,
  renderer:(canvas,surface)=>renderer(canvas,surface,materials),
  locate:(piece,aim)=>locate(piece,aim && pose(piece).local(aim)),
})))
