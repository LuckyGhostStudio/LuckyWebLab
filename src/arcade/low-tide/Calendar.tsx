import { useLayoutEffect, useRef, useState } from 'react'
import { workX } from '../../work-coordinates'
import { SoundButton, type SoundProps } from './Screens'
import { ConfirmRestart, Resume, type Actions, type Choose } from './Resume'
import type { Bookmarks, Day } from './checkpoints'
import { Brush } from './Paper'
import { texture } from './assets'
import { grain, item } from './art'
import { Round, wreckIndex } from './game'
import { hermit } from './hermit'
import { landscape, pen, type Pen } from './shores'

// A wide view of the same stranded boat, with the two carriers in the foreground.
function postcard(c: Pen, day: Day) {
  c.lineJoin = c.lineCap = 'round'
  if (day === 1) {
    c.drawImage(texture('ending'), 90, 193, 1358, 699, 0, 0, 1400, 720)
    const { stroke: p } = pen(c, '#544541')
    p('M148 166Q148 139 190 137Q203 114 236 120C256 76 333 85 345 126Q375 119 389 144C440 139 452 181 401 180Q360 191 324 183Q287 199 255 186Q214 195 196 181Q148 186 148 166Z','#ffe6d7',3.6)
    p('M93 526Q126 520 150 526T209 522M359 484Q387 480 412 484T460 481M279 623Q301 617 326 622T376 619',undefined,4,'#edf0dfcf')
    return
  }
  c.scale(2, 2)
  const { stroke: p, group: g, oval } = pen(c)
  g(-748, -16, 1, () => landscape(c, 9, 1))
  p('M0 228H700V305Q425 336 0 292Z', '#79a9b3', 0)
  p('M-5 229Q71 226 110 230M242 249L277 248M492 253L540 250M49 257L94 255M390 242L421 242',undefined,2.6,'#fff5cd')
  p('M-5 264Q71 242 189 264T429 279Q553 279 721 261V378H-5Z','#ebc092',0)
  p('M0 262Q90 248 177 263T331 280M361 282Q538 283 702 260',undefined,4.8,'#ffedcc')
  const r = new Round(wreckIndex)
  for (const [i, { body, cargo }] of r.crabs.entries()) {
    g(i ? 326 : 142, i ? 258 : 233, i ? 1.07 : 1.24, () => {
      c.translate(-body.x, -body.y)
      hermit(c, body, 0, !!i)
      item(c, cargo)
    })
  }
  for (let i = 1; i < 22; i++) oval(i * 33, 300 + (i * 121) % 58, i % 4 + 1, 1.6, '#98664066')
  grain(c)
}

function seaside(c: Pen, single: boolean) {
  c.lineCap = c.lineJoin = 'round'
  const { stroke: p, oval, group: g } = pen(c,'#403530')
  const sky = c.createLinearGradient(0, 0, 0, 660)
  sky.addColorStop(0, '#99d3f5')
  sky.addColorStop(1, '#e7f4e9')
  c.fillStyle = sky
  c.fillRect(0, 0, 1448, 1086)
  for (const [x,y,s] of [[-55,259,1.1],[1260,172,.94]]) {
    g(x,y,s,() => p('M1 15Q-4-7 31-9Q40-42 76-32Q109-76 152-36Q187-46 201-13Q229-15 235 10Q277 26 238 34Q160 44 117 36Q37 42 8 34Q-24 29 1 15Z','#fffef6',3))
  }
  p('M-6 606Q52 590 126 544Q164 524 201 544Q321 592 398 585L1035 582Q1201 584 1333 552Q1390 532 1458 538V677H-6Z','#9abbaa',3.4)
  p('M-8 613Q345 618 716 615T1460 611V1100H-8Z','#72b9c5',3)
  for(let i=0; i<54; i++) {
    g((i*223)%1450, 643+((i*117)%415), .5+i%4*.24, () => p('M-31 0Q-10-4-1 0T39-2',undefined,3.5,'#ebf4ef'))
  }
  for (const x of [110,1360]) {
    g(x,x===110?842:824,1,() => {
      p('M-50 275L-54 1Q-11-27 53 0L51 275Z','#ba9f88',5)
      p('M-53 4Q-13 18 52 1M-23 62L-19 123L-12 105M18 166L14 217M38 70L30 108',undefined,3,'#6e5549')
      oval(0,1,51,11,'#e2bb96',4.1)
      p('M-49 55Q-2 65 54 52M-50 67Q-3 77 55 64',undefined,13)
      p('M-49 55Q-2 65 54 52M-50 67Q-3 77 55 64',undefined,7.5,'#f2d8a2')
    })
  }
  const rope = single ? 'M-14 951L60 907M158 911Q674 1125 1310 882M1411 875L1466 894' : 'M-14 951L60 907M158 911Q306 990 455 1006M1004 1015Q1183 982 1310 882M1411 875L1466 894'
  p(rope,undefined,17)
  p(rope,undefined,10,'#f2d8a2')
  // The gull keeps watch on the near mooring post.
  g(107,838,1,() => {
    p('M-12-50L-14 0L-4 2M8-46L8-3L19-3',undefined,4.4)
    p('M-98-77Q-26-100-20-137C-19-181 41-185 43-138L45-90Q45-33-24-45L-97-67Z','#fffdf7',4.5)
    p('M-88-73Q-60-94-18-90Q-35-61-72-68','#e8e4de',3)
    p('M42-145Q84-145 101-129L42-124Z','#ffc743',4)
    oval(21,-148,6,6,'#2b2421')
  })
  grain(c)
}

function Picture({ day, single = false }: { day?: Day; single?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = ref.current!.getContext('2d')!
    c.save()
    if (day) postcard(c,day)
    else seaside(c, single)
    c.restore()
  }, [day, single])
  return <canvas ref={ref} width={day ? 1400 : 1448} height={day ? 720 : 1086} aria-hidden="true"/>
}

function Sheet({ day, active, choose, restart, complete, mark }: Actions & { day: Day; complete: boolean; active: boolean; mark?: Bookmarks[Day] }) {
  const first = day === 1
  return <div inert={!active} aria-hidden={!active} className={'tide-day day-' + day + (mark ? ' bookmarked' : '')}>
    <svg className="tide-leaf" viewBox="0 0 660 668" aria-hidden="true" preserveAspectRatio="none"
      stroke="#382c24" strokeWidth="3.5" strokeLinejoin="round">
      <path fill="#fff4dc" d="M12 12Q90 6 198 10L332 9Q412 7 491 10L644 9Q655 8 652 22L654 227L651 356L653 526L651 647Q650 660 637 658L502 660Q332 655 227 660L20 658Q8 661 8 645L7 507L10 366L7 219L8 30Q7 17 12 12Z"/>
      <path fill={first ? '#cd6650' : '#629d95'} d="M10 12Q120 7 246 10L515 9L648 10Q657 10 652 42L652 72Q446 76 336 73L8 75L8 25Q7 16 10 12Z"/>
      <path fill="none" stroke="#ffeed2" strokeWidth="2" strokeDasharray="9 7" d="M18 61Q186 57 331 60L642 59"/>
      <path d="M48 83Q48 100 32 99M612 83Q613 102 630 101" fill="none" stroke="#c6a781" strokeWidth="2"/>
    </svg>
    <div className="tide-day-name">{first ? '第一天' : '第二天'}
      <span className="tide-seal">{complete ? '八关' : '宜去'}<br/>{complete ? '全通' : '赶海'}</span>
    </div>
    <div className="tide-print"><Picture day={day}/></div>
    {mark ? <Resume mark={mark} choose={choose} restart={restart}/> : <button onClick={() => choose(day)} aria-label={first ? '重玩第一天' : '开始第二天'}>
      <Brush>{first ? '再玩一次' : '去赶海'}</Brush>
    </button>}
  </div>
}

export function Calendar({ choose, home, turn, sound, finished, single, marks }: {
  single: boolean
  marks: Bookmarks
  finished: boolean
  sound: SoundProps
  choose: Choose; home: () => void; turn: () => void
}) {
  const [day, setDay] = useState<Day>((marks[1]?.at ?? 0) > (marks[2]?.at ?? 0) ? 1 : 2)
  const [confirm, setConfirm] = useState(false)
  function restart() { setConfirm(true) }
  function cancel() {
    setConfirm(false)
    requestAnimationFrame(() => book.current?.focus({ preventScroll: true }))
  }
  const start = useRef<number | null>(null)
  const book = useRef<HTMLElement>(null)
  function flip(to: Day) {
    if (single || day === to) return
    turn()
    setDay(to)
    book.current?.focus({ preventScroll: true })
  }
  return <><section inert={confirm} aria-hidden={confirm} ref={book} tabIndex={-1} data-entry className="tide-calendar" role="dialog" aria-label={single ? '接着玩第一天' : '赶海日历'}
    onKeyDown={e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return
      if (e.key === 'Escape') home()
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') flip(e.key === 'ArrowLeft' ? 1 : 2)
      else if (e.target === e.currentTarget && (e.key === 'Enter' || e.code === 'Space')) choose(day)
      else return
      e.preventDefault()
    }}>
    <Picture single={single}/>
    <SoundButton {...sound}/>
    <button className="tide-home" onClick={home}>回标题</button>
    {single ? <Resume single mark={marks[1]!} choose={choose} restart={restart}/> : <>
      <div className="tide-book" data-day={day}
        onPointerDown={e => {
          if (!e.isPrimary || e.button || (e.target as Element).closest('button')) return
          start.current = workX(e)
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerCancel={() => { start.current = null }}
        onPointerUp={e => {
          if (start.current === null || !e.isPrimary) return
          const dx = workX(e) - start.current
          start.current = null
          if (Math.abs(dx) > e.currentTarget.clientWidth * .13) flip(dx > 0 ? 1 : 2)
        }}>
        <Sheet day={2} restart={restart} mark={marks[2]} complete={finished} active={day === 2} choose={choose}/>
        <Sheet day={1} restart={restart} mark={marks[1]} complete active={day === 1} choose={choose}/>
        <svg className="tide-rings" viewBox="0 0 660 100" aria-hidden="true">
          {[67,132,264,396,528,593].map(x => <g key={x} transform={'translate('+ x +' 0)'} stroke="#382c24">
            <circle r="12" cy="70" fill="#533e33" strokeWidth="3"/>
            <path d="M-8 32C-11-3 11-4 5 42L3 69Q-1 78-8 69Q0 7-8 32Z" strokeWidth="3.4" fill="#ffe5b2"/>
          </g>)}
        </svg>
      </div>
      <button className={'tide-turn ' + (day === 2 ? 'prev' : 'next')} onClick={() => flip(day === 2 ? 1 : 2)}
        aria-label={day === 2 ? '翻到第一天' : '翻到第二天'}>
        <svg viewBox="0 0 140 90" aria-hidden="true">
          <path fill="#fff4dc" stroke="#372b23" strokeLinejoin="round" strokeWidth="4.5" d="M10 29Q53 29 76 26L74 6Q93 10 134 42L131 49L77 84L76 63Q39 66 11 62Q4 55 10 29Z"/>
          <path fill="none" stroke="#b49065" strokeWidth="3" d="M16 55L45 56M81 73L111 52"/>
        </svg>
        {day === 2 ? '第一天' : '第二天'}
      </button>
      <span aria-live="polite" className="tide-sr">{day === 2 ? (finished ? '第二天，八关全通' : '第二天，宜去赶海') : '第一天，八关全通'}</span>
    </>}
  </section>
  {confirm && <ConfirmRestart day={day} cancel={cancel} restart={() => choose(day, 'restart')}/>}
  </>
}
