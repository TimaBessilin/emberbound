import { classManager as classes, CLASS_DEFS } from '../core/classManager.js'
import { gameManager as game } from '../core/gameManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../core/tokenTreeManager.js'
import { skillTreeManager as skills } from '../core/skillTreeManager.js'
import { upgradeManager as upgrades, UPGRADES } from '../core/upgradeManager.js'
import { CLASS_ARMOR_TYPE } from '../items/itemData.js'
import { equipmentManager as gear } from '../items/equipmentManager.js'
import { icon } from './pixels.js'
import { skillIcon } from './skillIcons.js'
import { portraitCell } from '../scene/cells.js'
import { renderPose } from '../scene/knights/roster.js'

export const skillTreeIcon = `<svg width="26" height="26" viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true">
  <path fill="#080e1b" d="M7 0h4v2h2v4h-2v1h5v4h2v5h-2v2h-5v-2H9v-5h3v-1H6v1h3v5H7v2H2v-2H0v-5h2V7h5V6H5V2h2z"/>
  <path fill="#c7874c" d="M8 6h2v2h5v5h-2v-3H5v3H3V8h5z"/>
  <path fill="#ffe4a9" d="M3 8h12v1H3z"/>
  <path fill="#f09a41" d="M8 1h2v1h1v1h1v2h-1v1h-1v1H8V6H7V5H6V3h1V2h1z"/>
  <path fill="#63dacf" d="M2 12h5v5H2z"/>
  <path fill="#b693f1" d="M11 12h5v5h-5z"/>
  <path fill="#fff6c5" d="M8 2h2v2H8zM2 12h3v2H2zM11 12h3v2h-3z"/>
</svg>`

const chevron = '<svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true"><path fill="currentColor" d="M0 0h4v2h2v2h2v2h2v2H8v2H6v2H4v2H0v-2h2v-2h2V8h2V6H4V4H2V2H0z"/></svg>'

// Both the tab marker and the standards reflect the same unlocked ranks.
function path(action, title, manager, entries) {
  const unit = manager === talents ? 'tokens' : 'essence'
  let ready = 0, learned = 0, total = 0, cost = Infinity
  for (const [id, def] of entries) {
    const level = manager.getLevel(id)
    learned += level
    total += def.maxLevel
    if (level >= def.maxLevel) continue
    if (manager !== upgrades && !manager.prereqsMet(id)) continue
    if (manager === talents && !talents.questGateMet(id)) continue
    if (manager.canBuy(id, game[unit])) ready++
    cost = Math.min(cost, manager.getCost(id))
  }
  const status = ready ? ready + ' available'
    : learned === total ? 'Complete'
    : Number.isFinite(cost) ? 'Need ' + (cost - game[unit]) + ' more'
    : 'Quest locked'
  return { action, title, unit, ready, status, learned, total, cost }
}

function classChoice() {
  const types = Object.values(CLASS_ARMOR_TYPE)
  const best = types.reduce((a, b) => gear.countArmorType(a) >= gear.countArmorType(b) ? a : b)
  const ready = Object.keys(CLASS_ARMOR_TYPE).some(id => gear.canUseClass(id))
  const progress = gear.countArmorType(best) ? best[0].toUpperCase() + best.slice(1) + ' armor 1/2' : '0/2 armor'
  return { action: 'classes', title: 'Class', ready, status: ready ? 'Choose class' : 'Match 2 pieces', hint: ready ? '' : progress }
}

export function skillPaths() {
  const cls = classes.selectedClass
  return [
    path('tree', 'Talents', talents, Object.entries(TOKEN_TREE)),
    cls ? path('skills', 'Class skills', skills, skills.nodesForClass(cls)) : classChoice(),
    path('perks', 'Upgrades', upgrades, Object.entries(UPGRADES)),
  ]
}

function progress(p) {
  const state = `<span class="gr-state${p.ready ? ' gr-hot' : ''}">${p.status}</span>`
  if (!p.unit) return state + (p.hint ? `<span class="gr-start">${p.hint}</span>` : '')
  const price = Number.isFinite(p.cost)
    ? `<span class="gr-start">From <span class="gr-coin">${icon(p.unit, 18)}${p.cost}<span class="sr-only"> ${p.unit}</span></span></span>`
    : ''
  const bars = '<i class="filled"></i>'.repeat(p.learned) + '<i></i>'.repeat(Math.max(0, p.total - p.learned))
  return `${state}${price}<span class="gr-ranks"><span aria-hidden="true">${bars}</span>${p.learned}/${p.total} ranks</span>`
}

export function skillsPanel([tree, job, perks] = skillPaths()) {
  const cls = classes.selectedClass
  const slots = gear.getSerializableState().slots
  const figure = portraitCell('growth:' + cls + JSON.stringify(slots), () => renderPose(cls, slots), 3, 0, 62, 'gr-figure')
  const flags = [tree, perks].map(p => `<button data-do="${p.action}">
    <span class="gr-banner">${p === tree ? skillIcon('blade', 50) : icon('essence', 48)}</span>
    <strong>${p.title} ${chevron}</strong>${progress(p)}
  </button>`).join('')
  return `<section class="gr-view gr-a" aria-label="Skills">
    <button class="gr-class" data-do="${job.action}">
      ${figure}
      <span class="gr-text">
        <span>${CLASS_DEFS[cls]?.name || 'Knight'}</span>
        <strong>${job.title}</strong>
        ${progress(job)}
      </span>
      ${chevron}
    </button>
    <div class="gr-flags">${flags}</div>
  </section>`
}
