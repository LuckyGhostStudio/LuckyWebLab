import { test } from 'node:test'
import assert from 'node:assert/strict'
import { duration, scoreBook } from '../src/arcade/switchyard/bridge/records.ts'

function store() {
  const values = new Map()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

const first = { ticks: 20000, kills: 120, deaths: 10, continuesUsed: 1 }

test('records keep a single real run per mode across reloads and exact ties', () => {
  const db = store()
  const book = scoreBook(() => db)
  assert.equal(book.read(true), undefined)
  assert.equal(book.submit(true, first), 'first')
  const moreKills = { ...first, kills: 160 }
  assert.equal(book.submit(true, moreKills), 'unchanged')
  assert.equal(book.submit(false, moreKills), 'first')
  const reloaded = scoreBook(() => db)
  assert.deepEqual(reloaded.read(false), moreKills)
  assert.deepEqual(reloaded.read(true), first)
})

test('rank by continues, deaths, then simulation ticks, ignoring extra kills', () => {
  const db = store()
  const book = scoreBook(() => db)
  book.submit(true, first)
  const noContinue = { ...first, continuesUsed: 0, deaths: 11, ticks: 21000 }
  const fewerLosses = { ...noContinue, deaths: 8, ticks: 23000 }
  const faster = { ...fewerLosses, ticks: 22999, kills: 112 }
  for (const score of [noContinue, fewerLosses, faster]) {
    assert.equal(book.submit(true, score), 'improved')
    assert.deepEqual(book.read(true), score)
  }
  for (const score of [first, noContinue, fewerLosses, faster]) {
    assert.equal(book.submit(true, score), 'unchanged')
    assert.deepEqual(book.read(true), faster)
  }
})

test('invalid and missing data do not block a new record', () => {
  for (const invalid of ['{', 'null', '[]', '{"ticks":1}', JSON.stringify({ ...first, ticks: -3 }),
    JSON.stringify({ ...first, kills: '<invalid>' })]) {
    const db = store()
    db.setItem('rust-sea.best.v1.classic', invalid)
    const book = scoreBook(() => db)
    assert.equal(book.read(false), undefined)
    assert.equal(book.submit(false, first), 'first')
    assert.deepEqual(book.read(false), first)
  }
})

test('a blocked origin or quota error keeps the better score in the open tab', () => {
  const blocked = () => { throw new Error('storage unavailable') }
  const db = store()
  scoreBook(() => db).submit(false, first)
  db.setItem = blocked
  for (const access of [blocked, () => db]) {
    const book = scoreBook(access)
    const faster = { ...first, ticks: 17000 }
    assert.equal(book.submit(false, faster), 'temporary')
    assert.equal(book.submit(false, first), 'unchanged')
    assert.deepEqual(book.read(false), faster)
    assert.equal(book.read(true), undefined)
  }
})

test('elapsed time uses total ticks without rounding individual stage times', () => {
  assert.equal(duration(0), '00:00.00')
  assert.equal(duration(3599), '00:59.98')
  assert.equal(duration(3600), '01:00.00')
  assert.equal(duration(2370), '00:39.50')
  assert.equal(duration(360000), '100:00.00')
})
