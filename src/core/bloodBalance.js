import { LAST_WAVE, REGION_GATES } from './balance.js'

// Boss moves have their full rules from the opening cycle. Only the size
// of the effect grows, doubling from the start of the Ruins to wave 900.
// Base attack and health stay on the ordinary curve.
export function bloodBalance(wave) {
  const ruins = REGION_GATES[3]
  const depth = Math.min(1, Math.max(0, (wave - ruins) / (LAST_WAVE - ruins)))
  const scale = base => base + base * depth
  return {
    king: scale(0.2),       // bonus per surviving guard
    knight: scale(0.12),    // bonus on a triggered riposte
    troll: scale(0.025),    // max HP restored on an armored swing
    wyvern: scale(0.36),    // physical damage resisted in flight
    lord: scale(0.1),       // healing stolen at full seals
    dragon: scale(0.01875), // damage per stack in phase two
  }
}
