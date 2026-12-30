import { drawValley } from './worlds/valley.js'
import { drawDepths } from './worlds/depths.js'
import { drawCrag, drawLip } from './worlds/crag.js'
import { breeze } from './worlds/breeze.js'
import { panorama } from '../ui/panorama.js'

// One 9.6 second studio cycle. The actors and their impact timestamps keep
// running at the display rate, independently of these 20 fps terrain layers.
export const landscapeTime = (now, reduced) => (reduced ? 0 : (Math.floor(now / 50) * 50) % 9600)

function layer(w, h) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
function frames() {
  return { sky: layer(448, 224), road: layer(356, 195), verge: layer(356, 195) }
}
function paint({ sky, road, verge }, zone, t) {
  if (zone < 2) drawValley(sky, zone, t)
  else drawDepths(sky, zone, t)
  road.clearRect(0, 0, 356, 195)
  drawCrag(road, zone, t)
  road.fillStyle = '#0d0d20a8'
  road.fillRect(31, 114, 136, 5)
  road.fillRect(23, 118, 114, 4)
  road.fillRect(111, 121, 31, 3)
  verge.clearRect(0, 0, 356, 195)
  drawLip(verge, zone, t)
  breeze(verge, zone, t)
}

export function createLandscape(backdrop, stage) {
  const project = panorama(backdrop)
  let current = frames(),
    outgoing,
    zone,
    changed = -Infinity,
    phase,
    blending = false
  function behind(c, next, now, reduced) {
    const t = landscapeTime(now, reduced)
    const moved = zone !== next
    if (moved) {
      if (zone !== undefined && !reduced) {
        outgoing ??= frames()
        ;[outgoing, current] = [current, outgoing]
        changed = now
      }
      zone = next
    }
    if (reduced) changed = -Infinity
    const transition = now - changed < 550
    const redraw = moved || phase !== t || transition || blending
    blending = transition
    let fade = 0
    if (redraw) {
      phase = t
      paint(current, zone, t)
      if (transition) {
        const u = Math.max(0, (now - changed) / 550)
        fade = 1 - u * u * (3 - 2 * u)
        for (const key of ['sky', 'road', 'verge']) {
          const target = current[key]
          // Interpolate premultiplied pixels, including the transparent
          // holes between rocks. A normal over would pop new props in.
          target.save()
          target.globalCompositeOperation = 'destination-in'
          target.globalAlpha = 1 - fade
          target.fillStyle = '#fff'
          target.fillRect(0, 0, target.canvas.width, target.canvas.height)
          target.globalCompositeOperation = 'lighter'
          target.globalAlpha = fade
          target.drawImage(outgoing[key].canvas, 0, 0)
          target.restore()
        }
      }
    }
    project(current.sky.canvas, stage.getBoundingClientRect(), redraw, zone, fade)
    stamp(c, current.road)
  }
  function stamp(c, image) {
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(image.canvas, 0, 0, 1780, 975)
    c.restore()
  }
  return { behind, front: (c) => stamp(c, current.verge) }
}
