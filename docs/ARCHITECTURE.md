# Voice RPG architecture

Handoff notes for `nardogod/voice-rpg` after PRs #1–#25. The live game is a mobile-first Tibia-style 2D RPG with PT-BR / EN voice commands, a deterministic rules engine, local accounts, and optional real-time rooms.

Play: [https://nardogod.github.io/voice-rpg/](https://nardogod.github.io/voice-rpg/)

## Repo structure

| Path | Role |
| --- | --- |
| `src/App.tsx` | React shell: start screen, map, HUD, voice dispatch, combat loop, MMO, party, trade, trainer, test vocation picker |
| `src/main.tsx` | Vite entry |
| `src/speech.ts` | `webkitSpeechRecognition` / `SpeechRecognition` wrapper and hands-free turn helper |
| `src/VoiceDiagnostic.tsx` | Test Voice card for TTS + mic |
| `src/index.css` | Mobile-first HUD, map, modals, skill bars |
| `src/game/config.ts` | `TEST_ALLOW_VOCATION_SWITCH` |
| `src/game/types.ts` | Shared game, item, combat, and action types |
| `src/game/data.ts` | Map, items, vocations, branches, spells, monsters |
| `src/game/helpers.ts` | Map zones, inventory, starter state, spell lookup |
| `src/game/parser.ts` | Voice/text command parser |
| `src/game/options.ts` | Numbered voice options |
| `src/game/combat.ts` | 2-action turns, range, kite path, monster step |
| `src/game/vocations.ts` | Branch spells, combat effects, class loadout, `switchClass` |
| `src/game/weapons.ts` | Weapon/shield vocation locks |
| `src/game/stats.ts` | Live ATK / DEF / MAG / ARQ and pools |
| `src/game/skills.ts` | Use-based Tibia skill bars |
| `src/game/skillTree.ts` | Vocation spell tree nodes and unlock states |
| `src/game/spellIcons.tsx` | Custom SVG icons for every spell and skill |
| `src/game/monsterTurn.ts` | Monster 2-action turns, step/attack/specials |
| `src/game/spells.ts` | Starter Exura, learned spells, Mestre de Magias |
| `src/game/capacity.ts` | Cap weight |
| `src/game/coins.ts` | Gold / Platinum / Crystal conversion |
| `src/game/depot.ts` | Global Depot |
| `src/game/death.ts` | XP loss and death drops |
| `src/game/gravestone.ts` | Recoverable `lápide` loot |
| `src/game/hunt.ts` | Timed AFK hunting |
| `src/game/profiles.ts` | Conta character create / switch / rename |
| `src/game/storage.ts` | `localStorage` account schema |
| `src/game/saveCode.ts` | Base64 save export / import |
| `src/game/multiplayer.ts` | MQTT transport, packets, worlds |
| `src/game/party.ts` | Co-op party roster and shared XP |
| `src/game/coop.ts` | Exura Sio and Exeta Res |
| `src/game/trade.ts` | Two-sided safe trade state machine |
| `src/game/render.ts` | 2D canvas, paper doll, party badges, FX |
| `src/game/fx.ts` | Combat FX kinds and drawing helpers |
| `src/game/sfx.ts` | Web Audio SFX and iOS playback session |
| `src/game/TibiaHud.tsx` | Side-by-side equipment + backpack / depot |
| `src/game/icons.tsx` | Item icons |
| `scripts/test-*.ts` | Deterministic unit tests run by `npm test` |
| `.github/workflows/deploy-pages.yml` | GitHub Pages deploy on `main` |
| `vite.config.ts` | `base: "/voice-rpg/"` |

## Core game rules

- Map is 18×12 tiles, 32 px each. Origin is top-left. Player starts at `(5, 8)` in Safe Village.
- Zones from `getZoneAt`: Village (`x <= 9 && y >= 6`), Caves (`x <= 8 && y <= 5`), Havoc (`x >= 12`), otherwise Meadows.
- Walkable tiles: grass, dark grass, cobble, dirt, cave floor, fountain, merchant, board.
- Combat gives **2 actions per turn**. After the second action the monster also takes **2 actions**, starting **1.3s** later and spaced **400ms** apart. Out of melee, action 1 steps 1 SQM closer and action 2 attacks if now in range (or steps again). In melee, action 1 is a primary hit and action 2 is a second strike or monster special. Per-action damage is scaled so level 1 fights stay fair.
- `kaitar` / `kite` steps 1 SQM away, preferring open tiles, then attacks or casts if still in range.
- `corre <dir>` / `run` walks tile by tile until `para` / `parar` / `chega`.
- `atacar até o monstro morrer` / `auto atacar` loops basic attacks until the fight ends.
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
| Sniper | Sniper Bow | Precision Shot, Aimed Shot | Long range, fragile. |
| Hunter | Hunter Bow | Double Shot, Snare | Kite + trap. |

Weapon locks:

- Mage: wands only
- Healer: rods only
- Archer: bows / spears
- Knight: swords, axes, clubs
- Guardian: clubs only
- Berserker: swords, axes, clubs, never a shield

Live stats come from vocation base + branch offset + per-level growth + gear + trained skills. See `src/game/stats.ts`.

### `TEST_ALLOW_VOCATION_SWITCH`

Defined in `src/game/config.ts`.

- `true` (current playtest default): in Safe Village, outside combat, the player can switch among all 8 branches with voice (`mudar para mago`, `virar naturalista`, `escolher berserker`, `escolher guardião`, `escolher maldição`, `escolher arqueiro`, `escolher sniper`, `escolher caçador`) or the compact `[Modo Teste] Trocar Vocação` picker. Illegal weapons/shields return to the backpack, or to the Global Depot if Cap is full, and a legal starter weapon is equipped.
- `false`: permanent-vocation lock. Switch attempts answer `Sua vocação é permanente! Crie outro personagem em Conta para jogar com outra classe.`

Set the flag to `false` before a production release that should keep vocations permanent.

## Skills and spell trainer

Each character stores six skills:

- Sword / Axe / Club / Distance / Shielding start at 10
- Magic Level starts at 0

Training:

- Matching weapon attack → that weapon skill
- Taking a hit while wearing a shield → Shielding
- Mana spent on a spell → Magic Level, proportional to mana cost

Vocation rates (lower is faster), classic Tibia style:

- Knight: melee/shield 1.1, distance 1.4, magic 3.0
- Mage: magic 1.1, melee/distance 2.0, shield 1.5
- Healer: magic 1.1, melee/distance 1.8, shield 1.5
- Archer: distance/shield 1.1, melee 1.2, magic 1.4

Skill-ups log `Você avançou para Club Fighting 11!` / `Magic Level 3!` and play a short chime. `🌳 Árvore de Habilidades` (`abrir habilidades` / `árvore de habilidades`) shows the vocation spell tree from level 1 to 5, custom spell icons, unlock pills, and the six skill bars.

Every character starts knowing only `Exura`. Other branch spells, plus Healer `Exura Sio` and Guardian `Exeta Res`, are bought from `🧙 Mestre de Magias` in town:

- First branch spell: level 2, 30g
- Second branch spell: level 3, 60g
- Exeta Res: level 3, 60g
- Exura Sio: level 4, 100g

Voice: `mestre de magias` / `ver magias`, `aprender <magia>` / `comprar magia <magia>`. Casting an unlearned spell is blocked with the trainer hint. Learned spells persist on the character.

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
    skills, learnedSpells
  }>
}
```

Save export/import uses a base64 JSON code from the Conta panel.

AFK hunting (`caçar afk`) runs a timed seeded simulation in Meadows, Caves, or Havoc for 1m / 15m / 30m / 1h. Claim with `resgatar caça`. Cap and death rules still apply. Learned spells and skill training are used during the simulation.

## Real-time MMO

Online mode is on by default. `MultiplayerTransport` in `src/game/multiplayer.ts` connects over public MQTT WebSockets and fails over in order:

1. `wss://broker.emqx.io:8084/mqtt`
2. `wss://broker.hivemq.com:8884/mqtt`
3. `wss://test.mosquitto.org:8081`

Rooms are `?mundo=<slug>` (default `mundo-1`). Topic: `nardogod-voice-rpg/v1/<slug>/events`.

Packet types:

- `presence`, `leave`
- `chat`
- `fx`
- `monster_hit`, `monster_kill`, `monster_respawn`
- `party_invite`, `party_accept`, `party_decline`, `party_leave`, `party_heal`
- `taunt`
- `trade_request`, `trade_accept`, `trade_decline`, `trade_offer`, `trade_confirm`, `trade_cancel`

Presence heartbeats every 4s; peers older than 15s are pruned. Packet ids are deduped.

Party: invite from the Online list or `convidar grupo <nome>`, accept/decline, shared XP with +15% when two members fight nearby. Healers cast `exura sio`. Guardians cast `exeta res` to taunt nearby monsters.

Trade: `trocar com <nome>`. Any offer edit resets both confirms. The swap runs only when both confirm and both have Cap/bag space. Cancel loses nothing.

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
