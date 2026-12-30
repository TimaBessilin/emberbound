import { ARMOR_SLOTS, UNIQUE_ITEMS } from '../items/itemData.js'
import { enemyBust } from '../scene/foes/roster.js'
import { icon } from './pixels.js'

const slots = {
  leftHand: 'Weapon',
  rightHand: 'Shield',
  helmet: 'Helm',
  bodyArmor: 'Armor',
  coat: 'Mantle',
  boots: 'Boots',
  ring: 'Ring',
  bag: 'Bag',
}
const schools = { any: 'Any', heavy: 'Heavy', light: 'Light', death: 'Death' }
const scrap = (amount) =>
  '<span class="cost">' + icon('scrap', 20) + amount + '<span class="sr-only"> scrap</span></span>'
const select = (id, name, chosen, label = '') =>
  `<button data-do="preview:${id}" aria-pressed="${chosen}" ${label ? 'aria-label="' + label + '"' : ''}>${name}</button>`

// A torn edge shared by neighboring pieces. The empty impressions remain
// legible on the leather even before the first fragment has been recovered.
const tears = [
  'M7 5H42V9H39V12H41V16H43V20H39V23H37V26H40V32H43V35H41V39H7Z',
  'M42 5H57V9H54V14H57V18H59V21H56V25H54V29H58V34H56V37H55V39H41V35H43V32H40V26H37V23H39V20H43V16H41V12H39V9H42Z',
  'M57 5H89V39H55V37H56V34H58V29H54V25H56V21H59V18H57V14H54V9H57Z',
]
const roller = `<path fill="#2c1720" d="M4 2H12V4H14V40H12V42H4V40H2V4H4Z"/>
  <path fill="#a55931" d="M4 4H12V40H4Z"/><path fill="#efac57" d="M4 5H10V38H4Z"/>
  <path fill="#ffda83" d="M5 6H9V35H5Z"/><path fill="#fff1be" d="M6 6H8V29H6Z"/>
  <path fill="#6e321f" d="M5 37H11V39H5ZM4 4H12V6H4ZM4 32H6V34H4Z"/>`
const notes = `<path fill="currentColor" d="M17 10h9v1h-9z M17 13h13v1H17zM17 16h5v1h-5z M25 16h3v1h-3z
  M17 20h2v1h-2zM20 20h6v1h-6z M17 32h12v1H17z M20 29h2v2h-2zM22 27h2v2h-2zM24 25h2v2h-2z
  M26 27h2v2h-2zM28 29h2v2h-2z"/>`

function drawing(item, pieces = 3) {
  const clipped = (n) => (n === 3 ? 'M7 5H89V39H7Z' : tears.slice(0, n).join(''))
  const glyph = icon(item, 32).replace('<svg ', '<svg x="32" y="6" ')
  return `<svg class="bp-scroll" aria-hidden="true" viewBox="0 0 96 44" shape-rendering="crispEdges">
    <defs><clipPath id="bp-found"><path d="${clipped(pieces)}"/></clipPath></defs>
    <g fill="#604237" stroke="#a07950" stroke-width="0.7" stroke-dasharray="2 2">
      ${tears.map((d) => `<path d="${d}"/>`).join('')}
    </g>
    <g opacity=".34">
      ${roller}<g transform="translate(96) scale(-1 1)">${roller}</g>
    </g>
    <g color="#c79b67" opacity=".43">${notes}<g transform="translate(96 44) rotate(180)">${notes}</g></g>
    <g class="bp-tracing">${glyph}</g>
    ${
      pieces
        ? `<path d="${clipped(pieces)}" fill="#f7d184" stroke="#fce9ae" stroke-width="1"/>
      <g clip-path="url(#bp-found)">
        <path d="M10 5h77v2H10zM10 32h77v7H10z" fill="#eeb165"/>
        <path d="M10 36h77v3H10zM10 8h8v26h-8zM78 10h9v26h-9z" fill="#cd8247"/>
        <path d="M28 10h1v1h-1zM21 34h2v1h-2zM39 36h3v1h-3zM66 8h1v2h-1zM74 14h3v1h-3zM73 16h2v1h-2z" fill="#d69851"/>
        <g color="#b16d3f">${notes}<g transform="translate(96 44) rotate(180)">${notes}</g></g>
        ${glyph}
      </g>
      ${roller}
      ${pieces === 3 ? '<g transform="translate(96) scale(-1 1)">' + roller + '</g>' : ''}
      ${pieces === 2 ? '<path fill="none" stroke="#c89159" stroke-dasharray="1 2" d="M42 5V9H39V12H41V16H43V20H39V23H37V26H40V32H43V35H41V39"/>' : ''}
    `
        : ''
    }
  </svg>`
}

// A pocket-sized version for the boss reward and the shelf. No SVG ids, so
// multiple fragments may be stamped in the same frame without interference.
export function scrollIcon(pieces, total, size = 24) {
  const found = Math.round((pieces / total) * 3)
  const strips = [
    'M3 5H9V8H7V11H10V15H8V17H9V19H3Z',
    'M9 5H16V8H14V12H17V14H15V17H16V19H9V17H8V15H10V11H7V8H9Z',
    'M16 5H21V19H16V17H15V14H17V12H14V8H16Z',
  ]
  const ends =
    '<path fill="#201324" d="M2 3H6V4H7V20H6V21H2V20H1V4H2Z"/><path fill="#c37e42" d="M2 5H6V20H2Z"/><path fill="#ffd584" d="M2 5H5V18H2Z"/><path fill="#fff1a6" d="M3 5H4V16H3Z"/>'
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="#271721" d="M2 4H22V20H2Z"/>
    ${strips.map((d, i) => `<path d="${d}" fill="${i < found ? '#ffdd86' : '#9b7551'}" stroke="#472633" stroke-width=".6"/>`).join('')}
    ${found > 0 ? ends : ''}
    <path fill="#ac6740" d="M10 8h3v1h-3zM11 10h2v1h-2zM11 15h3v1h-3z"/>
    ${found === 3 ? '<g transform="translate(24) scale(-1 1)">' + ends + '</g><path fill="#902f28" d="M13 13h5v5h-5z"/><path fill="#e9512f" d="M13 13h4v3h-4z"/>' : ''}
  </svg>`
}

function choice(id, title, art, chosen, entry) {
  const locked = entry && !entry.unlocked
  let name = title,
    badge = ''
  if (locked) {
    const count = entry.pieces + '/' + entry.total
    name += ', ' + count + ' fragments'
    badge = '<small>' + scrollIcon(entry.pieces, entry.total, 19) + count + '</small>'
  } else if (entry) {
    name += ', learned, mastery ' + entry.mastery + ' of 3'
    const ranks = [1, 2, 3].map((i) => '<i class="' + (entry.mastery >= i ? 'lit' : '') + '"></i>').join('')
    badge = '<small class="bp-marks">' + icon('forge', 17) + ranks + '</small>'
  }
  const lead = `<span class="bp-etch ${locked ? 'unread' : ''}">${icon(art, 44)}</span>`
  const label = `<span class="bp-caption"><b>${title}</b>${badge}</span>`
  return select(id, lead + label, chosen, name)
}

function shelf(entries, draft, armor) {
  const bySlot = Object.hasOwn(slots, draft)
  const catalog = bySlot ? 'gear' : 'relic'
  const tabs = Object.entries({
    relic: 'Relics',
    gear: 'By slot',
  }).map(
    ([id, title]) =>
      `<button data-do="bookMode:${id}" aria-pressed="${catalog === id}" ${catalog === id ? 'disabled' : ''}>${title}</button>`
  )
  const choices = bySlot
    ? Object.entries(slots).map(([id, title]) =>
        choice(id, title, { type: id, armorType: armor }, id === draft)
      )
    : entries.map((e) => choice(e.id, UNIQUE_ITEMS[e.id].name, e.id, e.id === draft, e))
  return `<div class="bp-index"><div class="bp-modes" role="group" aria-label="Blueprint category">${tabs.join('')}</div>
    <div class="bp-shelf ${bySlot ? 'by-slot' : ''}" role="group" aria-label="${bySlot ? 'Gear slot' : 'Relic'}">${choices.join('')}</div>
  </div>`
}

function masteryView({ mastery, casts, next, bonus }) {
  return `<div class="bp-mastery">
    <div><b>${icon('forge', 17)} Mastery ${mastery}/3</b><span>${next ? casts + ' / ' + next + ' forged' : 'Max'}</span></div>
    <div class="bp-gauge"><span style="width:${next ? Math.min(100, (100 * casts) / next) : 100}%"></span></div>
    <span>${bonus ? bonus + '% chance to roll twice and keep the higher tier.' : 'Reach rank 1 for a 10% chance to keep the better of two tier rolls.'}</span>
  </div>`
}

function nextFragment({ wave, boss, biome }) {
  return `<div class="bp-hunt">${enemyBust(boss)}
    <div><b>${boss}</b><span>${biome}</span></div>
    <div><span>Next fragment</span><b>Wave ${wave}</b></div>
  </div>`
}

function armorPicker(armor) {
  return `<div class="bp-schools" role="group" aria-label="Armor set">
    ${Object.entries(schools)
      .map(
        ([id, title]) => `<button data-do="binding:${id}" aria-pressed="${armor === id}">${title}</button>`
      )
      .join('')}
    </div>`
}

function action(draft, cost, auto) {
  return `<div class="bp-order">
    <span>Forge cost ${scrap(cost)}</span>
    <button class="primary" data-do="pattern:${draft}">Select blueprint</button>
    ${auto ? '<small>Pauses auto forge</small>' : ''}
  </div>`
}

export function blueprintBook({ draft, armor = 'any', auto, entries, cost }) {
  const entry = entries.find((e) => e.id === draft)
  const relic = UNIQUE_ITEMS[draft]
  const armorSlot = ARMOR_SLOTS.includes(draft)
  const locked = entry && !entry.unlocked
  const variant = armorSlot && armor !== 'any' ? schools[armor] + ' ' : ''
  const title = relic?.name || variant + slots[draft]
  const desc = relic?.description || (armorSlot
    ? variant ? 'Guaranteed slot and set.' : 'Guaranteed slot, random set.'
    : 'Guaranteed slot at the current forge level.')
  const art = relic ? draft : { type: draft, armorType: armor }
  return `<div class="bp-book">${shelf(entries, draft, armor)}
    <div class="bp-spine" aria-hidden="true"></div>
    <section class="bp-leaf" aria-live="polite">
      <h3>${title}</h3>
      ${drawing(art, locked ? entry.pieces : 3)}
      <div class="bp-effect">${desc}</div>
      ${
        locked
          ? `<div class="bp-pieces">${scrollIcon(entry.pieces, entry.total, 28)} ${entry.pieces} / ${entry.total} fragments</div>
        ${nextFragment(entry)}`
          : (entry ? masteryView(entry) : armorSlot ? armorPicker(armor) : '') +
            action(draft, cost, auto)
      }
    </section>
  </div>`
}
