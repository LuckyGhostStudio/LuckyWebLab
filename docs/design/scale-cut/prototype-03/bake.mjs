// Rebuild the cached surface lighting and terrain for the standalone game.
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { island, sand } from '../../../../src/lab/scale-cut/art.ts'
import { slice } from '../../../../src/lab/scale-cut/geometry.ts'

const out = resolve('src/lab/scale-cut/models')
const source = resolve('offline/scale-style/whole.json')
mkdirSync(out, {recursive:true})
mkdirSync(resolve('offline/scale-style'), {recursive:true})
const cut = slice(island, {from:[-128,140],to:[140,-152]})
writeFileSync(source, JSON.stringify({island, sand, cut, across:{offset:0}}))
execFileSync('blender',['-b','--factory-startup','--python-exit-code','1','-P',
  resolve('docs/design/scale-cut/prototype-03/bake.py'),'--',source,out,'1664','20','bake', ...process.argv.slice(2)],{stdio:'inherit'})
