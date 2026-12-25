import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, ground } from '../src/arcade/switchyard/world.ts'

const neutral = { x: 0, y: 0, jump: false, fire: false }
function step(run, input = {}, count = 1) {
  for (let i = 0; i < count; i++) run.step({ ...neutral, ...input })
}
for (const x of [-1, 0, 1])
  for (const y of [-1, 0, 1]) {
    if (!x && !y) continue
    test('air aim ' + x + ', ' + y, () => {
      const run = new Run()
      step(run, { jump: true }, 1)
      step(run, {}, 8)
      step(run, { x, y, fire: true })
      const [b] = run.bullets
      assert.equal(Math.round(b.vx / Math.hypot(b.vx, b.vy)), x)
      assert.equal(Math.round(b.vy / Math.hypot(b.vx, b.vy)), y)
      assert.ok(run.player.spin > 0)
    })
  }
test('jump onto a deck, hold down to duck, then drop with jump', () => {
  const r = new Run()
  step(r, { x: 1 }, 34)
  step(r, { x: 1, jump: true })
  step(r, { x: 1 }, 44)
  assert.equal(r.player.support, 1)
  step(r, { y: 1, fire: true }, 4)
  assert.equal(r.player.crouch, true)
  assert.equal(r.player.support, 1)
  assert.equal(r.bullets[0].vy, 0)
  step(r, { y: 1, jump: true })
  step(r, {}, 20)
  assert.equal(r.player.y, ground)
})
test('a shoulder-height bolt misses a prone player, a hit drops the upgrade, respawn is protected', () => {
  const r = new Run()
  const bolt = () => r.bullets.push({ x: r.player.x + 1, y: ground - 18, vx: -1, vy: 0, hostile: true })
  r.player.spread = true
  bolt()
  step(r, { y: 1 })
  assert.equal(r.player.lives, 3)
  bolt()
  step(r)
  assert.equal(r.player.lives, 2)
  assert.equal(r.player.spread, false)
  step(r, {}, 30)
  bolt()
  step(r)
  assert.equal(r.player.lives, 2)
  step(r, {}, 120)
  bolt()
  step(r)
  assert.equal(r.player.lives, 1)
})
test('spread changes fire coverage', () => {
  const r = new Run()
  r.player.spread = true
  step(r, { fire: true })
  assert.deepEqual(
    r.bullets.map((b) => Math.sign(b.vy)),
    [-1, 0, 1],
  )
})
for (const route of ['blind', 'lower', 'upper', 'jump']) {
  test('full route ' + route, () => {
    const r = new Run()
    let picked = false
    for (let t = 0; t < 3600 && !r.result; t++) {
      const dodge = [423, 1007, 1643].some((start) => t >= start && t < start + 80)
      const low = (route === 'lower' || route === 'upper') && dodge
      const hop =
        (route === 'upper' && [34, 82, 130].includes(t)) || (route === 'jump' && [437, 941, 1526].includes(t))
      step(r, { x: low ? 0 : 1, y: low ? 1 : 0, fire: true, jump: hop })
      picked ||= r.player.spread
    }
    assert.equal(r.result, route === 'blind' ? 'lost' : 'won')
    if (route === 'lower') {
      assert.equal(r.player.lives, 3)
      assert.equal(picked, false)
    }
    if (route === 'upper') assert.ok(picked)
    if (route !== 'blind') assert.ok(r.tick >= 1800 && r.tick <= 3600)
    const finalTick = r.tick
    step(r, {}, 10)
    assert.equal(r.tick, finalTick)
  })
}
