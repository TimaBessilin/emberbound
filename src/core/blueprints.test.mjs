import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { BLUEPRINTS, blueprints as book } from './blueprints.js'
import { REGION_GATES, LAST_WAVE } from './balance.js'
import { gameManager as game } from './gameManager.js'
import { rekindle } from './reforgeJourney.js'
import { UNIQUE_ITEMS } from '../items/itemData.js'

beforeEach(() => book.loadState())

test('every signature has a page and each torn piece comes from one distinct boss in its biome', () => {
  assert.deepEqual(Object.keys(BLUEPRINTS).sort(), Object.keys(UNIQUE_ITEMS).sort())
  const waves = new Set()
  for (const [id, spec] of Object.entries(BLUEPRINTS)) {
    const plan = book.get(id)
    assert.equal(plan.known, false)
    assert.equal(plan.pieces, 0)
    assert.equal(plan.total, id === 'emberblade' ? 1 : 3)
    assert.equal(spec.waves.length, id === 'emberblade' ? 0 : 3)
    for (const wave of spec.waves) {
      assert.ok(game.isBossWave(wave))
      assert.equal(
        REGION_GATES.findLastIndex((gate) => wave >= gate),
        spec.zone
      )
      assert.ok(!waves.has(wave))
      waves.add(wave)
    }
  }
  assert.equal(waves.size, 21)
  assert.equal(LAST_WAVE - Math.max(...waves), 90)
  assert.equal(book.reward(30), null)
  assert.equal(book.reward(4), null)
  assert.equal(book.reward(155), null)
  book.teach('emberblade')
  for (let wave = 5; wave <= LAST_WAVE; wave += 5) book.reward(wave)
  assert.ok(Object.keys(BLUEPRINTS).every((id) => book.known(id)))
})

test('tutorial blade is a full page, armor grants one loose piece and only one fitting', (t) => {
  let changes = 0
  t.after(book.on('changed', () => changes++))
  assert.deepEqual(book.teach('emberblade'), { id: 'emberblade', pieces: 1, total: 1, completed: true })
  assert.equal(book.teach('emberblade'), null)
  assert.equal(book.get('emberblade').crafts, 0)
  assert.equal(book.teach('daggers'), null)
  assert.deepEqual(book.teach('thornmail'), { id: 'thornmail', pieces: 1, total: 3, completed: false })
  assert.equal(book.teach('crown'), null)
  assert.equal(book.teach('thornmail'), null)
  assert.equal(book.get('thornmail').nextWave, 5)
  assert.equal(book.reward(5).pieces, 2)
  assert.equal(book.reward(5), null)
  assert.equal(book.reward(20).completed, true)
  assert.equal(book.reward(55), null)
  assert.equal(book.get('thornmail').nextWave, null)
  assert.deepEqual(book.get('thornmail').foundWaves, [5, 20])
  assert.equal(book.get('crown').pieces, 0)
  assert.equal(changes, 4)
})

test('a late fitting can stitch an incomplete page without duplicating a first clear', () => {
  book.reward(315)
  assert.equal(book.get('crown').nextWave, 240)
  book.reward(240)
  assert.equal(book.get('crown').nextWave, 395)
  assert.equal(book.teach('crown').completed, true)
  assert.equal(book.reward(395), null)
  assert.equal(book.known('crown'), true)
  book.loadState()
  for (const wave of [55, 20, 5]) book.reward(wave)
  assert.equal(book.teach('thornmail'), null)
  assert.equal(book.teach('crown'), null)
  assert.equal(book.get('thornmail').pieces, 3)
})

test('revisiting a gate after Rekindle cannot duplicate its torn piece, even across reload', () => {
  book.teach('emberblade')
  book.teach('crown')
  book.crafted('emberblade')
  assert.equal(book.reward(650).pieces, 1)
  game.maxWave = 651
  rekindle.loadState()
  assert.ok(rekindle.start({}) > 0)
  const saved = JSON.parse(JSON.stringify(book.getSerializableState()))
  book.loadState(saved)
  assert.equal(book.known('emberblade'), true)
  assert.equal(book.get('emberblade').crafts, 1)
  assert.equal(book.get('crown').tutorial, true)
  assert.equal(book.reward(650), null)
  assert.equal(book.get('maul').nextWave, 720)
  assert.equal(book.reward(720).pieces, 2)
  assert.equal(book.reward(810).completed, true)
  assert.deepEqual(saved.found, [650])
  assert.equal(book.get('maul').nextWave, null)
})

test('mastery applies to the next order and never leaks into another signature', () => {
  assert.equal(book.crafted('hammer'), null)
  book.teach('emberblade')
  book.reward(360)
  book.reward(220)
  assert.equal(book.get('hammer').nextWave, 280)
  book.reward(280)
  for (let n = 0; n < 20; n++) {
    const expected = n >= 16 ? 3 : n >= 8 ? 2 : n >= 3 ? 1 : 0
    assert.equal(book.get('hammer').level, expected)
    assert.equal(book.get('hammer').nextLevel, [3, 8, 16, null][expected])
    assert.equal(book.bonus('hammer'), 10 * expected)
    assert.equal(book.bonus('emberblade'), 0)
    assert.equal(book.crafted('hammer').crafts, n + 1)
    book.loadState(book.getSerializableState())
  }
})

test('migration preserves legacy unlocks, accounts for clears and excludes the unbraved boss', () => {
  book.migrate({ game: {}, state: {}, journey: { muted: true } })
  assert.ok(Object.keys(BLUEPRINTS).every((id) => !book.known(id)))
  book.migrate({ journey: { lesson: 1 } })
  assert.equal(book.known('emberblade'), true)
  assert.equal(book.get('thornmail').pieces, 0)
  book.migrate({ game: { maxWave: 5 }, journey: { lesson: 2 } })
  assert.deepEqual(
    Object.keys(BLUEPRINTS).filter((id) => book.known(id)),
    ['emberblade', 'thornmail', 'daggers', 'hammer', 'crown']
  )
  book.migrate({ game: { wave: 1, maxWave: 1 }, journey: { lesson: 2 }, state: { rekindle: { count: 1 } } })
  assert.equal(book.known('spear'), true)
  assert.equal(book.known('bloodaxe'), true)
  assert.equal(book.known('maul'), false)
  book.migrate({ state: { rekindle: { count: 2 } } })
  assert.equal(book.known('maul'), true)
  book.migrate({ game: { maxWave: 810 }, journey: { lesson: 2 } })
  assert.equal(book.get('maul').pieces, 2)
  assert.equal(book.get('maul').nextWave, 810)
  book.migrate({ game: { maxWave: 810 }, journey: { trophies: [810] } })
  assert.equal(book.known('maul'), true)
  book.migrate({ state: { rekindle: { bestWave: 811 } } })
  assert.equal(book.known('maul'), true)
})

test('a first-road book moves every seam exactly once, preserving mastery and the tutorial piece', () => {
  const first = [5, 10, 15, 20, 25, 35, 40, 50, 60, 45, 55, 75, 80, 90, 105, 95, 115, 135, 140, 145, 150]
  const second = Object.values(BLUEPRINTS).flatMap((page) => page.waves)
  for (const [i, wave] of first.entries()) {
    book.loadState({ found: [wave] })
    const saved = book.getSerializableState()
    assert.deepEqual(saved.found, [second[i]])
    assert.equal(saved.version, 2)
    book.loadState(saved)
    assert.deepEqual(book.getSerializableState(), saved)
  }
  book.migrate({
    game: { maxWave: 55 },
    journey: { lesson: 2 },
    state: {
      blueprints: {
        taught: ['emberblade'],
        apprentice: 'crown',
        found: [20, 25, 35, 45],
        crafts: { daggers: 16 },
      },
    },
  })
  assert.equal(book.get('crown').pieces, 2)
  assert.equal(book.get('crown').nextWave, 315)
  assert.equal(book.get('daggers').bonus, 30)
  assert.equal(book.get('hammer').pieces, 0)
  assert.deepEqual(book.get('thornmail').foundWaves, [5, 20])
  assert.equal(book.reward(55).completed, true)
  assert.equal(book.reward(90), null)
})

test('malformed and duplicate data cannot award unknown, repeated or unearned mastery', () => {
  book.loadState({
    found: [25, 25, 17, '35', 30],
    taught: ['toString'],
    apprentice: 'maul',
    crafts: { maul: 100, daggers: 7 },
  })
  assert.equal(book.known('toString'), false)
  assert.equal(book.reward('35'), null)
  assert.equal(book.bonus('maul'), 0)
  assert.equal(book.get('daggers').crafts, 0)
  assert.equal(book.get('daggers').pieces, 1)
  book.loadState(null)
  assert.equal(book.get('daggers').pieces, 0)
})

test('the save manager migrates legacy campaigns once, preserves torn pages and clears them on full reset', async (t) => {
  const { saveManager, journey } = await import('./saveManager.js')
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const storage = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  })

  storage.set('emberbound.v1', JSON.stringify({ game: { maxWave: 810 }, state: {}, journey: { lesson: 2 } }))
  saveManager.load()
  assert.equal(book.known('daggers'), true)
  assert.equal(book.get('maul').pieces, 2)
  saveManager.save()
  assert.ok(JSON.parse(storage.get('emberbound.v1')).state.blueprints)

  // The first scroll book recorded waves 20 and 25 as two pieces of the daggers.
  storage.set(
    'emberbound.v1',
    JSON.stringify({
      game: { maxWave: 25 },
      journey: { lesson: 2, trophies: [25] },
      state: {
        blueprints: {
          taught: ['emberblade'],
          found: [20, 25],
          crafts: { emberblade: 8 },
        },
      },
    })
  )
  saveManager.load()
  assert.equal(book.bonus('emberblade'), 20)
  assert.deepEqual(book.get('daggers').foundWaves, [90, 145])
  assert.deepEqual(book.get('thornmail').foundWaves, [5, 20])
  assert.equal(book.known('hammer'), false)
  saveManager.save()
  const upgraded = JSON.parse(storage.get('emberbound.v1')).state.blueprints
  assert.equal(upgraded.version, 2)
  saveManager.load()
  assert.deepEqual(book.getSerializableState(), upgraded)

  // The same lesson flag on a modern save cannot grant every former recipe.
  book.loadState()
  book.teach('emberblade')
  book.teach('thornmail')
  book.reward(5)
  book.crafted('emberblade')
  journey.lesson = 2
  game.maxWave = 6
  saveManager.save()
  book.loadState()
  saveManager.load()
  assert.equal(book.get('emberblade').crafts, 1)
  assert.equal(book.get('thornmail').pieces, 2)
  assert.equal(book.known('daggers'), false)
  assert.equal(book.reward(5), null)
  assert.equal(book.reward(20).completed, true)

  assert.equal(saveManager.resetProgress(), true)
  saveManager.load()
  assert.ok(Object.keys(BLUEPRINTS).every((id) => book.get(id).pieces === 0))
  assert.equal(book.get('emberblade').crafts, 0)
})
