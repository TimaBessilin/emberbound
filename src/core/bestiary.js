import { LAST_WAVE } from './balance.js'
import { BOSS_NAMES, bossNameForWave } from '../combat/bossMechanics.js'

export const ENEMY_NAMES = ['Goblin', 'Skeleton', 'Zombie', 'Bat', 'Dragon', 'Demon', 'Scorpion', 'Spider']

export function foeAt(wave) {
  if (wave % 5 === 0) return bossNameForWave(wave)
  // The guards at the first gate are goblins, including during rematches.
  return wave === 4 ? 'Goblin' : ENEMY_NAMES[(wave - 1) % ENEMY_NAMES.length]
}

const valid = n => Number.isSafeInteger(n) && n > 0 && n <= LAST_WAVE
const traits = ['armored', 'enraged', 'regenerating', 'swift']

// Keep high-water marks instead of counting spawns: reloads, farming and
// returning to a previous island cannot inflate victories or erase a record.
export class Bestiary {
  constructor() {
    this.entries = new Map()
  }

  observe(wave, defeated = false, trait) {
    if (!valid(wave)) return
    const name = foeAt(wave)
    const entry = this.entries.get(name) || { seen: 0, beaten: 0, traits: [] }
    entry.seen = Math.max(entry.seen, wave)
    if (defeated) entry.beaten = Math.max(entry.beaten, wave)
    if (wave % 5 && traits.includes(trait) && !entry.traits.includes(trait)) entry.traits.push(trait)
    this.entries.set(name, entry)
  }

  getSerializableState() {
    return Object.fromEntries(this.entries)
  }

  loadState(saved) {
    this.entries.clear()
    for (const name of [...ENEMY_NAMES, ...BOSS_NAMES]) {
      const record = saved?.[name]
      if (!valid(record?.seen) || foeAt(record.seen) !== name) continue
      const beaten = record.beaten
      this.observe(record.seen)
      if (valid(beaten) && beaten <= record.seen && foeAt(beaten) === name) this.observe(beaten, true)
      if (Array.isArray(record.traits))
        for (const trait of traits) if (record.traits.includes(trait)) this.observe(record.seen, false, trait)
    }
  }

  migrate(bestWave, trophies, complete) {
    this.entries.clear()
    // Older saves only tell us which gates were crossed. Never invent
    // affixes or mark the last living boss as slain.
    const last = Math.min(bestWave, LAST_WAVE)
    for (let wave = 1; wave <= last; wave++) this.observe(wave, wave < last || complete)
    if (Array.isArray(trophies))
      for (const wave of trophies) if (valid(wave) && wave % 5 === 0) this.observe(wave, true)
  }
}

export const bestiary = new Bestiary()
