import { gameManager } from '../core/gameManager.js'
import { enemy } from './enemy.js'
import { generateRandom, getTierForWave } from '../items/itemData.js'
import { itemBox } from '../items/itemBox.js'

export const MAX_PICKS = 3

class LockpickGame {
  constructor() {
    this.pickAngle = -Math.PI / 2
    this.sweetSpot = 0
    this.sweetSpotHalf = 20
    this.picksLeft = 0
    this.initialPicks = 0
    this.wave = 1
    this.locked = false
    this.finished = false
  }

  start(wave) {
    this.wave = wave
    this.initialPicks = Math.min(gameManager.lockpicks, MAX_PICKS)
    this.picksLeft = this.initialPicks
    this.locked = false
    this.finished = false
    this.sweetSpot = Math.random() * 2 * Math.PI
    this.sweetSpotHalf = Math.max(10, 22 - Math.floor(wave / 5))
    this.pickAngle = -Math.PI / 2
  }

  setPickAngle(angle) {
    if (!this.locked) this.pickAngle = angle
  }

  get offset() {
    // Shortest signed distance, even when the pointer passes through ±π.
    const delta = this.sweetSpot - this.pickAngle
    return Math.atan2(Math.sin(delta), Math.cos(delta))
  }

  get hint() {
    const distance = Math.abs(this.offset) * 180 / Math.PI
    if (distance <= this.sweetSpotHalf) return 'The lock gives slightly.'
    const direction = this.offset > 0 ? 'clockwise' : 'counterclockwise'
    return distance < 45 ? 'A little ' + direction : 'Further ' + direction
  }

  unlock() {
    if (!this.finished) this.locked = false
  }

  turn() {
    if (this.locked || this.finished || this.picksLeft <= 0 || !gameManager.spendLockpick()) return null
    this.picksLeft--
    this.locked = true
    if (Math.abs(this.offset) <= this.sweetSpotHalf * Math.PI / 180) return 'success'
    return this.picksLeft <= 0 ? 'exhausted' : 'broke'
  }

  resolve(toBox = false) {
    if (this.finished) return null
    this.finished = true
    const item = generateRandom(getTierForWave(this.wave + 20))
    if (toBox) itemBox.keep(item)
    else gameManager.emit('chestItem', item)
    gameManager.nextWave()
    enemy.spawnNext()
    return item
  }

  exhaust() {
    if (this.finished) return
    this.finished = true
    gameManager.addScraps(3)
    gameManager.nextWave()
    enemy.spawnNext()
  }

  autoOpen(wave) {
    this.start(wave)
    while (this.picksLeft > 0) {
      this.setPickAngle(Math.random() * 2 * Math.PI)
      const result = this.turn()
      if (result === 'success') return this.resolve(true)
      if (result !== 'broke') break
      this.unlock()
    }
    this.exhaust()
    return null
  }
}

export const lockpickGame = new LockpickGame()
