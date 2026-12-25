// Developer tool only. Normal builds use the committed textures.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { spiral } from '../../src/lab/scale-cut/space/shapes.ts'

const dir='offline/space-textures/'
const out='src/lab/scale-cut/models/'
mkdirSync(dir,{recursive:true})
execFileSync('g++',['-std=c++17','-O3','-ffast-math','-Wall','-fopenmp','scripts/scale-cut/galaxy.cpp','-o',dir+'galaxy'])
const data=execFileSync(dir+'galaxy',[],{input:spiral.flat().join(' '),maxBuffer:10000000})
execFileSync('convert',['pam:-','-quality','93',out+'spiral.webp'],{input:data})
execFileSync('convert',['docs/design/scale-cut/universe/a-start.jpg','-quality','94',out+'web.webp'])
