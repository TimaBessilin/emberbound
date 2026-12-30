import { render } from '../knights/pixels.js'
import { portraitCell, paintCell } from '../cells.js'
import { goblin, skeleton, zombie, bat } from './outlaws.js'
import { dragon, demon, scorpion, spider, wyvern } from './wilds.js'
import { goblinKing, darkKnight, stoneTroll, deathLord } from './overlords.js'
import { ancientDragon } from './ancient.js'

// Only the idle portrait is cropped. The full cell keeps room on the left
// for extended claws, the pole of the axe and the dragon's breath.
export const foes = {
  Goblin: [goblin, 28, 13],
  Skeleton: [skeleton, 27, 12],
  Zombie: [zombie, 25, 11],
  Bat: [bat, 31, 15],
  Dragon: [dragon, 22, 19],
  Demon: [demon, 29, 13],
  Scorpion: [scorpion, 22, 22],
  Spider: [spider, 26, 23],
  'Goblin King': [goblinKing, 30, 6],
  'Dark Knight': [darkKnight, 28, 5],
  'Stone Troll': [stoneTroll, 28, 8],
  Wyvern: [wyvern, 20, 14],
  'Death Lord': [deathLord, 27, 6],
  'Ancient Dragon': [ancientDragon, 17, 8],
}
export function paintFoe(c, name, pose, x, y, unit) {
  const [draw] = foes[name]
  const { clip, frame } = pose
  paintCell(c, 'foe/' + name + '/' + clip + '/' + frame, () => render(draw, clip, frame), x, y, 48, unit)
}

export function enemyBust(name) {
  if (!Object.hasOwn(foes, name)) return ''
  const [draw, x, y] = foes[name]
  return portraitCell('foe/' + name, () => render(draw), x, y, 32, 'foe-bust')
}
