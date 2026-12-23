# Voice RPG

Classic 2D voice-controlled RPG. Mobile-first web app with PT-BR / EN commands, a deterministic rules engine, and iPhone Safari speech input.

Play: [https://nardogod.github.io/voice-rpg/](https://nardogod.github.io/voice-rpg/)

Architecture and handoff notes: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Local development

```bash
npm ci
npm run dev
npm test
npm run build
```

## Voice commands

On iPhone Safari, tap **Ativar Voz (Mãos Livres)**. Recognition starts in the tap handler (`webkitSpeechRecognition`, `continuous`, `interimResults`, `lang` `pt-BR` or `en-US`) and stays open so you can keep saying `3`, `atacar`, or `leste` without touching the phone again. The narrator stays off while hands-free listening is active, because iOS Safari stops speech recognition when `speechSynthesis` speaks. If the microphone is blocked, the command box and **Enviar** still work.

Tap **Testar Voz** / **Test Voice** to run a diagnostic: it speaks a TTS confirmation, then **Testar Mic** starts recognition in that tap without moving the character. The card shows API support, live interim text, and the exact error code if the microphone is blocked. Closing the card after a successful mic check starts the game microphone in the same tap so play can continue hands-free.

Examples: `leste`, `sul`, `10 passos à esquerda`, `10 passos ao sul`, `abrir mapa`, `fechar mapa`, `bola de fogo`, `atacar com Espada Vorpal`.

The 2D screen has fixed edge labels: Norte on top, Sul on the bottom, Leste on the right, and Oeste on the left. Spoken directions such as `leste`, `leste 3`, and `3 passos ao leste` still move the character.

The game also shows numbered options. In exploration, `1` toggles the map, `2` opens or closes the backpack, `3` uses an HP potion, `4` uses an MP potion, `5` is a contextual village action or attack, and `6` opens the city Depot. When combat starts, the same numbers switch to attack, spells, potions, and flee. Say the digit, the number word, or `opção 3`.

Say `bag`, `bolsa`, `mochila`, `abrir bag`, `abrir bolsa`, `fechar bag`, or `fechar bolsa` to toggle the backpack without stopping hands-free recognition. Equipped body items (helmet, armor, legs, boots, weapon, shield) sit in the panel directly below the map. The global Depot is shared across cities, saved in `localStorage`, and usable only inside Safe Village.

Each item has its own icon. The map sprite is a paper doll: a fixed base body plus independent boots, legs, armor, helmet, shield, and weapon layers driven only by the equipped item in that slot.

Online mode is on by default. The game joins `mundo-1` over free public MQTT WebSockets, shows other players on the 2D map, and supports world chat with `chat`, `falar`, or `dizer`. Use `?mundo=<slug>` or **Convidar** to share a room. The Conta panel can export and import a save code.

Co-op parties use `convidar grupo <nome>`, `aceitar grupo`, and `sair do grupo`. Healers can cast `exura sio` on a party member, Guardians can `exeta res` to taunt nearby monsters, and two players can open a safe trade with `trocar com <nome>`.

Create a character with a custom name and one of the 8 branches. After the first save, the start screen shows the character roster and `+ Criar Novo Personagem`. `TEST_ALLOW_VOCATION_SWITCH` in `src/game/content/config.ts` is currently `true` for playtesting: in Safe Village you can switch branches with `"mudar para mago"`, `"escolher berserker"`, and the other branch commands, or with the `[Modo Teste] Trocar Vocação` picker. Set the flag to `false` to restore the permanent-vocation lock. Use-based skills (`Sword`, `Axe`, `Club`, `Distance`, `Shielding`, `Magic Level`) train as you fight. Open `Habilidades e Magias` or say `abrir habilidades` to see your skills and spells. Every character starts knowing only `Exura`. Other vocation spells are learned from `Mestre de Magias` in town with `aprender <magia>`. Each branch has 8 spells, from level 2 to 12; the ones not learned yet show `???`. In town, say `criar itens` to open the workshop or `criar arco do lobo` to craft by name. At night and underground, light the way with `acender tocha`, `lux`, `lux gran` or `lux gran vis`.

Spells are cast with power words: one word for the weakest (`Flama`), then `Gran` and `Gran Vis` for the stronger ones of the family. The plain names (`bola de fogo`, `exura`) still work. The words live in `src/game/voice/powerWords.ts`.

In combat you get 2 actions per turn, then the monster also takes 2 actions after 1.3s. `kaitar` / `kite` steps 1 SQM away and attacks. `atacar até o monstro morrer` / `auto atacar` loops basic attacks until the fight ends. `corre leste` / `corre norte 5` walks tile by tile. Say `para`, `parar`, or `chega` to stop auto-walk or auto-attack.

## Story, quests and music

The War Horn is told in six chapters, from Elder Maren in the village to the Orc Fortress and the dragon behind it. Eight side quests ask for things that fall from monsters or lie on the ground. Walk up to somebody with `!` (new work) or `?` (ready to deliver) and say `conversar`, `falar com Borin`, `aceitar missão` or `entregar`. `diário` opens the story, `bestiário` the 21 creatures.

Every region has its own quiet tune, played live from notes in the code. `desligar música` / `ligar música`, or the button in the menu, turns it off and on.

## GitHub Pages

Pushes to `main` build with Vite (`base: "/voice-rpg/"`) and deploy through `.github/workflows/deploy-pages.yml`. In the repository settings, set Pages source to **GitHub Actions**.
