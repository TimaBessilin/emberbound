import { gameManager as game } from '../core/gameManager.js'
import { classManager as classes, CLASS_DEFS } from '../core/classManager.js'
import { skillTreeManager as skills, SKILL_TREE } from '../core/skillTreeManager.js'
import { tokenTreeManager as talents, TOKEN_TREE } from '../core/tokenTreeManager.js'
import { questManager as quests } from '../quests/questManager.js'
import { QUEST_CHAINS } from '../quests/questDefinitions.js'
import { icon } from './pixels.js'

const chosen = new Map()
export function selectNode(id) {
  if (Object.hasOwn(TOKEN_TREE, id)) chosen.set('talents', id)
  if (Object.hasOwn(SKILL_TREE, id)) chosen.set(SKILL_TREE[id].class, id)
}

// Marks cut on the same pixel grid as the workshop inventory.
const marks = {
  bloodthirst: [
    '#ff7c60',
    '#ae3044',
    'M5 0h2v2h1v2h1v2h1v4H9v1H8v1H4v-1H3v-1H2V6h1V4h1V2h1Z',
    'M5 3h1v3H5v3H4V6h1Z',
  ],
  vampiric: [
    '#dfaffd',
    '#7556ae',
    'M0 2h2v1h2v1h1V2h2v2h1V3h2V2h2v6h-1V6H9v1H8v2H7v1H5V9H4V7H3V6H1v2H0Z',
    'M1 3h1v1h2v1H1ZM10 3h1v2H8V4h2Z',
  ],
  legacy: ['#ffe298', '#be7834', 'M2 1h9v9H4v1H1V9h1ZM0 2h1v6H0Z', 'M4 3h5v1H4Zm0 2h4v1H4Zm0 2h3v1H4Z'],
  rogue_s2l: ['#fdd974', '#d07625', 'M6 0h5L8 4h3L3 12l2-5H1Z', 'M6 1h2L5 5H3Z'],
  rogue_s2r: [
    '#fc8a91',
    '#ce3d51',
    'M5 0h2v2h2v1h1v2h2v2h-2v2H9v1H7v2H5v-2H3V9H2V7H0V5h2V3h1V2h2ZM4 4v4h4V4Z',
    'M5 5h2v2H5Z',
  ],
  warrior_s2l: [
    '#ffd38b',
    '#bc613a',
    'M9 1h2v8H9V8H7V7H5v3H4v1H3V7H1V6H0V4h1V3h5V2h3Z',
    'M9 2h1v5H9ZM2 4h4v1H2Z',
  ],
  dk_s2r: [
    '#f0e9da',
    '#8e8caf',
    'M1 0h2v1h1v2l5 5h2v1h1v2h-1v1H9v-1H8V9L3 4H1V3H0V1h1ZM9 0h2v1h1v2h-1v1H9L7 6 6 5l2-2V1h1ZM0 9h1V8h2l2-2 1 1-2 2v2H3v1H1v-1H0Z',
    'M1 1h2v1H1ZM9 9h2v1H9Z',
  ],
}
function emblem(id, size) {
  const [light, dark, shape, shine] = marks[id] || []
  if (!shape) return icon((TOKEN_TREE[id] || SKILL_TREE[id]).icon, size)
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 12 13" shape-rendering="crispEdges">
    <path fill="${dark}" d="${shape}" fill-rule="evenodd" transform="translate(0 1)"/>
    <path fill="${light}" d="${shape}" fill-rule="evenodd"/><path fill="#fff4de" d="${shine}"/></svg>`
}

const padlock =
  '<svg aria-hidden="true" width="12" height="14" viewBox="0 0 10 12"><path fill="#c2d1e5" fill-rule="evenodd" d="M3 0h4v1h1v1h1v3h1v7H0V5h1V2h1V1h1Zm0 2v3h4V2ZM4 7v3h2V7Z"/></svg>'
const shortNames = {
  blade: 'Blade',
  critEdge: 'Crit Edge',
  swift: 'Swift',
  warrior_s3c: 'Rally',
  rogue_base: 'Shadow',
  rogue_s2l: 'Frenzy',
  rogue_s2r: 'Marked',
  rogue_s3l: 'Barrier',
  rogue_s3c: 'Killing Frenzy',
  rogue_s3r: 'Reaper',
  dk_base: 'Undead Army',
}

function status(id, manager) {
  if (manager.isMaxed(id)) return 'maxed'
  if (!manager.prereqsMet(id) || (manager === talents && !talents.questGateMet(id))) return 'locked'
  if (manager.canBuy(id)) return 'ready'
  return manager.getLevel(id) ? 'owned' : 'open'
}

// SVG and buttons share the same 100-unit cells. Branches enter a convergence
// on opposite sides so each prerequisite keeps its own arrow and state.
function edges(nodes, defs, manager, active) {
  const links = []
  for (const [id, node] of nodes) {
    for (const parent of node.requires) {
      const from = defs[parent]
      const dx = Math.sign(node.col - from.col)
      const x = 50 + from.col * 100
      const to = 50 + node.col * 100 - dx * (node.requires.length > 1 ? 7 : 0)
      const y = node.row * 100
      const style =
        (manager.isPurchased(parent) ? 'lit' : '') +
        (id === active || parent === active ? ' traced' : '')
      links.push(`<g class="${style}" data-from="${parent}" data-to="${id}">
        <path d="M${x} ${y - 40} V${y - 17} H${to} V${y - 9}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <path fill="currentColor" d="M${to - 4} ${y - 10}h8l-4 6Z"/></g>`)
    }
  }
  return links.join('')
}

function nodeButton(id, node, manager, active) {
  const rank = manager.getLevel(id)
  const state = status(id, manager)
  const pips = Array.from(
    { length: node.maxLevel },
    (_, i) => `<i class="${i < rank ? 'filled' : ''}"></i>`
  ).join('')
  const mark = state === 'locked' ? padlock : state === 'maxed' ? '✓' : manager.getCost(id)
  const name = shortNames[id]
    ? `<span class="ar-long">${node.label}</span><span class="ar-short">${shortNames[id]}</span>`
    : node.label
  return `<button type="button" data-do="node:${id}" aria-pressed="${id === active}"
    aria-label="${node.label}, rank ${rank} of ${node.maxLevel}, ${state}"
    class="ar-node ${state}" style="grid-area:${node.row + 1}/${node.col + 1}">
    <span class="ar-seal">${emblem(id, 32)}<span class="ar-ranks">${pips}</span><span class="ar-price">${mark}</span></span>
    <span class="ar-label">${name}</span></button>`
}

function preview(id, defs, manager, currency) {
  const node = defs[id]
  const rank = manager.getLevel(id)
  const cost = manager.getCost(id)
  const state = status(id, manager)
  const mastered = state === 'maxed'
  const unmet = node.requires.filter((key) => !manager.isPurchased(key)).map((key) => defs[key].label)
  const claims = (node.questGates || [])
    .filter((gate) => quests.getChainStep(gate.chainId) < gate.minStep)
    .map((gate) => QUEST_CHAINS.find((chain) => chain.id === gate.chainId).steps[gate.minStep - 1].name)
  const needs = []
  if (unmet.length) needs.push('Learn ' + unmet.join(' and ') + '.')
  if (claims.length) needs.push('Claim ' + claims.join(' and ') + '.')
  if (!needs.length && cost > game[currency] && !mastered) {
    const difference = cost - game[currency]
    needs.push(
      `Need ${difference} more ${difference === 1 && currency === 'tokens' ? 'token' : currency}.`
    )
  }
  const action = manager === talents ? 'talent' : 'skill'
  const verb = rank ? 'Upgrade' : 'Learn'
  return `<div class="ar-detail" aria-live="polite">
    <div class="ar-heading">${emblem(id, 44)}<div><h3>${node.label}</h3>
    <span>${mastered ? 'Mastered' : state === 'locked' ? 'Locked' : 'Rank'} ${rank}/${node.maxLevel}</span></div></div>
    <div class="ar-effects">
      ${rank ? `<div><b>Current</b>${node.desc(rank)}</div>` : ''}
      ${!mastered ? `<div><b>Rank ${rank + 1}</b>${node.desc(rank + 1)}</div>` : ''}
    </div>
    ${needs.length ? `<div class="ar-need">${needs.join(' ')}</div>` : ''}
    ${
      mastered
        ? '<div class="ar-max">All ranks learned</div>'
        : `<button class="primary" data-do="${action}:${id}" ${manager.canBuy(id) ? '' : 'disabled'}>
      ${verb} rank ${rank + 1} ${icon(currency, 20)} ${cost}</button>`
    }
  </div>`
}

export function treeView(isSkill) {
  const cls = classes.selectedClass
  if (isSkill && !cls)
    return '<p>Equip four matching armor pieces and choose a class to learn its skills.</p>'
  const manager = isSkill ? skills : talents
  const defs = isSkill ? SKILL_TREE : TOKEN_TREE
  const nodes = isSkill ? skills.nodesForClass(cls) : Object.entries(defs)
  const currency = isSkill ? 'essence' : 'tokens'
  const branch = isSkill ? cls : 'talents'
  const active = chosen.get(branch) || nodes.find(([id]) => manager.canBuy(id))?.[0] || nodes[0][0]
  chosen.set(branch, active)
  const rows = Math.max(...nodes.map(([, node]) => node.row)) + 1
  const title = isSkill
    ? CLASS_DEFS[cls].passive + '<br>Skills cast automatically.'
    : 'Talents stay across classes'
  return `<div class="arbor">
    <div class="ar-summary"><span>${title}</span><strong>${icon(currency, 24)} ${game[currency]} ${currency === 'essence' ? 'Essence' : 'Tokens'}</strong></div>
    <div class="ar-graph" style="--rows:${rows}">
      <svg class="ar-links" aria-hidden="true" viewBox="0 0 300 ${rows * 100}" preserveAspectRatio="none">${edges(nodes, defs, manager, active)}</svg>
      ${nodes.map(([id, node]) => nodeButton(id, node, manager, active)).join('')}
    </div>
    ${preview(active, defs, manager, currency)}
  </div>`
}
