import {
  loadVoiceMinimized,
  saveVoiceMinimized,
  VOICE_PREF_KEY,
} from "../src/game/player/storage.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { createInitialState } from "../src/game/helpers.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

function withMemoryStorage() {
  const store = new Map<string, string>();
  const memory = {
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    value: memory,
    configurable: true,
  });
}

withMemoryStorage();

assert(loadVoiceMinimized() === false, "voice panel starts expanded when no preference is saved");
saveVoiceMinimized(true);
assert(loadVoiceMinimized() === true, "minimized voice preference survives reload");
assert(localStorage.getItem(VOICE_PREF_KEY) === "1", "minimized voice preference is written to localStorage");
saveVoiceMinimized(false);
assert(loadVoiceMinimized() === false, "expanded voice preference survives reload");

const mage = createInitialState("mage", true, "pt");
const ctx = {
  lang: "pt" as const,
  vocation: "mage" as const,
  branch: "elemental" as const,
  inventory: mage.player.inventory,
};
assert(parseCommand("minimizar voz", ctx)?.type === "voice_minimize", "parser maps minimizar voz");
assert(parseCommand("esconder voz", ctx)?.type === "voice_minimize", "parser maps esconder voz");
assert(parseCommand("expandir voz", ctx)?.type === "voice_expand", "parser maps expandir voz");
assert(parseCommand("mostrar voz", ctx)?.type === "voice_expand", "parser maps mostrar voz");
assert(parseCommand("minimizar", ctx)?.type === "hud_minimize", "plain minimizar still collapses the item panel");
assert(parseCommand("expandir", ctx)?.type === "hud_expand", "plain expandir still opens the item panel");

if (failed > 0) {
  console.error(`\n${failed} voice panel test(s) failed`);
  process.exit(1);
}

console.log("\nAll voice panel tests passed");
