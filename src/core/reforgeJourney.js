import { gameManager as game } from './gameManager.js'
import { LAST_WAVE, REKINDLE_WAVE } from './balance.js'
import { EventEmitter } from './eventEmitter.js'
import { bestiary } from './bestiary.js'
import { BLUEPRINTS, blueprints } from './blueprints.js'
import { bossNameForWave } from '../combat/bossMechanics.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { presets } from '../items/presets.js'

export const ROUTES = ['iron', 'hollow', 'blood']
// Enough for a top-rank upgrade and a third rank, on top of the usual
// 17 embers at the next restart. The bonus is paid on the killing blow.
export const BLOOD_REWARD = 8

const weapons = Object.keys(BLUEPRINTS).filter(id => !['thornmail', 'crown'].includes(id))
const runeIds = ['might', 'vigor', 'haste']
const temperIds = ['power', 'heal']
const list = value => Array.isArray(value) ? value : []

function target(id, first, challenge) {
  return { id, name: bossNameForWave(first), waves: [first, first + 30, first + 60], challenge }
}

export const HUNTS = [
  target('lord', 265, 'Burn or reflect to break 4 seals before harvest, or kill early.'),
  target('troll', 255, 'Break 9 plates or kill before the first swing. Stonebreaker cracks two.'),
  target('knight', 250, 'Crit, double strike or kill before the first bash.'),
  target('wyvern', 260, 'Kill before the second dive. Frost grounds the Wyvern.'),
  target('dragon', 270, 'Deal 8% HP before the first breath. Dawnspear counts twice.'),
  target('king', 245, 'Defeat before the second Royal cleave.'),
]

function contract(id, completed) {
  const target = HUNTS.find(t => t.id === id)
  if (!target) return null
  const clears = target.waves.filter(n => list(completed).includes(n)).slice(0, 2)
  return { ...target, clears, done: clears.length === 2 }
}

const COSTS = [1, 2, 3, 4, 5]
const PERKS = {
  might: { name: 'Tempered edge', icon: 'emberblade', desc: '+12% attack' },
  heart: { name: 'Iron heart', icon: 'heart', desc: '+12% max HP' },
  mastery: { name: 'War lore', icon: 'hero', desc: '+12% class damage' },
  forge: { name: 'Hotter coals', icon: 'anvil', desc: '+2 forge levels for tier odds' },
  shortcut: { name: 'Cavern pass', icon: 'map', desc: 'Start at wave 220', costs: [5] },
  runes: { name: 'Rune etching', icon: 'ring', desc: '+5% chance of a secondary stat' },
}

const natural = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0)

class ReforgeJourney extends EventEmitter {
  constructor() {
    super()
    this.loadState()
  }

  get bestWave() {
    return Math.max(this._bestWave, game.maxWave)
  }

  // maxWave is the highest wave reached, including a boss still alive.
  // Only this journey can feed the fire, even after revisiting an earlier zone.
  preview() {
    const cleared = game.roadCleared ? game.maxWave : Math.max(0, game.maxWave - 1)
    const threshold = this.legacyRun ? 140 : REKINDLE_WAVE
    const ready = cleared >= threshold
    const extra = ready ? Math.floor((cleared - threshold) / 40) : 0
    return {
      cleared,
      ready,
      reward: ready ? 3 + extra : 0,
      next: ready ? threshold + (extra + 1) * 40 : threshold,
    }
  }

  get weapons() {
    return weapons.filter(id => blueprints.known(id))
  }

  get nextTemper() {
    return this.legacy ? [90, 220][this.tempers.length] ?? null : null
  }

  get temperReady() {
    return this.nextTemper !== null && game.maxWave >= this.nextTemper
  }

  temper(choice) {
    if (!this.temperReady || !temperIds.includes(choice) || !game.spendScrap(10)) return false
    this.tempers.push(choice)
    this.emit('changed')
    return true
  }

  get hunts() {
    if (!this.count || this.runeReady || this.rune) return []
    const first = ((this.count - 1) * 2) % HUNTS.length
    return [...HUNTS.slice(first), ...HUNTS.slice(0, first)]
      .filter(t => bestiary.entries.get(t.name)?.beaten).slice(0, 2)
  }

  hunting(wave) {
    return !!this.hunt && !this.hunt.done && this.hunt.waves.includes(wave) && !this.hunt.clears.includes(wave)
  }

  recordHunt(wave) {
    if (!this.hunting(wave)) return false
    this.hunt.clears.push(wave)
    if (this.hunt.clears.length === 2) {
      this.hunt.done = true
      if (!this.marks.includes(this.hunt.id)) this.marks.push(this.hunt.id)
      this.runeReady = true
    }
    this.emit('changed')
    return true
  }

  chooseRune(id) {
    if (!this.runeReady || !runeIds.includes(id)) return false
    this.rune = id
    this.runeReady = false
    this.emit('changed')
    return true
  }

  takeRune() {
    const id = this.rune
    this.rune = null
    if (id) this.emit('changed')
    return id
  }

  // Carry tenths across small boss rewards instead of rounding every fight.
  bossEssence(base) {
    if (this.route !== 'iron') return base
    const tenths = base * 3 + this.ironRemainder
    this.ironRemainder = tenths % 10
    return base + Math.floor(tenths / 10)
  }

  get bloodPaid() {
    return this.bloodReward > 0
  }

  completeRoute(wave) {
    if (wave !== LAST_WAVE || game.wave !== wave || game.roadCleared || game.farmMode.active ||
        this.route !== 'blood' || this.bloodPaid) return false
    this.bloodReward = BLOOD_REWARD
    this.embers += this.bloodReward
    this.emit('changed')
    return true
  }

  leaveRoute() {
    if (!this.route || game.roadCleared || (game.isBossWave(game.wave) && !game.farmMode.active)) return false
    this.route = null
    this.ironRemainder = 0
    this.emit('changed')
    return true
  }

  start(journey, { legacy = null, hunt = null, shortcut = false, route = null, preset = null } = {}) {
    const { reward } = this.preview()
    if (!reward || !journey || journey.pending) return 0
    if (legacy !== null && !this.weapons.includes(legacy)) return 0
    if (hunt !== null && !this.hunts.some(t => t.id === hunt)) return 0
    if (typeof shortcut !== 'boolean' || (shortcut && !this.getLevel('shortcut'))) return 0
    if (route !== null && !ROUTES.includes(route)) return 0
    // The plan is only a preview. Resolve every piece against the live stash
    // after all other checks, before changing the road or spending anything.
    if (preset !== null && (!Number.isInteger(preset) || !presets.entries[preset])) return 0
    const outfit = preset === null ? null : presets.entries[preset]
    if (legacy !== null) {
      const weapon = outfit ? presets.preview(outfit).pieces.leftHand : gear.getSlot('leftHand')
      if (weapon?.unique === legacy) return 0
    }
    if (outfit && (preset !== presets.active || !presets.worn(outfit)) && !presets.equip(preset)) return 0
    this.legacy = legacy
    this.tempers = []
    this.hunt = contract(hunt)
    this.ashBlessing = false
    this.route = route
    this.ironRemainder = 0
    this.bloodReward = 0
    this._bestWave = this.bestWave
    this.count++
    this.embers += reward
    // Reset the reward threshold before notifying any listener, including saves.
    game.maxWave = shortcut ? 220 : 1
    game.roadCleared = false
    this.legacyRun = false
    game.failedBosses.clear()
    journey.failed = 0
    journey.finished = false
    journey.receipt = null
    game.emit('journeyStarted')
    game.setWave(game.maxWave)
    game.exitFarmMode()
    this.emit('changed')
    return reward
  }

  getLevel(id) {
    return Object.hasOwn(PERKS, id) ? this.levels[id] : 0
  }

  upgrades() {
    return Object.entries(PERKS).map(([id, perk]) => ({
      id,
      ...perk,
      level: this.levels[id],
      maxLevel: (perk.costs ?? COSTS).length,
      cost: (perk.costs ?? COSTS)[this.levels[id]] ?? Infinity,
    }))
  }

  buy(id) {
    if (!Object.hasOwn(PERKS, id)) return false
    const cost = (PERKS[id].costs ?? COSTS)[this.levels[id]]
    if (!cost || cost > this.embers) return false
    this.embers -= cost
    this.levels[id]++
    this.emit('changed')
    return true
  }

  get damageMultiplier() {
    return 1 + (this.levels.might + Number(this.ashBlessing)) * 0.12
  }
  get hpMultiplier() {
    return 1 + this.levels.heart * 0.12
  }
  get skillMultiplier() {
    return 1 + (this.levels.mastery + Number(this.ashBlessing)) * 0.12
  }
  get forgeBonus() {
    return this.levels.forge * 2
  }
  get affixBonus() {
    return this.levels.runes * 0.05
  }

  getSerializableState() {
    return {
      legacyRun: this.legacyRun, count: this.count, embers: this.embers, bestWave: this.bestWave,
      levels: { ...this.levels }, legacy: this.legacy, tempers: [...this.tempers], ashBlessing: this.ashBlessing,
      route: this.route, bloodPaid: this.bloodPaid, bloodReward: this.bloodReward, ironRemainder: this.ironRemainder,
      hunt: this.hunt && { id: this.hunt.id, clears: [...this.hunt.clears] },
      marks: [...this.marks], rune: this.rune, runeReady: this.runeReady,
    }
  }

  loadState(data = {}) {
    this.legacyRun = data.legacyRun === true
    this.count = natural(data.count)
    this.embers = natural(data.embers)
    this.legacy = this.count && weapons.includes(data.legacy) ? data.legacy : null
    this.tempers = this.legacy ? list(data.tempers).filter(id => temperIds.includes(id)).slice(0, 2) : []
    this.route = this.count && ROUTES.includes(data.route) ? data.route : null
    this.ironRemainder = this.route === 'iron' ? natural(data.ironRemainder) % 10 : 0
    // Older clears stored only a paid flag. Preserve the original receipt
    // without changing the balance, even if the player has spent the bonus.
    this.bloodReward = this.route === 'blood' && data.bloodPaid === true
      ? natural(data.bloodReward) || 3 : 0
    // Retire the trial without replaying or confiscating an earned blessing.
    // An in-flight ticket is refunded once. New saves omit the old flag.
    if (this.count >= 3 && data.shortcut === true && game.wave === 220 && game.maxWave === 220)
      this.embers += 2
    this.ashBlessing = this.count >= 3 && this.route === null && data.ashBlessing === true
    this.hunt = this.count >= 2 ? contract(data.hunt?.id, data.hunt?.clears) : null
    this.marks = HUNTS.map(t => t.id).filter(id => list(data.marks).includes(id))
    this.rune = this.count >= 2 && runeIds.includes(data.rune) ? data.rune : null
    this.runeReady = this.count >= 2 && !this.rune && data.runeReady === true
    this._bestWave = natural(data.bestWave)
    this.levels = Object.fromEntries(
      Object.keys(PERKS).map((id) => [id, Math.min((PERKS[id].costs ?? COSTS).length, natural(data.levels?.[id]))])
    )
  }
}

export const rekindle = new ReforgeJourney()
