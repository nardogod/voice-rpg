import { fromOldMap as old } from "../src/game/content/world.ts";
import { isInstant } from "../src/game/combat/combat.ts";
import { BRANCHES, ITEMS, LIGHT_SPELLS, MONSTERS } from "../src/game/content/data.ts";
import { findAnyKnownSpell } from "../src/game/helpers.ts";
import { DARK_BELOW, DAY_MS, activeLight, ambientLight, daylight, lightUp, sanitizeLight, skyName } from "../src/game/player/light.ts";
import { simulateMonsterTurn } from "../src/game/combat/monsterTurn.ts";
import { parseMessage, presenceFromPlayer } from "../src/game/online/multiplayer.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { spellBook } from "../src/game/player/skillTree.ts";
import type { BranchId, MapMonster, PlayerState } from "../src/game/types.ts";
import { EMPTY_EFFECTS, thornDamage } from "../src/game/combat/vocations.ts";
import { hero } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got ?? "");
}

// Thorn shields
const holding = (branch: BranchId, id: string): PlayerState => {
  const player = hero(branch, 12, 0, true);
  return { ...player, hp: 900, maxHp: 900, equipment: { ...player.equipment, shield: ITEMS[id] } };
};
const thorns = ["briar_shield", "venom_shield", "lord_shield"].map((id) => thornDamage(holding("guardian", id), "rat"));
assert(thorns[0] > 0 && thorns[0] < thorns[1] && thorns[1] < thorns[2], "a better thorn shield hurts more", thorns);
assert(thornDamage(holding("berserker", "lord_shield"), "rat") === 0, "thorns only answer for the Guardian");
assert(thornDamage(holding("guardian", "orc_shield"), "rat") === 0, "other shields have no thorns");
const forged = holding("guardian", "briar_shield");
forged.progress = { ...forged.progress, quality: { ...forged.progress.quality, briar_shield: 2 } };
assert(thornDamage(forged, "rat") > thorns[0], "stars sharpen the thorns");

const foe = (hp: number, x = 6): MapMonster => ({ uid: "m", templateId: "rat", ...old(x, 5), hp, maxHp: MONSTERS.rat.maxHp });
const swing = (hp: number, x = 6) => {
  const player = { ...holding("guardian", "lord_shield"), ...old(5, 5) };
  return simulateMonsterTurn({ player, monster: foe(hp, x), monsters: [foe(hp, x)], effects: EMPTY_EFFECTS });
};
const both = swing(18);
const hits = both.actions.filter((action) => action.dmg > 0).length;
const back = both.actions.reduce((sum, action) => sum + (action.thorns ?? 0), 0);
assert(hits > 0 && back === Math.min(18, thorns[2] * hits), "every landed attack is answered", { hits, back });
const last = swing(3);
assert(last.actions.length === 1 && last.actions[0].monster.hp === 0, "a monster killed by thorns does not attack again", last.actions.length);

// Clock
assert(daylight(0) === 1 && daylight(DAY_MS * 0.75) === 0, "there is a day and a night");
assert(daylight(DAY_MS * 1.75) === 0, "the clock goes round");
assert(skyName(0, "pt") === "Dia" && skyName(DAY_MS * 0.75, "pt") === "Noite", "the sky has a name");
assert(ambientLight("grass", 0) === 1 && ambientLight("grass", DAY_MS * 0.75) < DARK_BELOW, "open country is dark only at night");
assert(ambientLight("cave_floor", 0) < DARK_BELOW, "caves are always dark");

// Lights
const now = 1_000_000;
const player = hero("guardian", 9, 0, true);
const [lux, gran, vis] = LIGHT_SPELLS.map((entry) => entry.spell);
assert(lux.light!.radius < gran.light!.radius && gran.light!.radius < vis.light!.radius, "each light spell reaches further");
assert(LIGHT_SPELLS.every(({ spell }) => isInstant(spell)), "lighting up costs no action");
const bright = lightUp(player, gran.light!, "spell", now)!;
assert(activeLight(bright, now + 60_000)?.radius === gran.light!.radius, "the light follows the player");
assert(activeLight(bright, now + 60 * 60_000) === null, "the light burns out");
assert(lightUp(bright, ITEMS.torch.light!, "torch", now) === null, "a torch is not wasted under a stronger light");
assert(lightUp(bright, ITEMS.torch.light!, "torch", now + 60 * 60_000) !== null, "a torch works once the light is gone");
assert(sanitizeLight({ radius: 999, until: Date.now() + 1000, kind: "spell" }) === null, "an impossible light is refused");
assert(sanitizeLight({ radius: 3, until: 5, kind: "torch" }) === null, "an old light is dropped from a save");
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  const names = spellBook(hero(branch, 9, 0, true)).map((entry) => entry.spell.id);
  const caster = ["mage", "healer"].includes(BRANCHES[branch].vocation);
  assert(names.includes("utevo_lux") && names.includes("utevo_gran_lux") && names.includes("utevo_vis_lux") === caster, `${branch} can learn its light spells`);
}

// Voice
assert(findAnyKnownSpell("utevo lux")?.id === "utevo_lux", "utevo lux is understood");
assert(findAnyKnownSpell("utevo gran lux")?.id === "utevo_gran_lux", "utevo gran lux is not taken for utevo lux");
assert(findAnyKnownSpell("utevo vis lux")?.id === "utevo_vis_lux", "utevo vis lux is not taken for utevo lux");
for (const phrase of ["acender tocha", "acenda a tocha", "usar tocha", "light torch", "use torch"]) {
  const command = parseCommand(phrase, { lang: "pt", vocation: "knight", branch: "guardian", inventory: player.inventory });
  assert(command?.type === "use_item" && /tocha|torch/.test(command.itemQuery), `"${phrase}" lights a torch`, command);
}

// Other players see it
const lit = { ...player, light: { radius: 5.5, kind: "spell" as const, until: Date.now() + 60_000 } };
const packet = parseMessage(JSON.stringify(presenceFromPlayer(lit, { id: "a", name: "Ana" })));
assert(packet?.type === "presence" && packet.light?.radius === 5.5, "the light is shared online", packet);

if (failed) process.exit(1);
console.log("\nAll light and thorn tests passed");
