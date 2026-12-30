import { rekindle } from './core/reforgeJourney.js'
import { bestiaryView, bookMark, selectFoe, drawSpecimen } from './ui/bestiary.js'
import { hearthView, confirmFire, rekindleButton, resetDraft, getDraft, pickDraft, preparingGear, resetLeave } from './ui/rekindle.js'
import { blueprints, BLUEPRINTS } from './core/blueprints.js'
import { blueprintBook, scrollIcon } from './ui/blueprints.js'
import { stash } from './ui/stash.js'
import { compareView, drawFitting } from './ui/compare.js'
import { skillPaths, skillsPanel, skillTreeIcon } from './ui/skillsPanel.js'
import { heroPanel, statsView, portrait as knightPortrait } from './ui/heroPanel.js'
import { roadView } from './ui/road.js'
import { gearView, drawLoadout, slotView, selectSet, viewedSet } from './ui/wardrobe.js'
import { presets } from './items/presets.js'
import { presetAction, showingPresets, presetView, drawPresets, reservedPiece } from './ui/presets.js'
import { skillIcon, passiveIcon } from './ui/skillIcons.js'
import { treeView, selectNode } from './ui/trees.js'
import { gameManager as g } from './core/gameManager.js'
import { classManager as classes, CLASS_DEFS } from './core/classManager.js'
import { heroLevelManager as level } from './core/heroLevelManager.js'
import { saveManager, journey as run } from './core/saveManager.js'
import { upgradeManager as upgrades, UPGRADES } from './core/upgradeManager.js'
import { tokenTreeManager as tokens } from './core/tokenTreeManager.js'
import { skillTreeManager as skills } from './core/skillTreeManager.js'
import { BALANCE, REGION_GATES as gates, LAST_WAVE } from './core/balance.js'
import { hero } from './combat/hero.js'
import { enemy, BOSS_NAMES } from './combat/enemy.js'
import { heroAutoAttack as attack } from './combat/heroAutoAttack.js'
import { equipmentManager as gear } from './items/equipmentManager.js'
import { itemBox as box } from './items/itemBox.js'
import {
  ARMOR_SLOTS,
  UNIQUE_ITEMS as recipes,
  generateUnique,
  generate,
  TIER_ORDER,
  forgeTierWeights,
  CLASS_ARMOR_TYPE,
} from './items/itemData.js'
import { inscribe } from './items/runes.js'
import { ENCHANT_COST, applyEnchantment, ENCHANTMENTS } from './items/enchantmentData.js'
import { canOrder, recipeCost, forgeOrder, forgeRandom, shouldDiscard, autoForgeSettings as filter } from './items/forgeService.js'
import { questManager as quests } from './quests/questManager.js'
import { icon, brand } from './ui/pixels.js'
import { strike, unlockSound, setMuted, getVolumes, setVolume, hasAudio, setMusicZone } from './ui/audio.js'
import { initScene } from './scene/scene.js'
import { connectSkills } from './scene/skills/live.js'
import { enemyBust } from './scene/foes/roster.js'
import { bossIntent, bossDetails } from './ui/bossIntent.js'
import { createBossMechanics } from './combat/bossMechanics.js'

const $ = (id) => document.getElementById(id)
const html = (id, markup) => {
  const el = $(id)
  if (el.last === markup) return
  const focus = el.contains(document.activeElement) ? document.activeElement.dataset.do : null
  el.innerHTML = markup
  el.last = markup
  if (focus) el.querySelector('[data-do="' + CSS.escape(focus) + '"]')?.focus({ preventScroll: true })
}
const btn = (act, text, style = '', disabled = false, label = '') =>
  `<button data-do="${act}" class="${style}" ${/^(tab:|random$|patterns$|pick:|filter:|tier:|auto$|mute$)/.test(act) ? 'aria-pressed="' + (style.includes('active') || style.includes('chosen') || style.includes('enabled')) + '"' : ''} ${disabled ? 'disabled' : ''} ${label ? 'aria-label="' + label + '"' : ''}>${text}</button>`
const row = (a, b) => `<div class="row">${a}${b}</div>`
const note = (t) => `<p>${t}</p>`
const price = (n, key = 'scrap') =>
  `<span class="cost">${icon(key, 21)}${n}<span class="sr-only"> ${key}</span></span>`
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const tag = (n, t) => `<span class="rank t${t}">${n}</span>`
const areas = ['Briar Fields', 'Whisperwood', 'Echo Caverns', 'Sunken Ruins', 'The Abyss']
const zone = () => gates.findLastIndex((n) => g.wave >= n)
const slots = {
  leftHand: 'Weapon',
  rightHand: 'Shield',
  helmet: 'Helm',
  bodyArmor: 'Armor',
  boots: 'Boots',
  coat: 'Mantle',
  ring: 'Ring',
  bag: 'Bag',
}
const sound = (type) => {
  if (run.muted) return
  if (!document.hidden) strike(type)
}
let locationChoice = 0,
  draft = 'emberblade',
  draftArmor = 'any',
  orderArmor = 'any',
  requestedSet = 'any'
let tab = 'forge',
  recipe = 'random',
  second = 'thornmail',
  modal = '',
  selection = null,
  celebrating = false,
  camp = null
const dialog = $('sheet')
// Keep one announcement on screen at a time so the queue never covers
// battle or forge controls. A hidden tab or an open dialog pauses its clock.
const notices = []
const notice = $('notice')
const dismissNotice = $('dismiss-notice')
let timer = null,
  started = 0,
  remaining = 0,
  hovered = false
function placeNotice() {
  if (notice.hidden) return
  const tools = $('tools').getBoundingClientRect()
  const compact = innerWidth <= 810
  let y = compact ? Math.max(3, Math.ceil(tools.bottom) + 1) : 8
  // Respect the fixed touch targets as the masthead scrolls off a phone.
  if (compact) {
    const height = notice.offsetHeight
    const map = $('location').getBoundingClientRect()
    if (map.top < y + height && map.bottom > y && scrollY > 0) y = map.bottom + 4
  }
  // A hunt reward must leave its own entry point usable, even with
  // a long notification or a narrow wallet.
  const brazier = $('wallet').querySelector('.rekindle')?.getBoundingClientRect()
  if (brazier && brazier.bottom > y && brazier.top < y + notice.offsetHeight &&
    brazier.right > (innerWidth - notice.offsetWidth) / 2)
    y = Math.ceil($('location').getBoundingClientRect().bottom) + 4
  notice.style.top = 'max(' + y + 'px,env(safe-area-inset-top,0px))'
}
function syncNotice() {
  if (timer !== null) {
    clearTimeout(timer)
    remaining -= performance.now() - started
    timer = null
  }
  if (!notices.length || dialog.open || document.hidden || hovered || notice.contains(document.activeElement))
    return
  if ($('announcements').textContent !== notices[0]) $('announcements').textContent = notices[0]
  started = performance.now()
  timer = setTimeout(nextNotice, Math.max(0, remaining))
}
function showNotice() {
  notice.hidden = !notices.length
  if (notice.hidden) return
  $('notice-message').textContent = notices[0]
  remaining = 7200
  placeNotice()
  syncNotice()
}
function nextNotice() {
  clearTimeout(timer)
  timer = null
  notices.shift()
  if (!notices.length) {
    hovered = false
    dismissNotice.blur()
    $('announcements').textContent = ''
  }
  showNotice()
}
function toast(msg) {
  if (notices.at(-1) === msg) return
  notices.push(msg)
  if (notices.length === 1) showNotice()
}
dismissNotice.addEventListener('click', nextNotice)
notice.addEventListener('pointerenter', (e) => {
  if (e.pointerType === 'mouse') {
    hovered = true
    syncNotice()
  }
})
notice.addEventListener('pointerleave', () => {
  hovered = false
  syncNotice()
})
notice.addEventListener('focusin', syncNotice)
notice.addEventListener('focusout', () => queueMicrotask(syncNotice))
document.addEventListener('visibilitychange', syncNotice)
window.addEventListener('resize', placeNotice)
window.addEventListener('scroll', placeNotice, { passive: true })

// A review is a snapshot of the pieces the player chose to look at.
// Replaced equipment goes back into storage, outside the current run.
let review = []
let cursor = 0
let lastReviewed = null
let decisionTime = -Infinity
function startReview(type, armorType) {
  stash.reset()
  review = presets.spares()
    .filter((item) => (!type || item.type === type) && (!armorType || item.armorType === armorType))
  cursor = type ? 0 : Math.max(0, review.indexOf(lastReviewed))
  selection = review[cursor]
  open('stash')
}
function pageReview(index) {
  if (!review[index]) return
  cursor = index
  selection = review[index]
  $('content').scrollTop = 0
}
function reviewControls() {
  if (stash.grid || !review.length) return ''
  const count = '<span aria-live="polite">' + (cursor + 1) + ' / ' + review.length + '</span>'
  if (review.length === 1) return '<div class="browse">' + count + '</div>'
  return (
    '<div class="browse">' +
    btn('page:prev', '‹', 'tool', cursor === 0, 'Previous item') +
    count +
    btn('page:next', '›', 'tool', cursor === review.length - 1, 'Next item') +
    '</div>'
  )
}
function finishReview() {
  review.splice(cursor, 1)
  if (cursor >= review.length) {
    lastReviewed = null
    back()
    return
  }
  pageReview(cursor)
  // A second Enter must never confirm a decision for the next piece.
  $('sheetBar').querySelector('[data-do="close"]').focus({ preventScroll: true })
}

const stack = []
let opener = ''
function open(name) {
  if (!dialog.open) opener = document.activeElement?.dataset.do
  if (dialog.open && name !== modal && name !== 'camp') {
    stack.push({
      modal,
      offset: $('content').scrollTop,
      focus: document.activeElement?.dataset.do,
      slot: modal === 'slot' ? lastSlot : null,
    })
  } else if (name !== modal) stack.length = 0
  if (name === 'hearth') resetLeave()
  if (name === 'confirmFire') resetDraft()
  if (name === 'bestiary') selectFoe(undefined, enemy.name)
  if (name === 'map') {
    locationChoice = zone()
    collected = ''
  }
  modal = name
  renderDialog()
  if (!dialog.open) dialog.showModal()
  hovered = false
  syncNotice()
  $('content').scrollTop = 0
  const focus = name === 'confirmReset'
    ? $('content').querySelector('[data-do="back"]')
    : $('sheetBar').querySelector('[data-do="close"]')
  focus.focus({ preventScroll: true })
}
function close() {
  if (modal === 'stash' && review.includes(selection)) lastReviewed = selection
  if (modal === 'compare' && run.pending) {
    box.keep(run.pending)
    run.pending = null
  }
  modal = ''
  stack.length = 0
  dialog.close()
  placeNotice()
  syncNotice()
  if (opener && !document.activeElement?.dataset.do)
    document.querySelector('[data-do="' + CSS.escape(opener) + '"]')?.focus({ preventScroll: true })
}
let lastSlot
function showPlanPage(page) {
  pickDraft(page)
  renderDialog()
  $('content').scrollTop = 0
  $('content').focus({ preventScroll: true })
}
function back() {
  if (modal === 'confirmFire' && preparingGear()) return showPlanPage('routes')
  const saved = stack.pop()
  if (!saved) {
    close()
    return
  }
  if (modal === 'compare' && run.pending) {
    box.keep(run.pending)
    run.pending = null
  }
  modal = saved.modal
  if (saved.slot) selection = saved.slot
  renderDialog()
  $('content').scrollTop = saved.offset
  const target = saved.focus && dialog.querySelector('[data-do="' + CSS.escape(saved.focus) + '"]')
  ;(target || $('sheetBar').querySelector('[data-do="close"]')).focus({ preventScroll: true })
}
// A returning player can opt in on the first gesture, even when the browser
// has suspended audio across a reload.
let soundUnlocked = false
function resumeAudio() {
  unlockSound()
  soundUnlocked = true
}
function wallet() {
  const quiet = run.muted || !soundUnlocked
  const currency = (id, value, name) =>
    '<span class="money">' + icon(id, 26) + '<span><small>' + name + '</small>' + value + '</span></span>'
  html(
    'wallet',
    (run.trophies.length || rekindle.count || rekindle.preview().ready ? rekindleButton() : '') +
      currency('scrap', g.scraps + '<i> / ' + g.maxScraps + '</i>', 'Scrap') +
      (g.essence || run.trophies.length ? currency('essence', g.essence, 'Essence') : '') +
      (g.tokens || run.lesson >= 2 ? currency('tokens', g.tokens, 'Tokens') : '')
  )
  document.body.classList.toggle('apprentice', run.lesson < 2)

  const line = (path) =>
    `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${path}"/></svg>`
  html(
    'tools',
    btn('bestiary', bookMark + '<span>Bestiary</span>', 'tool field-book', false, 'Bestiary') +
    btn(
      'mute',
      line(
        'M3 9h4l5-5v16l-5-5H3z ' +
          (quiet || !hasAudio() ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14')
      ) +
        '<span>' +
        (quiet || !hasAudio() ? 'Sound' : 'Mute') +
        '</span>',
      'tool speaker' + (quiet && hasAudio() ? ' enabled' : ''),
      false,
      !hasAudio() ? 'Audio settings' : quiet ? 'Enable sound' : 'Mute sound'
    ) + btn('settings', line('M3 6h5m4 0h9M8 4h4v4H8zM3 17h10m4 0h4m-8-2h4v4h-4z'), 'tool', false, 'Settings')
  )
}
function shortHP(value) {
  if (value < 100000) return value
  const power = Math.floor(Math.log10(value) / 3)
  if (power > 4) return value.toExponential(1)
  return parseFloat((value / 1000 ** power).toPrecision(3)) + ['', 'k', 'M', 'B', 'T'][power]
}
function currentRoad() {
  return rekindle.route ? rekindle.route[0].toUpperCase() + rekindle.route.slice(1) + ' Road' : ''
}

function field() {
  const rewardReady = quests.getActiveQuests().some((q) => q.claimable)
  const farm = g.farmMode.active
  const intent = farm ? null : bossIntent(enemy)
  const action = farm ? btn('boss', 'Retry boss', 'primary challenge')
    : intent ? '<button id="forecast" class="boss-intent" data-do="enemy" aria-haspopup="dialog"></button>' : ''
  const stage = ((g.wave - 1) % 5) + 1
  const hunt = rekindle.hunting(g.wave + 5 - stage)
  const gate = hunt ? (enemy.mechanics?.missed ? 'Miss' : 'Hunt') : 'Wave'
  const path = [1, 2, 3, 4]
    .map((i) => `<i class="${i < stage ? 'done' : i === stage ? 'now' : ''}"></i>`)
    .join('')
  html(
    'location',
    btn(
      'map',
      icon('map', 25) +
        (rekindle.route ? `<span class="road-label">${areas[zone()]}<small class="${rekindle.route}">${currentRoad()}</small></span>` : areas[zone()]) +
        '<span class="scroll-icon">' +
        icon('quests', 22) +
        (rewardReady ? '<i></i>' : '') +
        '</span>',
      'location',
      false,
      'Journey, map for ' + areas[zone()] + (rekindle.route ? ', ' + currentRoad() : '') + (rewardReady ? ', collect quest rewards' : ', quests')
    ) +
      `<div class="march"><div class="steps ${hunt ? 'marked-gate ' : ''}${enemy.isBoss ? 'fighting' : stage === 5 ? 'ready' : ''}" role="img" aria-label="${gate} ${g.wave}, ${g.atSummit ? 'road complete' : stage === 5 ? 'boss wave' : 5 - stage + ' to boss'}"><b>${gate} ${g.wave}</b><div class="rail">${path}</div>${icon(g.atSummit ? 'crown' : 'bossMark', 32)}</div>${action}</div>`
  )
  if (intent) {
    html('forecast', intent.content)
    $('forecast').classList.toggle('imminent', intent.danger)
    $('forecast').style.setProperty('--strength', intent.progress)
  }
  function health(name, obj, enemySide) {
    const hp = Math.max(0, Math.ceil(obj.hp))
    return btn(
      enemySide ? 'enemy' : 'hero',
      (enemySide ? enemyBust(obj.name) || icon('stash', 40) : knightPortrait()) +
        `<div class="meter"><div><b>${name}</b><span>${shortHP(hp)} / ${shortHP(obj.maxHp)}</span></div><div class="bar"><i style="width:${(hp / obj.maxHp) * 100}%"></i></div></div>`,
      enemySide ? 'opponent' : 'knight'
    )
  }
  html(
    'health',
    health(CLASS_DEFS[classes.selectedClass]?.name || 'Knight', hero, false) +
      '<span class="versus">vs</span>' +
      health((enemy.affix ? '★ ' : '') + enemy.name, enemy, true)
  )
  scene.update({
    encounterId: enemy.encounterId,
    enemyClock: () => ({
      interval: enemy.attackInterval,
      move: enemy.mechanics?.preview,
      until: enemy.hp <= 0 ? Infinity : enemy._due - performance.now(),
    }),
    playerClock: () => ({
      interval: attack._interval,
      until: enemy.hp > 0 ? attack._due - performance.now() : Infinity,
      combo: gear.getSlot('leftHand')?.unique === 'maul' ? attack._maulChain === 1 : attack._daggerChain === 2,
    }),
    wave: g.wave,
    zone: zone(),
    forgeLevel: g.forgeLevel,
    journeys: rekindle.count,
    trophies: run.trophies.length,
    gear: gear._slots,
    heroClass: classes.selectedClass,
    skills: classes,
    enemyName: enemy.name,
    boss: enemy.isBoss,
    waiting: farm,
    farming: farm,
  })
}
// This is a receipt, never a second reward. The combat event already
// credited essence. The saved receipt survives a reload during the flourish.
function triumph() {
  const { name, wave, amount, first, fragment } = run.receipt
  const scroll = fragment && run.lesson >= 2 && Object.hasOwn(recipes, fragment.id)
    ? btn('scroll:' + fragment.id, scrollIcon(fragment.pieces, fragment.total, 36) +
        '<span>' + recipes[fragment.id].name + '<small>' + fragmentLabel(fragment) + '</small></span> ›',
        'scroll-reward' + (fragment.completed ? ' learned' : ''))
    : ''
  const final = wave === LAST_WAVE
  const upgrade = g.essence >= g.forgeUpgradeCost && !final
  const title = final
    ? (run.receipt.routeReward ? 'Blood Road conquered' : 'The Abyss conquered')
    : first
      ? wave === 5
        ? 'First crown'
        : 'New trophy'
      : 'Victory'
  const action = final
    ? btn('hearth', icon('ember', 26) + ' Rekindle', 'main-action primary')
    : upgrade
      ? btn(
          'promote',
          icon('anvil', 28) + ' Upgrade forge ' + price(g.forgeUpgradeCost, 'essence'),
          'main-action primary'
        )
      : btn('continue', 'Continue', 'main-action primary')
  return `<section class="triumph ${final ? 'conquered' : ''}" aria-label="Victory">
    <div class="standard">${enemyBust(name) || icon(first ? 'crown' : 'bossMark', 78)}<i></i></div>
    <div class="honors"><strong>${title}</strong>
      <h2>${escape(name)}</h2>
      <small>Wave ${wave} cleared</small>
      <div class="bounty">${icon('essence', 25)} +${amount} essence${Number.isSafeInteger(run.receipt.routeReward) && run.receipt.routeReward > 0 ? icon('ember', 23) + '+' + run.receipt.routeReward + ' embers' : ''}</div>
      ${scroll}
    </div>
    ${upgrade || final ? btn('continue', '×', 'tool', false, 'Return to forge') : ''}
  </section>${action}`
}
function bench() {
  if (run.receipt && !celebrating) return triumph()
  const start = !run.lesson,
    pair = run.lesson === 1
  const id = start ? 'emberblade' : pair ? second : recipe
  const cost = start || pair ? 1 : recipeCost(id, orderArmor)
  const proj = recipes[id]
  const modes = start || pair ? '' : `<div class="forge-modes" role="group" aria-label="Forge mode">
    ${btn('random', icon('anvil', 23) + ' Random', id === 'random' ? 'chosen' : '')}
    ${btn('patterns', scrollIcon(3, 3, 22) + ' Blueprint <span aria-hidden="true">›</span>', id !== 'random' ? 'chosen' : '')}
  </div>`
  const variant = !start && !pair && orderArmor !== 'any' ? orderArmor[0].toUpperCase() + orderArmor.slice(1) + ' ' : ''
  const name = proj?.name || (slots[id] ? variant + slots[id] : 'Random gear')
  const art = variant ? { type: id, armorType: orderArmor } : id
  const choose = pair
    ? `<div class="choices">${['thornmail', 'crown'].map((k) => btn('pick:' + k, icon(k, 30) + recipes[k].name, k === second ? 'chosen' : '')).join('')}</div>`
    : ''
  const hint = start
    ? '+10 attack'
    : pair
      ? id === 'thornmail'
        ? '+8 defense <span class="armor-type">Heavy</span>'
        : '+7 defense <span class="armor-type">Death</span>'
      : ''
  return (
    row(
      '<h2>' + (pair ? 'Choose armor' : 'Forge') + '</h2>',
      '<div class="forge-controls">' +
        (run.trophies.length || g.essence || g.forgeLevel > 1
          ? btn(
              'upgrade',
              'Level ' +
                g.forgeLevel +
                ' <span class="forge-up" aria-hidden="true">↑</span>' +
                price(g.forgeUpgradeCost, 'essence'),
              'forge-level' + (g.essence >= g.forgeUpgradeCost ? ' ready' : ''),
              false,
              'Upgrade forge from level ' +
                g.forgeLevel +
                ' to ' +
                (g.forgeLevel + 1) +
                ' for ' +
                g.forgeUpgradeCost +
                ' essence'
            )
          : '<span>Level ' + g.forgeLevel + '</span>') +
        '</div>'
    ) +
    `<div class="project ${pair ? 'pair' : ''}">${choose}<div class="rays">${icon(art, 100)}</div><h3>${name}</h3>
      ${hint ? '<div class="perk">' + hint + '</div><p>' + proj.description + '</p>' : ''}
    </div>` +
    modes +
    btn(
      'craft',
      icon('forge', 28) +
        (g.scraps < cost
          ? start
            ? 'Waiting for scrap'
            : 'Need ' + (cost - g.scraps) + ' more scrap'
          : start
            ? 'Forge Emberblade'
            : pair
              ? 'Forge & equip'
              : id === 'random'
                ? 'Forge gear'
                : 'Forge ' + name) +
        price(cost),
      'main-action ' + (g.farmMode.active && run.lesson >= 2 ? 'sub' : 'primary'),
      g.scraps < cost
    )
  )
}

function panel() {
  const spares = presets.spares()
  const starter = run.lesson < 2 && tab === 'forge'
  const paths = starter ? [] : skillPaths()
  const markers = {
    forge: tab !== 'forge' && run.receipt && !celebrating,
    hero: level.statPoints > 0,
    growth: paths.some(path => path.ready),
  }
  html(
    'tabs',
    starter
      ? ''
      : Object.entries({ forge: 'Forge', gear: 'Gear', growth: 'Skills', hero: 'Hero' })
          .map(([k, n]) =>
            btn(
              'tab:' + k,
              (k === 'growth' ? skillTreeIcon : icon(k, 26)) + n + (markers[k] ? '<i></i>' : ''),
              k === tab ? 'active' : ''
            )
          )
          .join('')
  )
  const content = tab === 'forge' ? bench()
    : tab === 'gear' && showingPresets() ? presetView()
    : tab === 'gear' ? gearView(spares)
    : tab === 'growth' ? skillsPanel(paths)
    : heroPanel()
  html('work', content)
  if (tab === 'gear' && showingPresets()) drawPresets()
  else if (tab === 'gear') drawLoadout()
  html(
    'tray',
    run.lesson < 2
      ? ''
      : btn('stash', icon('stash', 23) + 'Stash <b>' + spares.length + '</b>', 'stash') +
          btn(
            'auto',
            '<span>Auto forge<small>1 scrap / 2s</small></span><i class="switch ' +
              (run.auto ? 'on' : '') +
              '"></i>',
            'auto' + (run.auto ? ' enabled' : ''),
            false,
            'Auto forge ' + (run.auto ? 'on' : 'off') + ', one scrap every two seconds'
          ) +
          btn(
            'automation',
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h18L14 13v6l-4 2v-8z"/></svg>',
            'filters',
            false,
            'Loot filters'
          )
  )
}

function abilities() {
  const nodes = skills.nodesForClass(classes.selectedClass).filter(([key]) => skills.getLevel(key) > 0)
  const resource = classes.getResource?.()
  const meter = resource
    ? `<span class="resource">${passiveIcon(classes.selectedClass, 17)}${resource.label} ${resource.value}/${resource.max}</span>`
    : ''
  html(
    'abilities',
    meter +
      nodes
        .map(([id, node]) => {
          const remaining = Math.ceil(classes.getSkillCooldownRemaining(id) / 1000)
          const charges = classes.getChargesFor(id)
          const active = classes.isSkillActive(id) || charges > 0
          return (
            '<span class="combat-effect ' +
            (active ? 'active' : '') +
            '">' +
            skillIcon(id, 17) +
            node.label +
            ' <b>' +
            (charges > 0 ? '×' + charges : active ? 'Active' : remaining + 's') +
            '</b></span>'
          )
        })
        .join('')
  )
}
function render() {
  wallet()
  field()
  panel()
  abilities()
  if (modal && modal !== 'settings') renderDialog()
}

function equip(item) {
  const previous = gear.equip(item)
  if (previous) box.keep(previous)
  presets.syncActive()
  g.fireEquipChanged()
  hero.recalculateMaxHp()
  if (run.lesson >= 2) {
    sound('heal')
  }
}
function spend(n) {
  return g.spendScrap(n)
}
function fragmentLabel(drop) {
  return drop.completed ? 'Blueprint learned' : drop.pieces + ' / ' + drop.total + ' fragments'
}

function craft() {
  const lesson = run.lesson
  let item
  if (lesson < 2) {
    if (!spend(1)) return
    const id = lesson === 0 ? 'emberblade' : second
    item = generateUnique(id)
    equip(item)
    run.lesson++
    const drop = blueprints.teach(id)
    if (lesson === 1 && drop) {
      run.lastPage = id
      toast(item.name + '  ' + fragmentLabel(drop))
    }
  } else {
    const prev = blueprints.get(recipe)?.level
    item = forgeOrder(recipe, orderArmor)
    if (!item) return
    const page = blueprints.get(recipe)
    if (page && page.level > prev) toast(item.name + ' mastery ' + page.level + '  +'+page.bonus+'% extra roll chance')
    run.pending = selection = item
    open('compare')
  }
  g.fireItemForged()
  scene.forge(item, { toHero: lesson < 2 })
}
function act(action) {
  const [name, key] = action.split(':')
  if (name === 'eraseProgress') {
    if (modal !== 'confirmReset' || !dialog.open) return
    if (saveManager.resetProgress()) window.location.reload()
    else toast('Could not reset progress. Check browser storage.')
    return
  }
  if (['drop', 'reroll', 'equip', 'keep', 'enchant'].includes(name)) {
    const now = performance.now()
    if (now - decisionTime < 320) return
    decisionTime = now
  }
  if (name === 'tab') {
    if (tab !== key) sound('ui')
    if (key === 'gear') presetAction('gear')
    tab = key
    $('work').scrollTop = 0
  } else if (name === 'preset' && tab === 'gear' && !modal) {
    if (presetAction(key)) {
      hero.recalculateMaxHp()
      sound('heal')
    } else sound('ui')
  } else if (name === 'craft') craft()
  else if (name === 'pick') {
    second = key
    sound('ui')
  } else if (name === 'mute') {
    if (!hasAudio()) open('settings')
    else {
      run.muted = soundUnlocked && !run.muted
      setMuted(run.muted)
      if (!run.muted) {
        resumeAudio()
        sound('heal')
      }
    }
  } else if (name === 'boss') {
    if (enemy.challengeBoss()) {
      run.receipt = null
      sound('ui')
    }
  } else if (name === 'close') close()
  else moreActions(name, key)
  if (modal === 'settings') renderDialog()
  render()
  if (name === 'preset' && !modal && document.activeElement === document.body) {
    const work = $('work')
    const next = work.querySelector('[data-do="preset:done"], [data-do="preset:open"]') ||
      work.querySelector('.kit-model[aria-pressed="true"]')
    next?.focus({ preventScroll: true })
  }
  if (name === 'pattern' && !modal) $('work').closest('.workshop').scrollIntoView({ block: 'nearest' })
  if ((name === 'tab' || name === 'hero' || name === 'findGear') && matchMedia('(max-width:810px)').matches) {
    if (tab === 'forge') window.scrollTo(0, 0)
    else $('work').closest('.workshop').scrollIntoView({ block: 'nearest' })
  }
  saveManager.save()
}
function start() {
  $('brand').innerHTML = brand()

  classes.setEnemy(enemy)
  classes.setHero(hero)
  gear.setClassManager(classes)
  attack.setEnemy(enemy)
  saveManager.load()
  setMusicZone(zone())
  g.on('waveChanged', () => setMusicZone(zone()))
  const saved = run.order
  if (!run.auto && run.lesson >= 2 && saved && typeof saved.id === 'string' && canOrder(saved.id, saved.armor)) {
    recipe = saved.id
    orderArmor = saved.armor || 'any'
  }
  setMuted(run.muted)
  window.addEventListener('audio-ready', () => {
    wallet()
    if (modal === 'settings') renderDialog()
  })
  gear.recalculateBonuses()
  classes.init(g)
  quests.init()
  hero.recalculateMaxHp()
  camp = saveManager.offline()
  enemy.on('recovered', scene.recover)
  enemy.on('attack', (interval, move) => {
    scene.enemyStrike(interval, move)
    if (move) refresh()
  })
  attack.on('attack', () => {
    const weapon = gear.getSlot('leftHand')?.unique
    scene.strike(weapon, weapon === 'maul' ? attack._maulChain === 0 : attack._daggerChain === 0, attack._interval)
  })
  connectSkills(scene, classes, attack, enemy)
  classes.on('evade', (kind) => scene.hit('hero', kind === 'dodge' ? 'Dodge' : 'Block', kind))
  g.on('legacy', ({ id }) => scene.hit('hero', recipes[id].name, 'imprint'))
  g.on('huntResult', (won, done) => {
    if (won) sound('win')
    toast(done ? 'Hunt complete. Choose a rune in Rekindle.' :
      won ? 'Hunt won. One more for a rune.' : 'Hunt missed. ' + rekindle.hunt.challenge)
  })
  g.on('combatHit', ({ side, amount, kind }) => {
    scene.hit(side, amount, kind)
    if (!['reflect', 'burn', 'spirit'].includes(kind)) sound('hit')
  })
  g.on('enemyKilled', (_, gain) => {
    scene.depart()
    if (!gain) return
    const el = $('loot')
    el.innerHTML = '+' + gain + icon('scrap', 22)
    el.classList.remove('up')
    void el.offsetHeight
    el.classList.add('up')
  })
  g.on('bossFailed', (wave, move) => {
    scene.depart(true)
    toast((move ? move.label + ' defeated you.' : 'Defeated.') + ' Farming wave ' + (wave - 1) + '.')
  })
  g.on('bossDefeated', (wave, amount, fragment) => {
    if (fragment) run.lastPage = fragment.id
    const first = !run.trophies.includes(wave)
    if (first) run.trophies.push(wave)
    // Faster return journeys should leave the workbench available.
    if (!first && !fragment && wave !== LAST_WAVE) {
      scene.win()
      return
    }
    if (wave === LAST_WAVE) run.finished = true
    const routeReward = wave === LAST_WAVE ? rekindle.bloodReward : 0
    const receipt = (run.receipt = { wave, amount, name: enemy.name, first, fragment, routeReward })
    celebrating = true
    scene.win()
    sound('win')
    setTimeout(
      () => {
        if (run.receipt !== receipt) return
        celebrating = false
        render()
        if (!modal)
          $('announcements').textContent = receipt.name + ' defeated. Gained ' + receipt.amount + ' essence.' +
            (routeReward ? ' Blood Road cleared. +' + routeReward + ' embers.' : '') +
            (fragment ? ' ' + recipes[fragment.id].name + ' ' + fragmentLabel(fragment) : '')
      },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 610
    )
  })
  classes.on('classChanged', () => {
    gear.recalculateBonuses()
    hero.recalculateMaxHp()
  })
  let queued = false
  function refresh() {
    if (queued) return
    queued = true
    queueMicrotask(() => {
      queued = false
      render()
    })
  }
  for (const event of [
    'enemySpawned',
    'heroLevelChanged',
    'scrapsChanged',
    'equipChanged',
    'essenceChanged',
    'tokensChanged',
    'forgeLevelChanged',
  ])
    g.on(event, refresh)
  for (const obj of [hero, enemy]) obj.on('hpChanged', refresh)
  box.on('changed', refresh)
  enemy.start()
  attack.start()
  hero.startRegenTick()
  saveManager.startAutoSave()
  render()
  if (run.pending) {
    selection = run.pending
    open('compare')
    if (camp) toast('Camp earned +' + camp.scraps + ' scrap and +' + camp.xp + ' XP')
  } else if (camp) open('camp')
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-do]')
    if (!button || button.disabled) return
    if (!run.muted && button.dataset.do !== 'mute') resumeAudio()
    act(button.dataset.do)
  })
  dialog.addEventListener('keydown', (e) => {
    if (modal !== 'stash' || stash.grid || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      pageReview(cursor + (e.key === 'ArrowLeft' ? -1 : 1))
      renderDialog()
    }
  })
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault()
    act(stack.length ? 'back' : 'close')
  })
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      act('close')
  })
  setInterval(() => {
    if (!run.auto || run.lesson < 2 || modal || !spend(1)) return
    const item = forgeRandom()
    if (!shouldDiscard(item)) box.add(item)
    g.fireItemForged()
    scene.forge(item, { auto: true })
  }, 2000)
  setInterval(() => {
    if (!classes.selectedClass || enemy.hp <= 0) return
    for (const [id] of skills.nodesForClass(classes.selectedClass))
      if (skills.getLevel(id) && !classes.getSkillCooldownRemaining(id)) classes.activateSkill(id)
    abilities()
  }, 180)
}
const scene = initScene($('world'), $('night'), () => sound('forge'))
start()

function entry(id, title, desc, action = '') {
  return `<div class="entry">${Object.hasOwn(CLASS_DEFS, id) ? knightPortrait(id) : enemyBust(id) || icon(id, 33)}<div><b>${title}</b>${desc ? note(desc) : ''}</div>${action}</div>`
}
let collected = ''
function questView() {
  const active = quests.getActiveQuests()
  const count = active.filter((q) => q.claimable).length
  active.sort(
    (a, b) =>
      Number(b.claimable) - Number(a.claimable) ||
      b.progress / b.condition.target - a.progress / a.condition.target
  )
  const lines = active
    .map((q) => {
      const goal = q.condition.target
      const amount = Math.min(q.progress, goal)
      const kind = q.reward.type
      return `<div class="objective ${q.claimable ? 'complete' : ''}">
    <div>${q.name}<span>${amount}/${goal}</span></div>
    <div class="route-progress"><i style="width:${(100 * amount) / goal}%"></i></div>
    <small>${icon(kind === 'statPoint' ? 'hero' : kind, 17)} +${q.reward.value} ${rewardName(kind, q.reward.value)}</small></div>`
    })
    .join('')
  return (
    '<section class="objectives">' +
    row(
      '<h3>' + icon('quests', 24) + ' Quests</h3>',
      count ? btn('collect', count > 1 ? 'Collect all (' + count + ')' : 'Collect', 'primary') : ''
    ) +
    '<div role="status" class="payout">' +
    collected +
    '</div><div class="chains">' +
    lines +
    '</div></section>'
  )
}
function rewardName(id, n) {
  return id === 'statPoint' ? 'stat point' + (n === 1 ? '' : 's') : id === 'tokens' && n === 1 ? 'token' : id
}
function upgradeView() {
  const level = g.forgeLevel
  const odds = (n) => {
    const weights = forgeTierWeights(n + rekindle.forgeBonus)
    const sum = weights.reduce((a, b) => a + b, 0)
    return weights.map((w) => (100 * w) / sum)
  }
  const now = odds(level),
    next = odds(level + 1)
  const pct = (n) => (n > 0 && n < 0.05 ? '<0.1%' : n.toFixed(1) + '%')
  const bars = TIER_ORDER.map((tier, i) =>
    next[i]
      ? `<div class="tier-rate t${tier}"><b>${tier}</b>
      <div class="rate" aria-hidden="true"><i style="width:${now[i]}%"></i><i style="width:${next[i]}%"></i></div>
      <small>${now[i] ? pct(now[i]) : 'New'}</small>→<strong>${pct(next[i])}</strong>
    </div>`
      : ''
  ).join('')
  const locked = TIER_ORDER.filter((_, i) => !next[i])
  return (
    `<div class="forge-rise">${icon('anvil', 55)} <span>Level ${level} <b>→ ${level + 1}</b></span></div>
    <div class="rates" aria-label="Gear tier chances">${bars}</div>` +
    (locked.length
      ? '<div class="unlocks">Unlocks ' +
        locked
          .map((t) => tag(t, t) + ' at ' + (BALANCE.FORGE_TIER_WEIGHTS[t].min - rekindle.forgeBonus))
          .join(' &nbsp; ') +
        '</div>'
      : '') +
    (level === 9 ? '<div class="unlocks">Enchanting at 10</div>' : '') +
    btn(
      'levelup',
      'Upgrade ' + price(g.forgeUpgradeCost, 'essence'),
      'primary wide',
      g.essence < g.forgeUpgradeCost
    )
  )
}
function mapView() {
  return roadView({
    areas,
    gates,
    current: zone(),
    selected: locationChoice,
    game: g,
    run,
    blocked: enemy.isBoss,
  })
}
function showBook(id, armor = 'any') {
  if (run.lesson < 2) return
  draft = id
  draftArmor = ARMOR_SLOTS.includes(id) ? armor : 'any'
  open('patterns')
}

function patternsView() {
  const entries = Object.keys(BLUEPRINTS).map(id => {
    const page = blueprints.get(id)
    const wave = page.nextWave
    return {
      id, wave, pieces: page.pieces, total: page.total, unlocked: page.known, biome: areas[page.zone],
      boss: wave ? BOSS_NAMES[(wave / 5 - 1) % BOSS_NAMES.length] : '',
      mastery: page.level, next: page.nextLevel, casts: page.crafts, bonus: page.bonus,
    }
  })
  return blueprintBook({
    draft, armor: draftArmor, entries, auto: run.auto, cost: recipeCost(draft, draftArmor),
  })
}

function mixer() {
  const levels = getVolumes()
  return (
    '<div class="mixer">' +
    row(
      '<h3>Sound</h3>',
      hasAudio()
        ? btn('mute', run.muted ? 'Unmute' : 'Mute', 'sub' + (run.muted ? ' enabled' : ''))
        : '<small>No audio installed</small>'
    ) +
    Object.entries({ music: 'Music', effects: 'Effects' })
      .filter(([name]) => hasAudio(name))
      .map(
        ([id, title]) =>
          `<label>${title}<input type="range" min="0" max="100" value="${levels[id]}" data-volume="${id}" ${hasAudio(id) ? '' : 'disabled'}><output>${hasAudio(id) ? levels[id] + '%' : '—'}</output></label>`
      )
      .join('') +
    '</div>'
  )
}
function options() {
  return (
    '<h4>Discard on auto forge</h4>' +
    note('Keeps new sets, runes, enchants and unique gear.') +
    '<div class="actions">' +
    [
      ['discardWorse', 'Weaker'],
      ['discardEqual', 'Equal'],
    ]
      .map(([id, n]) => btn('filter:' + id, n, filter[id] ? 'chosen' : ''))
      .join('') +
    '</div>' +
    '<div class="actions">' +
    TIER_ORDER.map((t) => btn('tier:' + t, t, filter.discardTiers.has(t) ? 'chosen' : '')).join('') +
    '</div>'
  )
}
function rematchHint() {
  const move = createBossMechanics(g.wave, rekindle.hunting(g.wave), rekindle.route === 'blood').preview
  return note(move.hint) + (move.blood ? note('<strong class="road-risk">' + move.blood.name + '</strong> ' + move.blood.hint) : '')
}
function blockedReset() {
  return enemy.isBoss || Boolean(run.pending)
}

function sheetContents() {
  switch (modal) {
    case 'bestiary':
      return ['Bestiary', bestiaryView()]
    case 'hearth':
      return ['Rekindle', hearthView(blockedReset())]
    case 'confirmFire':
      return ['New journey', confirmFire(blockedReset())]
    case 'respec':
      return [
        'Reset attributes',
        '<div class="reset-copy"><h3>Refund ' +
          level.spentPoints +
          ' points?</h3><p>Attack ' +
          level.stats.power +
          ' / Health ' +
          level.stats.vitality +
          ' / Speed ' +
          level.stats.quickness +
          '</p>' +
          note('Redistribute your points for free. Skills and talents stay learned.') +
          btn('refund', 'Reset attributes', 'primary wide', !level.spentPoints) +
          '</div>',
      ]
    case 'stats':
      return ['Hero stats', statsView()]
    case 'settings':
      return [
        'Settings',
        mixer() +
          '<div class="credits row"><a href="credits.html" target="_blank" rel="noopener noreferrer">Credits</a>' +
          btn('confirmReset', 'Reset all progress', 'sub reset-entry') +
          '</div>',
      ]
    case 'confirmReset':
      return [
        'Reset all progress?',
        '<div class="erase-copy"><div id="eraseWarning"><strong>This cannot be undone.</strong>' +
          '<p>Start at wave 1. You’ll lose all gear, skills, currencies, trophies and permanent upgrades in this browser.</p></div>' +
          '<div class="actions">' +
          btn('eraseProgress', 'Erase progress', 'erase') +
          btn('back', 'Cancel', 'sub') +
          '</div></div>',
      ]
    case 'automation':
      return ['Loot filters', options()]
    case 'upgrade':
      return ['Forge', upgradeView()]
    case 'map':
      return [
        (currentRoad() || 'Journey') + ' <small class="road-goal">' + (g.roadCleared ? 'Road complete' : 'Wave ' + g.wave + ' / ' + LAST_WAVE) + '</small>',
        mapView() + questView(),
      ]
    case 'camp':
      return [
        'Welcome back',
        entry('stash', 'Camp supplies', '+' + camp.scraps + ' scrap<br>+' + camp.xp + ' XP') +
          note('Your knight held the road for ' + camp.minutes + ' min.'),
      ]
    case 'enemy':
      return [
        enemy.name,
        entry(
          enemy.name,
          enemy.hp + ' / ' + enemy.maxHp + ' HP',
          enemy.attack + (enemy.isBoss ? ' base attack' : ' attack') + '<br>' + (enemy.attackInterval / 1000).toFixed(2) + 's between attacks'
        ) +
          (enemy.affix ? note(enemy.affix.label + '<br>' + enemy.affix.desc) : '') +
          bossDetails(enemy) +
          (enemy.isBoss && hero.lifesteal > 0
            ? note('Lifesteal restores up to ' + Math.ceil(Math.ceil(hero.maxHp * BALANCE.BOSS_LEECH_LIMIT) * hero.healingMultiplier) + ' HP per hit.')
            : '') +
          (!enemy.isBoss && !g.atSummit
            ? note(
                'Next up is ' + enemy.bossName + ' with ' + enemy.gateStats(Math.ceil(g.wave / 5) * 5).hp + ' HP'
              )
            : '') +
          (g.farmMode.active ? rematchHint() : ''),
      ]
    case 'patterns':
      return ['Blueprints', patternsView()]
    case 'stash':
      return [
        'Stash',
        review.length
          ? stash.view(review, cursor, selection)
          : '<div class="empty-stash">' + icon('stash', 54) + note('Empty') + '</div>',
      ]
    case 'compare':
      return ['Compare gear', compareView(selection, !run.pending)]
    case 'reserved': {
      const linked = presets.using(selection)
      const title = (linked.length > 1 ? 'Presets ' : 'Preset ') + linked.join(', ')
      return [title, compareView(selection, true, 'pair', { active: presets.active })]
    }
    case 'slot':
      return [slots[selection], slotView(selection)]
    case 'perks':
      return [
        'Essence upgrades',
        Object.entries(UPGRADES)
          .map(([id, u]) => {
            const n = upgrades.getLevel(id)
            return entry(
              'essence',
              u.name + ' ' + n + '/' + u.maxLevel,
              u.effectLabel(Math.min(n + 1, u.maxLevel)),
              btn(
                'perk:' + id,
                n === u.maxLevel ? 'Max' : price(upgrades.getCost(id), 'essence'),
                'buy',
                !upgrades.canBuy(id, g.essence)
              )
            )
          })
          .join(''),
      ]
    case 'classes': {
      const options = Object.entries(CLASS_DEFS).sort(
        ([a], [b]) => gear.countArmorType(CLASS_ARMOR_TYPE[b]) - gear.countArmorType(CLASS_ARMOR_TYPE[a])
      )
      return [
        'Choose a class',
        note('Wear two matching pieces to unlock a class.') +
          options
            .map(([id, def]) => {
              const type = CLASS_ARMOR_TYPE[id]
              const n = gear.countArmorType(type)
              return entry(
                id,
                def.name + '<small class="set-count">' + type + ' armor ' + n + '/4</small>',
                passiveIcon(id, 18) + def.passive,
                classes.selectedClass === id
                  ? '<span class="current-class">Active</span>'
                  : gear.canUseClass(id)
                    ? btn('class:' + id, 'Select', 'primary')
                    : ''
              )
            })
            .join('') +
          (options.some(([id]) => gear.canUseClass(id)) ? '' : btn('findGear', 'View gear', 'sub wide')),
      ]
    }
    case 'tree':
      return ['Talents', treeView(false)]
    case 'skills':
      return [CLASS_DEFS[classes.selectedClass].name + ' skills', treeView(true)]
    default:
      return ['Emberbound', '']
  }
}
function renderDialog() {
  dialog.dataset.screen = modal
  if (modal === 'confirmReset') dialog.setAttribute('aria-describedby', 'eraseWarning')
  else dialog.removeAttribute('aria-describedby')
  const [heading, contents] = sheetContents()
  html(
    'sheetBar',
    (stack.length && modal !== 'confirmReset' ? btn('back', '‹', 'tool', false, 'Back') : '') +
      '<h2 id="sheetTitle">' +
      heading +
      '</h2>' +
      (modal === 'skills' &&
      Object.keys(CLASS_DEFS).some((id) => id !== classes.selectedClass && gear.canUseClass(id))
        ? btn('classes', 'Switch class', 'sub switch-class')
        : '') +
      (modal === 'stash' ? reviewControls() : '') +
      (['upgrade', 'perks'].includes(modal) ? price(g.essence, 'essence') : '') +
      btn('close', '×', 'tool', false, 'Close')
  )
  const trophyList = $('content').querySelector('.trophy-line details[open]')?.dataset.zone
  const indexOffset = modal === 'bestiary' && $('content').querySelector('.guide-index')?.scrollTop
  html('content', contents)
  if (modal === 'bestiary') {
    if (indexOffset) $('content').querySelector('.guide-index').scrollTop = indexOffset
    drawSpecimen($('content'))
  }
  if (modal === 'compare') drawFitting($('content'), selection)
  if (trophyList) {
    const list = $('content').querySelector('.trophy-line details')
    if (list?.dataset.zone === trophyList) list.open = true
  }
}

function moreActions(name, key) {
  switch (name) {
    case 'foe':
      if (modal === 'bestiary') {
        selectFoe(Number(key))
        $('content').querySelector('.folio').scrollTop = 0
      }
      break
    case 'demonstrate':
      if (modal === 'bestiary') drawSpecimen($('content'), Number(key))
      break
    case 'refund': {
      const n = level.respec()
      hero.recalculateMaxHp()
      close()
      toast(n + (n === 1 ? ' point returned.' : ' points returned.'))
      break
    }
    case 'plan':
      if (modal === 'confirmFire') {
        if (key === 'routes' || key === 'prepare') showPlanPage(key)
        else pickDraft(key)
      } else if (modal === 'hearth' && (key === 'leave' || key === 'stay')) {
        pickDraft(key)
        renderDialog()
        dialog.querySelector(key === 'leave' ? '[data-do="plan:stay"]' : '[data-do="plan:leave"]')?.focus({ preventScroll: true })
      }
      break
    case 'leaveRoute':
      if (modal === 'hearth' && !blockedReset() && rekindle.leaveRoute()) {
        resetLeave()
        enemy.refreshAttack()
        close()
        $('announcements').textContent = 'Standard road. Wave ' + g.wave
      }
      break
    case 'temper':
      if (modal === 'hearth' && rekindle.temper(key)) scene.forge()
      break
    case 'rune':
      if (modal === 'hearth' && rekindle.chooseRune(key)) sound('heal')
      break
    case 'coal':
      if (rekindle.buy(key)) {
        hero.recalculateMaxHp()
        scene.forge()
      }
      break
    case 'ignite': {
      if (modal !== 'confirmFire' || blockedReset()) break
      const plan = getDraft()
      const amount = rekindle.start(run, plan)
      if (!amount) break
      if (plan.preset !== null) selectSet(CLASS_ARMOR_TYPE[classes.selectedClass] ?? null)
      classes.resetRun()
      hero.recalculateMaxHp()
      enemy.start()
      attack.start()
      scene.forge(null, { silent: true })
      sound('win')
      close()
      $('announcements').textContent = 'Journey ' + (rekindle.count + 1) + ' started. +' + amount + (amount === 1 ? ' ember' : ' embers')
      break
    }
    case 'back':
      back()
      break
    case 'node':
      selectNode(key)
      break
    case 'region':
      locationChoice = Number(key)
      break
    case 'random':
      if (run.lesson < 2 || recipe === 'random') break
      recipe = 'random'
      orderArmor = 'any'
      run.order = null
      break
    case 'patterns':
      showBook(recipe !== 'random' ? recipe : blueprints.get(run.lastPage)?.id || 'emberblade', orderArmor)
      break
    case 'scroll':
      if (blueprints.get(key)) showBook(key)
      break
    case 'order':
      if (Object.hasOwn(slots, key)) showBook(key, requestedSet)
      break
    case 'bookMode':
      if (modal !== 'patterns' || !['gear', 'relic'].includes(key)) break
      draft = key === 'gear' ? 'helmet' : 'emberblade'
      draftArmor = 'any'
      break
    case 'preview':
      if (modal !== 'patterns' || key === 'random' || !Number.isFinite(recipeCost(key))) break
      draft = key
      if (!ARMOR_SLOTS.includes(key)) draftArmor = 'any'
      break
    case 'binding':
      if (modal === 'patterns' && ARMOR_SLOTS.includes(draft) && Number.isFinite(recipeCost(draft, key))) draftArmor = key
      break
    case 'pattern':
      if (modal !== 'patterns' || draft !== key || !canOrder(key, draftArmor)) break
      run.auto = false
      recipe = key
      orderArmor = draftArmor
      run.order = { id: recipe, armor: orderArmor }
      run.receipt = null
      tab = 'forge'
      close()
      $('work').scrollTop = 0
      break
    case 'hero':
      tab = 'hero'
      $('work').scrollTop = 0
      break
    case 'set':
      selectSet(key)
      break
    case 'part': {
      const type = viewedSet()
      if (
        gear.getSlot(key)?.armorType !== type &&
        presets.spares().some((i) => i.type === key && i.armorType === type)
      ) {
        startReview(key, type)
      } else {
        requestedSet = type
        lastSlot = selection = key
        open('slot')
      }
      break
    }
    case 'reserve': {
      const piece = reservedPiece(key)
      if (piece && !modal) {
        selection = piece
        open('reserved')
      }
      break
    }
    case 'slot':
      requestedSet = 'any'
      lastSlot = selection = key
      open('slot')
      break
    case 'auto':
      if (run.lesson >= 2) {
        run.auto = !run.auto
        if (run.auto) {
          recipe = 'random'
          orderArmor = 'any'
          run.order = null
          toast('Auto forge sends gear to Stash')
        }
      }
      break
    case 'continue':
      run.receipt = null
      break
    case 'promote':
      if (!run.receipt) break
      if (g.purchaseForgeUpgrade()) {
        run.receipt = null
        scene.forge()
      }
      break
    case 'levelup':
      if (g.purchaseForgeUpgrade()) {
        scene.forge()
      }
      break
    case 'filter':
      filter[key] = !filter[key]
      break
    case 'tier':
      if (filter.discardTiers.has(key)) filter.discardTiers.delete(key)
      else filter.discardTiers.add(key)
      break
    case 'stash':
      startReview()
      break
    case 'bag': {
      if (modal !== 'stash') break
      const i = stash.act(key, review, cursor)
      if (i != null) pageReview(i)
      break
    }
    case 'alternatives':
      startReview(lastSlot)
      break
    case 'page':
      pageReview(cursor + (key === 'prev' ? -1 : 1))
      break
    case 'equip': {
      const reviewing = modal === 'stash'
      if ((reviewing || modal === 'reserved') && !box.remove(selection)) break
      const item = selection
      const previous = gear.getSlot(item.type)
      run.pending = null
      equip(item)
      if (modal === 'reserved' && presets.active !== null) presetAction('open')
      const completed = item.armorType && previous?.armorType !== item.armorType && gear.countArmorType(item.armorType) === 2 && !classes.selectedClass
      if (reviewing) finishReview()
      else back()
      if (completed) toast('Class unlocked. Choose in Skills.')
      break
    }
    case 'keep':
      back()
      break
    case 'drop':
      if (modal === 'reserved' || selection.favorite || (modal === 'stash' && presets.using(selection).length)) break
      if (modal === 'stash') {
        if (box.remove(selection)) finishReview()
      } else {
        run.pending = null
        back()
      }
      break
    case 'reroll':
      if (modal === 'reserved' || selection.favorite || (modal === 'stash' && presets.using(selection).length)) break
      if (!selection.unique && g.scraps >= 2 && (modal !== 'stash' || box.remove(selection))) {
        spend(2)
        const item = inscribe(generate(selection.type, selection.tier))
        if (modal === 'stash') {
          box.keep(item)
          const stored = box.get({ ...item, kept: true })
          if (presets.using(stored).length) {
            finishReview()
            scene.forge(item)
            g.fireItemForged()
            break
          }
          const existing = review.indexOf(stored)
          if (existing !== -1) {
            review.splice(existing, 1)
            if (existing < cursor) cursor--
          }
          review[cursor] = stored
          pageReview(cursor)
        } else run.pending = selection = item
        scene.forge(item)
        g.fireItemForged()
      }
      break
    case 'enchant': {
      const item = gear.getSlot(selection)
      if (item && g.forgeLevel >= 10 && spend(ENCHANT_COST)) {
        const effect = Object.keys(ENCHANTMENTS)[Math.floor(Math.random() * 3)]
        const enchanted = applyEnchantment(item, effect)
        presets.enchanted(item, enchanted)
        gear.equip(enchanted)
        presets.syncActive()
        g.fireEquipChanged()
        scene.forge(item)
      }
      break
    }
    case 'travel':
      if (!enemy.isBoss && enemy.travelToWave(Number(key))) {
        close()
      }
      break
    case 'stat':
      level.allocateStat(key)
      hero.recalculateMaxHp()
      break
    case 'collect': {
      const rewards = {}
      for (const q of quests.getActiveQuests()) {
        if (!q.claimable) continue
        quests.claim(q.chainIdx)
        const { type, value } = q.reward
        rewards[type] = (rewards[type] || 0) + value
      }
      collected = Object.entries(rewards)
        .map(([kind, n]) => '+' + n + ' ' + rewardName(kind, n))
        .join(', ')
      if (collected) sound('win')
      break
    }
    case 'perk':
      if (upgrades.canBuy(key, g.essence)) {
        g.spendEssence(upgrades.getCost(key))
        upgrades.buy(key)
        hero.recalculateMaxHp()
      }
      break
    case 'talent':
      tokens.buy(key)
      hero.recalculateMaxHp()
      break
    case 'findGear':
      close()
      presetAction('gear')
      tab = 'gear'
      $('work').scrollTop = 0
      break
    case 'class':
      classes.selectClass(key)
      if (classes.selectedClass === key) {
        presets.syncActive()
        if (stack.at(-1)?.modal === 'skills') stack.pop()
        modal = 'skills'
        opener = 'skills'
        $('content').scrollTop = 0
        $('sheetBar').querySelector('[data-do="close"]').focus({ preventScroll: true })
      }
      break
    case 'skill':
      skills.buy(key)
      break
    default:
      open(name)
  }
}

dialog.addEventListener('input', (e) => {
  const channel = e.target.dataset.volume
  if (channel) {
    if (!run.muted) resumeAudio()
    setVolume(channel, Number(e.target.value))
    e.target.nextElementSibling.value = e.target.value + '%'
  }
})
