// Fixed gear checkpoint for comparing the last rotation. For earned gear,
// use campaign-matrix.mjs instead. Each trial starts with fresh combat state.
import { execFileSync } from 'node:child_process'
import { installClock } from './virtual-clock.mjs'
import { gameManager as game } from '../src/core/gameManager.js'
import { classManager as classes } from '../src/core/classManager.js'
import { heroLevelManager as levels } from '../src/core/heroLevelManager.js'
import { skillTreeManager as skills } from '../src/core/skillTreeManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../src/core/tokenTreeManager.js'
import { upgradeManager as upgrades, UPGRADES } from '../src/core/upgradeManager.js'
import { rekindle } from '../src/core/reforgeJourney.js'
import { prng, seedPrng } from '../src/core/prng.js'
import { equipmentManager as gear } from '../src/items/equipmentManager.js'
import { ARMOR_SLOTS, CLASS_ARMOR_TYPE, UNIQUE_ITEMS, generate, generateUnique } from '../src/items/itemData.js'
import { applyEnchantment } from '../src/items/enchantmentData.js'
import { enemy } from '../src/combat/enemy.js'
import { hero } from '../src/combat/hero.js'
import { heroAutoAttack as attack } from '../src/combat/heroAutoAttack.js'

const weapons = ['ordinary', ...Object.keys(UNIQUE_ITEMS).filter(k => UNIQUE_ITEMS[k].type === 'leftHand')]
const trials = Number(process.env.TRIALS || 20)
const waves = [875, 880, 885, 890, 895, 900]
const maxRanks = dict => Object.fromEntries(Object.entries(dict).map(([key, d]) => [key, d.maxLevel]))

function probe(role, weapon) {
  const advance = installClock()
  Math.random = prng
  seedPrng(327)
  const speed = Math.ceil((700 + (weapon === 'maul' ? 100 : 0) - (role === 'rogue' ? 240 : 0)) / 60)
  levels.loadState({ level: 91, stats: { power: 49 - speed, vitality: 41, quickness: speed } })
  rekindle.loadState({ count: 3, levels: { might: 3, heart: 3, mastery: 2 } })
  upgrades.loadState(maxRanks(UPGRADES))
  talents.loadState({ levels: maxRanks(TOKEN_TREE) })
  gear.setClassManager(classes)
  classes.setEnemy(enemy)
  classes.setHero(hero)
  classes.init(game)
  attack.setEnemy(enemy)
  const item = (type, value) => ({ ...generate(type, 'S'), value, baseValue: value })
  for (const [i, slot] of ARMOR_SLOTS.entries()) {
    const affix = i < 2 ? { id: 'vigor', value: 24 } : undefined
    gear.equip({ ...item(slot, 45), affix, armorType: CLASS_ARMOR_TYPE[role] })
  }
  gear.equip(item('rightHand', 45))
  gear.equip(item('ring', 18))
  const blade = weapon === 'ordinary' ? item('leftHand', 80) : generateUnique(weapon, 'S')
  gear.equip(applyEnchantment(blade, 'reinforced'))
  classes.selectClass(role)
  const nodes = skills.nodesForClass(role)
  skills.loadState({ levels: maxRanks(Object.fromEntries(nodes)) })
  hero.recalculateMaxHp()
  let taken = 0
  let phases
  enemy.on('attack', (_, move) => {
    if (move) phases[move.phase] = (phases[move.phase] || 0) + 1
  })
  game.on('combatHit', e => { if (e.side === 'hero' && enemy.isBoss) taken++ })
  game.maxWave = 900
  game.forgeLevel = 20
  return waves.map(wave => {
    phases = {}
    let wins = 0, exposed = 0, unresolved = 0
    const times = []
    for (let i = 0; i < trials; i++) {
      classes.resetRun()
      attack._maulChain = attack._daggerChain = 0
      seedPrng(2323 + i)
      game.roadCleared = false
      game.setWave(wave)
      game.enterFarmMode(wave)
      enemy.start()
      hero.startRegenTick()
      attack.start()
      const timer = setInterval(() => {
        for (const [id] of nodes) if (!classes.getSkillCooldownRemaining(id)) classes.activateSkill(id)
      }, 180)
      advance(performance.now() + 1000 + (i * 3779) % 30000)
      if (!enemy.challengeBoss()) throw Error('Failed to start boss')
      const start = performance.now()
      taken = 0
      advance(start + 300000, () => !enemy.isBoss)
      clearInterval(timer)
      if (taken) exposed++
      if (enemy.isBoss) unresolved++
      else if (game.atSummit || game.wave > wave) {
        wins++
        times.push(performance.now() - start)
      }
    }
    const median = times.sort((a,b) => a-b)[Math.floor(wins/2)]
    return { role, weapon, wave, trials, wins, exposed, unresolved, seconds: median ? median/1000 : null, phases }
  })
}
if (process.argv[2] === '--run') console.log(JSON.stringify(probe(...process.argv.slice(3))))
else {
  const rows = []
  for (const role of Object.keys(CLASS_ARMOR_TYPE)) {
    for (const weapon of weapons) {
      const data = execFileSync(process.execPath, [process.argv[1], '--run', role, weapon])
      rows.push(...JSON.parse(data))
    }
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows))
  else console.table(rows.map(({ phases, ...rest }) => rest))
  if (rows.some(row => row.unresolved)) process.exitCode = 1
}
