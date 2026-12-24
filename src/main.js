import { compareView } from './ui/compare.js'
import { heroPanel, statsView, portrait as knightPortrait, classAvailable } from './ui/heroPanel.js'
import { roadView } from './ui/road.js'
import { gearView, drawLoadout, slotView, selectSet, viewedSet } from './ui/wardrobe.js'
import { treeView, selectNode } from './ui/trees.js'
import { gameManager as g } from './core/gameManager.js'
import { classManager as classes, CLASS_DEFS } from './core/classManager.js'
import { heroLevelManager as level } from './core/heroLevelManager.js'
import { saveManager, journey as run } from './core/saveManager.js'
import { upgradeManager as upgrades, UPGRADES } from './core/upgradeManager.js'
import { tokenTreeManager as tokens, TOKEN_TREE } from './core/tokenTreeManager.js'
import { skillTreeManager as skills } from './core/skillTreeManager.js'
import { BALANCE, bossStats } from './core/balance.js'
import { hero } from './combat/hero.js'
import { enemy } from './combat/enemy.js'
import { heroAutoAttack as attack } from './combat/heroAutoAttack.js'
import { lockpickGame as lock } from './combat/lockpickGame.js'
import { equipmentManager as gear } from './items/equipmentManager.js'
import { itemBox as box } from './items/itemBox.js'
import {
  UNIQUE_ITEMS as recipes,
  generateUnique,
  generate,
  TIER_ORDER,
  forgeTierWeights,
  CLASS_ARMOR_TYPE,
} from './items/itemData.js'
import { ENCHANT_COST, applyEnchantment, ENCHANTMENTS } from './items/enchantmentData.js'
import { forgeRandom, shouldDiscard, autoForgeSettings as filter } from './items/forgeService.js'
import { questManager as quests } from './quests/questManager.js'
import { panorama } from './ui/panorama.js'
import { icon, brand } from './ui/pixels.js'
import { strike, unlockSound, setMuted, getVolumes, setVolume, hasAudio } from './ui/audio.js'
import { initScene } from './scene/scene.js'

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
  `<button data-do="${act}" class="${style}" ${/^(tab:|pick:|filter:|tier:|toggle:|auto$|mute$)/.test(act) ? 'aria-pressed="' + (style.includes('active') || style.includes('chosen') || style.includes('enabled')) + '"' : ''} ${disabled ? 'disabled' : ''} ${label ? 'aria-label="' + label + '"' : ''}>${text}</button>`
const row = (a, b) => `<div class="row">${a}${b}</div>`
const note = (t) => `<p>${t}</p>`
const price = (n, key = 'scrap') =>
  `<span class="cost">${icon(key, 21)}${n}<span class="sr-only"> ${key}</span></span>`
const escape = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const tag = (n, t) => `<span class="rank t${t}">${n}</span>`
const areas = ['Briar Fields', 'Whisperwood', 'Echo Caverns', 'Sunken Ruins', 'The Abyss']
const gates = [1, 20, 40, 80, 140],
  zone = () => gates.findLastIndex((n) => g.wave >= n)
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
  if (type === 'forge')
    setTimeout(() => {
      if (!run.muted && !document.hidden) strike('forge')
    }, 245)
  else strike(type)
}
let locationChoice = 0,
  draft = 'random'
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
  notice.style.top = 'max(' + y + 'px,env(safe-area-inset-top,0px))'
}
function syncNotice() {
  if (timer !== null) {
    clearTimeout(timer)
    remaining -= performance.now() - started
    timer = null
  }
  if (
    !notices.length ||
    dialog.open ||
    document.hidden ||
    hovered ||
    notice.contains(document.activeElement)
  )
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
let reviewNote = ''
let decisionTime = -Infinity
function startReview(type, armorType) {
  review = box
    .getAll()
    .filter((item) => (!type || item.type === type) && (!armorType || item.armorType === armorType))
  cursor = type ? 0 : Math.max(0, review.indexOf(lastReviewed))
  selection = review[cursor]
  reviewNote = ''
  open('stash')
}
function pageReview(index, message = '') {
  if (!review[index]) return
  cursor = index
  selection = review[index]
  reviewNote = message
  $('content').scrollTop = 0
}
function reviewControls() {
  if (!review.length) return ''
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
function finishReview(message) {
  review.splice(cursor, 1)
  if (cursor >= review.length) {
    lastReviewed = null
    back()
    toast(message)
    return
  }
  pageReview(cursor, message)
  // A second Enter must never confirm a decision for the next piece.
  $('sheetBar').querySelector('[data-do="close"]').focus({ preventScroll: true })
}

const stack = []
let opener = ''
function open(name) {
  if (!dialog.open) opener = document.activeElement?.dataset.do
  if (dialog.open && name !== modal && !['lock', 'camp'].includes(name)) {
    stack.push({
      modal,
      offset: $('content').scrollTop,
      focus: document.activeElement?.dataset.do,
      slot: modal === 'slot' ? lastSlot : null,
    })
  } else if (name !== modal) stack.length = 0
  if (name === 'map') {
    locationChoice = zone()
    collected = ''
  }
  if (name === 'patterns') draft = recipes[recipe] ? recipe : 'random'
  modal = name
  renderDialog()
  if (!dialog.open) dialog.showModal()
  hovered = false
  syncNotice()
  $('content').scrollTop = 0
  $('sheetBar').querySelector('[data-do="close"]').focus({ preventScroll: true })
}
function close() {
  if (modal === 'stash' && review.includes(selection)) lastReviewed = selection
  if (modal === 'compare' && run.pending) {
    box.keep(run.pending)
    toast(run.pending.name + ' stashed')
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
function back() {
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
    currency('scrap', g.scraps + '<i> / ' + g.maxScraps + '</i>', 'Scrap') +
      (g.essence || run.trophies.length ? currency('essence', g.essence, 'Essence') : '') +
      (g.tokens || run.lesson >= 2 ? currency('tokens', g.tokens, 'Tokens') : '')
  )
  document.body.classList.toggle('apprentice', run.lesson < 2)

  const line = (path) =>
    `<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="${path}"/></svg>`
  html(
    'tools',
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
    ) +
      btn('settings', line('M3 6h5m4 0h9M8 4h4v4H8zM3 17h10m4 0h4m-8-2h4v4h-4z'), 'tool', false, 'Settings')
  )
}
function field() {
  panorama($('night'), zone())
  const rewardReady = quests.getActiveQuests().some((q) => q.claimable)
  const farm = g.farmMode.active
  const waiting = enemy.isChest && enemy.hp <= 0 && !lock.finished
  const action = waiting
    ? btn('lock', 'Pick the lock', 'primary challenge')
    : farm
      ? btn('boss', 'Retry boss', 'primary challenge', enemy.isChest)
      : ''
  const stage = ((g.wave - 1) % 5) + 1
  const path = [1, 2, 3, 4]
    .map((i) => `<i class="${i < stage ? 'done' : i === stage ? 'now' : ''}"></i>`)
    .join('')
  html(
    'location',
    btn(
      'map',
      icon('map', 25) +
        areas[zone()] +
        '<span class="scroll-icon">' +
        icon('quests', 22) +
        (rewardReady ? '<i></i>' : '') +
        '</span>',
      'location',
      false,
      'Journey, map for ' + areas[zone()] + (rewardReady ? ', collect quest rewards' : ', quests')
    ) +
      `<div class="march"><div class="steps ${enemy.isBoss ? 'fighting' : stage === 5 ? 'ready' : ''}" role="img" aria-label="Wave ${g.wave}, ${stage === 5 ? 'boss wave' : 5 - stage + ' to boss'}"><b>Wave ${g.wave}</b><div class="rail">${path}</div>${icon('bossMark', 32)}</div>${action}</div>`
  )
  function health(name, obj, enemySide, portrait) {
    const hp = Math.max(0, Math.ceil(obj.hp))
    return btn(
      enemySide ? 'enemy' : 'hero',
      (enemySide ? icon(portrait, 40) : knightPortrait()) +
        `<div class="meter"><div><b>${name}</b><span>${hp} / ${obj.maxHp}</span></div><div class="bar"><i style="width:${(hp / obj.maxHp) * 100}%"></i></div></div>`,
      enemySide ? 'opponent' : 'knight'
    )
  }
  html(
    'health',
    health(CLASS_DEFS[classes.selectedClass]?.name || 'Knight', hero, false) +
      '<span class="versus">vs</span>' +
      health(
        (enemy.affix ? '★ ' : '') + enemy.name,
        enemy,
        true,
        enemy.isBoss ? 'crown' : enemy.isChest ? 'stash' : enemy.name === 'Goblin' ? 'goblin' : 'skull'
      )
  )
  scene.update({
    clocks: () => [attack._due, enemy._due],
    wave: g.wave,
    zone: zone(),
    forgeLevel: g.forgeLevel,
    trophies: run.trophies.length,
    gear: gear._slots,
    heroClass: classes.selectedClass,
    enemyName: enemy.name,
    boss: enemy.isBoss,
    chest: enemy.isChest,
    waiting: farm,
    farming: farm,
  })
}
// This is a receipt, never a second reward. The combat event already
// credited essence. The saved receipt survives a reload during the flourish.
function triumph() {
  const { name, wave, amount, first } = run.receipt
  const final = wave === 140
  const upgrade = g.essence >= g.forgeUpgradeCost && !final
  const title = final
    ? 'The Abyss conquered'
    : first
      ? wave === 5
        ? 'First crown'
        : 'New trophy'
      : 'Victory'
  const action = upgrade
    ? btn(
        'promote',
        icon('anvil', 28) + ' Upgrade forge ' + price(g.forgeUpgradeCost, 'essence'),
        'main-action primary'
      )
    : btn('continue', 'Continue', 'main-action primary')
  return `<section class="triumph ${final ? 'conquered' : ''}" aria-label="Victory">
    <div class="standard">${icon(first ? 'crown' : 'bossMark', 78)}<i></i></div>
    <div class="honors"><strong>${title}</strong>
      <h2>${escape(name)}</h2>
      <small>Wave ${wave} cleared</small>
      <div class="bounty">${icon('essence', 25)} +${amount} essence</div>
    </div>
    ${upgrade ? btn('continue', '×', 'tool', false, 'Return to forge') : ''}
  </section>${action}`
}
function bench() {
  if (run.receipt && !celebrating) return triumph()
  const start = !run.lesson,
    pair = run.lesson === 1
  const id = start ? 'emberblade' : pair ? second : recipe
  const cost = start || pair || id === 'random' ? 1 : 5
  const proj = recipes[id]
  const desc =
    proj?.description ||
    (id === 'random'
      ? g.pityCounter >= BALANCE.FORGE_PITY_LIMIT - 1
        ? 'C or better guaranteed'
        : 'C+ within ' + (BALANCE.FORGE_PITY_LIMIT - g.pityCounter) + ' rolls'
      : 'Guaranteed slot')
  const name = proj?.name || slots[id] || 'Random gear'
  const choose = pair
    ? `<div class="choices">${['thornmail', 'crown'].map((k) => btn('pick:' + k, icon(k, 30) + recipes[k].name, k === second ? 'chosen' : '')).join('')}</div>`
    : ''
  const hint = start
    ? '+10 attack'
    : pair
      ? id === 'thornmail'
        ? '+8 defense <span class="armor-type">Heavy</span>'
        : '+7 defense <span class="armor-type">Death</span>'
      : btn('patterns', 'Recipes  ›', 'text')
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
    `<div class="project ${pair ? 'pair' : ''}">${choose}<div class="rays">${icon(id, 100)}</div><h3>${name}</h3><div class="perk">${hint}</div><p>${desc}</p></div>` +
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

const talentReady = () => Object.keys(TOKEN_TREE).some((id) => tokens.canBuy(id))
const skillReady = () =>
  !!classes.selectedClass && skills.nodesForClass(classes.selectedClass).some(([id]) => skills.canBuy(id))
function panel() {
  const starter = run.lesson < 2 && tab === 'forge'
  html(
    'tabs',
    starter
      ? ''
      : Object.entries({ forge: 'Forge', gear: 'Gear', hero: 'Hero' })
          .map(([k, n]) =>
            btn(
              'tab:' + k,
              icon(k, 26) +
                n +
                ((k === 'forge' && tab !== 'forge' && run.receipt && !celebrating) ||
                (k === 'hero' &&
                  (level.statPoints ||
                    talentReady() ||
                    skillReady() ||
                    classAvailable() ||
                    Object.keys(UPGRADES).some((id) => upgrades.canBuy(id, g.essence))))
                  ? '<i></i>'
                  : ''),
              k === tab ? 'active' : ''
            )
          )
          .join('')
  )
  html('work', tab === 'forge' ? bench() : tab === 'gear' ? gearView() : heroPanel())
  if (tab === 'gear') drawLoadout()
  html(
    'tray',
    run.lesson < 2 || tab === 'hero'
      ? ''
      : btn('stash', icon('stash', 23) + 'Stash <b>' + box.getAll().length + '</b>', 'stash') +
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
            g.forgeLevel >= 10 ? 'Loot filters and chest settings' : 'Loot filters'
          )
  )
}

function abilities() {
  const nodes = skills.nodesForClass(classes.selectedClass).filter(([key]) => skills.getLevel(key) > 0)
  html(
    'abilities',
    nodes
      .map(([id, node]) => {
        const remaining = Math.ceil(classes.getSkillCooldownRemaining(id) / 1000)
        const charges = classes.getChargesFor(id)
        const active = classes.isSkillActive(id) || charges > 0
        return (
          '<span class="combat-effect ' +
          (active ? 'active' : '') +
          '">' +
          icon(node.icon, 17) +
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
  g.fireEquipChanged()
  hero.recalculateMaxHp()
  if (run.lesson >= 2) {
    sound('heal')
  }
}
function spend(n) {
  return g.spendScrap(n)
}
function craft() {
  const lesson = run.lesson
  const cost = lesson < 2 || recipe === 'random' ? 1 : 5
  if (!spend(cost)) return
  if (lesson < 2) {
    equip(generateUnique(lesson === 0 ? 'emberblade' : second))
    run.lesson++
  } else {
    const item =
      recipe === 'random'
        ? forgeRandom()
        : recipes[recipe]
          ? generateUnique(recipe, g.rollForgeTier())
          : generate(recipe, g.rollForgeTier())
    run.pending = selection = item
    open('compare')
  }
  g.fireItemForged()
  scene.forge()
  sound('forge')
}
function act(action) {
  const [name, key] = action.split(':')
  if (['drop', 'reroll', 'equip', 'keep'].includes(name)) {
    const now = performance.now()
    if (now - decisionTime < 320) return
    decisionTime = now
  }
  if (name === 'tab') {
    if (tab !== key) sound('ui')
    tab = key
    $('work').scrollTop = 0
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
  if (
    (name === 'tab' || name === 'hero' || name === 'findGear') &&
    matchMedia('(max-width:810px)').matches
  ) {
    const area =
      tab === 'hero'
        ? document.querySelector('.hero-paths')
        : tab === 'gear'
          ? document.querySelector('.ward-set')
          : null
    if (area) area.closest('.workshop').scrollIntoView({ block: 'nearest' })
    else if (tab === 'forge') window.scrollTo(0, 0)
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
  g.on('combatHit', ({ side, amount, kind }) => {
    scene.hit(side, amount, kind)
    if (kind !== 'reflect' && kind !== 'burn') sound('hit')
  })
  g.on('enemyKilled', (_, gain) => {
    scene.defeat?.()
    if (!gain) return
    const el = $('loot')
    el.innerHTML = '+' + gain + icon('scrap', 22)
    el.classList.remove('up')
    void el.offsetHeight
    el.classList.add('up')
  })
  g.on('bossFailed', (wave) => {
    toast('Defeated. Farming wave ' + (wave - 1) + '.')
  })
  g.on('bossDefeated', (wave, amount) => {
    const first = !run.trophies.includes(wave)
    if (first) run.trophies.push(wave)
    if (wave >= 140) run.finished = true
    const receipt = (run.receipt = { wave, amount, name: enemy.name, first })
    celebrating = true
    scene.win()
    sound('win')
    setTimeout(
      () => {
        if (run.receipt !== receipt) return
        celebrating = false
        render()
        if (!modal)
          $('announcements').textContent =
            receipt.name + ' defeated. Gained ' + receipt.amount + ' essence.'
      },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 50 : 610
    )
  })
  g.on('chestKilled', (wave) => chestEncounter(wave))
  g.on('chestItem', (item) => {
    run.pending = selection = item
    open('compare')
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
    if (modal !== 'stash' || e.altKey || e.metaKey || e.ctrlKey) return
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
    scene.forge()
  }, 2000)
  setInterval(() => {
    if (!classes.selectedClass || enemy.hp <= 0) return
    for (const [id] of skills.nodesForClass(classes.selectedClass))
      if (skills.getLevel(id) && !classes.getSkillCooldownRemaining(id)) classes.activateSkill(id)
    abilities()
  }, 180)
}
const scene = initScene($('world'))
start()

function entry(id, title, desc, action = '') {
  return `<div class="entry">${icon(id, 33)}<div><b>${title}</b>${desc ? note(desc) : ''}</div>${action}</div>`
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
  return id === 'statPoint'
    ? 'stat point' + (n === 1 ? '' : 's')
    : id === 'tokens' && n === 1
      ? 'token'
      : id
}
function upgradeView() {
  const level = g.forgeLevel
  const odds = (n) => {
    const weights = forgeTierWeights(n)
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
        locked.map((t) => tag(t, t) + ' at ' + BALANCE.FORGE_TIER_WEIGHTS[t].min).join(' &nbsp; ') +
        '</div>'
      : '') +
    (level === 9 ? '<div class="unlocks">Enchanting and chests at 10</div>' : '') +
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
    blocked: enemy.isBoss || enemy.isChest,
  })
}
function patternsView() {
  const options = {
    random: { name: 'Random gear', description: 'Any slot at the current forge level.' },
    ...recipes,
  }
  const spec = options[draft],
    cost = draft === 'random' ? 1 : 5
  const rack = Object.entries(options)
    .map(([id, r]) =>
      btn('preview:' + id, icon(id, 46) + '<span>' + r.name + '</span>', draft === id ? 'selected' : '')
    )
    .join('')
  return (
    '<div class="shelf">' +
    rack +
    '</div><div class="smith-preview"><div class="on-anvil">' +
    (draft !== 'random' ? icon(draft, 59) : '') +
    icon('anvil', 80) +
    '</div><div><h3>' +
    spec.name +
    '</h3>' +
    note(spec.description) +
    '</div></div>' +
    (g.scraps >= cost
      ? btn('make:' + draft, 'Forge now ' + price(cost), 'primary wide')
      : btn('pattern:' + draft, 'Select ' + price(cost), 'sub wide')) +
    (run.auto ? note('Pauses auto forge.') : '')
  )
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
    (g.forgeLevel >= 10
      ? entry(
          'stash',
          'Auto-open chests',
          g.lockpicks + ' lockpicks',
          btn(
            'toggle:autoOpen',
            run.autoOpen ? 'On' : 'Off',
            'buy' + (run.autoOpen ? ' enabled' : ''),
            false,
            'Auto-open chests'
          )
        )
      : '') +
    '<h4>Discard on auto forge</h4>' +
    note('Keeps new sets, enchants and unique gear.') +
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
function sheetContents() {
  switch (modal) {
    case 'stats':
      return ['Hero stats', statsView()]
    case 'settings':
      return [
        'Settings',
        mixer() +
          '<p class="credits"><a href="credits.html" target="_blank" rel="noopener noreferrer">Credits</a></p>',
      ]
    case 'automation':
      return [g.forgeLevel >= 10 ? 'Loot & chests' : 'Loot filters', options()]
    case 'upgrade':
      return ['Forge', upgradeView()]
    case 'map':
      return ['Journey', mapView() + questView()]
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
          enemy.isBoss ? 'crown' : 'skull',
          enemy.hp + ' / ' + enemy.maxHp + ' HP',
          enemy.attack + ' attack<br>' + (enemy.attackInterval / 1000).toFixed(2) + 's between attacks'
        ) +
          (enemy.affix ? note(enemy.affix.label + '<br>' + enemy.affix.desc) : '') +
          (!enemy.isBoss
            ? note(
                'Next up is ' + enemy.bossName + ' with ' + bossStats(Math.ceil(g.wave / 5) * 5).hp + ' HP'
              )
            : ''),
      ]
    case 'patterns':
      return ['Forge recipes', patternsView()]
    case 'stash':
      return [
        'Stash',
        review.length
          ? compareView(selection, true) +
            '<div class="review-note" role="status">' +
            escape(reviewNote) +
            '</div>'
          : '<div class="empty-stash">' + icon('stash', 54) + note('Empty') + '</div>',
      ]
    case 'compare':
      return ['Compare gear', compareView(selection, !run.pending)]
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
        note('Match helm, armor, boots and mantle to unlock a class.') +
          options
            .map(([id, def]) => {
              const type = CLASS_ARMOR_TYPE[id]
              const n = gear.countArmorType(type)
              return entry(
                id,
                def.name + '<small class="set-count">' + n + '/4 ' + type + '</small>',
                def.passive,
                n === 4 ? btn('class:' + id, 'Select', 'primary') : ''
              )
            })
            .join('') +
          (classAvailable() ? '' : btn('findGear', 'View gear', 'sub wide')),
      ]
    }
    case 'tree':
      return ['Talents', treeView(false)]
    case 'skills':
      return [CLASS_DEFS[classes.selectedClass].name + ' skills', treeView(true)]
    case 'lock':
      return ['Treasure chest', lockView()]
    default:
      return ['Emberbound', '']
  }
}
function renderDialog() {
  dialog.dataset.screen = modal
  const [heading, contents] = sheetContents()
  html(
    'sheetBar',
    (stack.length ? btn('back', '‹', 'tool', false, 'Back') : '') +
      '<h2 id="sheetTitle">' +
      heading +
      '</h2>' +
      (modal === 'stash' ? reviewControls() : '') +
      (['upgrade', 'perks'].includes(modal) ? price(g.essence, 'essence') : '') +
      btn('close', '×', 'tool', false, 'Close')
  )
  html('content', contents)
}

function moreActions(name, key) {
  switch (name) {
    case 'back':
      back()
      break
    case 'node':
      selectNode(key)
      break
    case 'region':
      locationChoice = Number(key)
      break
    case 'preview':
      draft = key
      break
    case 'make':
      run.auto = false
      recipe = key
      close()
      craft()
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
        box.getAll().some((i) => i.type === key && i.armorType === type)
      ) {
        startReview(key, type)
      } else {
        lastSlot = selection = key
        open('slot')
      }
      break
    }
    case 'slot':
      lastSlot = selection = key
      open('slot')
      break
    case 'auto':
      if (run.lesson >= 2) {
        run.auto = !run.auto
        if (run.auto) {
          recipe = 'random'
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
        sound('forge')
      }
      break
    case 'levelup':
      if (g.purchaseForgeUpgrade()) {
        scene.forge()
        sound('forge')
      }
      break
    case 'toggle':
      if (key === 'autoOpen' && g.forgeLevel >= 10) run.autoOpen = !run.autoOpen
      break
    case 'filter':
      filter[key] = !filter[key]
      break
    case 'tier':
      if (filter.discardTiers.has(key)) filter.discardTiers.delete(key)
      else filter.discardTiers.add(key)
      break
    case 'pattern':
      recipe = key
      tab = 'forge'
      close()
      $('work').scrollTop = 0
      if (run.auto) {
        run.auto = false
        toast('Auto forge paused for your order.')
      }
      break
    case 'stash':
      startReview()
      break
    case 'alternatives':
      startReview(lastSlot)
      break
    case 'page':
      pageReview(cursor + (key === 'prev' ? -1 : 1))
      break
    case 'equip': {
      const reviewing = modal === 'stash'
      if (reviewing && !box.remove(selection)) break
      const item = selection
      const previous = gear.getSlot(item.type)
      run.pending = null
      equip(item)
      const completed = item.armorType && gear.isSetComplete(item.armorType) && !classes.selectedClass
      const message = completed
        ? 'Set complete. Choose a class in Hero.'
        : item.name + ' equipped' + (previous ? ', ' + previous.name + ' stashed' : '')
      if (reviewing) finishReview(message)
      else {
        back()
        toast(message)
      }
      break
    }
    case 'keep':
      back()
      break
    case 'drop':
      if (modal === 'stash') {
        if (box.remove(selection)) finishReview(selection.name + ' discarded')
      } else {
        run.pending = null
        back()
      }
      break
    case 'reroll':
      if (!selection.unique && g.scraps >= 2 && (modal !== 'stash' || box.remove(selection))) {
        spend(2)
        const item = generate(selection.type, selection.tier)
        if (modal === 'stash') {
          box.keep(item)
          const stored = box.get({ ...item, kept: true })
          const existing = review.indexOf(stored)
          if (existing !== -1) {
            review.splice(existing, 1)
            if (existing < cursor) cursor--
          }
          review[cursor] = stored
          pageReview(cursor, 'Reforged for 2 scrap')
        } else run.pending = selection = item
        scene.forge()
        sound('forge')
        g.fireItemForged()
      }
      break
    case 'enchant': {
      const item = gear.getSlot(selection)
      if (item && g.forgeLevel >= 10 && spend(ENCHANT_COST)) {
        const effect = Object.keys(ENCHANTMENTS)[Math.floor(Math.random() * 3)]
        gear.equip(applyEnchantment(item, effect))
        g.fireEquipChanged()
        sound('forge')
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
      tab = 'gear'
      $('work').scrollTop = 0
      break
    case 'class':
      classes.selectClass(key)
      if (classes.selectedClass === key) {
        modal = 'skills'
        opener = 'skills'
        $('content').scrollTop = 0
        $('sheetBar').querySelector('[data-do="close"]').focus({ preventScroll: true })
      }
      break
    case 'skill':
      skills.buy(key)
      break
    case 'turn': {
      const result = lock.turn()
      if (result === 'broke') {
        lock.unlock()
        sound('hit')
      } else if (result === 'success') {
        close()
        lock.resolve()
        sound('win')
      } else if (result === 'exhausted') {
        close()
        lock.exhaust()
        toast('Out of picks. The chest yielded scrap.')
      }
      break
    }
    case 'salvage':
      close()
      lock.exhaust()
      break
    default:
      open(name)
  }
}

function chestEncounter(wave) {
  if (run.autoOpen) {
    const item = lock.autoOpen(wave)
    toast(item ? item.name + ' in stash' : 'Chest salvaged for scrap')
  } else {
    if (modal === 'compare') close()
    lock.start(wave)
    if (!lock.picksLeft) {
      lock.exhaust()
      return
    }
    open('lock')
  }
}
function lockView() {
  const degrees = Math.round((lock.pickAngle * 180) / Math.PI)
  return (
    '<div class="dial"><i style="transform:rotate(' +
    degrees +
    'deg)"></i></div><label>Pick angle<input id="angle" type="range" min="-180" max="180" step="2" value="' +
    degrees +
    '"></label><p id="hint">' +
    lock.hint +
    '</p>' +
    note('Slide until you feel the lock give. ' + lock.picksLeft + ' picks left.') +
    btn('turn', 'Turn lock', 'primary wide') +
    btn('salvage', 'Salvage for scrap', 'sub wide')
  )
}
dialog.addEventListener('input', (e) => {
  const channel = e.target.dataset.volume
  if (channel) {
    if (!run.muted) resumeAudio()
    setVolume(channel, Number(e.target.value))
    e.target.nextElementSibling.value = e.target.value + '%'
    return
  }
  if (e.target.id !== 'angle') return
  lock.setPickAngle((Number(e.target.value) * Math.PI) / 180)
  dialog.querySelector('.dial i').style.transform = 'rotate(' + e.target.value + 'deg)'
  $('hint').textContent = lock.hint
})
