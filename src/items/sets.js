// Both tiers apply at four pieces. Flat bonuses are separate from the active class.
const TWO = { heavy: 12, light: 90, death: 3 }
const FOUR = { heavy: 15, light: 20, death: 30 }

export const SET_BONUSES = {
  heavy: { 2: `+${TWO.heavy} defense`, 4: `+${FOUR.heavy} defense` },
  light: { 2: `−${TWO.light} ms hit delay`, 4: `+${FOUR.light} attack` },
  death: { 2: `+${TWO.death}% lifesteal`, 4: `+${FOUR.death} HP` },
}

export function armorBonuses(heavy, light, death) {
  return {
    attack: light === 4 ? FOUR.light : 0,
    defense: (heavy >= 2 ? TWO.heavy : 0) + (heavy === 4 ? FOUR.heavy : 0),
    hp: death === 4 ? FOUR.death : 0,
    speed: light >= 2 ? TWO.light : 0,
    lifesteal: death >= 2 ? TWO.death / 100 : 0,
  }
}
