import { EventEmitter } from './eventEmitter.js'

// A page is torn along fixed seams. Each boss owns one specific piece, even
// after a return trip or Rekindle. The starter blade is taught in one step.
const page = (zone, ...waves) => Object.freeze({ zone, waves: Object.freeze(waves) })
export const BLUEPRINTS = Object.freeze({
  emberblade: page(0),
  thornmail: page(0, 5, 20, 55),
  daggers: page(1, 90, 145, 205),
  hammer: page(2, 220, 280, 360),
  crown: page(2, 240, 315, 395),
  bloodaxe: page(3, 420, 490, 580),
  spear: page(3, 455, 535, 630),
  maul: page(4, 650, 720, 810),
})

// Unversioned saves identified each piece by the boss that dropped it.
// Map by page and seam, since wave 20 used to drop a dagger fragment and
// now drops part of Thornmail. Never remap a save a second time.
const version = 2
const firstRoad = {
  thornmail: [5, 10, 15],
  daggers: [20, 25, 35],
  hammer: [40, 50, 60],
  crown: [45, 55, 75],
  bloodaxe: [80, 90, 105],
  spear: [95, 115, 135],
  maul: [140, 145, 150],
}
const moved = new Map(
  Object.entries(firstRoad).flatMap(([id, waves]) => waves.map((wave, i) => [wave, BLUEPRINTS[id].waves[i]]))
)

const drops = new Map(Object.entries(BLUEPRINTS).flatMap(([id, spec]) => spec.waves.map((w) => [w, id])))
const ranks = [3, 8, 16]
const valid = (id) => typeof id === 'string' && Object.hasOwn(BLUEPRINTS, id)
const armor = (id) => id === 'thornmail' || id === 'crown'
const natural = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0)
const list = (data) => (Array.isArray(data) ? data : [])

class Blueprints extends EventEmitter {
  constructor() {
    super()
    this.loadState()
  }

  get(id) {
    if (!valid(id)) return null
    const { zone, waves } = BLUEPRINTS[id]
    const total = waves.length || 1
    const tutorial = this.apprentice === id
    const foundWaves = waves.filter((wave) => this.found.has(wave))
    const pieces = this.taught.has(id) ? total : Math.min(total, foundWaves.length + Number(tutorial))
    const known = pieces === total
    const nextWave = known ? null : (waves.find((wave) => !this.found.has(wave)) ?? null)
    const crafts = this.crafts[id] || 0
    const level = ranks.filter((n) => crafts >= n).length
    return {
      id,
      zone,
      waves,
      foundWaves,
      tutorial,
      pieces,
      total,
      known,
      nextWave,
      crafts,
      level,
      nextLevel: ranks[level] ?? null,
      bonus: level * 10,
    }
  }

  known(id) {
    return this.get(id)?.known ?? false
  }

  bonus(id) {
    return this.get(id)?.bonus ?? 0
  }

  // A tutorial fitting adds one loose piece. It does not spend the first
  // boss's drop, and still works if the player fought that boss beforehand.
  teach(id) {
    if (id === 'emberblade') {
      if (this.taught.has(id)) return null
      this.taught.add(id)
    } else {
      if (!armor(id) || this.apprentice) return null
      const complete = this.known(id)
      this.apprentice = id
      if (complete) {
        this.emit('changed')
        return null
      }
    }
    return this._receipt(id)
  }

  reward(wave) {
    const id = drops.get(wave)
    if (!id || this.found.has(wave) || this.known(id)) return null
    this.found.add(wave)
    return this._receipt(id)
  }

  _receipt(id) {
    const { pieces, total, known } = this.get(id)
    this.emit('changed')
    return { id, pieces, total, completed: known }
  }

  // The forge rolls using the previous mastery. Count only paid, completed
  // crafts, so a newly reached rank applies starting with the next order.
  crafted(id) {
    if (!this.known(id)) return null
    this.crafts[id] = Math.min(Number.MAX_SAFE_INTEGER, (this.crafts[id] || 0) + 1)
    const result = this.get(id)
    this.emit('changed')
    return result
  }

  getSerializableState() {
    return {
      version,
      taught: [...this.taught],
      apprentice: this.apprentice,
      found: [...this.found],
      crafts: { ...this.crafts },
    }
  }

  needsMigration(data) {
    return natural(data?.version) < version
  }

  loadState(data) {
    this.taught = new Set(list(data?.taught).filter(valid))
    this.apprentice = armor(data?.apprentice) ? data.apprentice : null
    const waves = list(data?.found)
    const found = this.needsMigration(data) ? waves.map((wave) => moved.get(wave)) : waves
    this.found = new Set(found.filter((wave) => drops.has(wave)))
    this.crafts = {}
    for (const id of Object.keys(BLUEPRINTS)) {
      const count = natural(data?.crafts?.[id])
      if (count && this.known(id)) this.crafts[id] = count
    }
  }

  // Old campaigns never had to collect pages. Keep their former choices
  // and credit past victories, but reaching a boss does not count as a win.
  migrate(save) {
    const { journey, game, state } = save ?? {}
    const previous = state?.blueprints
    if (previous) {
      this.loadState(previous)
    } else {
      const lesson = natural(journey?.lesson)
      const trips = natural(state?.rekindle?.count)
      const taught = []
      if (lesson >= 1) taught.push('emberblade')
      if (lesson >= 2) taught.push('thornmail', 'daggers', 'hammer', 'crown')
      if (trips >= 1) taught.push('bloodaxe', 'spear')
      if (trips >= 2) taught.push('maul')
      this.loadState({ version, taught })
    }
    const reached = Math.max(natural(game?.wave), natural(game?.maxWave), natural(state?.rekindle?.bestWave))
    const trophies = new Set(list(journey?.trophies))
    for (const wave of drops.keys()) {
      if (wave < reached || trophies.has(wave)) this.found.add(wave)
    }
  }
}

export const blueprints = new Blueprints()
