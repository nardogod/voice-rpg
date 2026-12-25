import { CITIES } from "../src/game/adventure/home.ts";
import { fromOldMap as old } from "../src/game/content/world.ts";
import { castRecall, fleeChance, recallMinutes, recallPrice, RECALL_COOLDOWN_MS } from "../src/game/combat/escape.ts";
import { goldFromStacks, addGoldValue } from "../src/game/player/coins.ts";
import { MONSTERS } from "../src/game/content/data.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { sanitizeProgress } from "../src/game/player/progress.ts";
import { EMPTY_EFFECTS } from "../src/game/combat/vocations.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";

let failed = 0;
const check = (ok: boolean, name: string, got?: unknown) => {
  if (!ok) failed += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` (${JSON.stringify(got)})`}`);
};
const at = (level: number, branch: BranchId = "curse"): PlayerState => ({ ...createInitialState("mage", true, "pt", branch).player, branch, level });
const chance = (p: PlayerState, id: string, more = {}) => fleeChance(p, id, { ...EMPTY_EFFECTS, ...more });
check(chance(at(8), "rat") > chance(at(3), "rat") && chance(at(3), "rat") > chance(at(3), "dragon"), "levels decide first");
check(chance(at(5, "assassin"), "wolf") > chance(at(5, "guardian"), "wolf"), "the assassin slips away better than the guardian");
check(chance(at(8), "minotaur") < chance(at(8), "ghoul") + 1 && chance(at(8), "minotaur") === 50, "a swift monster is harder to lose", chance(at(8), "minotaur"));
check(chance(at(8), "minotaur", { fleeTries: 1 }) === 65 && chance(at(8), "minotaur", { snareTicks: 1 }) === 70, "a failed try or a held monster helps");
check(chance(at(30), "rat", { webTicks: 1 }) === 0, "nobody flees from a web");
check(Object.keys(MONSTERS).every((id) => [1, 30].every((l) => chance(at(l), id) >= 10 && chance(at(l), id) <= 95)), "always between 10% and 95%");

const now = 5_000_000_000;
const rich = addGoldValue({ ...at(5), ...old(20, 5), mana: 40, maxMana: 60, inventory: [] }, 500) as PlayerState;
const home = castRecall(rich, false, now, "pt");
check(home.ok && home.player.mana === 0 && home.player.x === CITIES.village.wake.x && goldFromStacks(home.player.inventory) === goldFromStacks(rich.inventory) - recallPrice(rich), "the spell home takes all the mana and the gold", home.message);
check(!castRecall(rich, true, now, "pt").ok, "not in a fight");
check(!castRecall({ ...rich, mana: 10 }, false, now, "pt").ok, "not without mana");
check(!castRecall({ ...rich, inventory: [] }, false, now, "pt").ok, "not without gold");
check(!castRecall({ ...home.player, mana: 60 }, false, now + 60_000, "pt").ok && recallMinutes(home.player, now + RECALL_COOLDOWN_MS) === 0, "it takes twenty minutes to come back");
check(sanitizeProgress({ recallAt: 1234 }).recallAt === 1234 && sanitizeProgress({}).recallAt === undefined, "closing the game does not reset the wait");
for (const text of ["retorno", "Retornar", "voltar para a cidade"]) check(parseCommand(text, { lang: "pt", vocation: "mage", branch: "curse", inventory: [], inCombat: false })?.type === "recall", `"${text}" is understood`);
if (failed) process.exit(1);
