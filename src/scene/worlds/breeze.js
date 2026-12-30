// Foreground motion belongs to the island. Keep the silhouettes of the
// combatants and the smith clear, even at the crest of a swing.
const { sin, cos, round, PI } = Math
export function breeze(c, zone, t) {
  if (zone !== 0 && zone !== 1) return
  const a = (2 * PI * t) / 9600
  const dot = (color, x, y, w = 1, h = 1) => {
    c.fillStyle = color
    c.fillRect(round(x), round(y), w, h)
  }
  if (zone === 0) {
    // A pair of blue butterflies looping between the ears of wheat.
    for (const [i, home] of [186, 73].entries()) {
      const turn = a * 2 + 3 * i
      const x = home + 13 * sin(turn) + 4 * sin(3 * turn)
      const y = (i ? 125 : 134) + 7 * cos(2 * turn) + 2 * sin(a * 9) + 4 * cos(turn)
      const wing = round(1 + sin(a * 34 + i))
      dot('#111932', x, y, 1, 3)
      if (!wing) {
        dot('#d6f7ff', x, y - 2, 1, 3)
        dot('#4aaff5', x + 1, y - 1, 1, 2)
      } else {
        for (const s of [-1, 1]) {
          const ox = s > 0 ? x + 1 : x - wing
          dot('#143562', ox, y - 1, wing, 3)
          dot('#65d4ff', ox, y - 1, wing, 2)
          dot('#e8fcff', x + s * wing, y - 1)
        }
      }
    }
  } else {
    // Twirling sycamore leaves cross the sun shaft in the gap beside the wagon.
    for (let n = 0; n < 7; n++) {
      const p = (t / 9600 + n / 7) % 1
      const x = 184 + 16 * p + 9 * sin(4 * PI * p + n * 13) + 5 * cos(a * 3 + n)
      const y = -10 + 212 * p + 2 * sin(a * 9 + n)
      const flip = sin(a * 5 + n)
      if (y > 98 && y < 130) continue
      dot('#214433', x, y + 1, 3)
      dot(flip > 0 ? '#f2c856' : '#94bf46', x, y, 3)
      dot('#629232', x + (flip > 0 ? 0 : 2), y - round(flip))
      dot('#ffe49c', x + 1, y)
    }
  }
}
