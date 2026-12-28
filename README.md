<h1 align="center"><img src="assets/wordmark.svg" alt="Emberbound" width="743"></h1>

<p align="center">
  <a href="https://timabessilin.github.io/emberbound/"><img src="assets/road.gif" width="743" alt="The smith hammers out Emberblade as the knight faces a goblin and its king."></a>
</p>

You run a traveling forge. Your knight brings back scrap. What you make with it decides how far the wagon gets.

### Play locally

Use Node.js 22 or newer. No install or build step is needed.

```sh
node serve.mjs
```

Open [127.0.0.1:43977](http://127.0.0.1:43977/) in a modern browser. An optional port argument starts a separate local save.

### The first crown

1. Collect your first scrap and forge **Emberblade**. Its burn can finish an enemy between strikes.
2. Pick **Thornmail** to reflect damage or **Hollow Crown** to trade health for critical hits.
3. The **Goblin King** attacks on wave 5. Each new boss enters automatically. After a defeat, the knight farms the previous wave until you press **Retry boss**.
4. Spend the king’s essence at the forge. His trophy travels with you.

**Recipes** also offers Twin Daggers for a double hit every third swing and a Frost Hammer to slow the enemy. In **Gear**, choose Heavy, Light or Death to check your helm, armor, boots and mantle. A chest beside a missing piece opens matching spares. Recipes target a slot, but the armor type is random. Complete a set to unlock **Hero → Class**. The last milestone is the guardian of the Abyss at wave 140.

### On the road

Open the map beside the wave counter to travel, check trophies and collect quest rewards. In **Hero**, spend points on attack, health or speed. Tokens fund **Talents**. Once you choose a class, spend essence on its **Class skills** or save it for the forge.

Compare a new piece against your current gear before equipping it. Closing the comparison keeps your roll in **Stash**. Auto forge keeps the strongest roll per variant separately, so it cannot replace a piece you kept by hand.

### Around the fire

Use **Sound** to start playback. Open **Settings** beside it to balance **Music** and **Effects**. The fire follows Effects. Muting or leaving the tab pauses the ambience.

All audio plays locally. [Credits](https://timabessilin.github.io/emberbound/credits.html)

Progress stays in this browser under `emberbound.v1`. After a minute away, camp grants up to four hours of scrap within your bag capacity and two hours of XP. Camp income never advances a wave or pays a boss reward.

### Prepare a static site

Run the following command from the project folder. Choose a fresh output folder for each build.

```sh
node scripts/build-pages.mjs ../emberbound-site/emberbound
```

The output contains the game, local media and a relative audio catalog. Serve the parent directory to preview it at `/emberbound/`. The [Pages workflow](.github/workflows/pages.yml) tests each push to `main` and deploys only the generated game folder.

### Checks

```sh
node --test
node scripts/balance-sim.mjs --full
```

The simulation runs 100 seeded journeys using the combat and crafting code. Its clock skips time spent reading menus or making decisions. The cover shows a recorded encounter. [View the original pixel illustration](assets/emberbound.png).

### License

Emberbound’s game code and development tools are available under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md) for artwork, music and sound effects.
