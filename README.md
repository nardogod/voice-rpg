# Voice RPG

Tibia-style 2D voice-controlled RPG. Mobile-first web app with PT-BR / EN commands, a deterministic rules engine, and iPhone Safari speech input.

Play: [https://nardogod.github.io/voice-rpg/](https://nardogod.github.io/voice-rpg/)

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

The game also shows numbered options. In exploration, `1`–`4` move north/south/east/west, `5` toggles the map, and `6` uses a contextual village action or an HP potion. When combat starts, the same numbers switch to attack, spells, potions, and flee. Say the digit, the number word, `opção 3`, `número três`, or `3 leste`.

## GitHub Pages

Pushes to `main` build with Vite (`base: "/voice-rpg/"`) and deploy through `.github/workflows/deploy-pages.yml`. In the repository settings, set Pages source to **GitHub Actions**.
