# Voice RPG architecture

Handoff notes for `nardogod/voice-rpg` after PRs #1–#25. The live game is a mobile-first Tibia-style 2D RPG with PT-BR / EN voice commands, a deterministic rules engine, local accounts, and optional real-time rooms.

Play: [https://nardogod.github.io/voice-rpg/](https://nardogod.github.io/voice-rpg/)

## Repo structure

The rules know nothing about React. `src/game` holds them by subject, and `src/app` shows them.

| Folder | What lives there |
| --- | --- |
| `src/app/useGame.ts` | Joins the hooks in order; each one only sees those above it |
| `src/app/hooks/` | State, saving, feedback, online, monsters, party, trade, commands, microphone |
| `src/app/actions/` | One file per kind of player action; `perform.ts` sends each action to its handler |
| `src/app/screens/` | The start screen and the panels and windows of the game |
| `src/game/combat/` | Turns, stats, classes, monsters' wits, fleeing, curses, grey life |
| `src/game/content/` | Data: items, spells, creatures, the world |
| `src/game/player/` | Bag, coins, crafting, skills, light, death, saving |
| `src/game/adventure/` | Story, AFK dungeons and the dungeons people walk through |
| `src/game/online/` | Network messages, party, trade |
| `src/game/voice/` | Speech, commands and power words |
| `src/game/art/`, `src/game/audio/` | Drawing and sound |
| `src/game/ui/` | Windows that only need props |

To add an action: a type in `types.ts`, words in `parser.ts`, a handler in `src/app/actions/` and its line in `perform.ts`. `npm test` runs every `scripts/test-*.ts`, and the site is only published when all pass.


| Path | Role |
| --- | --- |
| `src/App.tsx` | Picks the start screen or the game screen |
| `src/app/` | The React side; see below |
| `src/main.tsx` | Vite entry |
| `src/game/voice/speech.ts` | `webkitSpeechRecognition` / `SpeechRecognition` wrapper and hands-free turn helper |
| `src/game/ui/VoiceDiagnostic.tsx` | Test Voice card for TTS + mic |
| `src/index.css` | Mobile-first HUD, map, modals, skill bars |
| `src/game/content/config.ts` | `TEST_ALLOW_VOCATION_SWITCH` |
| `src/game/types.ts` | Shared game, item, combat, and action types |
| `src/game/content/data.ts` | The door to `items.ts`, `branches.ts`, `vocations.ts`, `spells.ts`, `monsters.ts` and `world.ts`; first monsters and quests of a new game |
| `src/game/content/maps.ts` | The hand-drawn places, one character for each tile |
| `src/game/content/atlas.ts` | Where they lie, the land grown between them, roads, stairs, the camera and what is in sight |
| `src/game/content/world.ts` | People, monsters, wildlife and things on the ground |
| `src/game/content/mysteries.ts` | Levers, altars, writings, stone doors and hoards |
| `src/game/adventure/mysteries.ts` | The rules of the mysteries |
| `src/game/adventure/home.ts` | Cities, isles, the ship (`sail`) and the teleport (`via`) |
| `src/game/art/atlasMap.ts` | The drawn map used by the map window and the small map |
| `src/game/content/creatures.ts` | The other 14 monsters and the bestiary text of all of them |
| `src/game/art/figures/creatures.ts` | How every monster is painted (`CREATURES`, one entry each) |
| `src/game/adventure/story.ts` | Quests, quest items, the fortress gate, dialogue, rewards |
| `src/game/ui/TalkWindow.tsx`, `src/game/art/npcArt.ts` | Talking to people, and what they look like |
| `src/game/audio/tracks.ts` | The soundtrack, as text |
| `src/game/audio/music.ts` | Plays the tracks with Web Audio, with fades |
| `src/game/helpers.ts` | Map zones, inventory, starter state, spell lookup |
| `src/game/voice/parser.ts` | Voice/text command parser |
| `src/game/voice/options.ts` | Numbered voice options |
| `src/game/combat/combat.ts` | 2-action turns, range, kite path, monster step |
| `src/game/combat/vocations.ts` | Branch spells, combat effects, class loadout, `switchClass` |
| `src/game/combat/weapons.ts` | Weapon/shield vocation locks |
| `src/game/combat/stats.ts` | Live ATK / DEF / MAG / ARQ and pools |
| `src/game/player/skills.ts` | Use-based Tibia skill bars |
| `src/game/player/skillTree.ts` | Spell book: known spells and spells to learn |
| `src/game/ui/SkillsWindow.tsx` | Skills and Spells window (also the trainer) |
| `src/game/ui/WorldMap.tsx` | World map window: a click walks there |
| `src/game/art/spellIcons.tsx` | Spell and skill icon components |
| `src/game/combat/monsterTurn.ts` | Monster 2-action turns, step/attack/specials |
| `src/game/voice/powerWords.ts` | The words that cast each spell, and matching them by sound |
| `src/game/player/spells.ts` | Starter Exura, learned spells, Mestre de Magias |
| `src/game/player/capacity.ts` | Cap weight |
| `src/game/player/coins.ts` | Gold / Platinum / Crystal conversion |
| `src/game/player/depot.ts` | Global Depot |
| `src/game/player/death.ts` | XP loss and death drops |
| `src/game/player/gravestone.ts` | Recoverable `lápide` loot |
| `src/game/content/creatures2.ts`, `creatureArt2.ts` | The twenty wild creatures: numbers, wits, spell, and lore. All original |
| `src/game/adventure/dungeons.ts` | AFK dungeons: odds, loot, journey |
| `src/game/combat/autoFight.ts` | A whole fight played by the real rules, for the odds and the balance tests |
| `src/game/ui/DungeonWindow.tsx` | Mission map, dungeon sheet and report |
| `src/game/player/profiles.ts` | Conta character create / switch / rename |
| `src/game/player/storage.ts` | `localStorage` account schema |
| `src/game/player/saveCode.ts` | Base64 save export / import |
| `src/game/online/multiplayer.ts` | MQTT transport, packets, worlds |
| `src/game/online/party.ts` | Co-op party roster and shared XP |
| `src/game/content/partySpells.ts` | The Healer's party spells: what they do, level, price, wait |
| `src/game/combat/coop.ts` | Who a party spell reaches and what it does to them; Exeta Res |
| `src/game/online/trade.ts` | Two-sided safe trade state machine |
| `src/game/art/render.ts` | 2D canvas: draw order, movement tweening, overlays, world map picture |
| `src/game/art/pixelArt.ts` | `Pix` grid, colour helpers and noise; 1 art pixel = 2 canvas pixels |
| `src/game/art/relief.ts`, `reliefWorker.ts`, `solid.ts`, `floorHere.ts` | Shapes every drawing into a lit picture 3x larger, in a worker; `solid(sprite)` swaps the picture only at the moment of drawing. `floorOf(col, row)` paints a whole floor in a second worker and keeps the last seven |
| `src/game/art/glow.ts` | Soft light brush, glints and beams used by every effect |
| `src/game/art/pixelTiles.ts` | Generated ground and standing map objects |
| `src/game/art/figures/` | The painter of the world, 24 pixels to a tile: `brush` (shapes with volume), `folk` and `dress` (people and their gear), `beasts`, `parts`, `creatures`, `land` (objects), `floor` and `scene` (ground) |
| `src/game/art/sprite.ts`, `sprites.ts`, `props.ts` | From figure to canvas. `unitOf` tells the two grids apart: 4/3 units for figures, 2 for icons and letters. `props` says which drawing stands on which tile |
| `src/game/art/itemIcons.ts` | 32x32 item icons and `Painter`; `PROPORTION` sets how much of the slot each kind fills |
| `src/game/art/spellArt.ts` | 32x32 picture of every spell (a new spell needs an entry) |
| `src/game/art/pixelIcons.ts` | Slot and skill icon grids |
| `src/game/combat/elements.ts` | Element of each spell, monster weaknesses |
| `src/game/art/elementFx.ts` | What an element leaves on a monster's body |
| `src/game/player/light.ts` | Rules of day, night, torches and light spells |
| `src/game/art/lighting.ts` | Light map, lamps and vignette over the finished picture |
| `src/game/art/ambience.ts` | Fireflies, leaves, embers, dust, chimney smoke |
| `src/game/ui/TitleScene.tsx` | Animated opening picture and logo |
| `src/game/ui/heldWalk.ts` | Walking while a key or arrow is held |
| `src/game/player/crafting.ts` | Recipes, the crafting trade, quality |
| `src/game/content/craftItems.ts` | Gear and potions that only crafting makes |
| `src/game/content/spellList.ts` | The spells past the two signature ones: level, price, wait, effect |
| `src/game/ui/SpellBar.tsx` | Learned spells under the controls, with waits and hotkeys |
| `src/game/combat/wander.ts` | Monsters strolling near their spawn |
| `src/game/art/pixelFont.ts` | Pixel capitals with Portuguese accents, for titles and map text |
| `src/game/art/pixelSvg.tsx` | Draws a `Pix` as SVG: icons, headings, portraits |
| `src/game/art/fx.ts` | Combat FX kinds and drawing helpers |
| `src/game/audio/sfx.ts` | Web Audio SFX and iOS playback session |
| `src/game/ui/TibiaHud.tsx` | Side-by-side equipment + backpack / depot |
| `src/game/art/icons.tsx` | Item icons |
| `scripts/test-*.ts` | Deterministic unit tests run by `npm test` |
| `.github/workflows/deploy-pages.yml` | GitHub Pages deploy on `main` |
| `vite.config.ts` | `base: "/voice-rpg/"` |

## Core game rules

- The world is one grid of 360×732 tiles in four sheets (`atlas.ts`): the isles, the dungeon rooms (`isRoom`), the floors under the ground (`isDeep`) and the turned world (`isTurned`, `turnSpot` goes there and back). Positions are always world coordinates. `inSight` is the one rule for who can see, hit or reach whom; in a dungeon room it means the whole room.

  | | West | Middle | East |
  | --- | --- | --- | --- |
  | North | Vale (start) | Abandoned Mine | Dragon's Lair |
  | Middle | Wolf Forest | War Road | Orc Fortress |
  | South | Mist Swamp | Forgotten Crypt | Minotaur Desert |

- `EXITS` is worked out from the maps. The only way into the fortress, and the lair behind it, is the `gate` tile: `canStepOn` lets a character through once the quest `gate_key` is done. `isWalkable` treats it as closed, so monsters never cross it.
- People are tiles of type `npc`; `GROUND_GRID` holds the ground under them and under torches.
- When the map or the monsters change, raise `MULTIPLAYER_PREFIX`, so old open tabs do not share a room with new ones.
- An equipped item lives only in `player.equipment`, never in the bag. Use `ownedEntries` / `findInBag` to look at both. Old saves are migrated once (`gearApart`).
- Forge materials are stored in `progress.materials` and shown as extra bag slots.
- Monsters stroll up to 2 tiles from their spawn (the boss 1) and stop when a player is within 2 tiles or fighting them. The step comes from the monster id and the clock, so every player computes the same place without network messages. They never walk up to the player.
- Walkable tiles: grass, dark grass, cobble, dirt, cave floor, crypt floor, sand, mud, fountain, merchant, board.
- Fights are free and in real time: see **Free combat**. The old turns live on only inside `combat/autoFight.ts`, which plays the AFK dungeons.
- `corre <dir>` / `run` walks tile by tile until `para` / `parar` / `chega`.
- Cap starts at 400 and grows by vocation (`knight 25`, `archer 20`, `mage/healer 10` per level). Overweight blocks pickups.
- Death: lose 10% total XP, drop backpack items at 50% and equipped items at 10%. Surviving loot stays on a gravestone (`lápide`) at the death tile and can be recovered by walking there.
- Global Depot is shared, saved per character, and usable only in Safe Village.
- Coins are physical backpack stacks: 1 gold = 1, 1 platinum = 100, 1 crystal = 10000. Stacks auto-convert and split at 100.

## Vocations and 8 branches

Base vocations: Knight (`Cavaleiro`), Mage (`Mago`), Healer (`Curandeiro`), Archer (`Arqueiro`).

| Branch | Starter weapon | Signature spells | Notes |
| --- | --- | --- | --- |
| Guardian | Club | Shield Slam, Guard | Clubs only. Lower melee damage, higher DEF. |
| Berserker | Hand Axe | Heavy Strike, Bleed | No shield. Higher ATK, takes extra incoming damage. |
| Elemental | Apprentice Wand | Fireball, Energy Beam | Highest burst. |
| Curse | Apprentice Wand | Poison, Blind | Damage over time and control. |
| Classic Healer | Snakebite Rod | Exura Heal, Greater Heal | Strong direct heals. |
| Naturalist | Snakebite Rod | Thorn Lash, Regrowth | Combat regen. |
| Assassin | Assassin Dagger | Shadow Strike, Envenom | Melee daggers (family `dagger`, trains Distance), always max weapon damage, frail. |
| Hunter | Hunter Bow | Double Shot, Snare | Opens the fight from bow range; three actions a turn (the third only walks or shoots), lighter shots. |

Weapon locks:

- Mage: wands only
- Healer: rods only
- Hunter: bows / spears
- Assassin: daggers, and bows kept from an old save
- Some gear also has a `minLevel` (`equipBlock` in `weapons.ts`)
- Knight: swords, axes, clubs
- Guardian: clubs only
- Berserker: swords, axes, clubs, never a shield

Live stats come from vocation base + branch offset + per-level growth + gear + trained skills. See `src/game/combat/stats.ts`.

### Class balance

`scripts/balance-sim.ts` plays full fights with the real rules; `scripts/test-balance.ts` runs it for all 8 branches, with the spells of the level and with Exura only. It fails when a branch cannot hunt at the suggested level, when a dwarf soldier, orc or spider falls to a character without spells, when the boss is beatable at level 9 by most branches, or when a branch loses to it at 12. Change numbers in `stats.ts`, `spellList.ts`, `items.ts` or `monsters.ts`, then run it.

`scripts/test-spell-value.ts` measures every spell alone and in the full kit, and fails when one is not worth casting (pass branch ids to check only those).

Shields and war cries are instant (`isInstant`): they take neither an action nor the spell of the turn. Basic attacks deal 70% of weapon damage (`BASIC_SCALE`), so spells carry a fight. Mana comes back every turn (`manaPerTurn`), and only one spell can be cast per turn. Blind takes both actions from a normal monster and only the second one from a `boss`.

### `TEST_ALLOW_VOCATION_SWITCH`

Defined in `src/game/content/config.ts`.

- `true` (current playtest default): in Safe Village, outside combat, the player can switch among all 8 branches with voice (`mudar para mago`, `virar naturalista`, `escolher berserker`, `escolher guardião`, `escolher maldição`, `escolher arqueiro`, `escolher assassino`, `escolher caçador`) or the compact `[Modo Teste] Trocar Vocação` picker. Illegal weapons/shields return to the backpack, or to the Global Depot if Cap is full, and a legal starter weapon is equipped.
- `false`: permanent-vocation lock. Switch attempts answer `Sua vocação é permanente! Crie outro personagem em Conta para jogar com outra classe.`

Set the flag to `false` before a production release that should keep vocations permanent.

## Progression loop

Rules live in `src/game/player/progress.ts`, screens in `src/game/ui/Journey.tsx`, tests in `scripts/test-progress.ts`.

- **Loop:** hunt → materials and gold → forge → deeper zone → bosses (Necromancer, Orc Warlord, Dragon), which return after 3 minutes.
- **Contracts:** three rotating offers, one active at a time, taken in the village. They never run out.
- **Forge:** worn weapon and armour go up to +5. Each level needs materials from a deeper monster. The level belongs to the character and the item id, so it does not move in a trade.
- **Crafting:** `content/tiers.ts` holds the ladder: four lines (metal, wood, cloth, leather) of five steps at levels 1, 8, 15, 25 and 35. Two raw and one refined piece of the step below make one refined piece (`refine`). `player/crafting.ts` builds each gear recipe from the refined material of its own step (`bodyOf`) plus trophies. Five crafts up to level 50 (`progress.crafts`; an old `craftXp` gives each its starting level). Tools (`progress.tools`) speed gathering and are never lost; `dismantle` returns about a third of a piece. Quality ★ to ★★★ is kept per item id. The forge goes to +5, and to +8 from level 15 gear on (`forgeCap`). `scripts/test-craft.ts` checks that neither making, refining nor taking apart yields a profit.
- **Gear power:** `power` on crafted armour, plus 3 per forge level and 2 per ★, feeds the main attribute (ATK, ARQ or MAG) through `gearPower`; silk pieces also give mana per turn. Bought armour has none until it is forged. `scripts/test-gear-value.ts` fails when a crafted piece is not worth its materials.
- **Bestiary:** 5, 25 and 75 kills give +5%, +10% and +20% damage against that monster.
- **Shop:** steel and arcane gear are the gold sink; items sell for 40% of their price.
- **Goal card:** `nextGoal` always returns something to do.
- Everything is saved per profile in `progress`; saves without it load as empty. Shared party kills give no materials or kill credit, and AFK dungeons give no kill credit.

Item icons are drawn at 32x32 by `src/game/art/itemIcons.ts`. From 1000px wide, `.game-columns` becomes a three-column desktop screen; below that its wrappers use `display: contents`, so phones keep a single column in source order.

The Assassin replaced the Sniper: `migrateBranchId` and `sniperSpells` in `storage.ts` turn old saves over, spell for spell, and add a dagger to the bag.

## Story and quests

`QUESTS` in `story.ts` holds everything: who offers it, who receives it, level, previous quest, items, texts and reward. Quest items are not in the bag: they live in `progress.questItems`, weigh nothing, drop only while a running quest still needs them, and leave on delivery. Items with `from` fall from monsters; the others need spots in `GATHER_SPOTS`, which each character sees and empties alone (`progress.gathered`). `scripts/test-story.ts` plays the whole story and fails when a quest asks for something the world does not have.

The bestiary shows a silhouette and the region first, the page after one kill, stats and common loot after 5, all loot after 25.

## Music

A track is a melody, a chord per bar, a backing pattern and a drum. `music.ts` queues one bar at a time, fades between regions, resumes a tune at its last phrase, drops to a third while the microphone listens, and stops in hidden tabs. A boss fight has its own track. `scripts/test-music.ts` checks that every bar adds up and every region has a tune.

## Monster wits

`chooseWit` in `monsterTurn.ts` picks the second action of a monster from the `wits` of its template: `charge` (a heavy blow announced one turn ahead; a shield softens it and a stun cancels it), `guard` (half damage on the next player turn, energy ignores it), `rage` (under 40% health), `pack` (wolves next to wolves), `throw` and `web` (answers to a player who keeps away) and `venom`. The state lives in `CombatEffects` (`foe*`, `webTicks`, `venomTicks`), so it ends with the fight. `foeIntent` is the text in the situation bar.

Club hits can stun (`dazeAfterHit` in `vocations.ts`): the monster loses one or, in 35% of the stuns, both actions of its next turn, and any heavy blow it was winding up. The chance is `stun` on the weapon (6% to 28%) plus 1 per forge level and star; a boss halves it and loses one action at most.

Thorn shields (`thorns` on the item, craft-only, levels 3, 7 and 11) answer every adjacent attack that lands with earth damage, when the wearer is a Guardian. `thornDamage` adds forge levels and stars. `executeMonsterAction` returns the amount in `thorns`; the monster can die of it, and `settleThorns` in `useMonsterTurn.ts` then collects the victory.

Monsters have a `level`, `weak` (+25%) and `resist` (-20%) elements. Free monsters recover 4% of their health every 2.8 s (`restMonsters`), unless somebody is fighting them. `scripts/test-monster-wits.ts` covers all of this.

## Light

`daylight(Date.now())` gives everybody the same 24-minute day. Caves and the mine are always dark. `lighting.ts` colours a small map (8 px per tile) with the air of each tile, adds the lamps (torches, windows, crystals, spells, what players carry) and multiplies the scene with it; bars, names and damage are drawn afterwards, so they never go dark. Where `visibility` is under `DARK_BELOW`, a monster that is not being fought shows only its eyes. Darkness changes nothing in combat.

Utevo Lux, Utevo Gran Lux and Utevo Vis Lux (`LIGHT_SPELLS` in `spells.ts`; the last one for mages and healers) and the torch set `player.light`, which is saved in the profile and sent in the `presence` packet. A weaker light never replaces a stronger one. To see the night while testing, shift `Date.now` in the console. Tests: `scripts/test-light-thorns.ts`.

## Skills and spell trainer

Each character stores six skills:

- Sword / Axe / Club / Distance / Shielding start at 10
- Magic Level starts at 0

Training:

- Matching weapon attack → that weapon skill
- Taking a hit while wearing a shield → Shielding
- Mana spent on a spell → Magic Level, proportional to mana cost

The first Magic Level takes 400 mana (`MAGIC_BASE_MANA`), about 50 casts, the same effort as the 50 hits of a weapon skill.

Vocation rates (lower is faster), classic Tibia style:

- Knight: melee/shield 1.1, distance 1.4, magic 3.0
- Mage: magic 1.1, melee/distance 2.0, shield 1.5
- Healer: magic 1.1, melee/distance 1.8, shield 1.5
- Archer: distance/shield 1.1, melee 1.2, magic 1.4

Skill-ups log `Você avançou para Club Fighting 11!` / `Magic Level 3!` and play a short chime. `Habilidades e Magias` (`abrir habilidades`) opens one window with two tabs: skills in training, and spells known or still to learn. Spells the character has not learned never show up as actions.

Every character starts knowing only `Exura`. Other branch spells, plus Healer `Exura Sio` and Guardian `Exeta Res`, are bought from `🧙 Mestre de Magias` in town:

- First two branch spells: levels 2 and 3, 30g and 60g
- Four more of the branch: levels 4, 6, 10 and 12, for 90g, 200g, 550g and 800g
- Two shared by the vocation: levels 5 and 8, for 140g and 350g
- Exeta Res: level 3, 60g
- Exura Sio: level 4, 100g

Strong spells wait some turns before the next cast (`cooldown`). Effects: burn, poison and bleed (damage per turn), weaken (monster deals 35% less), mark (takes 30% more), stun, drain (heals half the damage), execute (double under 40% health), rage (attacks and spells +50%), snare (the monster loses its second action), regen and shields. Desktop hotkeys are 3, 4, Q, E, R, T, F and G, in the order of the bar.

Voice: `mestre de magias` / `ver magias`, `aprender <magia>` / `comprar magia <magia>`. Casting an unlearned spell is blocked with the trainer hint. Learned spells persist on the character.

## Past the temple: creatures, items, masteries

- **Creatures.** `content/creatures3.ts` (24). The wits `sap`, `mute`, `dispel` and `volatile` live in `combat/monsterTurn.ts`. The regions `reef`, `garden` and `citadel` are the fifth row of the world; the dungeon rooms moved one row down.
- **Items.** `content/realmItems.ts` holds the sets, weapons, shields and amulets. `Tier` says what a set gives at its level and `arsenal` makes one weapon of each family with equal worth. Where a piece comes from is never written twice: `player/itemSources.ts` reads the recipes, monsters, quests, chests and shop, and the Items tab shows it. `test-mastery` fails when a piece has no source, repeats a name or repeats a look.
- **Amulets and resistance.** `equipment.amulet` is optional, so old saves and older clients still load. `resist` (percent, by element) only counts against the spells of monsters: `gearResist`, 45% at most.
- **Quest gear.** `reward.gear` gives the Wayfarer piece that suits the class (`rewardItems`).
- **Masteries.** `player/mastery.ts`: weapon families, the three makes and the shield learn from each victory (`trainMastery`, called by `recordKill`). At levels 5, 15 and 25 the player picks one of two gifts; `perkSum` adds up those of the gear that is on. The board is `ui/MasteryBoard.tsx`.
- **Spells with rules of their own.** The list `LATER` in `content/spellList.ts` goes after the others, so nobody's keys move. The effects are in `combat/vocations.ts` (`applySpellEffects`, `ownPrice`, `allyHit`, `spendFocus`), and `autoFight` knows when to use each.
- **News.** `content/news.ts`. A new `id` on top opens the window once for whoever already has a character.

## Accounts, saves, AFK hunting

Conta (`abrir conta`) stores multiple characters. Creating a character requires a non-empty custom name and a branch. After the first character, the start screen and Conta show a saved roster with `Jogar` / `Selecionar` plus `+ Criar Novo Personagem`.

`localStorage` keys:

- `voice-rpg-save-v1` — account save, version 2
- `voice-rpg-hud-minimized` — equipment panel collapsed
- `voice-rpg-voice-minimized` — voice panel collapsed
- `voice-rpg-player-id` — stable MMO player id
- `voice-rpg-online` — online preference (`1` default)

Account schema:

```ts
{
  version: 2,
  accountName: string,
  activeProfileId: string,
  profiles: Array<{
    id, name, vocation, branch, level, xp, hp, mana,
    inventory, equipment, gold, depot,
    hunt, huntReport, gravestones,
    skills, learnedSpells, quests
  }>
}
```

Save export/import uses a base64 JSON code from the Conta panel.

AFK dungeons (`masmorras` or `caçar afk`; call back with `voltar da masmorra`): the character repeats one of six dungeons for up to 8 hours, even with the game closed. The odds of the three styles come from 80 simulated runs with the real combat rules, and are fixed when the character leaves. Potions in the bag are used; without them the odds drop. A defeat pays 20% of the gold and never costs items or XP. Each dungeon has a rare piece that only drops there (3%, or 25 shards), used by the ring and Ancient recipes; the Ancient weapons also need boss crests, which only active play gives.

## Real-time MMO

Online mode is on by default. `MultiplayerTransport` in `src/game/online/multiplayer.ts` connects over public MQTT WebSockets and fails over in order:

1. `wss://broker.emqx.io:8084/mqtt`
2. `wss://broker.hivemq.com:8884/mqtt`
3. `wss://test.mosquitto.org:8081`

Rooms are `?mundo=<slug>` (default `mundo-1`). Topic: `nardogod-voice-rpg/v2/<slug>/events`.

Packet types:

- `presence`, `leave`
- `chat`
- `fx`
- `monster_hit`, `monster_kill`, `monster_respawn`
- `party_invite`, `party_accept`, `party_decline`, `party_leave`, `party_heal`
- `taunt`
- `trade_request`, `trade_accept`, `trade_decline`, `trade_offer`, `trade_confirm`, `trade_cancel`

A dropped room reconnects by itself, waiting 1s and doubling up to 30s, always trying the brokers in the same order.

Presence heartbeats every 4s; peers older than 15s are pruned. Packet ids are deduped.

Party: invite from the Online list or `convidar grupo <nome>`, accept/decline, shared XP with +15% when two members fight nearby. Healers cast the spells of `partySpells.ts` (Gênesis, Pureza, Baluarte, Glória, Harmonia, Milagre; the Naturalist has Primavera): the target is the most wounded friend within 6 tiles, each magic level adds 3%, and in a fight they use the spell of the turn. Heals travel as `party_heal`, everything else as `party_aid`, which old versions ignore. A quarter of a Classic Healer's holy damage heals whoever needs it most; the Naturalist's vines hold the monster for a turn and drain it. Guardians cast `exeta res` to taunt nearby monsters.

Trade: `trocar com <nome>`. Offers carry a revision number and each confirm names the two revisions it agrees to, so a confirm for an older offer is ignored. A partner's edit resets both confirms. Confirming checks Cap/items, then locks your offer and inventory until the trade settles. Cancelling after confirming waits up to 10s for the partner's answer, because they may already have completed. Trade packets use MQTT QoS 1. There is no server, so a tab closed or a connection lost in the middle of the final confirm can still leave the two sides out of step.

To swap MQTT for Supabase later: keep `MultiplayerTransport` (`connect`, `publish`, `onMessage`, `disconnect`) and replace `createMqttTransport` with a Supabase Realtime channel keyed by the same world slug and packet JSON. Presence, chat, combat, party, and trade already speak that packet shape.

## iPhone Safari voice and audio

- Hands-free listening uses `webkitSpeechRecognition` with `continuous` and `interimResults`, started from a tap.
- Numbered options (`1`–`6`, digit words, `opção 3`) dispatch immediately.
- Narrator TTS stays off while hands-free listening is active, because iOS Safari stops recognition when `speechSynthesis` speaks.
- Command box + **Enviar** remain available if the mic is blocked.
- **Testar Voz** checks TTS and mic without moving the character.
- Combat SFX use Web Audio. On iOS, `navigator.audioSession.type = "playback"` plus a silent WAV unlock keeps speaker output alive after the first tap.

## Local run, tests, deploy

```bash
npm ci
npm run dev
npm test
npm run build
npm run preview
```

`npm test` runs every `scripts/test-*.ts` file through `tsx`.

GitHub Pages: pushes to `main` run `.github/workflows/deploy-pages.yml` (`npm ci && npm run build`, upload `dist`). Vite `base` is `/voice-rpg/`. Pages source must be GitHub Actions.

## PR history

| PR | What landed |
| --- | --- |
| #1 | GitHub Pages port and iPhone Safari speech |
| #2 | Test Voice diagnostic |
| #3–#5 | Numbered options and continuous hands-free mic |
| #6 | Combat victory, whirlwind, counterattack timing |
| #7 | Retro combat SFX and battle jingle |
| #8 | Depot, paper-doll gear, Tibia weapons, 2-action combat |
| #9–#10 | Side-by-side Tibia HUD and minimize |
| #11 | Gold / Platinum / Crystal coin stacks |
| #12 | Hands-free Depot and backpack commands |
| #13 | Four vocations and eight branches |
| #14 | Cap limits and death penalties |
| #15 | Conta profiles and AFK hunting |
| #16 | Wall-avoiding kite, Berserker shield lock, spell FX |
| #17 | Voice panel minimize |
| #18 | Gravestones and vocation weapon locks |
| #19 | Live stats, level-up FX, vocation rebalance, iOS speaker audio |
| #20 | Guardian clubs-only lock and lower club damage |
| #21 | Real-time MQTT MMO |
| #22 | Party, Exura Sio, Exeta Res, safe trade |
| #23 | Permanent vocations, skill bars, spell trainer |
| #24 | Flag-gated test vocation switch and this architecture handoff |
| #25 | Character roster, spell icons, skill tree, and 2-action monster turns |

## Wits, curses and the Prism

- Monster wits live in `monsterTurn.ts`. The spells of a monster (`summon`, `freeze`, `manaburn`, `ignite`, `breath`, `tend`, `mend`, `leech`) take turns; `caster` keeps its distance, `blink` appears beside the player, `skittish` runs once when wounded, `frenzy` hits harder every turn.
- Curse branch: every wand hit lays a curse (five at most, three turns without a new one and they fall). They bite on each monster action and grow with magic level. Its control never fails; magic level makes it last, and bosses shake it off sooner.
- Prism: 30% less monster magic, +2% for each magic level, for ten turns counting the player's and the monster's. It outlives a fight. The Elementalist gets half of it back as mana; a healer covers the party.
- Mage clothes carry `magicLevel` instead of armour. The level cap is `MAX_LEVEL` in `config.ts`.

## Grey life and curse bursts

`overheal.ts`: healing spells above full health become grey life, up to 30% of the maximum. Blows take it first. It drains in four rounds of a fight, or in about ten seconds outside one, and is never saved. Potions and stolen life do not make it.

`vocations.ts`: Plague needs two curses or more, uses them all up and pays more than they would have taken. The poison of the Curse bites on each monster action, like the curses do.

## Fleeing and the way home

`escape.ts`: the chance to flee is 65% at equal levels, 4 points per level of difference, plus the class, the monster (swift, boss), whether it is held, and 15 for each failed try. It stays between 10% and 95%, and the Flee button shows it. "Retorno" takes everyone to the village outside a fight: all the mana (at least half must be there), 10 gold plus 10 per level, twenty minutes of wait saved in `progress.recallAt`.

## Dungeons people walk through

`crawl.ts` holds the rules and `CRAWL` the data of the first one, the Ringer's Crypt (level 8, one person). Its three rooms are the fifth row of the world grid (`ROOMS` in `world.ts`), off the world map. The run lives in `player.run` and is never saved: closing the game loses the key.

A key (dropped in the crypt, tradeable, 150 gold at the merchant) opens the door. For ten seconds walking back returns it; then the door shuts. A room bars both its doors until it is clear. Gold, items and materials wait in the chest; experience is kept at once. Giving up and the spell home leave everything behind, and neither works in a fight. The boss cannot be fled. The dead leave their grave outside, by the door.

Online, dungeon monsters are never announced and friends see the player waiting at the door.

## Gathering, crafts and capes

`player/gathering.ts`: spots (`GATHER_NODES`), the four gathering crafts plus Hunting (level 50 at most), skinning, and bundles of ten to trade. `useGathering` works the spot one unit at a time after a single word, straight into the crafting bag, until its 45 units are spent; it comes back in two minutes. Each cape lends 12 Cap. Each mastered craft, the workshop included, joins one more cape (`capeTier`); friends see it through `cape` in the presence. `afk` in the presence draws the AFK sign.

Clothes have a `make`: plate (knights), leather (archers), cloth (mages and healers); the Elementalist wears cloth and leather (`gearFits`). `retailor` swaps what old saves wear for the same piece of the right make. `content/foundItems.ts` holds the pieces that only fall from one creature.

`combat/paths.ts`: the Elementalist's fire, lightning and ice. The first spell of each element is free for all; the stronger ones need the path. Changing costs Elemental Dust. Contracts are the Hunt Master's tasks: they train Hunting, and from level 10 there is an elite one.

The Ringer's Crypt counts how much of it is beaten: 80% opens the boss, 100% turns the chest to gold.

### The Buried Maze (group, up to 4)

`CRAWLS` in `crawl.ts` holds both dungeons. The maze opens with the Maze Key (desert monsters, 360 gold at the merchant): one key lets in the whole party. The first id in the group is the host (`useCrawlGroup.ts`) and owns the monsters; the `crawl` packet carries moves, the chest and each answer, and the presence field `run` says who is inside. Loot is drawn from the run id, so every screen shows the same chest.

- **Who the boss hits**: `groupLoot.ts` keeps threat per monster. Damage and healing raise it, a Guardian raises it more, and Exeta Res pulls the boss at once. The arrow over a head and "Mira" in the fight bar show the target. Someone hunted who waits seven seconds is hit anyway.
- **The chest**: gold is split; for each item everyone says "quero" or "passo" (30 s, silence passes). Those whose class can wear it go first, then a roll decides. Materials are shared out to all.
- `scripts/test-group.ts` covers the rules, not the network.

## Drops and trophies

Materials live in `progress.materials`, weigh nothing and show only in the crafting tab of the bag (`HudContainer` "craft", voice "bolsa de criação"). That bag is lost on death. The Depot keeps the same materials in `progress.stored`, safe ("guardar materiais", `storeMaterials`). The forge, the workshop, the elemental paths and the bundles, all in the village, count both through `player/materials.ts` and spend the bag first, so there is nothing to withdraw. A save without `stored` is from before the rule: all it has starts in the Depot.

Every monster drops one piece of gear that no other does (`test-gathering` checks it). `content/trophies.ts` puts each monster in one of five families; one kill in four leaves the trophy of the family and a boss always leaves two. Trophies make the five family rings and enter forge steps +4 (horn) and +5 (bone). The best gear still comes from the workshop and the forge.

## How the scene is painted

- `art/palette.ts`: 64 colours shared by creatures, people, scenery, gear and icons. `Pix.toCanvas()` moves any colour to the closest one; `toCanvas(true)` keeps it, which only the ground does.
- `art/relief.ts`: a figure has 24 pixels to a tile and is shaped 3x. The canvas has `SHARP` = 2.25 pixels for each painter unit, 72 to a tile, so a shaped figure lands 1:1. Lone bright or dark dots (eyes, gems) are left out of the shading.
- `art/fx.ts`: `spellPower(spell)` turns the level of a spell into 0 to 3. `grandeur` adds what only strong spells have; `dimming` and `tremor` act on the whole picture. The tier travels in the `fx` packet, optional for older versions.
- `player.girl` is looks only. It is saved, sent with presence and read by `figures/dress.ts`.
- `render.ts` `drawBloom`: turns itself off for good on a device that falls under about 25 frames a second.
- `art/shadows.ts`: the light comes from the north-west, so everything that stands throws its own outline to the south-east, all on one layer.
- `art/chips.ts`: the bits that fly off whoever loses health, in the colours of their body; the heavier the blow, the more.
- `index.css`: colours by meaning (`--gold`, `--panel`, `--well`, `--danger`...), two-pixel borders and six letter sizes (10, 11, 12, 13, 15, 18).

## The computer screen

From 1000 px of width on (`useWide`, `src/desktop.css`) the game fills the window and never scrolls: gear, stats and village on the left, the world in the middle, small map, goal, voice, log and chat on the right, hotbar under the world. `GameScreen.tsx` moves the panels; phones keep the single column of `index.css`.

- The world is as large as `.game-stage` allows (container units), so whatever is added under it makes it smaller. Notices go over the world, in `.game-notes` or `.game-notices`.
- `useMouse.ts` plays with the mouse only (never touch): a click walks (`player/pathing.ts`), bumps into people to talk, starts gathering on the spot itself and, in a fight, strikes or takes one step. Any key stops the walk.
- Enter goes to the command box, sends and gives the keys back. J, K, B, M open the windows and Esc closes them.
- Windows open over the left side and the game goes on beside them (`useSideWindow.ts`: one at a time; the key that opened one closes it). A `map-overlay` with `is-center`, like the world map, covers the game and stops the keys: ask `windowInTheWay()`.
- `ItemCard.tsx` shows gear beside what is worn when the mouse is over it. Any `ItemIcon` in a side panel or window gets it, through `data-item`. `combat/compareGear.ts` dresses the character and asks the fight's own formulas, so forge and stars count.
- `MiniMap.tsx` cuts its piece out of `atlasMap()`, which is painted once.

The bar of buttons is two short rows: a fight button takes both, a tool (`is-tool`: potions, flee, lights, the way home) takes one. Past eight spells (`is-packed`) the fight buttons take one row too, so the bar never grows and the world never shrinks. Names that would be cut give way to the icon, with the name in the tip.

## Accounts

A name and a password bring the characters to any device. `supabase/accounts.sql` is the whole server: two closed tables and five functions that the public key may call. `online/cloudConfig.ts` holds the address and the public key; while they are empty the login does not show and saves stay on the device.

- The game keeps saving in `localStorage`; `online/cloud.ts` copies that save up every 15 seconds and when the page goes away, and brings it down on opening.
- One device is active at a time. An old screen gets `elsewhere` instead of writing over newer progress, and offers to continue there.
- Characters made without an account join it on the first login. Somebody else's stay out.
- Five wrong passwords close the account for two minutes. There is no e-mail: when a friend forgets, run `select voice_reset('Name', 'new password');` in the SQL editor.
- The server keeps what the browser sends, so it does not stop cheating.
- `scripts/cloud-server.ts` runs the real SQL in a local Postgres: `npx tsx scripts/cloud-server.ts serve 4300`, then build with `VITE_CLOUD_URL=http://localhost:4300 VITE_CLOUD_KEY=k`.

## Recharging spells

`effects.cooldowns` holds the turns left for each spell. It outlives the fight, death and a reload (`SavedProfile.cooldowns`). A round of combat takes one turn off, the end of a fight takes one, and with nobody to fight one goes every `IDLE_TURN_MS`. Changing class clears it. The AFK simulation (`autoFight.ts`) still starts every fight with everything ready.

## AFK journeys

`startHunt(..., trip)` takes the level, the route and the hours. `AT_LEVEL` in `adventure/dungeons.ts` says what a monster is worth at each level, up to `TOP_LEVEL`; foes are scaled to it (`scale` for attack, `bulk` for the rest of the health). `tripPrize` is the pay: it grows with the level, `xp` and `gold` slower than on the map. A defeat above the character's own level pays by the character's level. Older saves have no level or route and mean the usual dungeon for 8 hours.

## Strength, groups and rare monsters

`content/monsters.ts` toughens every common monster from level 12 on (`hardship`). `combat/might.ts` holds what makes one monster stronger than its kind: `pack`, the number of party members near when the fight starts (`actions/pack.ts` calls `rally`), and `rare`, rolled when it respawns. Both live on the `MapMonster` and travel in `monster_hit` and `monster_respawn`, optional for older versions. When a friend strikes the last blow, the action `pack_fallen` runs the whole victory for each party member near. `xpPace` in `content/config.ts` is the pace of the levels; quests are written for the old pace and pass through `questXp`.

## One tab at a time

`player/tab.ts`: a tab writes its name in `voice-rpg-tab` when it loads (`claimTab` in `main.tsx`). `saveAccount` and the cloud ask `ownsTab()` right before writing, so an older tab stops at once, and `App` swaps its whole game for `TabTaken`. Another browser or device is the job of the account (`elsewhere` in `online/cloud.ts`).

## Quest arrow

`adventure/guide.ts`: `questPrey` says which creatures to mark (gold for quests and the hunt task, silver for village goals); `wayToQuest` searches the whole map on foot for the nearest target of the followed quest (`progress.follow`, or the goal card's quest when unset). `render.ts` draws the arrow and the marks, `MiniMap` the destination.

## Loot and portal

`player/ground.ts`: items fall on the ground (`progress.ground`, private to each player, ten minutes, reachable from the whole screen) unless `progress.autoLoot`. Thrown away items land there too. `adventure/portal.ts`: Recall opens a one-use portal (`progress.portal`). A dungeon walked alone waits in `player.paused`, which is not saved: after a reload the portal leads to its door.

What each creature leaves is one table, `content/drops.ts` (chance and largest pile), after Tibia's rule: only what the creature is or carries. Goods that are only sold are in `content/products.ts` (kind `product`). `player.haul` holds everything the last monster left, for `LootBar`.

## Area attacks

`content/areas.ts` lists the spells that reach several monsters (shape, radius, how many, share) and the cleave of axes. `actions/splash.ts` applies it; `combat/area.ts` finds the victims and keeps `game.roused`, the hurt ones that joined the fight: up to two strike at half strength after the main monster, and `nextInLine` hands them the fight when it falls. Fleeing leaves them behind. New screens are designed for a computer first.

## One world

Places from the first map (`STRETCHED` in `maps.ts`) are drawn at 18×12 and laid out at twice that; `at(place, x, y)` counts in the squares of the drawing, so spots of quests and mysteries need no change. Large buildings stand on `plot` tiles, their own tile being the middle of the front (`buildings.ts`). `world.ts` shares the open land out in territories (`ROAMERS`, `APART`): one kind each, the weakest nearest to the city. Townsfolk (`art/crowd.ts`) are a picture only. `WORLD_AGE` in `progress.ts` goes up whenever the land is laid out anew: `toNewWorld` darkens the map of older characters.

`atlas.ts` lays the drawn places on the map (`REGIONS`) and grows the land between them from fixed numbers, so every player has the same one: each tile belongs to the nearest place and its biome, mountains cover the places without a sky, `RIDGES` part lands that should not meet, and `ROADS` join the openings (a `walled` road cannot be left, which is what keeps the orc gate shut). Ground nobody can reach is grown over. To add a place: draw it in `maps.ts`, give it a spot in `REGIONS` (or `FLOORS`, at least 9 columns or 6 rows from any other), a biome, a road and its `ROAMERS` in `world.ts`. `scripts/test-world.ts` checks that all of it can be reached.

`render.ts` moves the camera with the gliding player (`view`). The floor is painted in pieces of 18×12 tiles, ordered five tiles before they show. What React puts over the picture sits in `.tile-layer`, placed by tile and carried along each frame.

Saves carry `season: 1` (`SEASON` in `player/storage.ts`). A save of another season is copied to `voice-rpg-before-act-1` and replaced by an empty account, so raising `SEASON` resets everybody. The multiplayer prefix went up to v3, because old and new tabs do not share a map.

## Mysteries

Every clue is in the game: books in Mirage, a wall in the pyramid and four graves in the ruins. Steps are kept in `progress.secrets`; a stone door opens for each character apart. `scripts/test-mysteries.ts` walks to every piece with nothing solved, checks the clues against the answers and opens both hoards.

## Act I

- `content/lore.ts` holds the words (origins, tales, chronicles); `adventure/lore.ts` decides when they open. `progress.tales` remembers what was told.
- `adventure/story.ts` holds the 12 chapters. `or` lets a secret finish a chapter, `secret` asks for one.
- `content/mysteries.ts` and `adventure/mysteries.ts`: braziers, bells, slabs, the king's name. Speaking the name writes `name:spoken` in `progress.secrets`; that opens the rifts to the turned world.
- The turned world is the isles rotated by half a turn, with its own zones (`turned_*`), echoes (`creatures4.ts`) and colours (`turned()` in `figures/floor.ts`).

## Free combat

- `src/game/battle/engine.ts` is a pure function of the state and the clock: `pulse(state, now, env)` returns the next state and a list of `Happening`s (blows, shots, bursts, words). `useBattle.ts` calls it every 100 ms and hands the happenings to sound, to the picture (`stage.ts`) and to friends (what changed among the monsters, every 400 ms).
- `arts.ts` holds the 192 spells as data: 8 classes x 3 trails x 8 places. `power` 1 is what a character deals in one second of plain work, so numbers do not change with the level (`might.ts`). `PLACES` is the order of the bar.
- A character follows one trail (`progress.arts[0]`) and casts only its spells. Points (`artPoints`, one a level) go into `progress.ranks`; `artFor` gives the spell as grown by them. Each trail keeps its own points.
- `might.ts` also holds how tough monsters and bosses are (`foeHide`, `foeArm`, `bossHide`, `bossArm`) and what a magic level is worth (`MAGIC_STEP`).
- `cast` takes an optional point: where the mouse is (`app/pointer.ts`). `progress.stand` turns following off.
- `progress.guard` is the stance behind the shield (`guarding`); `blockChance` in `might.ts` says how often a blow is stopped. Zones with `fx.roam` walk after the nearest monster already in the fight.
- The trainer sells only lights and spells for friends (`stillTaught`). `schooled` gives the old spells by level to AFK dungeons.
- `temper.ts` gives each monster a nature: how it moves, what it does and what it says.
- `scripts/battle-sim.ts` plays real fights with the engine. Use it to measure any change of balance; `scripts/test-battle.ts` holds the floor.
- Voice: `voice/hearArt.ts`. A name is taken exactly early in the parser and loosely late, so directions are never heard as spells.

## The 2.5D picture

- `art3d/world.ts` (three.js, its own chunk) draws land, buildings and figures with a tilted flat camera (`art/lens.ts`). `art/render.ts` still paints names, bars and warnings on a second canvas, and light on a third.
- `magic.ts` (first half of each trail) and `trails.ts` (second half) have a picture for each spell, made from `sparks.ts` (particles) and `shapes.ts` (blades, rings, beams, domes).
- `app/look.ts` picks the picture: 2.5D on computers, classic on phones, and classic if WebGL fails. `World3` lowers its own quality when frames are slow.
- `audio/artSfx.ts` makes the sound of each spell and of each blow at a tree or a vein.
- `art/artIcons.ts` and `artIcons2.ts` paint the icon of each spell on a canvas the first time it is shown.
- `player/pace.ts` sets how long a step takes from level, ground and haste, as Tibia does.

## Exploring

- `adventure/explore.ts`: `progress.charted` keeps the squares of the map that are open, six to a letter. Walking, lookouts, bought maps, quests (`MAP_GIFTS`) and drawing (Cartography) open them. Only a drawn map shows gathering spots.
- Three torn pieces make a riddle that leads to one of the buried chests; `content/pages.ts` holds the lost pages.

## Gathering alone

- `startToil` / `endToil` in `player/gathering.ts`: from a city, much slower than by hand, 10 hours at most, into the Depot. The clock does the work, so the game may be closed.
- By hand, `strikeWell` pays more when Space comes at the right moment.

## Shops, rare spells and other bodies

- `content/shops.ts`: who keeps a shop in the city and which service it is. Where they stand is in `NPCS` (`world.ts`), the picture on the sign in `art/signs.ts`, the opening in `useWindows.ts` (`openShop`). A shopkeeper with a quest to give talks first.
- `ui/mapZoom.ts`: the size of the world map in pixels for each tile, with wheel, pinch, drag and buttons. `MiniMap.tsx` has four spans of its own.
- `SPECIALS` in `battle/arts.ts`: spells of no trail. `gold` ones are bought (key Z), `quest` ones come from `reward.art` of a quest (key X). `progress.owned` holds what one has, `progress.worn` the one on each key; `specials()` and `canCast()` in `battle/state.ts`.
- `FORMS`: bodies a spell with `fx.form` gives for `fx.lasts` seconds. The engine reads strength, defence, pace and bite; the picture is the sprite of a creature. Friends see it through `form` in the presence packet.
- Allies: `fx.stay` seconds, six at most. A bear holds what it bites, and each blow it takes shortens its stay.
- `SEASON` in `player/storage.ts`: raising it starts everybody anew, with a copy of the old save on the device. A new character has only the weapon of the calling; tests that want somebody dressed use `scripts/kitted.ts`.

## Story, decisions and cases

- `adventure/story.ts` holds the quests. `quest_deliver` answers with the whole ending: what the decision caused, the thanks and the reward.
- `content/fates.ts`: quests that end in a decision. `quest_deliver` needs `pick`; the choice is kept in `progress.fates`. `after` is told at once, `later` in the last tale of the act. `gone` takes somebody out of the world (`isGone`), `needs` asks for a secret.
- `content/cases.ts` and `adventure/cases.ts`: texts with blanks to fill in (`case_solve`). The answer to a wrong try says only whether one or more are wrong. A solved case is the secret `case:<id>`, a read writing is `read:<id>`.
- When a clue is rewritten, `scripts/test-mysteries.ts` checks that it still tells the order the puzzle wants.

## What growing gives

- `player/growth.ts` reads the rules and tells the road of each mastery, craft and trade (`roadOf`), of the character (`levelRoad`) and of the fighting skills (`skillWorth`). The board, the skills window and the notice (`ui/GrowthToast.tsx`) only show what it says. A new recipe or material shows up there by itself.
- `EDGE` in `mastery.ts` is what every level of a mastery is worth while its gear is worn; `perkSum` adds it to the gifts.

Armour mastery trains per piece (`lessons` in `player/mastery.ts`): each piece is worth a sixth of the monster's XP, three or more give the full half. Levels and gifts still work only from three pieces of one make (`STYLE_PIECES`).

## The dark look

Only the 2.5D picture (computers) has it; phones keep the classic drawings. `cast.on` says which.

- `art/cast/carve.ts` carves figures from volumes with a stuff (iron, leather, cloth, wood...). `hero.ts`, `maren.ts` and `beasts.ts` are made for it. Everything else is recorded from the old drawing code (`figures/brush.ts` `record`) and carved again by `replay.ts`.
- `cast/studio.ts` sends the work to one or two workers. Until a picture is ready the last one of the same body stands in. Open windows go first (`whenReady`), and long lists only ask for what is in sight (`Likeness.tsx`).
- `art/grim.ts` `climateAt` gives each zone its cloud, lamps, tone and stone. `art3d/gloom.ts` paints ground, walls and footings with it.
- The opening pictures in `public/title/` are screenshots of the game. Retake them when the look changes.

## The bar of the computer

`app/screens/ActionBar.tsx` draws twenty slots; `player/hotbar.ts` has the rules and `progress.bar` the plan (slots, a key for each slot, what was taken off). A slot holds `art:0`..`art:8` (place in the trail, not the spell), `rare:0/1`, `tool:*` or `cast:*`. New things go to the first free slot by themselves. `barHand.press` is how the keyboard reaches the bar. `spokenKit` gives the order of the numbers one says; phones show the spells in that order too. Keys in `TAKEN` (`player/barPlan.ts`) cannot be bound.

## The AFK window

`ui/DungeonWindow.tsx`: plan, journey and report. `tripForecast` gives the averages with the potions in the bag. The totals of a running journey come from `claimHunt` on the present moment, which is safe because the luck is fixed by the seed; `report.trail` has one letter per dungeon (won, lost, rare). `art/arena.ts` draws the stage; it is only a picture, and the health bars there are not rules.

## The 3D picture (computers)

`src/game/art3d/` draws the land and everybody in it with three.js; the 2D canvas over it keeps bars, numbers and names.
- `models.ts` loads `public/albion/*.glb` (CC0 models by KayKit and Quaternius, packed with meshopt); beasts are fetched when first met.
- `plans.ts` says who looks like what: heroes by their equipment, monsters by their id. A new monster needs an entry in `PLANS`.
- `body.ts` is one body with its moves; `stand.ts` and `things.ts` are doors, fires, chests and trees being felled.
- `land.ts`, `floor.ts` and `wild.ts` are the ground, rocks, houses and plants of one screen of land; `photo.ts` takes the portraits of the windows.
Phones use the classic picture and never download the models.

## The shared world

`src/game/online/sharedWorld.ts` and `src/app/hooks/useSharedWorld.ts` keep the open world the same on every screen: `gone` packets carry the list of the dead with the time left (asked for on arrival), `scene` packets carry the monsters, allies and zones of whoever is in a fight four times a second (the player a monster is after is the one who moves it), and `show` packets carry what a fight draws. Idle monsters stroll by `worldNow()`, the clock of the server.

## The computer screen

From 1000 px on, the world is the whole page (`lens.shape` follows the canvas, `WIDEST` keeps a very wide screen from seeing farther) and the panels lie over it: `corner-map`, `corner-talk`, `corner-target`, the bar at the bottom and the pack (`packOpen`). The friend one has chosen lives in `src/game/online/chosen.ts`; what a healer's spell does on a friend is `FRIENDLY` in `battle/arts.ts`.

`src/game/online/spoils.ts` divides what a monster leaves among the party: the killer rolls once, the parts travel in `monster_kill`, and `turnsRef` counts whose turn it is. The long blessings are the buffs `might`, `aegis` and `flow` (`LASTING` in `battle/state.ts`); `presence.auras` tells friends which ones somebody wears, and `art3d/auras.ts` draws them.

## The tree, the gear and the allies

- `player/talents.ts` holds what the masteries give, by trail of spells; `player/mastery.ts` reads it (`perksOf`) and adds what the gear gives (`perkSum`). Choices are kept per trail: `2w:0` is trail 2, weapon side, first milestone.
- `content/signatures.ts` has one ring for each trail and the gifts that the great weapons (`attuned`) echo at half strength.
- An ally (`Pet` in `battle/state.ts`) stays until its health is gone, wherever its master goes. At most four at once; calling a spell again brings the same ones back whole. The reflection of Gêmeo alone has an hour (`until`): three minutes.

## How a character plays

- `battle/ways.ts`: the rule of each trail of the Hunter and the Assassin (`WAYS`), and the hand of each kind of weapon (`GRIPS`). The rules live in `Round` in `battle/engine.ts` (`wayGives`, `ambush`, `dose`, `wayKill`) and in `plainBlow`; `wayMarks` in `battle/state.ts` says how many marks are lit.
- `player/traits.ts`: one point for each level, summed into `perkSum` like the masteries.
- `player/carcass.ts`: bodies of beasts and the knife. `content/places.ts`: what each place is, and why each writing matters.

## Dungeons, great ones and reasons to come back

- `content/depths.ts` holds everything about the eight dungeons after the first two (door, foes, lord, key, treasure) and the four world bosses. The rooms are cut from numbers, the same for everybody; `crawl.ts` turns each entry into a `CrawlDef`. A new dungeon is one more entry: zone name, place text, key, drops, lord and bestiary page come from it. It still needs a song in `audio/music.ts` and a rock theme in `figures/scene.ts`.
- Rooms lie three by three in the two dungeon rows of the map. `roomOf` counts from the first room of each dungeon.
- Lords borrow the body of another creature (`KIN_OF`), larger and in their own colours.
- World bosses have uids that begin with `lord_`. They go on the shared list of the dead for hours, and `online/lords.ts` keeps the hour on the device, not on the character.
- `battle/wonders.ts`: rare finds (light, sound, card, a chat packet with `find`), the surprise of any creature and the champion after many kills. `art/wonders.ts` paints the light in both pictures.
- `player/daily.ts`: tasks of the day and rest. Nothing is lost by missing a day: two are kept.
- `player/ledger.ts`: the pace of the hunt, never saved. `player/titles.ts`: titles. Title and forge of the weapon travel in the presence packet.

## Lands that grow

Outside the first isle a monster wakes at a level near the player's (`growthOf` in `combat/might.ts`): four short of it, at most 8 levels above its own (5 for a boss). `grown` on the monster travels in the scene and hit packets, so friends see the same one, and `disband` takes it off after the fight. In a party the weakest nearby decides (`Env.mates`). Dungeons and world bosses do not grow.

## Masteries up to 100

`player/mastery.ts`: gifts at 5, 15, 25 and 50 (`MILESTONES`), both gifts of the first three at 40, 60 and 80 (`BOTH`), and at 100 the gift of 50 counts one and a half times. Levels past 30 are worth half an edge each. The gifts of 50 are in `MASTERS` (`talents.ts`): `echo` is read when a spell is cast, `ward` when health is lost, both in `battle/engine.ts`. A mastery behind the best one learns up to twice as fast.

## Grades, moments and the beat

- `adventure/grades.ts`: the grade of a run (`run.grade`, two levels each through `grown` in `combat/might.ts`, which goes on past level 30), the rules of the day (`run.rules`), what opens, how much richer the chest is, the growth of each dungeon's treasure and the light (`gloryOf`) drawn by `art/glory.ts` and `art3d/auras.ts`. The host's grade and rules travel with the `open` packet of the group. Records live in `progress.grades`.
- `battle/acts.ts`: the moments of the bosses and which boss has which. `perform` in `battle/engine.ts` runs them, for each player on their own screen. `ui/FightSigns.tsx` shows them.
- `battle/tempo.ts`: the chain of spells on the beat. `cast(..., spoken)` is true for spells that were said.
- `scripts/test-grades.ts` covers all three.

## Grown places, the fifth isle and written spells

- `content/grown.ts`: maps made by code from fixed numbers. `cave` makes a hall under the ground in one piece, with its way up; `field` makes an open land. `GROWN_LIFE` in `content/world.ts` says who lives in each and where the lord of a hall stands (far from the stairs).
- `content/creatures5.ts`: who lives there. Health, strength and pay follow from the level. `of`, `size` and `colors` are the body each wears in the drawn picture (`lookById` in `depths.ts`); the carved ones are in `art3d/plans.ts`.
- `battle/forged.ts` and `player/scribe.ts`: the versions each calling has of the bought spells, and the three spells it writes. `REAGENTS` says who carries each ingredient. Ingredients live in `progress.reagents` and only fall for whoever still needs them.
- `scripts/test-lands.ts` covers the lands, the gaps between pieces of gear, the ingredients, all 24 written spells and the ten quests around them, the three with a spell included.

## The realms, levels 31 to 100

- `content/realms.ts` is the whole list: names, lands, creatures, lords, elders, quests, colours and gifts of the seven realms. Everything else is built from it, so a new creature or quest is one entry there.
- `content/realmLand.ts` draws a land and a hall for each. They lie in two sheets of their own at the end of the grid (`FAR_Y`, `FAR_DEEP_Y` in `atlas.ts`), so no old position moved. `sheetOf` says which sheet a row belongs to.
- `content/creatures6.ts` gives them health, blow and pay by level (`lifeAt`, `blowAt`, `payAt`). `content/realmGear.ts` makes the two wardrobes; `drops.ts` hands each piece to one creature.
- `battle/might.ts`: the tables go on to level 100. They were measured with the gear of each level, and past 30 the hide and the arm of beasts also make up for attributes, awakenings and the late ranks of spells. After changing gear or ranks, run `scripts/test-lands.ts`.
- `player/awaken.ts`: the awakenings. `RANK_OPENS` in `battle/arts.ts`: when the late ranks open. `rewriteOf` in `player/scribe.ts`: what it takes to write a spell again.
- Bodies made for the realms are at the end of `PLANS` in `art3d/plans.ts`; seas in `materials.ts`, what stands about in `relics.ts`.
