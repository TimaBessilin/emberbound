import { skillArt } from './art/skills.js'
import { pixelRuns, glyph } from './glyphs.js'

const atlas = new Map()
function sprite(id) {
  if (!atlas.has(id)) {
    const { rows, colors } = skillArt[id]
    atlas.set(id, pixelRuns(Array.from(rows.join(''), (ink) => colors[ink])))
  }
  return atlas.get(id)
}

// Use a separate namespace: e.g. the Blade talent is not the equipped sword.
export function skillIcon(id, size) {
  return glyph('skill-' + id, size, () => sprite(id))
}
export function passiveIcon(cls, size) {
  return skillIcon(cls + '_passive', size)
}
