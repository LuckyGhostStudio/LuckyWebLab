import { useEffect, useRef, useState, type RefObject } from 'react'
import {
  ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Columns2, Grid2X2,
  Maximize2, MoveHorizontal, Pipette, X,
} from 'lucide-react'
import { collection } from './concepts'
import './compare.css'

export type Comparison = { pair: number[]; split: number; mode: 'slide' | 'pair' | 'all' }
type Initial = { initial?: string }

export function Concepts({ initial }: Initial) {
  const { concepts, start, original } = collection(initial)
  const [index, setIndex] = useState(start)
  const modal = useRef<HTMLDialogElement>(null)
  const art = concepts[index]
  function step(delta: number) {
    setIndex(i => (i + delta + concepts.length) % concepts.length)
  }
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (document.querySelector('dialog[open]') && !modal.current?.open) return
      if (event.key === 'ArrowRight') step(1)
      if (event.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  useEffect(() => {
    // Returning from compare or the eyedropper should restore this drawing.
    const hash = '#/arcade/gold/' + art.id
    if (location.hash !== hash) history.replaceState(history.state, '', hash)
  }, [art.id])
  const caption = art.id + ' · ' + art.name
  return <section className="shell page concept">
    <a className="text-link back" href="#/lab">
      <ArrowLeft/>画风对照镜<span> / 概念设计</span>
    </a>
    <div className="page-title">
      <h1>淘金时代 <span className="label">{original ? '首轮' : '第二轮'}概念稿</span></h1>
      <div className="actions">
        <a className="text-link" href={'#/tools/' + art.id}><Pipette/>取色</a>
        <a className="action" href={'#/lab/' + art.id}><Columns2/>对比画风</a>
      </div>
    </div>
    <div className="art-layout">
      <div className={original ? 'choices' : 'choices trio'} role="group" aria-label="选择画风">
        {concepts.map(({ id, name, image }, i) =>
          <button key={id} onClick={() => setIndex(i)} aria-pressed={index === i}>
            <img src={image} alt=""/><span><b>{id}</b>{name}</span>
          </button>)}
      </div>
      <div className="current">
        <button className="art-frame" onClick={() => modal.current?.showModal()} aria-label="放大概念图">
          <img className="panel" src={art.image} width={art.width} height={art.height} alt={'淘金时代 · ' + caption}/>
          <span><Maximize2/>放大</span>
        </button>
        <div aria-live="polite"><h2>{caption}</h2><p>{art.note}</p></div>
        <a className="text-link collection-link" href={original ? '#/arcade/gold/E' : '#/arcade/gold/A'}>
          {original ? '看第二轮三稿' : '回看首轮四稿'}<ArrowRight/>
        </a>
      </div>
    </div>
    <dialog className="lightbox" ref={modal} aria-label="浏览概念图"
      onClick={e => { if (e.target === e.currentTarget) modal.current?.close() }}>
      <img src={art.image} alt={'淘金时代 · ' + caption}/>
      <div><button aria-label="上一张" onClick={() => step(-1)}><ChevronLeft/></button>
        <strong aria-live="polite">{caption}</strong>
        <button aria-label="下一张" onClick={() => step(1)}><ChevronRight/></button>
        <button aria-label="关闭" onClick={() => modal.current?.close()}><X/></button>
      </div>
    </dialog>
  </section>
}

export function Compare({ initial, memory }: Initial & { memory: RefObject<Comparison | null> }) {
  const { concepts, start, original } = collection(initial)
  const [pair, setPair] = useState(memory.current?.pair ?? [start, start === 0 ? 1 : 0])
  const [split, setSplit] = useState(memory.current?.split ?? 50)
  const [mode, setMode] = useState<Comparison['mode']>(memory.current?.mode ??
    (!initial ? 'all' : original ? 'slide' : 'pair'))
  useEffect(() => {
    memory.current = { pair, split, mode }
  }, [memory, pair, split, mode])
  const parallel = mode === 'pair'
  function choose(side: number, value: number) {
    const next = [...pair]
    if (next[1 - side] === value) next[1 - side] = next[side]
    next[side] = value
    setPair(next)
  }
  return <section className="shell page workbench">
    <div className="page-title">
      <h2>画风对照镜</h2>
      <div className="tabs" role="group" aria-label="对比模式">
        <button aria-pressed={mode === 'slide'} onClick={() => setMode('slide')}><MoveHorizontal/>滑动</button>
        <button aria-pressed={parallel} onClick={() => setMode('pair')}><Columns2/>并排</button>
        <button aria-pressed={mode === 'all'} onClick={() => setMode('all')}><Grid2X2/>总览</button>
      </div>
    </div>
    {mode === 'all' ? <div className={original ? 'overview' : 'overview trio'}>
      {concepts.map(art => <a className="panel" href={'#/arcade/gold/' + art.id} key={art.id}>
        <img src={art.image} width={art.width} height={art.height} alt={'淘金时代 · ' + art.name}/>
        <h3>{art.id} · {art.name}<Maximize2/></h3>
        {!original && <p>{art.note}</p>}
      </a>)}
    </div> : <>
      <div className="pair-options">
        {pair.map((value, side) => <select key={side} aria-label={side ? '右侧画风' : '左侧画风'}
          value={value} onChange={e => choose(side, Number(e.target.value))}>
          {concepts.map((art, i) => <option key={art.id} value={i}>{art.id} · {art.name}</option>)}
        </select>)}
      </div>
      <div className={parallel ? 'parallel' : 'slider panel'}>
        {pair.map((value, side) => <img key={side} src={concepts[value].image} width={concepts[value].width} height={concepts[value].height} alt={concepts[value].name}
          style={side === 1 && !parallel ? {clipPath: 'inset(0 0 0 ' + split + '%)'} : undefined}/>)}
        {!parallel && <>
          <div className="seam" style={{left: split + '%'}}><MoveHorizontal/></div>
          <input aria-label="画风分界线" type="range" min={0} max={100} value={split} onChange={e => setSplit(+e.target.value)}/>
        </>}
      </div>
      <div className="compare-notes">
        <p>{parallel ? '看看哪一张更容易分清金块、石头和钩尖。' : '在图上左右拖动，对比两种画风。'}</p>
        <a href={'#/arcade/gold/' + concepts[pair[0]].id} className="text-link">淘金时代 · 看大图<ArrowRight/></a>
      </div>
    </>}
    <a className="text-link collection-link" href={original ? '#/lab' : '#/lab/A'}>
      {original ? '看第二轮三稿' : '回看首轮四稿'}<ArrowRight/>
    </a>
  </section>
}
