<h1 align="center"><img src="assets/wordmark.svg" alt="Emberbound" width="743"></h1>

<p align="center">
  <a href="https://timabessilin.github.io/emberbound/"><img src="assets/road.gif" width="743" alt="Play Emberbound. Watch the forge grow as the knight, Rogue, Death Knight and Warrior fight across four regions."></a>
</p>

## Reforged

You run the forge on the back of a wagon. Your knight fights automatically and brings you scrap. Spend it on a quick roll, save it for a blueprint, or forge the last piece of a set and change how the next battle plays out.

**Version 0.2.0** takes the road from the windmill in Briar Fields to the Ancient Dragon on wave 900. Each of the five regions has its own animated landscape and music. Play on desktop or mobile. Your progress stays in this browser.

- **Build a loadout.** Recover torn blueprints from bosses. Mix armor sets and switch between three presets that remember your gear and class.
- **Read the fight.** The Bestiary records every creature you meet. Study a boss’s next move and try a different weapon after a defeat.
- **Take another road.** Clear wave 330 to rekindle the forge. Keep your equipment, spend embers on permanent upgrades and choose a new challenge.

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

## Field guide

<details>
<summary><strong>Blueprints, classes and equipment presets</strong></summary>

**Forge → Blueprint** shows which boss holds the next piece of each torn scroll. Emberblade is yours after the first craft. Your choice of armor gives one piece of its blueprint. Each of the seven other recipes takes three pieces. Replaying a boss never duplicates a fragment.

Choose **Random** for 1 scrap or **Blueprint** for a slot (4), a known relic (5) or a specific armor slot and set (8). Selecting a blueprint pauses auto forge. Only forging spends scrap. After 3, 8 and 16 paid orders of the same relic, future orders of that relic have a 10%, 20% or 30% chance to roll twice and keep the higher tier.

In **Gear**, choose Heavy, Light or Death to check your helm, armor, boots and mantle. The Stash icon beside a missing piece opens matching spares. Two matching pieces unlock a class in **Skills**. Wear four for the full bonus or mix two pairs to get both pair bonuses. Only one class fights at a time.

Open **Gear → Presets** to save your equipment and class together. The first slot is free. Unlock the second for 35 scrap and the third for 12 tokens. Use **Save current** for the first outfit. **Copy current & switch** starts a new one from the gear you are wearing. Changes to gear and class update the active preset automatically. Browsing another preset leaves the active one alone.

**Stash** shows only spare gear. Tap a piece in **Presets** to inspect or equip it individually. A shared item keeps its enchantment across all presets. Once the last preset releases an item, it returns to Stash unless you're wearing it. Clearing a preset keeps the gear and the unlocked slot.

Watch the anvil as the smith shapes each order and lifts the finished piece. Look for the same silhouette in Gear and Stash. Common equipment uses the Forged designs at tiers D, C and B. Tier A, tier S and every signature piece use Relic designs. At forge level 4 the wagon gains a grinding wheel and another lantern. Level 10 brings a new canopy, brass fittings and a banner. Each new journey leaves a glowing coal on the wagon.

You start as **Cinder**. Choosing Rogue brings out **Kestrel**, Warrior wears **Bastion**’s plate, and Death Knight summons **Vesper**. The same fighter appears in the battle, Gear and Hero. Weapons, shields and armor follow the equipped slots through each swing.

Eight creatures and six bosses have their own fighting styles. Watch for the windup before each strike. A block or dodge still lets the enemy finish its swing. Tap an opponent’s portrait to inspect its stats.

</details>

<details>
<summary><strong>Travel, training and spare gear</strong></summary>

The wagon leaves the windmill of **Briar Fields** for **Whisperwood** at wave 90. Water spills from the rocks in **Echo Caverns** at 220. The road crosses the **Sunken Ruins** at 420 and reaches the chained islands of **The Abyss** at 650. The Ancient Dragon guards wave 900. Defeat it to finish the road. Your knight then holds camp against ordinary enemies until you travel or rekindle. The scenery follows your route and respects reduced motion.

Open the map beside the wave counter to travel, check trophies and collect quest rewards. In **Hero**, spend points on attack, health or speed. Use **Reset** to refund training points for free. Open **Skills** to spend quest tokens on **Talents** and essence on **Class skills** or **Upgrades**. Stash, Auto forge and loot filters stay available below all four tabs.

Compare a new piece against your current gear before equipping it. Closing the comparison keeps your roll in **Stash**. Auto forge keeps the strongest roll per variant separately, so it cannot replace a piece you kept by hand.

Use **Stash → Grid** to filter by slot, set, tier or favorites. Bulk discard protects favorites, signature gear, enchanted items and pieces with runes. A and S gear can carry a rune for extra attack, health or speed.

</details>

<details>
<summary><strong>Class abilities and the six bosses</strong></summary>

Warriors counter after building three rage. Rogues turn five strikes into a dodge and riposte. Death Knights pay 10% of current HP to fill open skeleton slots. A full army keeps the summon ready. Kills and volleys build souls, which empower skeletons. At five souls, Soul Pact consumes the souls and army to survive a lethal hit at 1 HP. Each sacrificed skeleton grants a four-second barrier worth 3% of max HP, up to 15%. Both this barrier and Bone Armor absorb damage after defense.

**Bestiary**

Open the horned book beside Sound. Each creature appears when you meet it, even if you lose. A check marks a victory. The book keeps your highest encounter, best win and observed enemy traits across journeys. Crowned bosses have their own section. Select a move to see its animation and attack power without changing the fight.

**Reading a boss**

Tap the move under the wave counter to see its power before defense and how to counter it. Heavy hits glow orange. A fresh attempt resets the pattern. Against bosses, each weapon hit can restore up to 11% of your max HP through lifesteal, rounded up.

| Boss | What to watch for |
| --- | --- |
| Goblin King | Two jabs lead into a cleave. Thornmail reflects the harder hit if you take damage. |
| Dark Knight | A critical, empowered or double hit breaks his guard and weakens the bash. He takes extra damage after it. |
| Stone Troll | Break all plates before Quake. Stonebreaker cracks two at once. Plates return every two swings. |
| Wyvern | Frost Hammer forces it down. Every build gets a damage bonus during landing. |
| Death Lord | Burn and reflection strip seals. Each remaining seal powers Soul harvest. |
| Ancient Dragon | Deal 4% of its max HP during an inhale to weaken the breath. Dawnspear counts twice toward that target. Below a third of its HP, the dragon skips Claw and breathes more often. |

</details>

<details>
<summary><strong>Rekindle, challenge roads and Legacy Forge</strong></summary>

After your first crown, open the brazier left of your resources. Clear wave 330 to earn three embers, plus one for every 40 more waves cleared before you restart. Spend them on permanent upgrades. Earlier saves keep their earned restart reward for the current journey.

You keep your hero, gear, stash, forge, blueprints, mastery, skills, currencies and quest progress. From the **first restart**, preview each boss, choose a road and plan a loadout. A saved outfit only takes effect when you start.

| Road | Challenge | Reward |
| --- | --- | --- |
| Standard | Normal encounters | Normal rewards |
| Iron | Enemies have 40% more attack | 30% more boss essence |
| Hollow | Half healing in combat | 30% more tokens from quests completed on this road |
| Blood | All six bosses gain a new ability | Eight extra embers immediately on defeating the Ancient Dragon at wave 900 |

On **Blood**, check the opening boss cycle before choosing a preset. Rapid hits scatter the Goblin King's guards and shatter the Stone Troll's armor, but six weapon hits between Dark Knight swings trigger a counter. Frost grounds the Wyvern. Burn or reflect damage to break the Death Lord's healing siphon. At half health, the Ancient Dragon enters a second phase and grows stronger with each attack. Interrupt its breath and strike during the tail sweep.

Choose **Return to standard** in Rekindle to end a challenge without losing your wave, gear or earned rewards. Finish the current boss fight first. After a defeat, you can switch while farming. You can choose a challenge again at the next restart.

**Cavern pass** costs five embers once. It lets you start any later journey at wave 220, facing the regular Dark Knight with the selected road's modifiers. Skipped waves pay no loot or XP. Starting at wave 1 stays free.

**Legacy Forge** lets you imprint a learned relic from the first restart. The starting weapon cannot imprint itself. Changing to a preset with the same weapon clears that choice before departure. During the journey, equipping the imprinted weapon pauses its effect until you switch back to a different weapon. The imprint triggers on a Warrior riposte, a Rogue's strike after dodging or every third Death Knight volley. All loadouts share a six-second cooldown. At waves 90 and 220, spend 10 scrap each time to boost imprint damage by 25% or heal 3% of max HP per trigger.

**Blood hunt** unlocks on the second restart and works on every road. Pick one of two rotating targets from defeated bosses. Meet the objective on two different marked waves out of three to earn a permanent Bestiary crest and pick a rune for the next A or S item you forge. Its strength still rolls. An unused reward survives the next restart and must be spent before another hunt.

</details>

<details>
<summary><strong>Sound, offline progress and resetting a save</strong></summary>

Use **Sound** to start playback. Each region has its own local instrumental loop. Travel or cross a region boundary to hear the music blend over three seconds. Open **Settings** beside it to balance **Music** and **Effects**. The fire follows Effects. Muting or leaving the tab pauses the ambience.

All audio plays locally. [Credits](https://timabessilin.github.io/emberbound/credits.html)

Progress stays in this browser under `emberbound.v1`. After a minute away, camp grants up to four hours of scrap within your bag capacity and two hours of XP. Camp income never advances a wave or pays a boss reward.

**Settings → Reset all progress** asks for confirmation before erasing the entire campaign in this browser, including permanent upgrades. You start at wave 1 with your sound preferences intact.

</details>

## Development

<details>
<summary><strong>Build the static site and run simulations</strong></summary>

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
node scripts/reforged-sim.mjs --full
node scripts/road-reforged.mjs rogue 1 daggers --summit
node scripts/campaign-matrix.mjs --seeds=1,2,3
node scripts/boss-gauntlet.mjs
```

The first simulation runs 100 seeded journeys through wave 140. The second tests specific loadouts on waves 330 and 600. The single road run earns gear from a fresh start, rekindles at 330, 410 and 490, then attempts the final boss at 900.

The campaign matrix repeats that route for each class with an ordinary weapon and six relics, switching when the selected weapon becomes available. Use `--direct`, `--once` or `--twice` for fewer restarts. Use `--legacy` for imprints and hunts. Use `--iron`, `--hollow` or `--blood` for a challenge on the final journey, or add `--from-first` to choose it at every restart. Add `--prepare=2` for two extra restarts at 650. With `--shortcut` the smith buys a Cavern pass after the second restart and uses it on later journeys. Add `--second-hunt` to try the other target. The command exits with a nonzero status if any build misses the target. The gauntlet isolates waves 875–900 with fixed gear and 20 different rematch timings per fight. Both accept `--json`. Simulated time excludes menus.

</details>

The cover combines four encounters recorded in the game. [View the original pixel illustration](assets/emberbound.png).

## License

Emberbound’s game code and development tools are available under the [MIT License](LICENSE). See [ASSETS.md](ASSETS.md) for artwork, music and sound effects.
