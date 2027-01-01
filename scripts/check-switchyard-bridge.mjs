import { pilotRoute, helmRoute } from './switchyard-pilot-route.mjs'
import { anchorRoute, drumsRoute } from './switchyard-anchor-route.mjs'
import {boilerRoute,directRoute,furnaceRoute} from './switchyard-boiler-route.mjs'
import { shaftRoute, pumpRoute } from './switchyard-shaft-route.mjs'
import { canalRoute, roofRoute, valveRoute } from './switchyard-street-route.mjs'
import { viaductRoute, cabinRoute, craneRoute } from './switchyard-viaduct-route.mjs'
import { trainRoute } from './switchyard-station-route.mjs'
import { bridgeRoute, waterRoute, tourJumps } from './switchyard-routes.mjs'
// The shipping bundle is served to the test page from disk, with the network disabled.
import { chromium, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const browser = await chromium.launch(
  existsSync('/usr/bin/chromium') ? { executablePath: '/usr/bin/chromium' } : {},
)
const file = process.env.BRIDGE_FILE
const review = process.env.BRIDGE_REVIEW === '1'
const host = 'https://trial.localhost/rust-sea-bridge/'
const errors = []
const output = process.env.BRIDGE_SHOTS
const art = process.env.BRIDGE_ART
const fine = art === 'fine' || art === 'depth'
async function noHints(p) {
  await expect(p.locator('#notice')).toBeEmpty()
  for (const id of ['notice', 'keys', 'touchHelp']) await expect(p.locator('#' + id)).toBeHidden()
}
async function pageFor(width, height, mobile = false, yard = false) {
  const p = await browser.newPage({
    offline: true,
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
  })
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.route('**/*', (route) => {
    const url = route.request().url()
    if (file || !url.startsWith(host)) {
      errors.push(url)
      return route.abort()
    }
    const asset = url.slice(host.length).split(/[?#]/)[0] || 'index.html'
    return route.fulfill({ path: join(review ? 'offline/rust-sea-review' : 'offline/rust-sea-bridge', asset) })
  })
  const clock = (precise) => {
    // Inspect scheduled sounds in the test page only. The game has no
    // playback or debug API on window.
    const log = (window.mix = { started: [], stopped: [], decoded: [], reflections: 0, air: [], levels: [] })
    const automate = AudioParam.prototype.setTargetAtTime
    AudioParam.prototype.setTargetAtTime = function (value, ...rest) {
      if (this === log.wind) log.air.push(value)
      if (this === log.wash) log.levels.push(value)
      return automate.call(this, value, ...rest)
    }
    const ramps = new WeakMap()
    const ramp = AudioParam.prototype.linearRampToValueAtTime
    AudioParam.prototype.linearRampToValueAtTime = function (value, ...rest) {
      ramps.set(this, value)
      return ramp.call(this, value, ...rest)
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...rest) {
      if (node === this.context.destination) log.master = this
      if (this instanceof GainNode && node === log.master && !log.effects) log.effects = this
      if (this instanceof GainNode && node instanceof BiquadFilterNode) {
        if (!log.music) log.music = this
        else if (!log.ambient) log.ambient = this
      }
      if (this instanceof GainNode && node === log.music) log.trackGain = ramps.get(this.gain)
      if (this instanceof GainNode && node === log.effects && log.shotGains)
        log.shotGains.push(ramps.get(this.gain))
      if (node instanceof DelayNode) log.reflections++
      if (
        this instanceof AudioBufferSourceNode &&
        Math.round(this.buffer?.duration) === 10 &&
        node instanceof GainNode
      )
        log.wind = node.gain
      if (this instanceof AudioBufferSourceNode && Math.round(this.buffer?.duration) === 11 && node instanceof GainNode)
        log.wash = node.gain
      return connect.call(this, node, ...rest)
    }
    const decode = BaseAudioContext.prototype.decodeAudioData
    BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
      const buffer = await decode.call(this, bytes)
      log.decoded.push(buffer.duration)
      return buffer
    }
    const play = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (Math.round(this.buffer.duration) === 47) log.loopStart = this.loopStart
      if (this.buffer.duration > 2) {
        const length = Math.round(this.buffer.duration)
        log.started.push([length, this.loop])
        this.addEventListener('ended', () => log.stopped.push(length))
      }
      return play.apply(this, args)
    }
    let now = 0,
      queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.advance = (n) => {
      // Avoid losing a simulation step to floating point roundoff at input edges.
      if (precise && now === 0) now = 0.001
      while (n > 0) {
        const ticks = Math.min(4, n)
        n -= ticks
        now += (1000 / 60) * ticks
        const work = queue
        queue = []
        for (const fn of work) fn(now)
      }
    }
    Object.defineProperty(performance, 'now', { value: () => now })
  }
  const url = new URL(host)
  if (yard) url.searchParams.set('route', yard === true ? 'yard' : yard)
  if (art) url.searchParams.set('art', art)
  if (file) {
    // Managed Chrome blocks file: navigation. Load the exact export without a base URL.
    await p.evaluate(clock, !!process.env.BRIDGE_CAMPAIGN || !!process.env.BRIDGE_REVIVAL || yard === 'pilot' || yard === 'helm' || yard === 'anchor' || yard === 'drums' || yard === 'boiler' || yard === 'furnace' || yard === 'pump' || yard === 'shaft' || yard === 'street' || yard === 'valve')
    await p.setContent(await readFile(file, 'utf8'), { timeout: 30000 })
    await expect(p.locator('script[src],link[rel=stylesheet]')).toHaveCount(0)
    expect(
      await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((e) => !e.name.startsWith('data:'))
          .map((e) => e.name),
      ),
    ).toEqual([])
  } else {
    await p.addInitScript(
      clock,
      !!process.env.BRIDGE_CAMPAIGN || !!process.env.BRIDGE_REVIVAL || yard === 'pilot' || yard === 'helm' || yard === 'anchor' || yard === 'drums' || yard === 'boiler' || yard === 'furnace' || yard === 'pump' || yard === 'shaft' || yard === 'street' || yard === 'valve' || yard === 'station' || yard === 'viaduct' || yard === 'crane',
    )
    await p.goto(url.href)
  }
  await expect(p.locator('#loading')).toHaveCount(0)
  await expect(p.locator('canvas')).toHaveAttribute('width', fine ? '960' : '480')
  await expect(p.locator('canvas')).toHaveAttribute('height', fine ? '540' : '270')
  // Older recordings use classic projectile and warning timings.
  if (mobile && !process.env.BRIDGE_ASSIST && process.env.BRIDGE_CAMPAIGN !== 'easy')
    await p.locator('#classic').tap()
  return p
}
const step = (p, n) => p.evaluate((n) => window.advance(n), n)
const state = (p, s) => expect(p.locator('main')).toHaveAttribute('data-mode', s)
const shot = async (p, id) => {
  if (output) await p.screenshot({ path: join(output, id + '.png') })
}
// Check actual hit targets, including buttons outside the frame in portrait.
async function checkMenu(p) {
  const blocked = await p.locator('button:visible').evaluateAll((buttons) =>
    buttons
      .filter((button) => {
        const r = button.getBoundingClientRect()
        return (
          r.left < 0 ||
          r.top < 0 ||
          r.right > innerWidth ||
          r.bottom > innerHeight ||
          !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
      })
      .map((button) => button.id),
  )
  expect(blocked).toEqual([])
}
// A CSS family name alone cannot tell us if a platform silently fell back.
async function checkResultsFont(p) {
  await p.evaluate(() => document.fonts.ready)
  const client = await p.context().newCDPSession(p)
  try {
    await client.send('DOM.enable')
    await client.send('CSS.enable')
    const { root } = await client.send('DOM.getDocument')
    for (const selector of ['#elapsed', '#destroyed', '#remaining']) {
      const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector })
      const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId })
      expect(fonts).toMatchObject([{ postScriptName: 'DejaVuSansMono-Bold', isCustomFont: true }])
    }
  } finally {
    await client.detach()
  }
}
const progress = (p) => p.locator('#progress').getAttribute('style')

const motion = (p, s) => expect(p.locator('main')).toHaveAttribute('data-motion', s)
const bridge = (p, s) => expect(p.locator('main')).toHaveAttribute('data-bridge', s)
async function keys(p, down) {
  for (const key of ['d', 'j']) await p.keyboard[down ? 'down' : 'up'](key)
}
async function clear(p, upper) {
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('抵达绞盘室')
  await expect(p.locator('#weapon')).toHaveText(upper ? '散射枪' : '脉冲枪')
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(3)
}
// Record input edges at 60 Hz. Use in-game controls and the unmodified shipping bundle.
// Read only visible combat phases. A gun breaking before it fires skips its attack.
async function fightBoss(p, controls, suffix) {
  let last = '',
    age = 0,
    lastJump = -80,
    heading = 'right'
  const seen = new Set()
  const frames = { ready: 12, mark: 8, flight: 16, blast: 8, tension: 12, wire: 12, wind: 48, roll: 24 }
  for (let tick = 0; tick < 1800; tick += 4) {
    const phase = await p.locator('#cabinet').getAttribute('data-phase')
    if (phase === 'depart') break
    age = phase === last ? age + 4 : 0
    last = phase
    if (!seen.has(phase) && frames[phase] === age) {
      seen.add(phase)
      await shot(p, ({ ready: 'arrival', flight: 'mortar' }[phase] || phase) + suffix)
    }
    let dir = 'right'
    if (phase === 'mark' && age >= 16) dir = 'left'
    if (phase === 'flight' || phase === 'blast') dir = 'hold'
    if (phase === 'tension' || phase === 'wire') dir = 'down'
    if (heading !== dir) {
      await controls(dir)
      heading = dir
    }
    const canJump = dir === 'right' && !(phase === 'wind' && age > 20) && !(phase === 'roll' && age < 8)
    if (tick - lastJump === 8) await controls('release')
    if (canJump && tick - lastJump >= 56) {
      await controls('jump')
      lastJump = tick
    }
    await step(p, 4)
  }
  await expect(p.locator('#cabinet')).toHaveAttribute('data-phase', 'depart')
  for (const attack of ['tension', 'mark', 'blast', 'roll']) expect([...seen]).toContain(attack)
  expect([...seen].indexOf('tension')).toBeLessThan([...seen].indexOf('mark'))
}
async function fullStage(p, upper, controls, suffix) {
  const actions = []
  const route = upper ? bridgeRoute : waterRoute
  const { arrival } = route
  for (const tick of route.jumps) {
    actions.push([tick - 1, 'jump'], [tick + 6, 'release'])
  }
  for (const [from, until] of route.ducks) {
    actions.push([from - 1, 'down'], [until - 1, 'right'])
  }
  if (!upper) actions.push([waterRoute.dive[0] - 1, 'dive'], [waterRoute.dive[1] - 1, 'rise'])
  const offset = upper ? 0 : 56
  const shots = [
    ...(!upper
      ? [
          [258, 'water-lock'],
          [285, 'incoming'],
        ]
      : []),
    [363 + offset, 'lock-on'],
    [420 + offset, 'crossfire'],
    [810 + offset, 'bow'],
    [1110 + offset, 'ship'],
    [1340 + offset, 'sentry'],
    [1410 + offset, 'prone'],
    [1940 + offset, 'overlook'],
    [1525 + offset, 'freight'],
    [1560 + offset, 'vault-crate'],
    [1630 + offset, 'propeller'],
    [1690 + offset, 'warning-roller'],
    [1735 + offset, 'roller'],
    [2175 + offset, 'cable'],
    [2330 + offset, 'fan'],
    [2490 + offset, 'exhaust'],
    [2670 + offset, 'pipes'],
    [2850 + offset, 'threshold'],
  ]
  for (const [tick, name] of shots)
    actions.push([
      tick,
      async () => {
        await noHints(p)
        await shot(p, name + suffix)
      },
    ])
  let last = 0
  for (const [tick, action] of actions.sort((a, b) => a[0] - b[0])) {
    await step(p, tick - last)
    last = tick
    if (typeof action === 'function') await action()
    else await controls(action)
  }
  await step(p, arrival + 3 - last)
  await fightBoss(p, controls, suffix)
  await step(p, 16)
  await shot(p, 'release-car' + suffix)
  await step(p, 54)
  await shot(p, 'shutter' + suffix)
  await step(p, 40)
  await shot(p, 'board' + suffix)
  await step(p, 40)
  await shot(p, 'train' + suffix)
  await step(p, 62)
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('拆船滩突破')
  await expect(p.locator('#weapon')).toHaveText(upper ? '散射枪' : '脉冲枪')
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
  await expect(p.locator('#primary')).toContainText('再玩一次')
  await expect(p.locator('#remaining')).toHaveText('8')
  await expect(p.locator('#elapsed')).toHaveText(/^\d+\.\ds$/)
  await expect(p.locator('#hud')).toBeHidden()
  await expect(p.locator('#stage')).toBeHidden()
  await checkResultsFont(p)
  await shot(p, 'breakthrough' + suffix)
  await checkMenu(p)
  const record = await p.locator('#summary').innerText()
  const pixels = () => p.locator('canvas').evaluate((el) => el.toDataURL())
  const arrivalImage = await pixels()
  await step(p, 120)
  const movingImage = await pixels()
  expect(movingImage).not.toBe(arrivalImage)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await step(p, 18)
  expect(await pixels()).toBe(movingImage)
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  expect(await p.locator('#summary').innerText()).toBe(record)
  console.log('Full stage', suffix, await p.locator('#summary').textContent())
}
async function changeWeapons(p, control, suffix) {
  const taps = tourJumps
  let elapsed = 0
  const check = async (at, weapon, tag) => {
    await step(p, at - elapsed)
    elapsed = at
    await expect(p.locator('#weapon')).toHaveText(weapon)
    await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
    await shot(p, tag + '-' + suffix)
  }
  for (const tick of taps) {
    if (tick === 107) {
      await check(50, '脉冲枪', 'blast')
      await check(103, '脉冲枪', 'box')
    }
    if (tick === 205) await check(176, '机枪', 'machine')
    if (tick === 369) {
      await check(260, '散射枪', 'pickup')
      await expect(p.locator('#cabinet')).toHaveAttribute('data-equip', '')
      await noHints(p)
      await check(280, '散射枪', 'spread')
      await expect(p.locator('#cabinet')).not.toHaveAttribute('data-equip', '')
      await check(322, '散射枪', 'drop')
    }
    if (tick === 427) await check(426, '螺旋火球', 'fireball')
    if (tick === 600) {
      await check(509, '螺旋火球', 'drone')
      await check(581, '螺旋火球', 'rapid')
      await expect(p.locator('#weapon')).toHaveAttribute('data-rapid', '')
    }
    if (tick === 700) await check(638, '螺旋火球', 'flyby')
    await step(p, tick - elapsed - 1)
    await control(true)
    await step(p, 6)
    await control(false)
    elapsed = tick + 5
  }
  await check(770, '激光枪', 'laser')
  await expect(p.locator('#weapon')).toHaveAttribute('data-rapid', '')
  console.log('Five guns and rapid fire', suffix)
}
async function keyboardStage() {
  const stage = await pageFor(1120, 630, false, 'stage')
  await expect(stage.locator('#primary')).toContainText('开始游戏')
  await expect(stage.locator('#station')).toContainText('拆船滩')
  await expect(stage.locator('#home')).toBeHidden()
  await shot(stage, 'stage-title')
  expect(await stage.evaluate(() => !!window.mix.master)).toBe(false)
  await stage.locator('#primary').click()
  await expect.poll(() => stage.evaluate(() => window.mix.decoded.length)).toBe(2)
  await step(stage, 3)
  const volume = () => stage.evaluate(() => window.mix.master.gain.value)
  const soundState = () => stage.evaluate(() => window.mix.master.context.state)
  await stage.locator('#audio').click()
  await expect.poll(volume).toBeLessThan(0.001)
  await stage.locator('#audio').click()
  await expect.poll(volume).toBeGreaterThan(0.99)
  await stage.keyboard.press('Escape')
  await expect.poll(soundState).toBe('suspended')
  await stage.keyboard.press('Escape')
  await expect.poll(soundState).toBe('running')
  expect(await stage.evaluate(() => window.mix.started)).toEqual([
    [26, true],
    [8, true],
  ])
  await stage.keyboard.press('r')
  await keys(stage, true)
  await fullStage(
    stage,
    false,
    async (action) => {
      const keyboard = stage.keyboard
      if (action === 'dive') await keyboard.down('s')
      if (action === 'rise') await keyboard.up('s')
      if (action === 'jump') await keyboard.down('k')
      if (action === 'release') await keyboard.up('k')
      if (['down', 'right', 'hold', 'left'].includes(action)) {
        for (const key of ['a', 'd', 's']) await keyboard.up(key)
        if (action !== 'hold') await keyboard.down({ left: 'a', right: 'd', down: 's' }[action])
      }
    },
    '-keys',
  )
  await keys(stage, false)
  expect(await stage.evaluate(() => window.mix.started)).toEqual([
    [26, true],
    [8, true],
    [26, true],
    [8, true],
    [11, true],
    [3, false],
  ])
  await expect.poll(() => stage.evaluate(() => window.mix.stopped.includes(11))).toBe(true)
  expect(await stage.evaluate(() => window.mix.decoded.length)).toBe(4)
  if (file) {
    const rapid = await stage.locator('#weapon').getAttribute('data-rapid')
    await stage.locator('#next').click()
    await step(stage, 3)
    await expect(stage.locator('#cabinet')).toHaveAttribute('data-rail', 'arrival')
    await expect(stage.locator('#weapon')).toHaveText('脉冲枪')
    expect(await stage.locator('#weapon').getAttribute('data-rapid')).toBe(rapid)
    await stage.keyboard.press('r')
    await step(stage, 3)
    await expect(stage.locator('#weapon')).not.toHaveAttribute('data-rapid', '')
    await stage.locator('#pause').click()
    await stage.locator('#home').click()
    await stage.locator('#stage').click()
    console.log('Through to station and back OK')
  }
  await stage.keyboard.press('r')
  await step(stage, 3)
  await expect(stage.locator('#cabinet')).toHaveAttribute('data-phase', 'idle')
  await bridge(stage, 'intact')
  await expect.poll(() => stage.evaluate(() => window.mix.stopped.includes(3))).toBe(true)
  console.log('Music, sea, mute, pause, boss switch, clear and retry OK')
  await stage.close()
}
async function onlineChecks() {
  const boss = await pageFor(1120, 630, false, 'boss')
  await expect(boss.locator('#primary')).toContainText('关底练习')
  await shot(boss, 'boss-title')
  await boss.locator('#primary').click()
  const phase = async (name) => expect(boss.locator('#cabinet')).toHaveAttribute('data-phase', name)
  if (!fine) {
    // Only the connecting rod and cranks move inside this sample. Compare
    // the actual pixels so the pause overlay cannot conceal a running motor.
    const gearPixels = () =>
      boss
        .locator('canvas')
        .evaluate((canvas) =>
          Array.from(canvas.getContext('2d').getImageData(267, 183, 52, 26).data).join(','),
        )
    await step(boss, 4)
    const initial = await gearPixels()
    await step(boss, 22)
    const running = await gearPixels()
    expect(running === initial).toBe(false)
    await boss.keyboard.press('Escape')
    await state(boss, 'paused')
    await step(boss, 90)
    expect((await gearPixels()) === running).toBe(true)
    await boss.keyboard.press('Escape')
    await step(boss, 15)
    expect((await gearPixels()) === running).toBe(false)
    await boss.keyboard.press('r')
    console.log('Drive moves, stops during pause, and resumes')
  }
  await keys(boss, true)
  await step(boss, 70)
  await phase('tension')
  await shot(boss, 'boss-tension')
  await boss.keyboard.up('d')
  await boss.keyboard.down('s')
  await step(boss, 56)
  await phase('wire')
  await shot(boss, 'boss-wire')
  await step(boss, 44)
  await phase('mark')
  await boss.keyboard.up('s')
  await boss.keyboard.down('a')
  await step(boss, 33)
  await phase('flight')
  await boss.keyboard.up('a')
  await step(boss, 47)
  await boss.keyboard.down('d')
  await step(boss, 105)
  await phase('roll')
  await boss.keyboard.press('k')
  await step(boss, 135)
  await phase('mark')
  await noHints(boss)
  await shot(boss, 'boss-front')
  await boss.keyboard.up('d')
  await boss.keyboard.down('a')
  await step(boss, 32)
  await boss.keyboard.up('a')
  await step(boss, 34)
  await phase('blast')
  await shot(boss, 'boss-retreat')
  await step(boss, 25)
  await boss.keyboard.down('d')
  await boss.keyboard.down('w')
  await step(boss, 48)
  await shot(boss, 'boss-return')
  await expect(boss.locator('#lives use:not(.empty)')).toHaveCount(8)
  await boss.keyboard.up('w')
  await keys(boss, false)
  await boss.keyboard.press('r')
  await step(boss, 108)
  await shot(boss, 'hurt')
  await step(boss, 6)
  await expect(boss.locator('#lives use:not(.empty)')).toHaveCount(7)
  await boss.keyboard.press('r')
  await step(boss, 3)
  await expect(boss.locator('#lives use:not(.empty)')).toHaveCount(8)
  await expect(boss.locator('#cabinet')).toHaveAttribute('data-phase', 'ready')
  await step(boss, 2400)
  await state(boss, 'lost')
  await expect
    .poll(() => boss.evaluate(() => window.mix.stopped.length === window.mix.started.length))
    .toBe(true)
  expect(await boss.evaluate(() => window.mix.started.some(([length]) => length === 11))).toBe(true)
  await expect(boss.locator('#remaining')).toHaveText('0')
  await expect(boss.locator('#primary')).toContainText('再试一次')
  await checkResultsFont(boss)
  await shot(boss, 'boss-defeat')
  await boss.locator('#home').click()
  await state(boss, 'start')
  await expect(boss.locator('#title')).toHaveText('锈海快线')
  await expect(boss.locator('#summary')).toBeHidden()
  await expect(boss.locator('#primary')).toContainText('关底练习')
  await boss.locator('#stage').click()
  await step(boss, 5)
  await expect(boss.locator('#cabinet')).toHaveAttribute('data-phase', 'idle')
  await bridge(boss, 'intact')
  await boss.close()
  const tour = await pageFor(1120, 630, false, 'stage')
  await tour.locator('#primary').click()
  await keys(tour, true)
  await changeWeapons(tour, (press) => tour.keyboard[press ? 'down' : 'up']('k'), 'keys')
  await keys(tour, false)
  await tour.keyboard.press('r')
  await step(tour, 3)
  await expect(tour.locator('#weapon')).toHaveText('脉冲枪')
  await expect(tour.locator('#weapon')).not.toHaveAttribute('data-rapid', '')
  await tour.close()
  await keyboardStage()
  const p = await pageFor(1120, 630)
  await shot(p, 'start')
  await p.locator('#primary').click()
  await keys(p, true)
  await step(p, 165)
  await bridge(p, 'warning')
  await shot(p, 'warning')
  await step(p, 27)
  await bridge(p, 'open')
  await shot(p, 'collapse')
  await step(p, 12)
  await p.keyboard.press('k')
  await step(p, 22)
  await shot(p, 'jump')
  await step(p, 34)
  await shot(p, 'fan')
  await expect(p.locator('#weapon')).toHaveText('散射枪')
  await step(p, 103)
  await shot(p, 'fight')
  await step(p, 190)
  await shot(p, 'gate')
  await step(p, 130)
  await clear(p, true)
  await keys(p, false)
  await shot(p, 'clear')
  await p.keyboard.press('r')
  await step(p, 2)
  await bridge(p, 'intact')
  await keys(p, true)
  await step(p, 200)
  await p.keyboard.up('j')
  await step(p, 58)
  await motion(p, 'swim')
  await shot(p, 'swim')
  await p.keyboard.down('s')
  await step(p, 35)
  await motion(p, 'dive')
  await shot(p, 'dive')
  const mark = await progress(p)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  await state(p, 'paused')
  await step(p, 80)
  expect(await progress(p)).toBe(mark)
  await shot(p, 'pause')
  await keys(p, false)
  await p.keyboard.up('s')
  await p.locator('#primary').click()
  await keys(p, true)
  await p.keyboard.down('s')
  await step(p, 58)
  await motion(p, 'ramp')
  await shot(p, 'ramp')
  await p.keyboard.up('s')
  await step(p, 350)
  await clear(p, false)
  await keys(p, false)
  await p.locator('#primary').click()
  await keys(p, true)
  await step(p, 202)
  await p.keyboard.up('j')
  await step(p, 103)
  await motion(p, 'respawn')
  await step(p, 33)
  await bridge(p, 'open')
  await motion(p, 'land')
  await step(p, 330)
  await state(p, 'lost')
  await keys(p, false)
  await p.locator('#primary').click()
  await step(p, 3)
  await bridge(p, 'intact')
  await p.close()
  console.log('Keyboard routes, pause, respawn, defeat and restart OK')

  const q = await pageFor(1120, 630, false, true)
  await expect(q.locator('#primary')).toContainText('货台试战')
  await q.locator('#primary').click()
  await keys(q, true)
  await step(q, 41)
  await shot(q, 'pair')
  await step(q, 214)
  await expect(q.locator('#cabinet')).toHaveAttribute('data-turret', '2')
  await shot(q, 'hit')
  await step(q, 19)
  await expect(q.locator('#cabinet')).toHaveAttribute('data-turret', '0')
  await shot(q, 'destroyed')
  let tick = 274
  async function advanceTo(next, name) {
    await step(q, next - tick)
    tick = next
    if (name) await shot(q, name)
  }
  await advanceTo(458, 'hatch')
  await advanceTo(472, 'round')
  for (const input of [483, 649, 810, 917, 1064, 1152, 1274]) {
    if (input === 649) await advanceTo(622, 'guard')
    if (input === 810) await advanceTo(796, 'saw')
    await advanceTo(input - 1)
    await q.keyboard.press('k')
    if (input === 810) await advanceTo(832, 'vault')
  }
  await advanceTo(1530)
  await clear(q, false)
  await keys(q, false)
  await q.locator('#primary').click()
  await keys(q, true)
  await step(q, 204)
  await q.keyboard.press('k')
  await step(q, 120)
  await expect(q.locator('#weapon')).toHaveText('散射枪')
  await step(q, 800)
  await state(q, 'lost')
  await keys(q, false)
  await q.locator('#home').click()
  await q.locator('#variant').click()
  await state(q, 'playing')
  await step(q, 2) // data attributes are published by the next rendered frame
  await expect(q.locator('#cabinet')).toHaveAttribute('data-turret', '3')
  expect(new URL(q.url()).searchParams.has('route')).toBe(false)
  expect(new URL(q.url()).searchParams.get('art')).toBe(art || null)
  await q.close()
  console.log('Gun damage, yard jump route, switch back OK')

  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [320, 568],
    [740, 360],
    [640, 320],
    [568, 320],
    [932, 430],
  ]) {
    const p = await pageFor(w, h, true)
    await shot(p, 'title-' + w)
    await checkMenu(p)
    await p.locator('#primary').tap()
    await manualMode(p)
    const touch = await p.context().newCDPSession(p)
    const send = (type, points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    const targets = []
    for (const [id, name] of ['pad', 'fire', 'jump'].entries()) {
      const r = await p.locator('#' + name).boundingBox()
      expect(r.x >= 0 && r.y >= 0 && r.x + r.width <= w + 1 && r.y + r.height <= h + 1).toBeTruthy()
      targets.push({ x: r.x + r.width * (id ? 0.5 : 0.84), y: r.y + r.height * 0.5, id })
    }
    const [pad, fire, jump] = targets
    const press = async () => {
      await send('touchStart', [pad])
      await send('touchStart', [pad, fire])
    }
    await press()
    await step(p, 204)
    await send('touchStart', [pad, fire, jump])
    await step(p, 22)
    await send('touchEnd', [jump])
    await shot(p, 'jump-' + w)
    await step(p, 460)
    await send('touchEnd', [])
    await clear(p, true)
    await p.locator('#primary').tap()
    await press()
    await step(p, 200)
    await send('touchEnd', [fire])
    await step(p, 63)
    await motion(p, 'swim')
    await shot(p, 'swim-' + w)
    const down = { ...pad, y: pad.y + (await p.locator('#pad').boundingBox()).height * 0.28 }
    await send('touchMove', [down])
    await expect.poll(() => p.locator('#stick').evaluate((el) => el.style.transform)).not.toContain(', 0%)')
    await step(p, 39)
    await motion(p, 'dive')
    await shot(p, 'dive-' + w)
    await step(p, 78)
    await motion(p, 'land')
    await send('touchStart', [down, fire])
    await send('touchMove', [pad, fire])
    await expect.poll(() => p.locator('#stick').evaluate((el) => el.style.transform)).toContain(', 0%)')
    await step(p, 90)
    await shot(p, 'walk-' + w)
    await step(p, 250)
    await shot(p, 'done-' + w)
    await send('touchEnd', [])
    await clear(p, false)
    if (w === 844 || w === 390) {
      await p.locator('#home').tap()
      await p.locator('#variant').tap()
      await press()
      await step(p, 273)
      await expect(p.locator('#cabinet')).toHaveAttribute('data-turret', '0')
      await shot(p, 'destroyed-' + w)
      const rect = await p.locator('#pad').boundingBox()
      const prone = { ...pad, x: rect.x + rect.width * 0.5, y: rect.y + rect.height * 0.84 }
      await step(p, 185)
      await shot(p, 'hatch-' + w)
      await step(p, 23)
      await send('touchMove', [prone, fire])
      await expect.poll(() => p.locator('#stick').evaluate((el) => el.style.transform)).toContain('(0%,')
      await step(p, 39)
      await shot(p, 'prone-' + w)
      await step(p, 24)
      await send('touchMove', [pad, fire])
      await expect.poll(() => p.locator('#stick').evaluate((el) => el.style.transform)).toContain(', 0%)')
      await step(p, 140)
      await shot(p, 'guard-' + w)
      await expect(p.locator('#lives use:not(.empty)')).toHaveCount(3)
      await send('touchEnd', [])
      await p.locator('#pause').tap()
      await p.locator('#retry').tap()
      await press()
      let elapsed = 0
      for (const at of [205, 427, 593, 861, 1008, 1218]) {
        await step(p, at - 1 - elapsed)
        await send('touchStart', [pad, fire, jump])
        await step(p, 16)
        await send('touchEnd', [jump])
        elapsed = at + 15
      }
      await step(p, 1500 - elapsed)
      await send('touchEnd', [])
      await clear(p, true)
      await p.locator('#home').tap()
      await p.locator('#stage').tap()
      expect(new URL(p.url()).searchParams.get('route')).toBe('stage')
      expect(new URL(p.url()).searchParams.get('art')).toBe(art || null)
      await press()
      let stick = pad,
        jumping = false
      await fullStage(
        p,
        true,
        async (action) => {
          if (action === 'jump') {
            jumping = true
            await send('touchStart', [stick, fire, jump])
          } else if (action === 'release') {
            jumping = false
            await send('touchEnd', [jump])
          } else {
            stick =
              action === 'down'
                ? prone
                : action === 'right'
                  ? pad
                  : { ...pad, x: rect.x + rect.width * (action === 'left' ? 0.16 : 0.5) }
            await send('touchMove', jumping ? [stick, fire, jump] : [stick, fire])
            await expect
              .poll(() => p.locator('#stick').evaluate((el) => el.style.transform))
              .toContain(action === 'down' ? '(0%,' : ', 0%)')
          }
        },
        '-' + w,
      )
      await send('touchEnd', [])
      await p.locator('#primary').tap()
      await press()
      await changeWeapons(
        p,
        (pressed) => (pressed ? send('touchStart', [pad, fire, jump]) : send('touchEnd', [jump])),
        String(w),
      )
      await send('touchEnd', [])
      await p.locator('#pause').tap()
    }
    await p.locator('#primary').tap()
    await step(p, 4)
    await p.locator('#pause').tap()
    await state(p, 'paused')
    await checkMenu(p)
    await p.locator('#home').tap()
    await state(p, 'start')
    await checkMenu(p)
    await p.locator('#primary').tap()
    await step(p, 3)
    await p.locator('#pause').tap()
    await p.locator('#retry').tap()
    await state(p, 'playing')
    await p.close()
    console.log('Touch clears and restart OK', w, h)
  }
}
async function checkFireMode(p, automatic) {
  const group = p.getByRole('group', { name: '射击模式' })
  await expect(group).toBeVisible()
  await expect(group.getByRole('button', { name: '自动射击' })).toHaveAttribute('aria-pressed', String(automatic))
  await expect(group.getByRole('button', { name: '手动射击' })).toHaveAttribute('aria-pressed', String(!automatic))
}
async function manualMode(p) {
  await p.locator('#pause').tap()
  await state(p, 'paused')
  await checkMenu(p)
  await checkFireMode(p, true)
  await p.locator('#manualFire').tap()
  await checkFireMode(p, false)
  await p.locator('#primary').tap()
  await expect(p.locator('#fire')).toBeVisible()
}
async function touchControls(m) {
  const touch = await m.context().newCDPSession(m)
  await expect(m.locator('#fire')).toBeHidden()
  const targets = []
  for (const [id, name] of ['pad', 'jump'].entries()) {
    const r = await m.locator('#' + name).boundingBox()
    targets.push({ id, x: r.x + r.width * (id ? 0.5 : 0.84), y: r.y + r.height * 0.5 })
  }
  const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })

  return { send, targets }
}
async function touchReplay(m, targets, send, route, inspect, checkpoints = []) {
  const [pad, jump] = targets
  const box = await m.locator('#pad').boundingBox()
  let prev = 0,
    held = ''
  await send('touchStart', [pad])
  for (const [frame, keys] of route) {
    while (checkpoints.length && checkpoints[0] <= frame) {
      const t = checkpoints.shift()
      if (t > prev) await step(m, t - prev)
      await inspect(t)
      prev = t
    }
    if (frame > prev) await step(m, frame - prev)
    if (await m.locator('#menu').isVisible()) break
    if (held.includes('k')) {
      await send('touchEnd', [jump])
      await expect(m.locator('#jump')).not.toHaveClass(/held/)
    }
    const x = Number(keys.includes('d')) - Number(keys.includes('a'))
    pad.x = box.x + box.width * (0.5 + x * 0.34)
    const y = Number(keys.includes('s')) - Number(keys.includes('w'))
    pad.y = box.y + box.height * (0.5 + y * 0.34)
    await send('touchMove', [pad])
    // The browser may coalesce pointermove until its next real frame.
    // Wait for the requested direction before advancing the game clock.
    const stick = m.locator('#stick')
    await expect
      .poll(() =>
        stick.evaluate((el) => el.style.transform.match(/-?[\d.]+/g)?.map((v) => Math.round(Number(v) / 70))),
      )
      .toEqual([x, y])
    if (keys.includes('k')) {
      await send('touchStart', [pad, jump])
      await expect(m.locator('#jump')).toHaveClass(/held/)
      await expect(m.locator('#fire')).toBeHidden()
    }

    await inspect(frame)
    held = keys
    prev = frame
  }
  await send('touchEnd', [])
}
// Web Audio decoding can finish in either order. Both loops must play
// exactly once, then give way to the crane and the shared victory sting.
async function checkViaductMix(p) {
  const tracks = await p.evaluate(() => window.mix.started)
  expect(tracks.slice(0, 2).sort()).toEqual([
    [10, true],
    [40, true],
  ])
  expect(tracks.slice(2)).toEqual([
    [24, true],
    [3, false],
  ])
  await expect
    .poll(() => p.evaluate(() => [10, 24, 40].every((n) => window.mix.stopped.includes(n))))
    .toBe(true)
}
async function viaductChecks() {
  const p = await pageFor(1120, 630, false, 'viaduct')
  await checkMenu(p)
  await shot(p, 'viaduct-title')
  await p.locator('#primary').click()
  await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round).sort())).toEqual([10, 40])
  await p.keyboard.down('j')
  let prev = 0,
    held = ''
  const views = new Map([
    [74, 'roof'],
    [155, 'crossing'],
    [245, 'teal'],
    [414, 'return'],
    [600, 'mid'],
    [960, 'gap'],
    [1310, 'approach'],
    [1390, 'canopy'],
    [1536, 'arc'],
    [1810, 'arc2'],
    [1995, 'exit'],
    [2388, 'open'],
    [2450, 'charge'],
    [3124, 'latch'],
    [3227, 'warning'],
    [3320, 'core'],
    [3374, 'locked'],
    [3392, 'slam'],
    [3447, 'housing'],
    [3504, 'press'],
    [3523, 'strike'],
    [3598, 'repeat'],
    [3630, 'turbine'],
    [3690, 'wheel'],
    [4072, 'wreck'],
  ])
  const commands = new Map(viaductRoute)
  for (const t of [...new Set([...commands.keys(), ...views.keys()])].sort((a, b) => a - b)) {
    if (t > prev) await step(p, t - prev)
    if (t === 74) {
      await p.keyboard.up('j')
      for (const k of held) await p.keyboard.up(k)
      await p.locator('#audio').click()
      await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeLessThan(0.001)
      await p.locator('#audio').click()
      await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeGreaterThan(0.99)
      await p.keyboard.press('Escape')
      await state(p, 'paused')
      await expect.poll(() => p.evaluate(() => window.mix.master.context.state)).toBe('suspended')
      await p.keyboard.press('Escape')
      // Pausing releases held input.
      await p.keyboard.down('j')
      for (const k of held) await p.keyboard.down(k)
    }
    if (t === 1390) expect(await p.evaluate(() => window.mix.air.at(-1))).toBeCloseTo(0.068, 3)
    if (t === 2388) expect(await p.evaluate(() => window.mix.air.at(-1))).toBeCloseTo(0.126, 3)
    if (views.has(t)) await shot(p, 'viaduct-' + views.get(t))
    if (commands.has(t)) {
      const keys = commands.get(t)
      for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
      for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
      held = keys
    }
    prev = t
  }
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('悬轨桥突破')
  await expect(p.locator('#next')).toHaveText('进入第六关　沉箱街 ▶')
  await expect(p.locator('#remaining')).toHaveText('8')
  await checkViaductMix(p)
  await shot(p, 'viaduct-clear')
  const gun = await p.locator('#weapon').getAttribute('data-gun')
  await p.locator('#next').click()
  await step(p, 2)
  await expect(p).toHaveTitle(/06 沉箱街/)
  expect(await p.locator('#weapon').getAttribute('data-gun')).toBe(gun)
  await expect(p.locator('#cabinet')).not.toHaveAttribute('data-car')
  await p.close()
  const m = await pageFor(844, 390, true, 'viaduct')
  await checkMenu(m)
  await m.locator('#primary').tap()
  const { targets, send } = await touchControls(m)
  const cabinViews = [...cabinRoute, [1507, 'ds'], [3829, 'd'], [3928, 's']].sort((a, b) => a[0] - b[0])
  await touchReplay(m, targets, send, cabinViews, async (frame) => {
    const landings = {
      208: '1',
      1471: '6',
      1507: '6',
      1549: '6',
      1772: '6',
      2037: '6',
      3473: '11',
      3829: '11',
      3928: '11',
    }
    if (frame in landings) {
      await expect(m.locator('main')).toHaveAttribute('data-car', landings[frame])
      if (frame === 1772) {
        await expect(m.locator('#weapon')).toHaveAttribute('data-gun', 'F')
        expect(await m.evaluate(() => window.mix.air.at(-1))).toBeCloseTo(0.015, 3)
        expect(await m.evaluate(() => window.mix.reflections)).toBeGreaterThan(0)
      }
      await shot(m, 'viaduct-mobile-' + frame)
    }
  })
  await state(m, 'won')
  await expect(m.locator('#remaining')).toHaveText('8')
  await checkMenu(m)
  await checkViaductMix(m)
  await m.close()
  console.log('Viaduct keyboard, touch, music, wind, cabin reflections and crane transition OK')
  const q = await pageFor(960, 540, false, 'crane')
  await checkMenu(q)
  await expect(q.locator('#station')).toContainText('检修车练习')
  await q.locator('#primary').click()
  await expect
    .poll(() => q.evaluate(() => window.mix.decoded.map(Math.round).sort((a, b) => a - b)))
    .toEqual([3, 10, 24])
  await step(q, 10)
  expect(await q.evaluate(() => window.mix.started.slice().sort())).toEqual([
    [10, true],
    [24, true],
  ])
  await expect(q.locator('main')).toHaveAttribute('data-car', '10')
  await expect(q.locator('#weapon')).toHaveAttribute('data-gun', 'P')
  await q.keyboard.press('Escape')
  await q.locator('#retry').click()
  await q.keyboard.down('j')
  prev = 0
  held = ''
  for (const [frame, keys] of craneRoute) {
    if (frame > prev) await step(q, frame - prev)
    for (const k of held) if (!keys.includes(k)) await q.keyboard.up(k)
    for (const k of keys) if (!held.includes(k)) await q.keyboard.down(k)
    held = keys
    prev = frame
  }
  await state(q, 'won')
  await expect(q.locator('#remaining')).toHaveText('8')
  await expect(q.locator('#title')).toHaveText('检修车击破')
  await expect(q.locator('#next')).toBeHidden()
  expect(await q.evaluate(() => window.mix.started.slice(2))).toEqual([
    [24, true],
    [10, true],
    [3, false],
  ])
  await shot(q, 'crane-clear')
  await q.close()
  console.log('Crane practice retry & clear OK')
}
async function stationChecks() {
  const p = await pageFor(1120, 630, false, 'station')
  await expect(p.locator('#station')).toContainText('盐雾车站')
  await checkMenu(p)
  await p.locator('#primary').click()
  const rail = (section) => expect(p.locator('main')).toHaveAttribute('data-rail', section)
  await expect.poll(() => p.evaluate(() => window.mix.decoded.length)).toBe(1)
  await step(p, 12)
  expect(await p.evaluate(() => window.mix.started)).toEqual([[38, true]])
  await p.locator('#audio').click()
  await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeLessThan(0.001)
  await p.locator('#audio').click()
  await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeGreaterThan(0.99)
  await p.keyboard.press('Escape')
  await state(p, 'paused')
  await expect.poll(() => p.evaluate(() => window.mix.master.context.state)).toBe('suspended')
  await step(p, 240)
  await p.keyboard.press('Escape')
  await step(p, 4)
  expect(await p.evaluate(() => window.mix.started.length)).toBe(1)
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
  await step(p, 3000)
  await state(p, 'lost')
  await p.keyboard.press('r')
  await state(p, 'playing')
  await p.keyboard.down('j')
  let prev = 0,
    held = ''
  const views = new Map([
    [116, 'arrival'],
    [348, 'enter-yard'],
    [484, 'freight'],
    [557, 'ram'],
    [1256, 'approach-locks'],
    [1370, 'locks'],
    [1785, 'leave-yard'],
    [1895, 'fork'],
    [2166, 'turn'],
    [2236, 'light'],
    [2454, 'enter-tunnel'],
    [2590, 'tunnel'],
    [2779, 'cable'],
    [3560, 'leave-tunnel'],
    [3634, 'exit'],
    [3744, 'shunt'],
    [3924, 'release'],
    [4292, 'lock-on'],
    [4376, 'press'],
    [4488, 'cable-boss'],
    [4628, 'carriage'],
    [4838, 'wreck'],
  ])
  const commands = new Map(trainRoute(false))
  for (const t of [...new Set([...commands.keys(), ...views.keys()])].sort((a, b) => a - b)) {
    if (t > prev) await step(p, t - prev)
    if (views.has(t)) {
      if (['arrival', 'freight', 'locks', 'fork', 'light', 'tunnel', 'exit'].includes(views.get(t)))
        await rail(views.get(t))
      await shot(p, 'station-' + views.get(t))
    }
    if (commands.has(t)) {
      const keys = commands.get(t)
      for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
      for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
      held = keys
    }
    prev = t
  }
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('盐雾车站突破')
  await expect(p.locator('#next')).toBeVisible()
  await expect(p.locator('#next')).toHaveText(/进入第三关　排水井/)
  await expect(p.locator('#remaining')).toHaveText('8')
  await checkMenu(p)
  await checkResultsFont(p)
  expect(await p.evaluate(() => window.mix.started)).toEqual([
    [38, true],
    [38, true],
    [20, true],
    [3, false],
  ])
  await expect.poll(() => p.evaluate(() => window.mix.stopped.includes(20))).toBe(true)
  await shot(p, 'station-clear')
  await p.locator('#next').click()
  await step(p, 6)
  await expect(p.locator('main')).toHaveAttribute('data-row', '0')
  await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'P')
  await p.close()
  const direct = await pageFor(960, 540, false, 'interlock')
  await checkMenu(direct)
  await expect(direct.locator('#station')).toContainText('封轨机')
  await direct.locator('#primary').click()
  await expect.poll(() => direct.evaluate(() => window.mix.decoded.length)).toBe(2)
  await step(direct, 40)
  expect(await direct.evaluate(() => window.mix.started)).toEqual([[20, true]])
  await expect(direct.locator('main')).toHaveAttribute('data-rail', 'exit')
  await direct.keyboard.press('Escape')
  await direct.locator('#retry').click()
  await step(direct, 12)
  await expect(direct.locator('main')).toHaveAttribute('data-rail', 'exit')
  await direct.keyboard.press('Escape')
  await direct.locator('#home').click()
  await direct.locator('#variant').click()
  await step(direct, 12)
  await expect(direct.locator('main')).toHaveAttribute('data-rail', 'arrival')
  await direct.close()
  console.log('Station keyboard, loss, pause, retry, shortcut, clear and boss practice OK')
  for (const [w, h] of [
    [844, 390],
    [390, 844],
  ]) {
    const m = await pageFor(w, h, true, 'station')
    await checkMenu(m)
    await m.locator('#primary').tap()
    const { send, targets } = await touchControls(m)
    await send('touchStart', targets.slice(0, 1))
    await step(m, 27)
    await send('touchEnd', [targets[0]])
    await step(m, 80)
    await noHints(m)
    await shot(m, 'station-touch-' + w)
    await send('touchStart', targets.slice(1))
    await step(m, 48)
    await send('touchEnd', [])
    await expect(m.locator('#lives use:not(.empty)')).toHaveCount(8)
    await m.locator('#pause').tap()
    await checkMenu(m)
    await m.locator('#retry').tap()
    await state(m, 'playing')
    if (w > h) {
      await touchReplay(m, targets, send, trainRoute(true, true), async (frame) => {
        const expected = { 516: 'M', 769: 'M', 1093: 'S', 3091: 'F', 3472: 'L' }
        if (frame in expected) {
          await expect(m.locator('#weapon')).toHaveAttribute('data-gun', expected[frame])
          if (frame >= 769) await expect(m.locator('#weapon')).toHaveAttribute('data-rapid', '')
          await shot(m, 'station-supply-' + frame)
        }
        if (frame === 4329) {
          await expect(m.locator('main')).toHaveAttribute('data-rail', 'exit')
          await shot(m, 'station-mobile-press')
        }
        if (frame === 2256) {
          await expect(m.locator('main')).toHaveAttribute('data-rail', 'siding')
          await shot(m, 'station-siding')
        }
      })
      await state(m, 'won')
      await expect(m.locator('#remaining')).toHaveText('8')
      await checkMenu(m)
      expect(await m.evaluate(() => window.mix.started.slice(-3))).toEqual([
        [38, true],
        [20, true],
        [3, false],
      ])
      await shot(m, 'station-mobile-clear')
      await m.locator('#next').tap()
      await step(m, 6)
      await expect(m.locator('main')).toHaveAttribute('data-row', '0')
      await expect(m.locator('#weapon')).toHaveAttribute('data-gun', 'L')
      await expect(m.locator('#weapon')).toHaveAttribute('data-rapid', '')
      await m.locator('#pause').tap()
      await m.locator('#retry').tap()
      await step(m, 6)
      await expect(m.locator('#weapon')).toHaveAttribute('data-gun', 'P')
      await expect(m.locator('#weapon')).not.toHaveAttribute('data-rapid', '')
    }
    await m.close()
    console.log('Station touch OK', w, h)
  }
}
async function touchLayoutChecks() {
  for (const [w, h] of [
    [844, 390],
    [390, 844],
    [568, 320],
    [320, 568],
    [740, 360],
    [640, 320],
    [932, 430],
    [375, 375],
  ]) {
    const p = await pageFor(w, h, true)
    await checkMenu(p)
    const tap = (id) => p.locator('#' + id).tap()
    const center = async (name, id = 1) => {
      const r = await p.locator('#' + name).boundingBox()
      return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }
    await tap('primary')
    await manualMode(p)
    await step(p, 3)
    await checkMenu(p)
    const fire = await center('fire'),
      jump = await center('jump'),
      pad = await center('pad', 0)
    const radius = (await p.locator('#jump').boundingBox()).width / 2
    expect(radius).toBeGreaterThanOrEqual(26)
    expect(jump.x).toBeGreaterThan(w * 0.7)
    expect(fire.x).toBeCloseTo(jump.x, 0)
    expect(jump.y - fire.y).toBeGreaterThan(2 * radius + 6)
    await shot(p, 'keys-' + w)
    const client = await p.context().newCDPSession(p)
    const send = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    pad.x += (await p.locator('#pad').boundingBox()).width * 0.34
    await send('touchStart', [pad])
    await send('touchStart', [pad, fire])
    await step(p, 201)
    await send('touchMove', [pad, jump])
    await expect(p.locator('#jump')).toHaveClass(/held/)
    await expect(p.locator('#fire')).toHaveClass(/held/)
    await step(p, 22)
    await shot(p, 'slide-' + w)
    await send('touchMove', [pad, fire])
    await expect(p.locator('#jump')).not.toHaveClass(/held/)
    await step(p, 460)
    await send('touchEnd', [])
    await clear(p, true)
    await tap('primary')
    await step(p, 3)
    const edit = async () => {
      await tap('pause')
      await checkMenu(p)
      await tap('editLayout')
      await state(p, 'paused')
      await checkMenu(p)
    }
    await edit()
    await shot(p, 'editor-' + w)
    const moved = { ...jump, x: jump.x - radius * 0.95 }
    await send('touchStart', [jump])
    await send('touchMove', [moved])
    await expect.poll(async () => (await center('jump')).x).toBeCloseTo(moved.x, 0)
    await send('touchMove', [fire])
    await send('touchEnd', [])
    expect((await center('jump')).x).toBeCloseTo(moved.x, 0)
    await tap('saveLayout')
    await tap('primary')
    expect((await center('jump')).x).toBeCloseTo(moved.x, 0)
    if (!file && (w === 844 || w === 390)) {
      await p.reload()
      await expect(p.locator('#loading')).toHaveCount(0)
      await tap('primary')
      await step(p, 3)
      expect((await center('jump')).x).toBeCloseTo(moved.x, 0)
      await p.setViewportSize({ width: h, height: w })
      await expect
        .poll(async () => Math.abs((await center('jump')).x - (await center('fire')).x))
        .toBeLessThan(1)
      await p.setViewportSize({ width: w, height: h })
      await expect.poll(async () => (await center('jump')).x).toBeCloseTo(moved.x, 0)
    }
    await edit()
    await tap('defaultLayout')
    await tap('cancelLayout')
    await tap('primary')
    expect((await center('jump')).x).toBeCloseTo(moved.x, 0)
    await edit()
    await tap('defaultLayout')
    await tap('saveLayout')
    await tap('primary')
    expect((await center('jump')).x).toBeCloseTo(jump.x, 0)
    await p.close()
    console.log('Slide, drag, save, reset OK', w, h)
  }
}
async function valveChecks() {
  const p = await pageFor(1056, 594, false, file ? 'street' : 'valve')
  await checkMenu(p)
  if (file) {
    await p.locator('#sixth').click()
    await step(p, 5)
    await p.locator('#pause').click()
    await p.locator('#home').click()
    await expect(p.locator('#variant')).toHaveText('进水阀练习')
    await p.locator('#variant').click()
  } else {
    await expect(p.locator('#station')).toContainText('进水阀练习')
    await p.locator('#primary').click()
  }
  await expect(p).toHaveTitle(/进水阀练习/)
  await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round))).toContain(8)
  await step(p, 40)
  await p.locator('#pause').click()
  await p.locator('#retry').click()
  await expect(p.locator('#weapon')).toHaveText('脉冲枪')
  await p.keyboard.down('j')
  let prev = 0
  const commands = new Map(valveRoute)
  const views = [145, 200, 410, 496]
  for (const t of [...new Set([...commands.keys(), ...views, 720])].sort((a, b) => a - b)) {
    await step(p, t - prev)
    if (views.includes(t)) await shot(p, 'valve-' + t)
    if (commands.has(t)) {
      const key = commands.get(t)
      if (key) await p.keyboard.down(key)
      else {
        await p.keyboard.up('k')
        await p.keyboard.up('s')
      }
    }
    prev = t
  }
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('进水阀击破')
  await expect(p.locator('#remaining')).toHaveText('8')
  await expect(p.locator('#next')).toBeHidden()
  await expect(p.locator('#variant')).toHaveText('沉箱街')
  expect(await p.evaluate(() => window.mix.started.filter(([s]) => s === 8).length)).toBe(2)
  await p.close()
}
async function streetChecks() {
  await valveChecks()
  const p = await pageFor(1056, 594, false, 'street')
  await checkMenu(p)
  await p.locator(file ? '#sixth' : '#primary').click()
  await expect(p).toHaveTitle(/06 沉箱街/)
  await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round).sort())).toEqual([11, 26])
  await p.locator('#audio').click()
  await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeLessThan(0.001)
  await p.locator('#audio').click()
  await expect.poll(() => p.evaluate(() => window.mix.master.gain.value)).toBeGreaterThan(0.99)
  await p.keyboard.press('Escape')
  await expect.poll(() => p.evaluate(() => window.mix.master.context.state)).toBe('suspended')
  await p.keyboard.press('Escape')
  await p.keyboard.down('j')
  let prev = 0,
    held = ''
  const views = [15, 212, 440, 940, 1515, 1800, 1932, 1993, 2078, 2150]
  const commands = new Map(roofRoute)
  for (const frame of [...new Set([...commands.keys(), ...views, 3800])].sort((a, b) => a - b)) {
    if (frame > prev) await step(p, frame - prev)
    if (views.includes(frame)) await shot(p, 'street-' + frame)
    const keys = commands.get(frame)
    if (keys !== undefined) {
      for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
      for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
      held = keys
    }
    prev = frame
  }
  const tracks = await p.evaluate(() => window.mix.started)
  expect(tracks.slice(0, 2).sort()).toEqual([[11, true], [26, true]])
  expect(tracks.slice(2)).toEqual([[8, true], [3, false]])
  await expect.poll(() => p.evaluate(() => [8, 11, 26].every(n => window.mix.stopped.includes(n)))).toBe(true)
  await shot(p, 'street-end')
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('沉箱街突破')
  await expect(p.locator('#remaining')).toHaveText('8')
  await expect(p.locator('#next')).toHaveText('进入第七关　走锚甲板 ▶')
  await expect(p.locator('#station')).toHaveText('06　沉箱街')
  const weapon = await p.locator('#weapon').getAttribute('data-gun')
  const rapid = await p.locator('#weapon').getAttribute('data-rapid')
  await p.locator('#next').click()
  await step(p, 3)
  await expect(p).toHaveTitle(/07 走锚甲板/)
  await expect(p.locator('main')).toHaveAttribute('data-anchor', 'deck')
  expect(await p.locator('#weapon').getAttribute('data-gun')).toBe(weapon)
  expect(await p.locator('#weapon').getAttribute('data-rapid')).toBe(rapid)
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
  await p.locator('#pause').click()
  await p.locator('#retry').click()
  await step(p, 2)
  await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'P')
  await expect(p.locator('#weapon')).not.toHaveAttribute('data-rapid', '')
  await p.close()
  for (const [w, h] of [
    [390, 844],
    [844, 390],
  ]) {
    const m = await pageFor(w, h, true, 'street')
    await checkMenu(m)
    await shot(m, 'street-title-' + w)
    await m.locator(file ? '#sixth' : '#primary').tap()
    await step(m, 4)
    await m.locator('#pause').tap()
    await m.locator('#retry').tap()
    await expect(m).toHaveTitle(/06 沉箱街/)
    const { targets, send } = await touchControls(m)
    const route = [...canalRoute, [3700, '']]
    if (output) route.push([1240, 'ds'], [3182, ''])
    route.sort(([a], [b]) => a - b)
    await touchReplay(m, targets, send, route, async (frame) => {
      if ([389, 1067, 1240, 2867, 2952, 3158, 3182].includes(frame)) await shot(m, 'street-' + w + '-' + frame)
    })
    await state(m, 'won')
    await expect(m.locator('#remaining')).toHaveText('8')
    expect(await m.evaluate(() => window.mix.levels.includes(0.29))).toBe(true)
    await checkMenu(m)
    await m.close()
  }
  console.log('Street, music, pause, mute, valve practice, roof and both touch canal routes OK')
}
async function pumpChecks() {
  for (const mobile of [false, true]) {
    const p = await pageFor(mobile ? 844 : 1056, mobile ? 390 : 594, mobile, file ? 'shaft' : 'pump')
    await checkMenu(p)
    if (file) {
      await p.locator('#third').click()
      await step(p, 4)
      await p.locator('#pause').click()
      await p.locator('#home').click()
      await expect(p.locator('#variant')).toHaveText('双泵轮练习')
      await checkMenu(p)
      await p.locator('#variant').click()
    } else {
      await expect(p.locator('#station')).toContainText('双泵轮练习')
      await p.locator('#primary').click()
    }
    await expect(p).toHaveTitle(/双泵轮练习/)
    await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round))).toContain(12)
    await step(p, 57)
    await p.locator('#pause').click()
    await p.locator('#retry').click()
    await expect(p.locator('#weapon')).toHaveText('脉冲枪')
    if (mobile) {
      const {targets, send} = await touchControls(p)
      await touchReplay(p,targets,send,[...pumpRoute,[480,'']], async frame=>{
        if([128,174,274].includes(frame)) await shot(p,'pump-touch-'+frame)
      })
    } else {
      const commands = new Map(pumpRoute)
      const views=[63,100,128,145,174,192,285,298,309]
      let prev=0, held=''
      await p.keyboard.down('j')
      for (const t of [...new Set([...commands.keys(),...views,480])].sort((a,b)=>a-b)) {
        if (t>prev) await step(p,t-prev)
        if (views.includes(t)) await shot(p,'pump-'+t)
        const key=commands.get(t)
        if(key) {
          if(held) await p.keyboard.up(held)
          await p.keyboard.down(key)
          held=key
        }
        prev=t
      }
    }
    await shot(p,'pump-clear-'+mobile)
    await state(p,'won')
    await expect(p.locator('#title')).toHaveText('双泵轮击破')
    await expect(p.locator('#remaining')).toHaveText('8')
    await expect(p.locator('#next')).toBeHidden()
    await expect(p.locator('#english')).toHaveText('TRAINING CLEAR')
    await p.close()
  }
  console.log('Pump practice, valve, rebound, keyboard and touch OK')
}
// Dodge all three bars without firing, wait well beyond the original timeout,
// then clear the locks right to left without restarting the room.
async function missedLocksCheck() {
  const p = await pageFor(1056, 594, false, 'boiler')
  await p.locator(file ? '#fourth' : '#primary').click()
  let held = 'j', prev = 0
  const commands = [
    ...boilerRoute.filter(([t]) => t < 520).map(([t, keys]) => [t, keys + 'j']),
    [520, ''], [595, ''], [685, 'k'], [686, ''], [771, 's'], [774, ''],
    [870, 'k'], [871, ''], [955, 's'], [959, ''], [1046, 'k'], [1047, ''],
    [1225, 'j'], [1275, 'ja'], [1302, 'j'], [1340, 'ja'], [1367, 'j'], [1490, ''],
  ]
  await p.keyboard.down('j')
  for (const [t, keys] of commands) {
    await step(p, t - prev)
    if ([595, 1225, 1275, 1340].includes(t)) {
      await expect(p.locator('main')).toHaveAttribute('data-bay', 'run')
      await shot(p, 'press-' + t)
    }
    for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
    for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
    held = keys
    prev = t
  }
  await expect(p.locator('main')).toHaveAttribute('data-bay', 'kiln')
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
  await p.close()
  console.log('Missed locks hold the press until the last one breaks')
}
async function boilerChecks() {
  await missedLocksCheck()
  for (const boss of [false, true]) {
    const p = await pageFor(1056, 594, false, boss && !file ? 'furnace' : 'boiler')
    await checkMenu(p)
    await shot(p, 'boiler-title')
    await p.locator(file ? '#fourth' : '#primary').click()
    if (boss && file) {
      await step(p, 4)
      await p.locator('#pause').click()
      await p.locator('#home').click()
      await expect(p.locator('#variant')).toHaveText('炉门练习')
      await p.locator('#variant').click()
    }
    await expect(p).toHaveTitle(boss ? /炉门练习/ : /04 锅炉腹地/)
    await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round))).toContain(boss ? 16 : 32)
    await p.keyboard.down('j')
    const views = boss
      ? [35, 85, 197, 321, 415, 550]
      : [99,156,176,195,215,230,231,329,520,545,567,594,595,615,623,644,663,690,731,743,787,845,866,903,976,1030,1089,1105,1128,1153,1179,1180,1302,1550,1574,1604,1605,1665,1975,2110,2270]
    const commands = new Map(boss ? furnaceRoute : boilerRoute)
    let prev = 0,
      held = ''
    for (const t of [...new Set([...commands.keys(), ...views, boss ? 860 : 2500])].sort((a, b) => a - b)) {
      if (t > prev) await step(p, t - prev)
      if (views.includes(t)) await shot(p, (boss ? 'furnace-' : 'boiler-') + t)
      const keys = commands.get(t)
      if (keys !== undefined) {
        for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
        for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
        held = keys
      }
      prev = t
    }
    await shot(p, 'boiler-clear-' + boss)
    await state(p, 'won')
    await expect(p.locator('#title')).toHaveText(boss ? '炉门击破' : '锅炉腹地突破')
    await expect(p.locator('#remaining')).toHaveText('8')
    if (boss) await expect(p.locator('#next')).toBeHidden()
    else await expect(p.locator('#next')).toHaveText('进入第五关　悬轨桥 ▶')
    expect(await p.evaluate(() => window.mix.started)).toEqual(
      boss
        ? [
            [16, true],
            [3, false],
          ]
        : [
            [32, true],
            [16, true],
            [3, false],
          ],
    )
    if (!boss) {
      await p.locator('#next').click()
      await step(p, 4)
      await expect(p).toHaveTitle(/05 悬轨桥/)
      await expect(p.locator('main')).toHaveAttribute('data-car', '0')
      await expect(p.locator('main')).not.toHaveAttribute('data-bay')
      await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
      await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'S')
      await expect(p.locator('#weapon')).toHaveAttribute('data-rapid', '')
      await p.keyboard.press('r')
      await step(p, 2)
      await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'P')
      await expect(p.locator('#weapon')).not.toHaveAttribute('data-rapid', '')
    }
    await p.close()
  }
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [844, 390],
  ]) {
    const m = await pageFor(w, h, true, 'boiler')
    await shot(m, 'boiler-title-' + w)
    await checkMenu(m)
    await m.locator(file ? '#fourth' : '#primary').tap()
    await step(m, 5)
    await m.locator('#pause').tap()
    await m.locator('#retry').tap()
    await expect(m).toHaveTitle(/04 锅炉腹地/)
    if (w !== 320) {
      const { targets, send } = await touchControls(m)
      await touchReplay(m, targets, send, [[0, ''], ...directRoute, [2400, '']], async (t) => {
        if ([81, 312, 566, 685, 787, 866, 1128, 1261, 1543, 1741, 1939].includes(t)) await shot(m, 'boiler-' + w + '-' + t)
      })
      await shot(m, 'boiler-end-' + w)
      await state(m, 'won')
      await expect(m.locator('#remaining')).toHaveText('8')
      await checkMenu(m)
    }
    await m.close()
  }
  console.log('Boiler, furnace practice, music, retry, keyboard and both touch routes OK')
}
async function shaftChecks() {

  const p = await pageFor(1056, 594, false, 'shaft')
  await checkMenu(p)
  await shot(p, 'shaft-title')
  await p.locator(file ? '#third' : '#primary').click()
  await expect(p).toHaveTitle(/03 排水井/)
  await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round).sort())).toEqual([11, 32])
  await p.keyboard.down('j')
  const views = [12, 92, 182, 282, 322, 345, 442, 570, 950, 1154, 1180, 1220, 1280, 1350]
  const commands = new Map(shaftRoute())
  let prev = 0, held = ''
  for (const frame of [...new Set([...commands.keys(), ...views, 1600])].sort((a,b) => a-b)) {
    if (frame > prev) await step(p, frame-prev)
    if (views.includes(frame)) await shot(p, 'shaft-' + frame)
    const keys = commands.get(frame)
    if (keys !== undefined) {
      for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
      for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
      held = keys
    }
    prev = frame
  }
  await shot(p, 'shaft-end')
  await state(p, 'won')
  await expect(p.locator('#title')).toHaveText('排水井突破')
  await expect(p.locator('#remaining')).toHaveText('8')
  await expect(p.locator('#next')).toHaveText('进入第四关　锅炉腹地 ▶')
  expect(await p.evaluate(() => window.mix.started.slice(0,2).sort())).toEqual([[11,true],[32,true]])
  expect(await p.evaluate(() => window.mix.started.slice(2))).toEqual([[12, true], [3, false]])
  await p.locator('#next').click()
  await step(p,3)
  await expect(p).toHaveTitle(/04 锅炉腹地/)
  await expect(p.locator('main')).toHaveAttribute('data-bay','feed')
  await expect(p.locator('#weapon')).toHaveAttribute('data-gun','S')
  await expect(p.locator('#weapon')).toHaveAttribute('data-rapid','')
  await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
  await p.locator('#pause').click()
  await p.locator('#retry').click()
  await step(p,3)
  await expect(p.locator('#weapon')).toHaveAttribute('data-gun','P')
  await expect(p.locator('#weapon')).not.toHaveAttribute('data-rapid','')
  await p.close()
  for (const [w, h] of [[390,844], [844,390], [320,568]]) {
    const m = await pageFor(w, h, true, 'shaft')
    await shot(m, 'shaft-title-' + w)
    await checkMenu(m)
    await m.locator(file ? '#third' : '#primary').tap()
    await step(m, 4)
    await m.locator('#pause').tap()
    await m.locator('#retry').tap()
    await expect(m).toHaveTitle(/排水井/)
    if (w !== 320) {
      const { targets, send } = await touchControls(m)
      await touchReplay(m, targets, send, [...shaftRoute(true), [1600, '']], async frame => {
        if ([168, 326, 1154, 1265].includes(frame)) await shot(m, 'shaft-' + w + '-' + frame)
      })
      await shot(m, 'shaft-end-' + w)
      await state(m, 'won')
      await expect(m.locator('#remaining')).toHaveText('8')
      await checkMenu(m)
    }
    await m.close()
  }
  console.log('Shaft, pump, retry, stairs, portrait and landscape lift routes OK')
}
async function anchorChecks() {
  for (const boss of [false, true]) {
    const p = await pageFor(1056, 594, false, boss ? 'drums' : 'anchor')
    await checkMenu(p)
    await p.locator(file ? '#seventh' : '#primary').click()
    if (boss && file) {
      await step(p, 3)
      await p.locator('#pause').click()
      await p.locator('#home').click()
      await p.locator('#variant').click()
    }
    await expect(p).toHaveTitle(boss ? /07 双卷扬机练习/ : /07 走锚甲板/)
    await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round))).toContain(boss ? 16 : 32)
    const commands = new Map(boss ? drumsRoute : anchorRoute)
    const views = boss
      ? [35, 70, 149, 303, 376, 413]
      : [12, 96, 136, 263, 388, 572, 1000, 1080, 1320, 1766, 1803, 1889, 2122]
    let prev = 0,
      held = ''
    await p.keyboard.down('j')
    for (const t of [...new Set([...commands.keys(), ...views, boss ? 510 : 2330])].sort((a, b) => a - b)) {
      if (t > prev) await step(p, t - prev)
      if (views.includes(t)) await shot(p, (boss ? 'drums-' : 'anchor-') + t)
      if (!boss && [388, 1080].includes(t))
        await expect(p.locator('main')).toHaveAttribute('data-anchor', 'cart')
      const keys = commands.get(t)
      if (keys !== undefined) {
        for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
        for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
        held = keys
      }
      prev = t
    }
    await state(p, 'won')
    await checkMenu(p)
    await expect(p.locator('#remaining')).toHaveText('8')
    if (boss) await expect(p.locator('#next')).toBeHidden()
    await expect(p.locator('#title')).toHaveText(boss ? '双卷扬机击破' : '走锚甲板突破')
    const tracks = await p.evaluate(() => window.mix.started)
    expect(boss && file ? tracks.slice(-2) : tracks).toEqual(
      boss
        ? [
            [16, true],
            [3, false],
          ]
        : [
            [32, true],
            [16, true],
            [3, false],
          ],
    )
    if (!boss) {
      await expect(p.locator('#next')).toHaveText('进入第八关　领航室 ▶')
      const rapid = await p.locator('#weapon').getAttribute('data-rapid')
      await p.locator('#next').click()
      await step(p, 4)
      await expect(p).toHaveTitle(/08 领航室/)
      await expect(p.locator('main')).toHaveAttribute('data-pilot', 'gallery')
      expect(await p.locator('main').getAttribute('data-anchor')).toBeNull()
      await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'S')
      expect(await p.locator('#weapon').getAttribute('data-rapid')).toBe(rapid)
      await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
      await p.locator('#pause').click()
      await p.locator('#retry').click()
      await step(p, 2)
      await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'P')
    }
    await p.close()
  }
  for (const [w, h] of [
    [390, 844],
    [844, 390],
  ]) {
    const p = await pageFor(w, h, true, 'anchor')
    await p.locator(file ? '#seventh' : '#primary').tap()
    await step(p, 3)
    await p.locator('#pause').tap()
    await p.locator('#retry').tap()
    const { targets, send } = await touchControls(p)
    await touchReplay(p, targets, send, [...anchorRoute, [2300, '']], async (t) => {
      if ([241, 547, 1204, 1734, 1977].includes(t)) await shot(p, 'anchor-' + w + '-' + t)
    })
    await state(p, 'won')
    await expect(p.locator('#remaining')).toHaveText('8')
    await checkMenu(p)
    await p.close()
  }
  console.log('Anchor, both carts, drum practice, music, retry, keyboard and two touch routes OK')
}
async function pilotChecks() {
  for (const boss of [false, true]) {
    const p = await pageFor(1056, 594, false, boss ? 'helm' : 'pilot')
    await checkMenu(p)
    await p.locator(file ? '#eighth' : '#primary').click()
    if (boss && file) {
      await step(p, 3)
      await p.locator('#pause').click()
      await p.locator('#home').click()
      await p.locator('#variant').click()
    }
    await expect(p).toHaveTitle(boss ? /08 转向舵轮练习/ : /08 领航室/)
    await expect.poll(() => p.evaluate(() => window.mix.decoded.map(Math.round))).toContain(boss ? 20 : 32)
    const commands = new Map(boss ? helmRoute : pilotRoute)
    const views = boss
      ? [38, 115, 145, 277, 490, 574, 890, 1110]
      : [30, 106, 152, 221, 317, 602, 811, 1070, 1190, 1450, 1620, 1704, 1750, 2103, 2470, 2780, 2840, 2910, 3060]
    let prev = 0,
      held = ''
    await p.keyboard.down('j')
    for (const t of [...new Set([...commands.keys(), ...views, boss ? 1220 : 3220])].sort((a, b) => a - b)) {
      if (t > prev) await step(p, t - prev)
      if (views.includes(t)) await shot(p, (boss ? 'helm-' : 'pilot-') + t)
      if (!boss && [1704, 3060].includes(t))
        await expect(p.locator('main')).toHaveAttribute('data-pilot', t === 1704 ? 'helm' : 'horizon')
      const keys = commands.get(t)
      if (keys !== undefined) {
        for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
        for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
        held = keys
      }
      prev = t
    }
    await state(p, 'won')
    await checkMenu(p)
    await expect(p.locator('#remaining')).toHaveText('8')
    await expect(p.locator('#next')).toBeHidden()
    await expect(p.locator('#title')).toHaveText(boss ? '转向舵轮击破' : '驶向外海')
    const tracks = await p.evaluate(() => window.mix.started)
    expect(boss && file ? tracks.slice(-2) : tracks).toEqual(
      boss
        ? [
            [20, true],
            [3, false],
          ]
        : [
            [32, true],
            [20, true],
            [8, false],
          ],
    )
    await p.close()
  }
  for (const [w, h] of [
    [390, 844],
    [844, 390],
  ]) {
    const p = await pageFor(w, h, true, 'pilot')
    await p.locator(file ? '#eighth' : '#primary').tap()
    await step(p, 3)
    await p.locator('#pause').tap()
    await p.locator('#retry').tap()
    const { targets, send } = await touchControls(p)
    await touchReplay(p, targets, send, [...pilotRoute, [3220, '']], async (t) => {
      if ([221, 594, 1577, 1684, 2090].includes(t)) await shot(p, 'pilot-' + w + '-' + t)
    })
    await state(p, 'won')
    await expect(p.locator('#remaining')).toHaveText('8')
    await checkMenu(p)
    await p.close()
  }
  console.log('Pilot, finale, helm practice, music, retry, keyboard and two touch routes OK')
}
async function padChecks() {
  for (const [width, height] of [[844, 390], [390, 844], [568, 320], [320, 568]]) {
    const p = await pageFor(width, height, true, 'stage')
    await p.locator('#primary').tap()
    await step(p, 4)
    const { targets: [, jump], send } = await touchControls(p)
    const pad = p.locator('#pad')
    const base = await pad.boundingBox()
    const point = (x, y, rect = base) => ({
      id: 0,
      x: rect.x + rect.width * (0.5 + x),
      y: rect.y + rect.height * (0.5 + y),
    })
    const direction = (axes) => expect(pad).toHaveAttribute('data-direction', axes)
    async function released() {
      await expect(pad).not.toHaveClass(/held/)
      await expect(pad).not.toHaveAttribute('data-direction')
      expect(await pad.boundingBox()).toEqual(base)
      expect(await p.locator('#stick').evaluate((el) => el.style.transform)).toBe('')
    }

    // Slide into the extended ring from open screen space. Keep capture
    // outside the ring and when the other finger taps jump.
    await send('touchStart', [point(0.8, 0)])
    await released()
    await send('touchMove', [point(0.61, 0)])
    await direction('1,0')
    const shifted = await pad.boundingBox()
    expect(shifted.x).toBeGreaterThan(base.x)
    expect(shifted.x - base.x).toBeLessThanOrEqual(base.width * 0.131)
    const far = point(0.95, -0.04)
    await send('touchMove', [far])
    await send('touchStart', [far, jump])
    await expect(p.locator('#jump')).toHaveClass(/held/)
    await send('touchEnd', [jump])
    await direction('1,0')
    await step(p, 7)
    await shot(p, 'outer-' + width)
    await send('touchMove', [point(0, 0, shifted)])
    await expect(pad).not.toHaveAttribute('data-direction')
    await expect(pad).toHaveClass(/held/)
    await send('touchEnd', [])
    await released()

    await send('touchStart', [point(0.62, 0)])
    await direction('1,0')
    await send('touchCancel', [])
    await released()

    // After cancellation a new contact must work on the very next press.
    await p.locator('#pause').tap()
    await p.locator('#primary').tap()
    await send('touchStart', [point(0.34, 0)])
    await direction('1,0')
    await send('touchMove', [point(0.13, 0.3)])
    await direction('0,1')
    await send('touchMove', [point(0.23, 0.3)])
    await expect.poll(() => p.locator('#stick').evaluate((el) =>
      Number.parseFloat(el.style.transform.slice('translate('.length)))).toBeGreaterThan(39)
    await direction('0,1')
    await step(p, 22)
    await shot(p, 'prone-' + width)
    await send('touchMove', [point(0.3, 0.3)])
    await direction('1,1')
    await step(p, 6)
    await shot(p, 'diagonal-' + width)
    await send('touchMove', [point(-0.34, 0)])
    await direction('-1,0')
    await send('touchEnd', [])
    await released()

    // A temporary shift must leave a custom layout intact, even if the
    // player pauses without lifting their thumb.
    await p.locator('#pause').tap()
    await p.locator('#editLayout').tap()
    await send('touchStart', [point(0, 0)])
    await send('touchMove', [point(0.25, 0)])
    await expect.poll(async () => (await pad.boundingBox()).x).toBeCloseTo(base.x + base.width / 4, 0)
    await send('touchEnd', [])
    await p.locator('#saveLayout').tap()
    await expect(p.locator('#layoutBar')).toBeHidden()
    await p.locator('#primary').tap()
    const custom = await pad.boundingBox()
    expect(custom.x).toBeCloseTo(base.x + base.width / 4, 0)
    await send('touchStart', [point(0.62, 0, custom)])
    await direction('1,0')
    expect((await pad.boundingBox()).x).toBeGreaterThan(custom.x)
    await p.keyboard.press('Escape')
    await state(p, 'paused')
    await expect(pad).not.toHaveAttribute('data-direction')
    await send('touchEnd', [])
    await p.locator('#primary').tap()
    expect(await pad.boundingBox()).toEqual(custom)
    await p.close()
    console.log('Outer press, slide-in, jump, cancellation, crouch and diagonal OK', width, height)
  }
}
async function checkDifficulty(p, easy) {
  await expect(p.locator('#difficulty')).toBeVisible()
  await expect(p.locator('#easy')).toHaveAttribute('aria-pressed', String(easy))
  await expect(p.locator('#classic')).toHaveAttribute('aria-pressed', String(!easy))
}
async function leave(p) {
  await p.locator('#home').click()
  if (!review) {
    await expect(p.locator('#leaveGame')).toBeVisible()
    await p.locator('#confirmHome').click()
    await expect(p.locator('#leaveGame')).toBeHidden()
  }
  await state(p, 'start')
}

async function assistChecks() {
  const red = (p) => p.locator('#lives use:not(.empty)')
  const p = await pageFor(390, 844, true, 'stage')
  const tap = (id) => p.locator('#' + id).tap()
  for (const [width, height] of [[844, 390], [568, 320], [430, 320], [375, 375], [412, 540], [320, 568], [390, 844]]) {
    await p.setViewportSize({ width, height })
    await checkMenu(p)
    await checkFireMode(p, true)
    await checkDifficulty(p, true)
    const modes = await p.locator('#options').boundingBox()
    const stages = await p.locator('.actions').boundingBox()
    expect(modes.y + modes.height <= stages.y || modes.y >= stages.y + stages.height || modes.x >= stages.x + stages.width).toBe(true)
    await shot(p, 'title-' + width)
  }
  await tap('classic')
  await checkDifficulty(p, false)
  await checkFireMode(p, true)
  await tap('manualFire')
  await tap('manualFire')
  await checkDifficulty(p, false)
  await checkFireMode(p, false)
  await expect(p.locator('#fire')).toBeVisible()
  await tap('primary')
  await expect(p.locator('#fireMode')).toBeHidden()
  await expect(p.locator('#fire')).toBeVisible()
  for (const [id, name] of [['fire', '射击'], ['jump', '跳跃']]) {
    const button = p.locator('#' + id)
    await expect(button).toHaveAccessibleName(name)
    await expect(button.locator('svg')).toBeVisible()
    const rect = await button.boundingBox()
    expect(rect.width).toBeCloseTo(rect.height, 0)
  }
  await shot(p, 'manual-portrait')
  const fire = p.getByRole('button', { name: '射击', exact: true })
  const box = await fire.boundingBox()
  const touch = await p.context().newCDPSession(p)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ id: 0, x: box.x + box.width / 2, y: box.y + box.height / 2 }],
  })
  await expect(fire).toHaveClass(/held/)
  await step(p, 180)
  await expect(red(p)).toHaveCount(8)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(fire).not.toHaveClass(/held/)
  await tap('pause')
  await checkFireMode(p, false)
  await expect(p.locator('#difficulty')).toBeHidden()
  await leave(p)
  await tap('easy')
  await checkDifficulty(p, true)
  await checkFireMode(p, false)
  await tap('autoFire')
  await checkFireMode(p, true)
  await expect(p.locator('#fire')).toBeHidden()
  await tap('primary')
  await expect(p.locator('#fire')).toBeHidden()
  await expect(p.locator('#jump')).toBeVisible()
  // The first sentry takes one life by tick 180 unless someone fires.
  await step(p, 180)
  await expect(red(p)).toHaveCount(8)
  await shot(p, 'automatic')
  await tap('pause')
  await checkFireMode(p, true)
  await tap('editLayout')
  await expect(p.locator('#fire')).toBeVisible()
  await tap('cancelLayout')
  for (const [width, height] of [[390, 844], [320, 568], [568, 320], [844, 390]]) {
    await p.setViewportSize({ width, height })
    await checkMenu(p)
    await shot(p, 'pause-' + width)
  }
  await tap('manualFire')
  await checkFireMode(p, false)
  await shot(p, 'manual-pause')
  await leave(p)
  await tap('classic')
  await checkDifficulty(p, false)
  await tap('primary')
  await expect(p.locator('#fire')).toBeVisible()
  await step(p, 180)
  await expect(red(p)).toHaveCount(7)
  await shot(p, 'manual')
  if (!file) {
    await p.reload()
    await expect(p.locator('#loading')).toHaveCount(0)
    await checkFireMode(p, false)
    await checkDifficulty(p, false)
    await tap('primary')
    await expect(p.locator('#fire')).toBeVisible()
  }
  await tap('pause')
  await checkFireMode(p, false)
  await tap('autoFire')
  await checkFireMode(p, true)
  await leave(p)
  await tap('primary')
  await expect(p.locator('#fire')).toBeHidden()
  await step(p, 180)
  await expect(red(p)).toHaveCount(8)
  await tap('pause')
  await leave(p)
  await tap('primary')
  await p.keyboard.press('ArrowLeft')
  await step(p, 180)
  await expect(red(p)).toHaveCount(7)
  await p.close()

  const pc = await pageFor(960, 540, false, 'stage')
  await expect(pc.locator('#fireMode')).toBeHidden()
  await checkDifficulty(pc, false)
  await checkMenu(pc)
  await shot(pc, 'desktop-title')
  await pc.locator('#easy').click()
  if (!file) await pc.reload()
  await checkDifficulty(pc, true)
  await pc.locator('#primary').click()
  await expect(pc.locator('#difficulty')).toBeHidden()
  await pc.locator('#pause').click()
  await expect(pc.locator('#difficulty')).toBeHidden()
  await expect(pc.locator('#station')).toContainText('轻松模式')
  await shot(pc, 'desktop-pause')
  await pc.locator('#primary').click()
  await step(pc, 180)
  await expect(red(pc)).toHaveCount(7)
  await pc.locator('#pause').click()
  await expect(pc.locator('#fireMode')).toBeHidden()
  await checkMenu(pc)
  await pc.close()
  console.log('Automatic, manual, pause, storage and keyboard fallback OK')
}
// Let a real hit start each countdown. Read the rendered silhouette, not
// a debug flag, through the exact transition frames in both build formats.
async function revivalChecks() {
  for (const [button, route, first] of [
    ['primary', 'stage', 279],
    ['variant', 'station', 280],
    ['fourth', 'boiler', 427],
    ['sixth', 'street', 181],
  ]) {
    const p = await pageFor(960, 540, false, 'stage')
    await p.locator('#easy').click()
    await p.locator('#' + button).click()
    if (route === 'street') await p.keyboard.down('d')
    await step(p, first - 1)
    await expect(p.locator('#lives use:not(.empty)')).toHaveCount(7)
    const pixels = (frames) => p.locator('canvas').evaluate((canvas, count) => {
      const c = canvas.getContext('2d')
      return Array.from({ length: count }, (_, i) => {
        if (i) window.advance(1)
        const data = c.getImageData(0, 0, canvas.width, canvas.height).data
        let edges = 0
        for (let j = 0; j < data.length; j += 4)
          if (data[j] === 145 && data[j + 1] === 255 && data[j + 2] === 245) edges++
        return edges
      })
    }, frames)
    expect(await pixels(1)).toEqual([0])
    await step(p, 1)
    await shot(p, 'outline-' + route)
    const samples = await pixels(91)
    expect(Math.min(...samples.slice(0, 90)), route).toBeGreaterThan(10)
    expect(samples[90]).toBe(0)
    await shot(p, 'unprotected-' + route)
    await p.close()
    console.log(route, '90 consecutive outlined frames, clear on expiry')
  }
}

async function stockChecks() {
  const p = await pageFor(390, 844, true, 'stage')
  await p.locator('#primary').tap()
  await manualMode(p)
  const count = p.locator('#lives use:not(.empty)')
  await expect(p.locator('#lives use')).toHaveCount(8)
  await expect(p.locator('#hud')).not.toContainText('×')
  let previous = 0
  // Let the first sentry take all eight lives, without firing back.
  for (let lives = 8; lives > 0; lives--) {
    const frame = 40 + (8 - lives) * 168
    await step(p, frame - previous)
    previous = frame
    await state(p, 'playing')
    await expect(count).toHaveCount(lives)
    await expect(p.locator('#lives')).toHaveAccessibleName('剩余生命 ' + lives)
    await expect(p.locator('#lives use.empty')).toHaveCount(8 - lives)
    if (lives === 8 || lives === 5 || lives === 1) await shot(p, 'stock-' + lives)
  }
  await p.locator('#pause').tap()
  await p.locator('#primary').tap()
  await step(p, 4)
  await expect(count).toHaveCount(1)
  await step(p, 190)
  await state(p, 'lost')
  await expect(p.locator('#remaining')).toHaveText('0')
  await expect(count).toHaveCount(0)
  if (review) await p.locator('#primary').tap()
  else {
    await expect(p.locator('#retry')).toHaveCount(0)
    await expect(p.locator('#difficulty')).toBeHidden()
    await expect(p.locator('#creditCount')).toHaveText('2')
    await expect(p.locator('#continueLives use')).toHaveCount(3)
    await expect(p.locator('#next')).toHaveText('继续挑战')
    await p.keyboard.press('r')
    await state(p, 'lost')
    for (const [width, height] of [[320, 568], [568, 320], [375, 375], [844, 390], [390, 844]]) {
      await p.setViewportSize({ width, height })
      await shot(p, 'lost-' + width)
      await checkMenu(p)
    }
    await p.locator('#home').tap()
    await p.locator('#cancelHome').tap()
    await state(p, 'lost')
    await expect(p.locator('#creditCount')).toHaveText('2')
    await p.keyboard.press('Enter')
    await step(p, 4)
    await expect(count).toHaveCount(3)
    await expect(p.locator('#weapon')).toHaveAttribute('data-gun', 'P')
    await step(p, 180)
    await p.keyboard.press('r')
    await step(p, 4)
    await expect(count).toHaveCount(2)
    await p.locator('#pause').tap()
    await p.keyboard.press('r')
    await state(p, 'paused')
    await expect(p.locator('#station')).toContainText('剩余续关 1 次')
    await p.locator('#primary').tap()
    await step(p, 500)
    await state(p, 'lost')
    await expect(p.locator('#creditCount')).toHaveText('1')
    await p.locator('#next').tap()
    await step(p, 4)
    await expect(count).toHaveCount(3)
    await step(p, 660)
    await state(p, 'lost')
    await expect(p.locator('#debrief')).toBeVisible()
    await expect(p.locator('#debrief b')).toHaveText(['00:39.50', '0', '14', '2'])
    await p.locator('#records').tap()
    await expect(p.locator('#recordBook p')).toHaveCount(2)
    await p.keyboard.press('Escape')
    await state(p, 'lost')
    await expect(p.locator('#continueLives')).toBeHidden()
    await expect(p.locator('#next')).toHaveText('从头再玩')
    await shot(p, 'over')
    await p.locator('#next').tap()
  }
  await step(p, 4)
  await expect(count).toHaveCount(8)
  // Exercise the widest weapon label and rapid badge without changing the run.
  await p.locator('#weapon').evaluate((weapon) => {
    weapon.textContent = '螺旋火球'
    weapon.setAttribute('data-rapid', '')
  })
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1280, 720]]) {
    await p.setViewportSize({ width, height })
    const hearts = await p.locator('#lives use').evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    )
    const tools = await p.locator('#tools').boundingBox()
    const status = await p.locator('#hud .status').boundingBox()
    const weapon = await p.locator('#weapon').boundingBox()
    const route = await p.locator('#route').boundingBox()
    expect(hearts).toHaveLength(8)
    for (const [i, heart] of hearts.entries()) {
      expect(heart.width).toBeGreaterThan(9)
      expect(heart.top).toBeCloseTo(hearts[0].top)
      expect(heart.left).toBeGreaterThan(i ? hearts[i - 1].right : status.x)
    }
    expect(hearts.at(-1).right).toBeLessThan(weapon.x)
    expect(status.x + status.width).toBeLessThan(route?.x ?? tools.x)
    if (route) expect(route.x + route.width).toBeLessThan(tools.x)
    await shot(p, 'hearts-' + width)
  }
  await p.close()
  if (review) return
  const pc = await pageFor(960, 540)
  await pc.locator('#easy').click()
  await pc.locator('#primary').click()
  for (let i = 0; i < 3; i++) {
    await step(pc, i ? 1400 : 2500)
    await state(pc, 'lost')
    await expect(pc.locator('#creditCount')).toHaveText('不限')
    await expect(pc.locator('#continueLives use')).toHaveCount(4)
    if (!i) await shot(pc, 'easy-continue')
    await pc.locator('#next').click()
    await step(pc, 4)
    await expect(pc.locator('#lives use:not(.empty)')).toHaveCount(4)
    await expect(pc.locator('#weapon')).toHaveAttribute('data-gun', 'P')
  }
  await pc.close()
  console.log('Eight lives, two classic continues, restart and unlimited relaxed continues OK')
}
// Use the B route, including two deaths and seven hand-offs. This replay
// only touches the stick, jump and menu buttons. No key or fire events.
async function autoCampaignChecks() {
  const { campaign } = await import('./switchyard-campaign.mjs')
  const p = await pageFor(file ? 390 : 844, file ? 844 : 390, true, 'stage')
  const easy = process.env.BRIDGE_CAMPAIGN === 'easy'
  await checkDifficulty(p, easy)
  // The fixed lamp hit in stage two makes the first missing heart. Exercise
  // a lane delivery in landscape and a rooftop drop in the portrait file.
  const recoverAt = easy ? (file ? 5 : 1) : -1
  const runs = campaign(!easy, easy, recoverAt)
  for (const [i, r] of runs.entries()) {
    await p.locator(i ? '#next' : '#primary').tap()
    await state(p, 'playing')
    await expect(p).toHaveTitle(new RegExp(r.name))
    const { targets, send } = await touchControls(p)
    if (easy) await p.evaluate((value) => { Math.random = () => value }, i === recoverAt ? 0.1 : 0.99)
    // Some recordings open at rest. Put the stick in neutral until the first edge.
    const route = r.edges[0][0] ? [[0, ''], ...r.edges] : r.edges
    await touchReplay(p, targets, send, route, async (t) => {
      // At tick zero the canvas still holds the previous stage's last frame.
      if (t === route[1][0]) await shot(p, 'auto-' + r.route)
      if (r.drop && t === r.drop + 23) {
        await expect(p.locator('#lives use:not(.empty)')).toHaveCount(7)
        await shot(p, 'rescue-' + r.route)
      }
      if (r.pickup && t === r.pickup + 13) {
        await expect(p.locator('#cabinet')).toHaveAttribute('data-recovered', '')
        await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
        await shot(p, 'recovered-' + r.route)
      }
    }, r.pickup ? [r.drop + 23, r.pickup + 13] : [])
    await state(p, 'won')
    await expect(p.locator('#remaining')).toHaveText(String(r.after.lives))
    await expect(p.locator('#destroyed')).toHaveText(String(r.kills))
    await expect(p.locator('#elapsed')).toHaveText((r.frames / 60).toFixed(1) + 's')
    await expect(p.locator('#weapon')).toHaveAttribute('data-gun', r.after.weapon)
    expect(await p.locator('#weapon').evaluate((w) => w.hasAttribute('data-rapid'))).toBe(r.after.rapid)
    console.log('Touch', r.name, r.frames, r.after)
  }
  await expect(p.locator('#title')).toHaveText('驶向外海')
  if (!review) {
    await checkDebrief(p, runs, easy)
    await leave(p)
    await expect(p.locator('#station')).toHaveText('01 拆船滩')
    await checkDifficulty(p, easy)
    await p.locator('#primary').tap()
    await expect(p).toHaveTitle(/01 拆船滩/)
  }
  await p.close()
}
async function checkDebrief(p, runs, easy) {
  const { duration } = await import('../src/arcade/switchyard/bridge/records.ts')
  const sum = (key) => runs.reduce((n, r) => n + r[key], 0)
  const deaths = 8 - runs.at(-1).after.lives + runs.filter(r => r.pickup).length
  const expected = [duration(sum('frames')), String(sum('kills')), String(deaths), '0']
  await expect(p.locator('#summary')).toBeHidden()
  await expect(p.locator('#debrief b')).toHaveText(expected)
  await expect(p.locator('#debrief strong')).toContainText('零续关通关')
  await expect(p.locator('.recordNote')).toContainText(file ? '仅本次打开有效' : '首次通关')
  await shot(p, 'final')
  await p.locator('#records').click()
  await expect(p.locator('#recordBook section').nth(Number(easy)).locator('b')).toHaveText(expected)
  await expect(p.locator('#recordBook p')).toHaveCount(1)
  await shot(p, 'records')
  await p.keyboard.press('Escape')
  await state(p, 'won')
  if (!file) {
    const saved = await p.evaluate((easy) => JSON.parse(localStorage.getItem(
      'rust-sea.best.v1.' + (easy ? 'easy' : 'classic'))), easy)
    expect(saved).toEqual({ ticks: sum('frames'), kills: sum('kills'), deaths, continuesUsed: 0 })
  }
}
async function campaignChecks() {
  const { campaign } = await import('./switchyard-campaign.mjs')
  const runs = campaign(process.env.BRIDGE_CAMPAIGN === 'alternate')
  const p = await pageFor(960, 540, false, 'stage')
  async function inventory() {
    return p.evaluate(() => ({
      lives: document.querySelectorAll('#lives use:not(.empty)').length,
      weapon: document.querySelector('#weapon').dataset.gun,
      rapid: document.querySelector('#weapon').hasAttribute('data-rapid'),
    }))
  }
  for (const [i, r] of runs.entries()) {
    const id = String(i + 1).padStart(2, '0')
    if (!review && i === 1) await p.keyboard.press('Enter')
    else await p.locator(i ? '#next' : '#primary').click()
    await state(p, 'playing')
    await expect(p).toHaveTitle('锈海快线 · ' + id + ' ' + r.name + ' | LuckyWebLab')
    if (!file) expect(new URL(p.url()).searchParams.get('route')).toBe(review ? r.route : 'stage')
    let prev = 0, held = ''
    await p.keyboard.down('j')
    const commands = new Map(r.edges)
    const views = [1, r.boss + 30]
    for (const t of [...new Set([...commands.keys(), ...views])].sort((a, b) => a - b)) {
      await step(p, t - prev)
      if (t === 1) expect(await inventory(), r.name + ' entry').toEqual(r.before)
      if (views.includes(t)) await shot(p, id + (t === 1 ? '-start' : '-boss'))
      const keys = commands.get(t)
      if (keys !== undefined) {
        for (const k of held) if (!keys.includes(k)) await p.keyboard.up(k)
        for (const k of keys) if (!held.includes(k)) await p.keyboard.down(k)
        held = keys
      }
      prev = t
    }
    await p.keyboard.up('j')
    await shot(p, id + '-clear')
    await state(p, 'won')
    await checkMenu(p)
    expect(await inventory(), r.name + ' exit').toEqual(r.after)
    await expect(p.locator('#remaining')).toHaveText(String(r.after.lives))
    await expect(p.locator('#destroyed')).toHaveText(String(r.kills))
    await expect(p.locator('#elapsed')).toHaveText((r.frames / 60).toFixed(1) + 's')
    if (runs[i + 1]) await expect(p.locator(review ? '#next' : '#station')).toContainText(runs[i + 1].name)
    else {
      if (review) await expect(p.locator('#next')).toBeHidden()
      else await expect(p.locator('#next')).toHaveText('从头再玩')
      await expect(p.locator('#title')).toHaveText('驶向外海')
    }
    console.log(id, r.name, r.frames, r.kills, r.after)
  }
  if (!review) {
    await checkDebrief(p, runs, false)
    await p.locator('#next').click()
    await state(p, 'playing')
    await expect(p.locator('#records')).toBeHidden()
    await step(p, 1)
    await expect(p).toHaveTitle(/01 拆船滩/)
    expect(await inventory()).toEqual(runs[0].before)
  }
  await p.close()
}
const entries = [
  ['primary', 'stage', '拆船滩', 'boss', '碎港机'],
  ['variant', 'station', '盐雾车站', 'interlock', '封轨机'],
  ['third', 'shaft', '排水井', 'pump', '双泵轮'],
  ['fourth', 'boiler', '锅炉腹地', 'furnace', '炉门'],
  ['fifth', 'viaduct', '悬轨桥', 'crane', '检修车'],
  ['sixth', 'street', '沉箱街', 'valve', '进水阀'],
  ['seventh', 'anchor', '走锚甲板', 'drums', '双卷扬机'],
  ['eighth', 'pilot', '领航室', 'helm', '转向舵轮'],
]
async function soundChecks() {
  const p = await pageFor(960, 540)
  const click = (id) => p.locator('#' + id).click()
  const panel = p.locator('#soundPanel')
  const playing = () => p.evaluate(() => window.mix.master.context.state)
  const mix = () => p.evaluate(() => {
    const { master, music, effects, ambient } = window.mix
    return [master, music, effects, ambient].map((node) => Math.round(node.gain.value * 100))
  })
  await click('audio')
  await expect(panel).toBeVisible()
  await expect.poll(playing).toBe('running')
  await expect.poll(mix).toEqual([100, 60, 80, 40])
  await expect.poll(() => p.evaluate(() => window.mix.loopStart)).toBe(2.5)
  await expect.poll(() => p.evaluate(() => window.mix.started)).toContainEqual([8, true])
  await shot(p, 'audio-desktop')
  const slider = p.getByRole('slider', { name: '背景音乐' })
  const musicBar = await slider.boundingBox()
  const y = musicBar.y + musicBar.height / 2
  await p.mouse.move(musicBar.x + musicBar.width * 0.6, y)
  await p.mouse.down()
  await p.mouse.move(musicBar.x + 2, y, { steps: 5 })
  await p.mouse.up()
  await expect.poll(mix).toEqual([100, 0, 80, 40])
  await expect(p.getByRole('button', { name: '降低背景音乐' })).toBeDisabled()
  await p.getByRole('button', { name: '提高背景音乐' }).click()
  await expect(slider).toHaveAttribute('aria-valuetext', '10%')
  await expect.poll(mix).toEqual([100, 10, 80, 40])
  await slider.press('End')
  await expect(p.getByRole('button', { name: '提高背景音乐' })).toBeDisabled()
  await p.locator('#effectsVolume').press('Home')
  await p.locator('#ambienceVolume').press('ArrowRight')
  await expect.poll(mix).toEqual([100, 100, 0, 50])
  await click('muteAll')
  await expect.poll(mix).toEqual([0, 100, 0, 50])
  await click('soundDone')
  await expect(p.locator('#audio')).toHaveClass(/silent/)
  if (!file) {
    await p.reload()
    await expect(p.locator('#loading')).toHaveCount(0)
    expect(await p.evaluate(() => !!window.mix.master)).toBe(false)
  }
  await click('audio')
  await expect(p.locator('#musicVolume')).toHaveValue('100')
  await expect(p.locator('#muteAll')).toHaveAttribute('aria-checked', 'true')
  await click('muteAll')
  await expect.poll(mix).toEqual([100, 100, 0, 50])
  await click('soundReset')
  await expect.poll(mix).toEqual([100, 60, 80, 40])
  await p.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await state(p, 'start')
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await expect.poll(playing).toBe('suspended')
  await p.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect.poll(playing).toBe('running')
  await expect.poll(() => p.evaluate(() => window.mix.started)).toContainEqual([47, true])
  await click('primary')
  await expect.poll(() => p.evaluate(() => window.mix.decoded.some((n) => Math.round(n) === 26))).toBe(true)
  await step(p, 5)
  await expect.poll(() => p.evaluate(() => window.mix.stopped)).toContain(47)
  expect(await p.evaluate(() => window.mix.started.filter(([n]) => n === 47))).toHaveLength(1)
  expect(await p.evaluate(() => window.mix.started)).toContainEqual([26, true])
  // A volume slider check alone misses imbalances before the music and FX buses.
  expect(await p.evaluate(() => window.mix.trackGain)).toBeCloseTo(0.30)
  await p.evaluate(() => { window.mix.shotGains = [] })
  await p.keyboard.down('j')
  await step(p, 15)
  await p.keyboard.up('j')
  const shots = await p.evaluate(() => window.mix.shotGains)
  for (const gain of [0.036, 0.108]) expect(shots.filter(v => v === gain)).toHaveLength(3)
  await click('audio')
  await state(p, 'paused')
  await expect.poll(playing).toBe('suspended')
  await p.keyboard.press('r')
  await p.keyboard.press('p')
  await p.locator('#musicVolume').press('Home')
  await click('soundClose')
  await state(p, 'paused')
  await click('primary')
  await expect.poll(playing).toBe('running')
  await expect.poll(mix).toEqual([100, 0, 80, 40])
  await click('pause')
  await leave(p)
  await expect.poll(playing).toBe('running')
  await expect.poll(() => p.evaluate(() => window.mix.started.filter(([n]) => n === 47).length)).toBe(2)
  await p.close()
  if (!file) {
    // Hold the initial audio context until an actual interaction. A direct
    // start must not queue the title track behind the first stage.
    const blocked = await pageFor(960, 540)
    await blocked.addInitScript(() => {
      let interacted = false
      document.addEventListener('click', () => { interacted = true }, { capture: true })
      const Native = window.AudioContext
      window.AudioContext = class extends Native {
        constructor() {
          super()
          this.suspend()
        }
        resume() {
          return interacted ? super.resume() : Promise.resolve()
        }
      }
    })
    await blocked.reload()
    await expect(blocked.locator('#loading')).toHaveCount(0)
    await expect.poll(() => blocked.evaluate(() => window.mix.master.context.state)).toBe('suspended')
    await blocked.locator('#primary').click()
    await expect.poll(() => blocked.evaluate(() => window.mix.master.context.state)).toBe('running')
    await expect.poll(() => blocked.evaluate(() => window.mix.decoded.length)).toBe(2)
    await step(blocked, 3)
    expect(await blocked.evaluate(() => window.mix.started)).toEqual([[26, true], [8, true]])
    await blocked.close()
  }
  const phone = await pageFor(375, 812, true)
  await phone.locator('#audio').tap()
  for (const [width, height] of [[375,812], [844,390], [568,320], [470,401], [390,366], [360,460], [320,568], [667,230], [430,280]]) {
    await phone.setViewportSize({width, height})
    await shot(phone, 'audio-' + width)
    expect(await phone.locator('#soundPanel').evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(1)
    for (const locator of ['#musicVolume', '#soundDone', '#soundClose', '#muteAll'])
      await phone.locator(locator).tap({trial:true})
    for (const name of ['背景音乐', '游戏音效', '环境声音']) {
      const volume = phone.getByRole('slider', { name })
      const current = await volume.inputValue()
      await phone.getByRole('button', { name: '降低' + name }).tap()
      await expect(volume).toHaveValue(String(Number(current) - 10))
      await phone.getByRole('button', { name: '提高' + name }).tap()
      await expect(volume).toHaveValue(current)
    }
  }
  const rect = await phone.locator('#musicVolume').boundingBox()
  await phone.touchscreen.tap(rect.x + 3, rect.y + rect.height/2)
  await expect(phone.locator('#musicVolume')).toHaveValue('0')
  const finger = await phone.context().newCDPSession(phone)
  const drag = (type, x) => finger.send('Input.dispatchTouchEvent', {
    type, touchPoints: x === undefined ? [] : [{ x: rect.x + x, y: rect.y + rect.height / 2 }],
  })
  await drag('touchStart', 8)
  await drag('touchMove', rect.width / 2)
  await drag('touchMove', rect.width - 3)
  await drag('touchEnd')
  await expect(phone.locator('#musicVolume')).toHaveValue('100')
  await finger.detach()
  await phone.locator('#soundDone').tap()
  await phone.locator('#manualFire').tap()
  await phone.locator('#primary').tap()
  await phone.evaluate(() => {
    const start = OscillatorNode.prototype.start
    window.mix.tones = 0
    OscillatorNode.prototype.start = function (...args) {
      window.mix.tones++
      return start.apply(this, args)
    }
  })
  await phone.locator('#jump').tap()
  await phone.locator('#fire').tap()
  expect(await phone.evaluate(() => window.mix.tones)).toBe(0)
  await phone.locator('#audio').tap()
  await state(phone, 'paused')
  await phone.locator('#soundDone').tap()
  await state(phone, 'paused')
  await phone.close()
  console.log('Title loop, audio levels, mute, pause, background, return and touch OK')
}
async function releaseChecks() {
  for (const [w, h, route] of [
    [960, 540, false], [375, 812, 'helm'], [844, 390, 'pilot'], [320, 568, 'yard'],
    [568, 320, 'station'], [640, 360, 'unknown'],
  ]) {
    const mobile = w !== 960
    const p = await pageFor(w, h, mobile, route)
    await state(p, 'start')
    await expect(p.locator('#station')).toHaveText('01 拆船滩')
    await expect(p.locator('#stage,#variant,#third,#fourth,#fifth,#sixth,#seventh,#eighth')).toHaveCount(0)
    await expect(p.locator('.actions button:visible')).toHaveText(['开始游戏'])
    await checkMenu(p)
    await shot(p, 'release-' + w)
    await p.locator('#records').click()
    await expect(p.locator('#recordBook p')).toHaveCount(2)
    await p.keyboard.press('j')
    await state(p, 'start')
    await p.locator('#recordBook button').click()
    await expect(p.locator('#recordBook')).toBeHidden()
    await p.locator('#primary').click()
    await step(p, 2)
    await state(p, 'playing')
    await expect(p).toHaveTitle(/01 拆船滩/)
    await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
    await p.locator('#pause').click()
    await checkMenu(p)
    await expect(p.locator('#difficulty')).toBeHidden()
    await expect(p.locator('#retry')).toHaveCount(0)
    await p.locator('#home').click()
    await expect(p.locator('#cancelHome')).toBeFocused()
    await shot(p, 'confirm-' + w)
    await p.keyboard.press('Escape')
    await expect(p.locator('#leaveGame')).toBeHidden()
    await state(p, 'paused')
    await leave(p)
    await expect(p.locator('#station')).toHaveText('01 拆船滩')
    await p.close()
  }
  if (!file) {
    const p = await pageFor(960, 540)
    for (const [, route, , practice] of entries) {
      for (const id of [route, practice]) {
        await p.goto(host + '?route=' + id + '&art=fine')
        await expect(p.locator('#loading')).toHaveCount(0)
        await expect(p.locator('canvas')).toHaveAttribute('width', '480')
        await expect(p.locator('#station')).toHaveText('01 拆船滩')
        await expect(p.locator('.actions button:visible')).toHaveText(['开始游戏'])
      }
    }
    await p.close()
  }
  console.log('Campaign title, first stage and legacy links OK')
}
async function orderChecks() {
  for (const [w, h] of [
    [1056, 594],
    [320, 568],
    [390, 844],
    [844, 390],
  ]) {
    const p = await pageFor(w, h, w !== 1056, 'stage')
    await shot(p, 'order-' + w)
    await checkMenu(p)
    for (const [i, [id, , name]] of entries.entries()) {
      if (i) await expect(p.locator('#' + id)).toHaveText('0' + (i + 1) + ' ' + name)
    }
    if (w === 320 || w === 1056) {
      for (const [i, [id, route, name, practice, boss]] of entries.entries()) {
        const num = '0' + (i + 1)
        async function checkEntry(button, key, text) {
          await p.locator('#' + button).click()
          await step(p, 4)
          await state(p, 'playing')
          await expect(p.locator('#lives use:not(.empty)')).toHaveCount(8)
          await expect(p).toHaveTitle('锈海快线 · ' + num + ' ' + text + ' | LuckyWebLab')
          if (!file) expect(new URL(p.url()).searchParams.get('route')).toBe(key)
          await p.locator('#pause').click()
          await expect(p.locator('#station')).toHaveText(num + '　' + text)
          await p.locator('#home').click()
          await checkMenu(p)
        }
        await checkEntry(id, route, name)
        await checkEntry(i ? 'variant' : 'stage', practice, boss + '练习')
        await p.locator('#stage').click()
        await step(p, 3)
        await p.locator('#pause').click()
        await p.locator('#home').click()
        await expect(p.locator('#station')).toHaveText('01　拆船滩')
      }
    }
    await p.close()
  }
  if (!file) {
    const demo = await pageFor(960, 540)
    for (const [button, slots] of [['primary', 3], ['variant', 3], ['stage', 8]]) {
      await demo.locator('#' + button).click()
      await step(demo, 4)
      await expect(demo.locator('#lives use')).toHaveCount(slots)
      await expect(demo.locator('#lives use:not(.empty)')).toHaveCount(slots)
      await demo.locator('#pause').click()
      await demo.locator('#home').click()
    }
    await demo.close()
  }
  console.log('Eight numbered stages, eight practice entries and return to title OK')
}
try {
  if (process.env.BRIDGE_SOUND) await soundChecks()
  else if (process.env.BRIDGE_PAD) await padChecks()
  else if (process.env.BRIDGE_ASSIST) await assistChecks()
  else if (process.env.BRIDGE_REVIVAL) await revivalChecks()
  else if (process.env.BRIDGE_STOCK) await stockChecks()
  else if (['touch', 'easy'].includes(process.env.BRIDGE_CAMPAIGN)) await autoCampaignChecks()
  else if (process.env.BRIDGE_CAMPAIGN) await campaignChecks()
  else if (process.env.BRIDGE_PILOT) await pilotChecks()
  else if (process.env.BRIDGE_ANCHOR) await anchorChecks()
  else if (process.env.BRIDGE_ORDER) await orderChecks()
  else if (process.env.BRIDGE_BOILER) await boilerChecks()
  else if (process.env.BRIDGE_PUMP) await pumpChecks()
  else if (process.env.BRIDGE_SHAFT) await shaftChecks()
  else if (process.env.BRIDGE_STREET) await streetChecks()
  else if (process.env.BRIDGE_TOUCH) await touchLayoutChecks()
  else if (process.env.BRIDGE_VIADUCT) await viaductChecks()
  else if (process.env.BRIDGE_STATION) await stationChecks()
  else if (!review) await releaseChecks()
  else if (file) {
    await keyboardStage()
    const mobile = await pageFor(844, 390, true, 'stage')
    await mobile.locator('#stage').tap()
    await step(mobile, 4)
    await expect(mobile.locator('#cabinet')).toHaveAttribute('data-phase', 'ready')
    await mobile.locator('#pause').tap()
    await state(mobile, 'paused')
    await mobile.locator('#home').tap()
    await state(mobile, 'start')
    await mobile.locator('#stage').tap()
    await step(mobile, 4)
    await expect(mobile.locator('#cabinet')).toHaveAttribute('data-phase', 'idle')
    await mobile.locator('#pause').tap()
    await mobile.locator('#retry').tap()
    await state(mobile, 'playing')
    await mobile.locator('#pause').tap()
    await mobile.locator('#home').tap()
    await expect(mobile.locator('#variant')).toHaveText('02 盐雾车站')
    await checkMenu(mobile)
    await shot(mobile, 'offline-title')
    await mobile.locator('#fifth').tap()
    await expect
      .poll(() =>
        mobile.evaluate(
          () =>
            window.mix.decoded.some((d) => Math.round(d) === 40) &&
            window.mix.decoded.some((d) => Math.round(d) === 10),
        ),
      )
      .toBe(true)
    await step(mobile, 20)
    expect(await mobile.evaluate(() => window.mix.started.slice(-2).sort())).toEqual([
      [10, true],
      [40, true],
    ])
    await expect(mobile.locator('main')).toHaveAttribute('data-car', '0')
    await mobile.locator('#pause').tap()
    await mobile.locator('#home').tap()
    await expect(mobile.locator('#variant')).toHaveText('检修车练习')
    await checkMenu(mobile)
    await mobile.locator('#variant').tap()
    await expect
      .poll(() => mobile.evaluate(() => window.mix.decoded.some((d) => Math.round(d) === 24)))
      .toBe(true)
    await step(mobile, 10)
    expect(await mobile.evaluate(() => window.mix.started.slice(-2).sort())).toEqual([
      [10, true],
      [24, true],
    ])
    await expect(mobile.locator('main')).toHaveAttribute('data-car', '10')
    await mobile.locator('#pause').tap()
    await mobile.locator('#home').tap()
    await expect(mobile.locator('#variant')).toHaveText('悬轨桥')
    await mobile.locator('#stage').tap()
    await step(mobile, 4)
    await mobile.locator('#pause').tap()
    await mobile.locator('#home').tap()
    await mobile.locator('#variant').tap()
    await step(mobile, 8)
    await expect(mobile.locator('main')).toHaveAttribute('data-rail', 'arrival')
    await expect(mobile.locator('#weapon')).toHaveText('脉冲枪')
    await mobile.locator('#pause').tap()
    await mobile.locator('#home').tap()
    await expect(mobile.locator('#variant')).toHaveText('封轨机练习')
    await mobile.locator('#variant').tap()
    await step(mobile, 56)
    await expect(mobile.locator('main')).toHaveAttribute('data-rail', 'exit')
    await expect
      .poll(() => mobile.evaluate(() => window.mix.decoded.some((t) => Math.round(t) === 20)))
      .toBe(true)
    await step(mobile, 3)
    expect(await mobile.evaluate(() => window.mix.started.at(-1))).toEqual([20, true])
    await shot(mobile, 'offline-interlock')
    await mobile.close()
    console.log('Standalone file, mobile boss, retry and direct station entry OK')
  } else await onlineChecks()
  expect(errors).toEqual([])
} finally {
  await browser.close()
}
