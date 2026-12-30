#!/usr/bin/env node
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const sounds = ['fire', 'forge', 'hit', 'music', 'music-whisperwood', 'music-caverns', 'music-ruins', 'music-abyss', 'ui', 'win']

// Review new modules here before including them. Never copy a source tree.
const files = [
  'index.html',
  'credits.html',
  'src/scene/cells.js',
  'src/scene/foes/ancient.js',
  'src/scene/foes/outlaws.js',
  'src/scene/foes/overlords.js',
  'src/scene/foes/wilds.js',
  'src/scene/foes/roster.js',
  'src/scene/foes/timing.js',
  'src/scene/knights/bastion.js',
  'src/scene/knights/cinder.js',
  'src/scene/knights/kestrel.js',
  'src/scene/knights/loadout.js',
  'src/scene/knights/pixels.js',
  'src/scene/knights/roster.js',
  'src/scene/knights/timing.js',
  'src/scene/knights/vesper.js',
  'src/scene/island.js',
  'src/scene/worlds/valley.js',
  'src/scene/worlds/depths.js',
  'src/scene/worlds/crag.js',
  'src/scene/worlds/breeze.js',
  'src/scene/workshop.js',
  'src/scene/forge/anvil.js',
  'src/scene/forge/caravan.js',
  'src/scene/forge/forging.js',
  'src/scene/forge/hearth.js',
  'src/scene/forge/live.js',
  'src/scene/forge/smith.js',
  'src/core/blueprints.js',
  'src/ui/blueprints.js',
  'src/styles/blueprints.css',
  'src/ui/stash.js',
  'src/styles/stash.css',
  'assets/flame.svg',
  'assets/wordmark.svg',
  'assets/favicon.svg',
  ...sounds.map((name) => 'assets/audio/' + name + '.mp3'),
  'src/styles/main.css',
  'src/styles/wardrobe.css',
  'src/styles/trees.css',
  'src/ui/road.js',
  'src/ui/panorama.js',
  'src/ui/horizon.js',
  'src/ui/trees.js',
  'src/ui/wardrobe.js',
  'src/main.js',
  'src/items/sets.js',
  'src/items/runes.js',
  'src/core/reforgeJourney.js',
  'src/styles/reforged.css',
  'src/ui/rekindle.js',
  'src/styles/compare.css',
  'src/styles/heroPanel.css',
  'src/ui/compare.js',
  'src/ui/heroPanel.js',
  'src/ui/skillsPanel.js',
  'src/styles/skillsPanel.css',
  'src/combat/enemy.js',
  'src/combat/legacy.js',
  'src/combat/bossMechanics.js',
  'src/ui/bossIntent.js',
  'src/core/bestiary.js',
  'src/ui/bestiary.js',
  'src/styles/bestiary.css',
  'src/styles/bossIntent.css',
  'src/combat/formulas.js',
  'src/combat/hero.js',
  'src/combat/heroAutoAttack.js',
  'src/core/balance.js',
  'src/core/bloodBalance.js',
  'src/core/classManager.js',
  'src/core/eventEmitter.js',
  'src/core/gameManager.js',
  'src/core/heroLevelManager.js',
  'src/core/prng.js',
  'src/core/saveManager.js',
  'src/core/skillTreeManager.js',
  'src/core/speedManager.js',
  'src/core/tokenTreeManager.js',
  'src/core/upgradeManager.js',
  'src/items/enchantmentData.js',
  'src/items/equipmentManager.js',
  'src/items/forgeService.js',
  'src/items/itemBox.js',
  'src/items/presets.js',
  'src/ui/presets.js',
  'src/styles/presets.css',
  'src/items/itemData.js',
  'src/quests/questDefinitions.js',
  'src/quests/questManager.js',
  'src/scene/atlas.js',
  'src/scene/motion.js',
  'src/scene/scene.js',
  'src/scene/skills/live.js',
  'src/scene/skills/warrior-fx.js',
  'src/scene/skills/rogue-fx.js',
  'src/scene/skills/death-fx.js',
  'src/scene/sprites.js',
  'src/ui/audio.js',
  'src/ui/pixels.js',
  'src/ui/armory.js',
  'src/ui/glyphs.js',
  'src/ui/skillIcons.js',
  'src/ui/art/skills.js',
  'src/ui/art/icons.js',
  'src/ui/art/blades.js',
  'src/ui/art/treasures.js',
  'src/ui/art/vestments.js',
  'src/ui/art/loot.js',
]

function readInput(name) {
  let path = root
  const parts = name.split('/')
  for (const [index, part] of parts.entries()) {
    path = join(path, part)
    const entry = lstatSync(path)
    if (entry.isSymbolicLink()) throw new Error('Refusing symlink: ' + path)
    if (index === parts.length - 1 ? !entry.isFile() : !entry.isDirectory()) {
      throw new Error('Unexpected file type: ' + path)
    }
  }
  return readFileSync(path)
}

function build(output) {
  // Check all inputs before creating any output. An exclusive mkdir also
  // rejects empty directories, files and dangling links at the destination.
  const entries = files.map((name) => [name, readInput(name)])
  entries.push(['audio.json', JSON.stringify(sounds) + '\n'], ['.nojekyll', ''])
  mkdirSync(dirname(output), { recursive: true })
  mkdirSync(output)
  for (const [name, bytes] of entries) {
    const target = join(output, name)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, bytes, { flag: 'wx' })
  }
  console.log('Emberbound: ' + entries.length + ' files in ' + output)
}

if (process.argv.length !== 3 || !process.argv[2].trim()) {
  console.error('Usage: node scripts/build-pages.mjs <NEW_OUTPUT_DIR>')
  process.exitCode = 1
} else {
  try {
    build(resolve(process.argv[2]))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
