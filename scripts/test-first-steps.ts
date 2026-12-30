import { BRANCHES, ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { QUESTS, questGold, questXp, rewardItems, rewardText } from "../src/game/adventure/story.ts";
import { createInitialState, ownedEntries } from "../src/game/helpers.ts";
import { equipBlock } from "../src/game/combat/weapons.ts";
import { goldFromStacks } from "../src/game/player/coins.ts";
import { FIRST_STEPS, firstStep, nextStep, prizeText, starterKit } from "../src/game/player/firstSteps.ts";
import { BIG_PRIZE, applyJourneyAction, bigPrize, contractFor, contractOffers, goalsOf, recordKill, sanitizeProgress } from "../src/game/player/progress.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { hero } from "./balance-sim.ts";

/** The tutorial from end to end for every calling, the kit, and what hunts and quests pay. */
let failed = 0;
const check = (ok: boolean, text: string, seen?: unknown) => { console.log(`${ok ? "PASS" : "FAIL"}  ${text}${ok ? "" : ` (${JSON.stringify(seen)})`}`); if (!ok) failed += 1; };
for (const branch of Object.keys(BRANCHES) as BranchId[]) {
  let p: PlayerState = starterKit(createInitialState(BRANCHES[branch].vocation, true, "pt", branch).player, "pt");
  const piece = p.inventory.find(({ item }) => ["boots", "helmet"].includes(item.kind))?.item;
  check(Boolean(piece) && equipBlock(p, piece!, "pt") === null && p.inventory.some(({ item }) => item.id === "health_potion") && goldFromStacks(p.inventory) === 30, `${branch}: a kit that can be worn`, p.inventory.map(({ item }) => item.id));
  check(firstStep(p)?.id === "wear" && !nextStep(p, false, "pt").done && Array.from({ length: 1 }, () => sanitizeProgress(p.progress).first)[0] === 0, `${branch}: nothing is given for nothing`);
  const pass = (id: string, does: (player: PlayerState) => PlayerState) => {
    const step = firstStep(p);
    const before = p;
    const next = nextStep(does(p), false, "pt");
    const ok = step?.id === id && next.done && next.message.includes(prizeText(step.prize(before), "pt").split(" · ")[0]);
    p = next.player;
    if (!ok) check(false, `${branch}: ${id}`, [step?.id, next.message]);
  };
  const act = (player: PlayerState, action: Parameters<typeof applyJourneyAction>[1]) => { const out = applyJourneyAction(player, action, "pt"); if (!out.ok) check(false, `${branch}: ${JSON.stringify(action)}`, out.message); return out.player; };
  pass("wear", (s) => ({ ...s, equipment: { ...s.equipment, [piece!.kind === "helmet" ? "head" : "boots"]: piece! } }));
  pass("fight", (s) => recordKill(recordKill(recordKill(s, "rat", "pt").player, "rat", "pt").player, "rat", "pt").player);
  pass("brew", (s) => act(s, { type: "craft", itemId: "health_potion" }));
  const arm = Object.keys(ITEMS).find((id) => firstStep(p)!.title(p).en.endsWith(`: ${ITEMS[id].name}`))!;
  pass("arm", (s) => act(s, { type: "craft", itemId: arm }));
  const own = ownedEntries(p).find(({ item }) => item.id === arm)!.item;
  pass("forge", (s) => act({ ...s, level: 3, equippedWeapon: own, equipment: { ...s.equipment, weapon: own } }, { type: "forge", itemId: arm }));
  pass("tool", (s) => act(s, { type: "tool", trade: "skinning" }));
  pass("spell", (s) => ({ ...s, progress: { ...s.progress, spells: { [`${branch}_00`]: 20 } } }));
  pass("task", (s) => act(s, { type: "contract_take", templateId: contractOffers(s)[0].templateId }));
  pass("tale", (s) => ({ ...s, progress: { ...s.progress, story: { ...s.progress.story, [QUESTS[0].id]: "active" } } }));
  check(firstStep(p) === null && p.progress.first === FIRST_STEPS.length, `${branch}: all nine steps, with what each one gave`);
}
const old = createInitialState("knight", true, "pt", "guardian").player;
check(firstStep(old) === null && firstStep(nextStep(starterKit(old, "pt"), true, "pt").player) === null, "no tutorial for who was here before, nor for who skips it");

// Hunts
let hunter: PlayerState = { ...hero("hunter", 12, 0, true) };
const promised: string[] = [];
let brought = 0;
for (let i = 0; i < BIG_PRIZE; i += 1) {
  const [offer] = contractOffers(hunter);
  const big = bigPrize(hunter);
  if (i === BIG_PRIZE - 1) { promised.push(big.itemId!); check(big.left === 1 && offer.items[big.itemId!] === 1 && equipBlock(hunter, ITEMS[big.itemId!], "pt") === null, "the fifth task shows a piece for the calling", offer); }
  hunter = applyJourneyAction(hunter, { type: "contract_take", templateId: offer.templateId }, "pt").player;
  for (let n = 0; n < offer.required; n += 1) { const done = recordKill(hunter, offer.templateId, "pt"); hunter = done.player; brought += done.gold; }
}
check(hunter.progress.contractsDone === BIG_PRIZE && (ownedEntries(hunter).some(({ item }) => item.id === promised[0]) || (hunter.progress.ground ?? []).length > 0) && brought > 0, "and it is handed over", promised);
const orc = contractFor("orc", 4), elite = contractFor("orc", 4, true);
check(orc.xp >= MONSTERS.orc.xp * 3.5 && elite.gold > orc.gold * 1.5 && elite.xp > orc.xp * 1.5, "a task is worth the walk", [orc, elite]);
check(goalsOf(hunter, [], "pt").some((goal) => goal.tab === "story" && (goal.prize ?? "").includes("XP")), "the goal card says what it pays");

// Quests
const guard = hero("guardian", 30, 0, true);
const poor = QUESTS.filter((quest) => quest.level >= 4 && !quest.reward.art && Object.keys(rewardItems(guard, quest)).every((id) => ITEMS[id].kind === "consumable")).map(({ id }) => id);
check(poor.length === 0, "from level 4 on every quest gives something to keep", poor);
check((Object.keys(BRANCHES) as BranchId[]).every((branch) => QUESTS.every((quest) => { const who = hero(branch, 30, 0, true); return Object.keys(rewardItems(who, quest)).every((id) => ITEMS[id] && (["consumable", "ring", "amulet"].includes(ITEMS[id].kind) || equipBlock({ ...who, level: Math.max(quest.level, 5) }, ITEMS[id], "pt") === null)); })), "and it fits whoever did it");
check(QUESTS.every((quest) => rewardText(quest, "pt", guard).startsWith(`${questGold(quest)}g · ${questXp(quest)} XP`)), "what is written is what is paid");
console.log(failed ? `\n${failed} failed` : "\nAll good");
if (failed) process.exit(1);
