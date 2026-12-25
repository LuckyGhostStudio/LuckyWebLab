import { island, sand } from './art'
import { backdrop, renderer } from './render'
import { loadMaterials, type Material } from './materials'
import { locate } from './shore'
import { pose } from './pieces'
import type { Chapter } from './main'

export async function terrain(loaded?:Material[]):Promise<Chapter> {
  const materials=loaded ?? await loadMaterials()
  return {
    space:false, backdrop,
    renderer:(canvas,surface)=>renderer(canvas,surface,materials),
    stages:[
      { id:'island',title:'一座小岛',subject:'小岛',size:'约 1.2 千米',outline:island,retry:'重切整岛',
        locate:(piece,aim)=>locate(piece,aim && pose(piece).local(aim)) },
      { id:'grain',title:'一粒沙',subject:'沙粒',size:'约 0.4 毫米',outline:sand,retry:'重切沙粒' },
    ],
  }
}
