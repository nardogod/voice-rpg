import { ALL_SPELLS, BRANCHES, LIGHT_SPELLS, STARTER_SPELL } from "../src/game/content/data.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { POWER_WORDS, hasLongerPower, hearPower, pickGuess, soundKey } from "../src/game/voice/powerWords.ts";
import { sameSpell } from "../src/game/combat/paths.ts";
import { buildContinuousTranscript } from "../src/game/voice/speech.ts";
import type { BranchId, SpellDef } from "../src/game/types.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}

assert(ALL_SPELLS.every((spell) => POWER_WORDS[spell.id] || spell.id === "exeta_res"), "every spell has its words", ALL_SPELLS.filter((spell) => !POWER_WORDS[spell.id]).map((spell) => spell.id));
const say = (text: string, branch: BranchId, lang: "pt" | "en" = "pt") =>
  parseCommand(text, { lang, vocation: BRANCHES[branch].vocation, branch, inventory: [], inCombat: true });
const casts = (text: string, branch: BranchId, lang: "pt" | "en" = "pt") => {
  const cmd = say(text, branch, lang);
  return cmd?.type === "spell" ? cmd.spell.id : (cmd?.type ?? null);
};

for (const id of Object.keys(BRANCHES) as BranchId[]) {
  const lights = LIGHT_SPELLS.filter((entry) => entry.vocations.includes(BRANCHES[id].vocation)).map((entry) => entry.spell);
  const book: SpellDef[] = [STARTER_SPELL, ...lights, ...BRANCHES[id].spells];
  const shield = (spellId: string) => sameSpell(spellId, "magic_shield");
  assert(new Set(book.map((spell) => POWER_WORDS[spell.id])).size === book.filter((spell) => !shield(spell.id) || spell.id === "magic_shield").length, `${id}: no two spells share their words`);
  const wrong = book.flatMap((spell) => (["pt", "en"] as const).filter((lang) => { const got = casts(POWER_WORDS[spell.id], id, lang); return got !== spell.id && !(shield(spell.id) && shield(String(got))); }).map((lang) => [spell.id, lang, casts(POWER_WORDS[spell.id], id, lang)]));
  assert(wrong.length === 0, `${id}: saying the words casts the right spell`, wrong);
  const names = book.filter((spell) => casts(spell.namePt, id) !== spell.id || casts(spell.name, id, "en") !== spell.id).map((spell) => [spell.id, casts(spell.namePt, id), casts(spell.name, id, "en")]);
  assert(names.length === 0, `${id}: the plain names still work`, names);
  const byLevel = book.filter((spell) => / Gran/.test(POWER_WORDS[spell.id])).filter((spell) => {
    const base = book.find((other) => POWER_WORDS[other.id] === POWER_WORDS[spell.id].replace(/ Vis$| Gran$/, ""));
    return !base || (base.level ?? 1) > (spell.level ?? 3);
  });
  assert(byLevel.length === 0, `${id}: every longer spell grows from a weaker one`, byLevel.map((spell) => spell.id));
}

assert(soundKey("exura") === soundKey("ezura") && soundKey("exura") === soundKey("esura"), "x, z and s sound the same");
const heard: [string, BranchId, string][] = [
  ["Flama grande", "elemental", "flame_wave"], ["flama grão vez", "elemental", "meteor"], ["chama gran", "elemental", "flame_wave"], ["fama", "elemental", "fireball"],
  ["vida", "guardian", "exura"], ["vida grande", "classic", "exura_heal"], ["vita eterna", "classic", "salvation"], ["Fulgór", "elemental", "energy_beam"],
  ["titã", "berserker", "heavy_strike"], ["sicuta", "curse", "poison"], ["luz", "assassin", "utevo_lux"], ["vórtice", "berserker", "whirlwind"],
  ["phoenix", "classic", "renew"], ["sagita grande", "hunter", "arrow_rain"], ["umbra umbra", "assassin", "shadow_strike"], ["lançar boreal", "elemental", "ice_spike"],
];
for (const [text, branch, spell] of heard) assert(casts(text, branch) === spell, `"${text}" is understood as ${spell}`, casts(text, branch));

const others: [string, string][] = [
  ["leste 3", "move"], ["norte", "move"], ["sul", "move"], ["oeste dois", "move"], ["atacar", "attack"], ["fugir", "flee"], ["kaitar", "kaitar"], ["auto atacar", "auto_attack"], ["mapa", "map_open"],
];
for (const id of Object.keys(BRANCHES) as BranchId[]) assert(others.every(([text, type]) => say(text, id)?.type === type), `${id}: other commands are untouched`, others.filter(([text, type]) => say(text, id)?.type !== type));
assert(["que vida boa essa", "vou para a hora do jantar", "aquilo ali", "a fama dele", "flora da silva passou aqui"].every((text) => hearPower(text) === null), "talking near the phone casts nothing", ["que vida boa essa", "vou para a hora do jantar", "aquilo ali", "a fama dele", "flora da silva passou aqui"].filter((text) => hearPower(text)));

assert(pickGuess(["frama", "flama"]) === "flama" && pickGuess(["leste", "liste"]) === "leste" && pickGuess(["vita", "flama"]) === "vita", "the guess that is a spell wins, the first one otherwise");
const result = Object.assign([{ transcript: "fã uma" }, { transcript: "flama gran" }], { isFinal: true });
assert(buildContinuousTranscript({ resultIndex: 0, results: [result] }).full === "flama gran", "all the guesses of the phone are read");
assert(hasLongerPower(BRANCHES.elemental.spells, "fireball") && !hasLongerPower(BRANCHES.elemental.spells, "meteor") && !hasLongerPower([BRANCHES.elemental.spells[0]], "fireball"), "the game waits only when a longer spell is known");

if (failed > 0) {
  console.error(`\n${failed} power word test(s) failed`);
  process.exit(1);
}
console.log("\nAll power word tests passed");
