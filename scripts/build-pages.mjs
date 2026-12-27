#!/usr/bin/env node
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const sounds = ['fire', 'forge', 'hit', 'music', 'ui', 'win']

// Review new modules here before including them. Never copy a source tree.
const files = [
  'index.html',
  'credits.html',
  'assets/emberbound.png',
  'assets/flame.svg',
  'assets/wordmark.svg',
  'assets/favicon.svg',
  ...sounds.map((name) => 'assets/audio/' + name + '.mp3'),
  'src/styles/main.css',
  'src/styles/wardrobe.css',
  'src/styles/trees.css',
  'src/ui/road.js',
  'src/ui/panorama.js',
  'src/ui/trees.js',
  'src/ui/wardrobe.js',
  'src/main.js',
  'src/styles/compare.css',
  'src/styles/heroPanel.css',
  'src/ui/compare.js',
  'src/ui/heroPanel.js',
  'src/combat/enemy.js',
  'src/combat/formulas.js',
  'src/combat/hero.js',
  'src/combat/heroAutoAttack.js',
  'src/combat/lockpickGame.js',
  'src/core/balance.js',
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
  'src/items/itemData.js',
  'src/quests/questDefinitions.js',
  'src/quests/questManager.js',
  'src/scene/atlas.js',
  'src/scene/motion.js',
  'src/scene/scene.js',
  'src/scene/sprites.js',
  'src/ui/audio.js',
  'src/ui/pixels.js',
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
