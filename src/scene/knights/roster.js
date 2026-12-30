import * as cinder from './cinder.js'
import * as kestrel from './kestrel.js'
import * as bastion from './bastion.js'
import * as vesper from './vesper.js'
import { equipment } from './loadout.js'
import { render } from './pixels.js'
import { paintCell, portraitCell } from '../cells.js'

const actors = { cinder, kestrel, bastion, vesper }
export function knightFor(id) {
  switch (id) {
    case 'rogue':
      return 'kestrel'
    case 'warrior':
      return 'bastion'
    case 'deathknight':
      return 'vesper'
    default:
      return 'cinder'
  }
}
export function renderPose(id, gear, clip = 'idle', frame = 0, bounds = null) {
  const name = knightFor(id),
    actor = actors[name]
  return render(
    (p, clip, i) => {
      p.kit = equipment(p, name, gear, actor.palette, i)
      actor.draw(p, clip, i)
    },
    clip,
    frame,
    bounds
  )
}

const slots = ['helmet', 'bodyArmor', 'boots', 'coat', 'bag', 'leftHand', 'rightHand', 'ring']
function signature(item) {
  return item
    ? [
        item.tier,
        item.unique,
        item.armorType,
        item.enchantment?.color,
        item.affix?.id,
        !!item.enchantment,
        !!item.affix,
      ].join('/')
    : ''
}
// A bounded cache keeps the live equipment preview and the fight in lockstep
// even if the inventory manager mutates a slot's enchantment in place.
export function paintKnight(c, id, gear, pose, x, y, unit = 5) {
  const key = [id, pose.clip, pose.frame, ...slots.map((slot) => signature(gear[slot]))].join('|')
  paintCell(c, key, () => renderPose(id, gear, pose.clip, pose.frame), x, y, 32, unit)
}
const crop = { cinder: [16, 7], kestrel: [16, 6], bastion: [13, 6], vesper: [15, 5] }
export function bust(id, helmet) {
  const name = knightFor(id)
  const [x, y] = crop[name]
  return portraitCell(name + signature(helmet), () => renderPose(id, { helmet }), x, y, 29, 'hero-bust')
}
