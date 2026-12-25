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
execFileSync('g++',['-std=c++17','-O3','-ffast-math','-Wall','-fopenmp','scripts/scale-cut/planet.cpp','-o',dir+'planet'])
const planet=execFileSync(dir+'planet',[],{maxBuffer:8000000})
execFileSync('convert',['ppm:-','-quality','94',out+'planet.webp'],{input:planet})
const clouds=execFileSync(dir+'planet',['clouds'],{maxBuffer:3000000})
execFileSync('convert',['pam:-','-quality','86',out+'clouds.webp'],{input:clouds})
execFileSync('g++',['-std=c++17','-O3','-ffast-math','-Wall','-fopenmp','scripts/scale-cut/atom.cpp','-o',dir+'atom'])
const atom=execFileSync(dir+'atom',[],{maxBuffer:7000000})
execFileSync('convert',['pam:-','-quality','91',out+'atom.webp'],{input:atom})
