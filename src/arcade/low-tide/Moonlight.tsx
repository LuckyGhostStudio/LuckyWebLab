import { useLayoutEffect, useRef } from 'react'
import { grain, item } from './art'
import { Round, dayTwoLast } from './game'
import { hermit } from './hermit'
import { pen, type Pen } from './shores'

// The last visitor on the pier is the carrier from Moon Reef.
function pier(c: Pen) {
  c.lineJoin = c.lineCap = 'round'
  const { stroke: p, oval, group: g } = pen(c, '#2c2632')
  const sky = c.createLinearGradient(0,0,0,620)
  sky.addColorStop(0, '#343e6b')
  sky.addColorStop(.64, '#777ba8')
  sky.addColorStop(1, '#f2b3a2')
  c.fillStyle = sky
  c.fillRect(0,0,1448,630)
  const stars = [[82,114],[183,66],[418,96],[546,52],[632,187],[1316,176],[932,104],[1154,87],[1393,307],[680,355],[942,310],[69,350]]
  for (const [i,[x,y]] of stars.entries()) {
    if (i%3) oval(x,y,3,3,'#f7e8c9')
    else g(x,y,1,() => p('M0-15Q1-1 10 0Q2 1 0 15Q-2 1-10 0Q-1-2 0-15Z','#fff0c7',0))
  }
  oval(805,212,116,116,'#fff0b317')
  oval(805,212,95,95,'#ffedb1',3.2,'#5b4e61')
  p('M672 247Q710 242 765 245M867 171Q905 173 946 168',undefined,5,'#fff1cc')
  p('M-5 551Q72 518 120 540L187 526Q223 516 291 555T464 598L646 610H-4Z','#605c78',3)
  p('M-5 586Q118 534 157 560T377 609H-4Z','#494968',3)
  for (const [x,y] of [[23,572],[67,565],[89,560],[129,564],[185,580],[220,582]]) oval(x,y,6,4,'#ffcf88')
  p('M-4 601Q216 607 436 601T870 604L1457 597V1090H-4Z','#406580',3.6)
  for (let i=0;i<22;i++) {
    g((i*337+54)%1448,635+(i*193)%425,.6+i%4*.3,() => p('M-27 0Q-10-3 0 0T29-1',undefined,3,'#a6ced666'))
  }
  for (const [x,y,s] of [[815,620,1],[780,641,.48],[850,657,.64],[794,681,.73],[776,704,.38],[832,713,.31],[744,737,.3]]) {
    g(x,y,s,() => p('M-102 0Q-62-5-17-1T96-3',undefined,7,'#fdddac'))
  }
  // One plank reaches out over the reflection.
  p('M691 953L800 951L797 1093L687 1092ZM1312 951L1400 953L1409 1092L1314 1094Z','#655364',5)
  p('M640 912L962 771L1460 779L1460 1004Q1188 1008 985 1002L642 1000Z','#90747a',5)
  p('M639 914L936 770L1468 762V924L1210 916L954 922Z','#ce9e88',5)
  p('M761 856L1012 852L1452 858M871 804L1166 810L1450 804M1076 917L1069 1003M783 929L944 933M1358 978L1448 974M681 967L745 965L763 957M804 849L872 846',undefined,3,'#564353')
  for (const x of [723,1160,1343]) oval(x,955,7,6,'#c89d85',3)
  oval(1213,810,235,28,'#64485477')
  girl(c)
  grain(c)
}

function girl(c: Pen) {
  const { stroke: p, oval, group: g } = pen(c, '#291f29')
  const hair = '#493737', skin = '#ffd6b4', red = '#cc5647', milk = '#ffedcf'
  // Folded arms, red striped sleeves and the two tied bunches.
  p('M927 764Q928 650 1066 636L1329 609Q1432 652 1474 767L1384 806L965 811Z',red,5)
  p('M942 711L987 730L980 750L934 730ZM1394 711L1430 686L1445 704L1404 733Z',milk,0)
  p('M956 591Q871 562 841 656L882 641L870 677Q923 674 959 625M1361 565Q1447 540 1475 628L1444 618L1451 649Q1412 643 1364 601Z',hair,5)
  p('M939 586L966 578L978 625L951 632ZM1348 566L1373 556L1385 599L1355 606Z',red,5)
  p('M967 609C864 480 982 332 1165 350Q1385 340 1372 559L1356 638L986 650Z',hair,5)
  p('M993 563C922 511 929 635 999 637Q1009 745 1179 759C1287 765 1332 701 1344 621C1403 620 1409 523 1343 555L1315 462L1036 480Z',skin,5)
  p('M966 587Q984 586 984 613M1374 574Q1352 574 1352 600',undefined,4)
  p('M973 491L988 594L1036 516L1046 560L1094 503L1117 565L1169 488L1202 549L1235 497L1285 554L1284 506L1342 582L1356 470L1287 407L1030 416Z',hair,5)
  p('M1036 607Q1077 643 1111 602M1207 598Q1246 634 1281 590',undefined,8)
  p('M1040 578L1084 574M1219 568L1261 567M1144 670Q1158 674 1172 667',undefined,4.6)
  for (const [x,y] of [[1043,645],[1286,634]]) {
    oval(x,y,26,12,'#ef9d88')
    g(x,y,1,() => p('M-8-6L-14 6M5-6L0 6M18-6L12 6',undefined,3,'#b36259'))
  }
  // Stitches follow the crown of the cap.
  p('M924 494C877 302 1078 233 1214 274Q1352 294 1377 483L1338 512Q1191 442 1004 528Z','#7aa697',6)
  p('M1107 268Q973 317 992 456M1049 303L1064 323M1022 332L1041 346M1005 365L1023 375M989 399L1010 405',undefined,3.6)
  p('M1320 488C1161 430 961 541 822 491Q758 468 871 443C1031 411 1199 421 1320 488Z','#8fb9a5',5.6)
  p('M1299 481Q1175 413 893 460',undefined,2.5,'#587668')
  p('M1038 715Q1117 678 1243 695L1327 696Q1393 695 1387 757Q1408 806 1320 810L1111 803L988 771Z',skin,5)
  p('M1007 711Q1050 704 1142 737Q1204 710 1243 751C1265 777 1241 808 1228 787Q1218 824 1196 795Q1181 823 1162 800Q937 854 958 752Q967 720 1007 711Z',skin,5)
  p('M1162 800Q1154 782 1165 768M1196 795L1193 766M1228 787L1220 761',undefined,4)
  // A sleepy passenger has found a warm perch.
  g(1117,277,1,() => {
    p('M-121-26Q-94-53-42-112Q12-161 74-102L157-86L129-70L158-68Q120-7 47-4Q-34-1-82 1Q-119-1-121-26Z','#fff5e5',5)
    p('M-26-82Q25-111 92-61Q49-25-6-39','#dcd7de',4)
    p('M-103-39C-159-160-38-168-24-100Q-23-48-48-40', '#fff5e5',5)
    p('M-41-69L6-49L-46-48Z','#f9bc4c',4)
    p('M-90-81Q-78-68-67-83',undefined,5)
  })
}

export function Moonlight() {
  const scene = useRef<HTMLCanvasElement>(null)
  const visitor = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    pier(scene.current!.getContext('2d')!)
    const c = visitor.current!.getContext('2d')!
    const { body, cargo } = new Round(dayTwoLast).crabs[0]
    // Two short walks, then hold the pose for the final notes. Draw only
    // the small moving layer. Its feet follow the edge of the plank.
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0
    function walk(now: number) {
      const elapsed = reduced ? 4 : (now - start) / 1000
      const step = (at: number) => Math.min(1, Math.max(0, (elapsed - at) / 1.25))
      const progress = .52 * step(.65) + .48 * step(2.53)
      body.time = progress * 2.5
      c.clearRect(0, 0, 330, 240)
      c.save()
      c.translate(115 + progress * 89, 100 - progress * 31)
      c.scale(1.72,1.72)
      c.translate(-body.x,-body.y)
      hermit(c,body,body.time,false)
      item(c,cargo,body.x,body.y - 2 * Math.abs(Math.sin(body.time * 13)))
      c.restore()
      if (progress < 1) raf = requestAnimationFrame(walk)
    }
    walk(start)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <>
    <canvas aria-hidden="true" className="tide-pier" width="1448" height="1086" ref={scene}/>
    <canvas aria-hidden="true" className="tide-visitor" width="330" height="240" ref={visitor}/>
    <svg className="tide-reflections" viewBox="0 0 1448 1086" aria-hidden="true" fill="#fff9df">
      <path d="M719 660Q743 654 788 658Q745 664 719 660Z"/>
      <path d="M843 634Q875 629 919 633Q875 637 843 634Z"/>
      <path className="tide-glint" d="M797 736Q798 760 816 763Q798 765 797 789Q794 765 774 763Q795 760 797 736Z"/>
    </svg>
  </>
}
