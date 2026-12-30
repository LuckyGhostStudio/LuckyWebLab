// Diagnostic runs. These compare particular tactics, not optimal times or player success rates.
import assert from 'node:assert/strict'
import { campaign, controls, createStage, stages } from './switchyard-campaign.mjs'
import { classic, relaxed } from '../src/arcade/switchyard/difficulty.ts'
import { fight } from './switchyard-routes.mjs'
import { room } from '../src/arcade/switchyard/bridge/stage.ts'
import { room as deck } from '../src/arcade/switchyard/anchor/deck.ts'
import { craneRoute } from './switchyard-viaduct-route.mjs'

const crane = new Map(craneRoute)
function practice(route, gun) {
  const r = createStage(route, true)
  if (r.winch) {
    r.camera = room
    Object.assign(r.player, { x: room + 150, support: 1 })
    r.bots.length = 0
    r.winch.resetCycle()
  }
  const boss = r.shaft ?? r.fleet ?? r.street ?? r.anchor ?? r.pilot
  boss?.startPractice(r)
  Object.assign(r.player, { weapon: gun[0], rapid: gun.endsWith('R') })
  return r
}

// React to attack phases rather than replaying the pulse gun's exact kill schedule.
function combat(route, gun) {
  const r = practice(route, gun),
    p = r.player
  let last = -100,
    face = -1,
    held = ''
  for (let t = 0; t < 3000 && !r.result; t++) {
    let k = ''
    if (r.winch) {
      const b = fight(r, last)
      if (b.jump) last = t
      k = (b.x === 1 ? 'd' : b.x === -1 ? 'a' : '') + (b.y ? 's' : '') + (b.jump ? 'k' : '')
    }
    if (r.rail) {
      const a = r.rail,
        m = a.interlock
      let x = a.units[1].hp ? -114 : a.units[2].hp ? 114 : a.units[0].x
      if (m.phase >= 68 && m.phase < 160) x = (Math.floor(m.time / 300) % 2 ? -1 : 1) * 96
      k = Math.abs(x - a.x) > 3 ? (a.x < x ? 'd' : 'a') : 's'
      if (a.incoming.some((b) => b.kind === 'cable' && b.z <= 65 && b.z >= 63)) k += 'k'
    }
    if (r.shaft) {
      const s = r.shaft,
        offset = gun[0] === 'F' ? 12 : 0
      let x = 200
      if (s.rings === 2 && !s.twin) x = s.vent ? 162 : s.valveX - offset
      if (s.rings === 1 && !s.diverted) x = 240 - offset
      k = Math.abs(x - p.x) > 1.3 ? (x < p.x ? 'a' : 'd') : 'w'
    }
    if (r.mill) {
      const m = r.mill,
        x = m.room.active?.x ?? 0
      k = Math.abs(x - m.x) > 2 ? (m.x < x ? 'd' : 'a') : ''
      if (t % 99 === 78) k += 'k'
      if (m.incoming.some((o) => o.kind === 'bolt' && o.z < 40) && !m.jump) k += 's'
    }
    if (r.fleet) {
      const f = r.fleet
      k = crane.get(t) ?? held
      if (f.brake) {
        const q = f.pulse
        k = q >= 24 && q < 48 ? 'd' : q >= 101 && q < 125 ? 'a' : q === 125 ? 'd' : q === 217 ? 'sk' : 's'
      }
    }
    if (r.street) {
      const v = r.street,
        a = v.pressure
      if ((a?.kind === 'jet' && a.age === 80) || (a?.kind === 'wave' && a.x - p.x < 51 && a.x > p.x + 46))
        k = 'k'
      else if (
        r.bullets.some(
          (b) => b.hostile && b.x - p.x < 20 && b.x > p.x - 7 && Math.abs(b.y - (p.y - 14)) <= 11,
        )
      )
        k = 's'
      else if (p.support >= 0 && v.raised && !a && t - last > 58) k = 'k'
      if (k === 'k') last = t
    }
    if (r.anchor) {
      const a = r.anchor
      if (face !== a.side) {
        k = a.side ? 'd' : 'a'
        face = a.side
      }
      if ((p.x < deck + 235 ? a.side === 0 : a.side === 1) && a.phase === 48) k += 'k'
      if (a.raised && a.phase === 18) k += 'k'
    }
    if (r.pilot) {
      const h = r.pilot
      if (h.phase === 108 && !h.high) k = 'k'
      if (h.high && h.phase >= 107 && h.phase < 143) k = 's'
    }
    held = k
    r.step(controls(k))
    assert.equal(p.lives, 3, route + ' ' + gun + ' hit at ' + r.tick)
    if (r.finish || r.pilot?.clearing || r.winch?.phase === 'depart' || r.rail?.shift || r.mill?.room.shift)
      return r.tick
  }
  throw Error(route + ' ' + gun + ' timed out')
}

// Probe one vertical shot with a lit attachment, at a fixed distance from the muzzle.
function valveHit(gun, offset) {
  const r = practice('shaft', gun),
    s = r.shaft
  s.rings = 2
  s.pump.hp = 18
  r.player.x = s.valveX + offset
  for (let t = 0; t < 22 && !s.diverted; t++) r.step({ ...controls('w'), fire: t === 0 })
  return s.diverted
}

const guns = ['P', 'M', 'S', 'L', 'F', 'PR', 'MR', 'SR', 'LR', 'FR']
console.log('Frames until defeat of boss', ...guns)
for (const [route, name] of stages(false)) console.log(name, ...guns.map((g) => combat(route, g)))
for (const offset of [0, -12])
  console.log('Valve hit, horizontal offset', offset, ...guns.map((g) => Number(valveHit(g, offset))))

// Shift a single jump without moving any other input. Stop after three seconds
// to limit the influence of actions later in the recording.
const compare = process.argv.includes('--compare-modes')
const compareProtection = process.argv.includes('--compare-protection')
const touch = compare || compareProtection || process.argv.includes('--touch')
function recording(edges, frames) {
  let j = 0,
    k = ''
  const base = Array.from({ length: frames }, (_, t) => {
    if (edges[j]?.[0] === t) k = edges[j++][1]
    return { ...controls(k), touch }
  })
  const jumps = base.flatMap((b, t) => (b.jump ? [t] : []))
  return { base, jumps }
}

// Keep all other relaxed rules unchanged. Count second losses only until
// the longer protection would expire, regardless of the timing being tested.
function recovery({ route, edges, before, frames, name }, protection) {
  const { base, jumps } = recording(edges, frames)
  let samples = 0, hits = 0, repeats = 0
  for (const at of jumps) {
    for (const delta of [-6, 6, -9, 9]) {
      if (at + delta < 0 || at + delta >= frames) continue
      samples++
      const r = createStage(route)
      r.rules = { ...relaxed, protection, lifeBoxes: false }
      Object.assign(r.player, before)
      let stop = at + 180
      for (let t = 0; t < Math.min(stop, frames) && !r.result; t++) {
        const cmd = base[t]
        const lives = r.player.lives
        r.step(t === at || t === at + delta ? { ...cmd, jump: t !== at } : cmd)
        if (r.player.lives === lives) continue
        if (lives < before.lives) {
          repeats++
          break
        }
        hits++
        stop = t + r.player.respawn + relaxed.protection
      }
    }
  }
  console.log(name, { protection: protection || 'classic', samples, hits, repeats })
}

function timing({ route, edges, before, frames, name }, rules = classic) {
  const { base, jumps } = recording(edges, frames)
  for (const delta of compare ? [-6, 6] : [-6, 6, -9, 9]) {
    const eligible = jumps.filter((t) => t + delta >= 0 && t + delta < frames)
    const loss = []
    for (const at of eligible) {
      const r = createStage(route)
      r.rules = rules
      Object.assign(r.player, before)
      for (let t = 0; t < Math.min(frames, at + 180) && !r.result; t++) {
        const cmd = base[t]
        r.step(t === at || t === at + delta ? { ...cmd, jump: t !== at } : cmd)
        if (r.player.lives < before.lives) {
          loss.push(at)
          break
        }
      }
    }
    console.log(name, delta, loss.length + '/' + eligible.length, loss.join(','))
  }
}
if (compareProtection) {
  for (const trip of campaign(false, true)) {
    if (trip.route !== 'street' && trip.route !== 'anchor') continue
    for (const protection of [classic.protection, relaxed.protection]) recovery(trip, protection)
  }
} else if (compare) {
  // Use the same equipment and inputs only where the reference recording
  // survives in both modes. Earlier deaths would distort later jump counts.
  const reference = campaign().filter(({ route }) => route === 'street' || route === 'anchor')
  for (const rules of [classic, relaxed]) {
    console.log(rules === classic ? 'Classic' : 'Relaxed')
    for (const stage of reference) timing(stage, rules)
  }
} else if (process.argv.includes('--jumps')) {
  for (const r of campaign()) timing(r)
  timing(campaign(true).find((r) => r.route === 'street'))
}
