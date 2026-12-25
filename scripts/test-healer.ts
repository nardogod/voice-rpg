import { stillTaught } from "../src/game/player/spells.ts";
import { fromOldMap as old } from "../src/game/content/world.ts";
import { BRANCHES } from "../src/game/content/data.ts";
import { WARD_HITS, exuraSioHealAmount, lightTarget, planAid, receiveAid, type PartyMemberView } from "../src/game/combat/coop.ts";
import { applyDeathPenalty } from "../src/game/player/death.ts";
import { createInitialState } from "../src/game/helpers.ts";
import { parseMessage } from "../src/game/online/multiplayer.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import { PARTY_SPELLS, partySpell } from "../src/game/content/partySpells.ts";
import { POWER_WORDS } from "../src/game/voice/powerWords.ts";
import { hasLearnedSpell, trainerCatalogFor } from "../src/game/player/spells.ts";
import type { BranchId, PlayerState } from "../src/game/types.ts";
import { EMPTY_EFFECTS, drainedHealth, effectsAfterCast, effectsAtStart, sharedLight } from "../src/game/combat/vocations.ts";
import { hero, outcome } from "./balance-sim.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}
const magic = (player: PlayerState, level: number): PlayerState => ({ ...player, skills: { ...player.skills, magic: { ...player.skills.magic, level } } });
const say = (text: string, branch: BranchId) => {
  const cmd = parseCommand(text, { lang: "pt", vocation: "healer", branch, inventory: [], inCombat: true });
  return cmd?.type === "exura_sio" ? [cmd.spellId ?? "exura_sio", cmd.name ?? ""].join(":") : cmd?.type === "spell" ? cmd.spell.id : (cmd?.type ?? null);
};
const friend = (id: string, name: string, hp: number, at = 6): PartyMemberView => ({ id, name, vocation: "knight", branch: "guardian", hp, maxHp: 100, ...old(at, 5) });
const [nardo, bia] = [friend("n", "Nardo", 80), friend("b", "Bia", 20)];
const priest = hero("classic", 12, 2, true);
const druid = hero("naturalist", 12, 2, true);
const plan = (id: string, members: PartyMemberView[], name?: string, player = priest, now = 0, readyAt = 0) => planAid(player, "me", "Lia", members, partySpell(id)!, now, readyAt, name);
const reached = (result: ReturnType<typeof plan>) => (result.ok ? result.targets.map((target) => target.id).join() : result.reason);

for (const branch of ["classic", "naturalist"] as const) {
  const taught = PARTY_SPELLS.filter(({ spell }) => stillTaught(spell.id));
  const wrong = taught.filter(({ spell }) => say(POWER_WORDS[spell.id], branch) !== `${spell.id}:`).map(({ spell }) => [spell.id, say(POWER_WORDS[spell.id], branch)]);
  assert(wrong.length === 0, `${branch}: every party spell is understood`, wrong);
  const names = taught.filter(({ spell }) => ![`${spell.id}:`].includes(String(say(spell.namePt, branch)))).map(({ spell }) => [spell.id, say(spell.namePt, branch)]);
  assert(names.length === 0, `${branch}: the plain names work too`, names);
}
const heard: [string, string][] = [["gênese", "exura_sio:"], ["Gênesis Nardo", "exura_sio:Nardo"], ["gênesis gran", "exura_gran_sio:"], ["Gênesis grande Bia", "exura_gran_sio:Bia"], ["gênesis gran vis", "exura_vis_sio:"], ["gênesis em Bia", "exura_sio:Bia"], ["harmonia", "harmony:"], ["glória", "glory:"], ["vita gran", "exura_heal"]];
for (const [text, wanted] of heard) assert(say(text, "classic") === wanted, `"${text}" is ${wanted}`, say(text, "classic"));
for (const branch of ["classic", "naturalist"] as const) {
  const offers = trainerCatalogFor(createInitialState("healer", true, "pt", branch).player).map((offer) => offer.spell.id);
  assert(PARTY_SPELLS.every((entry) => offers.includes(entry.spell.id) === (!entry.branch || entry.branch === branch)), `${branch}: the trainer sells its own party spells only`, offers);
}

assert(reached(plan("exura_sio", [nardo])) === "n", "with one friend, the heal is theirs");
assert(reached(plan("exura_sio", [nardo], "Leonardo da Vila")) === "n", "with one friend, a misheard name is still theirs");
assert(reached(plan("exura_sio", [nardo, bia])) === "b" && reached(plan("exura_sio", [nardo, bia], "Nardo")) === "n", "with several, the most wounded one or the one that was named");
assert(reached(plan("exura_sio", [])) === "target" && reached(plan("exura_sio", [friend("n", "Nardo", 50, 30)])) === "target", "nobody near, nothing spent");
assert(reached(plan("exura_sio", [{ ...nardo, hp: 0 }])) === "target", "a heal does not raise the fallen");
assert(reached(plan("harmony", [nardo, bia])) === "me,n,b" && reached(plan("springtime", [nardo], undefined, druid)) === "me,n", "group spells reach everybody and the healer");
assert(reached(plan("purity", [])) === "me", "purification works alone");
assert(reached(plan("exura_sio", [nardo], undefined, priest, 500, 1200)) === "wait" && reached(plan("glory", [nardo], undefined, druid)) === "vocation", "waiting time and branch are respected");

const amounts = [0, 5, 10, 20].map((level) => exuraSioHealAmount(magic(priest, level)));
assert(amounts.every((value, i) => i === 0 || value > amounts[i - 1]) && amounts[3] >= amounts[0] * 1.5, "more magic level, more healing", amounts);
for (const id of ["exura_sio", "exura_gran_sio"]) assert(exuraSioHealAmount(priest, 0.5, id) > exuraSioHealAmount(druid, 0.5, id), `${id}: the Classic heals others for more`);

const hurt = { ...hero("guardian", 9, 1, true), hp: 20 };
const cursed = { ...EMPTY_EFFECTS, venomTicks: 3, webTicks: 2 };
const clean = receiveAid(hurt, cursed, "cleanse", 10);
assert(clean.effects.venomTicks === 0 && clean.effects.webTicks === 0 && clean.healed === 10, "purification clears poison and web");
assert(receiveAid(hurt, EMPTY_EFFECTS, "ward", 0).player.shieldTurns === WARD_HITS, "protection covers three turns");
const blessed = receiveAid(hurt, EMPTY_EFFECTS, "bless", 0).effects;
assert(blessed.rageTicks > 0 && effectsAtStart(blessed).rageTicks > 0 && effectsAtStart(cursed).venomTicks === 0, "a blessing given before the fight still counts, old poison does not");
const fallen = applyDeathPenalty({ ...createInitialState("knight", true, "pt", "guardian"), player: { ...hurt, xp: 50, hp: 0, dead: true } }, () => 0.99);
const risen = receiveAid(fallen.state.player, EMPTY_EFFECTS, "revive", 0, fallen.report);
assert(!risen.player.dead && risen.player.xp === 50 && risen.player.hp === Math.round(risen.player.maxHp * 0.4), "revival stands them up with 40% health and their XP", [risen.player.xp, risen.player.hp]);
assert(!receiveAid(hurt, EMPTY_EFFECTS, "revive", 0).ok && !receiveAid(fallen.state.player, EMPTY_EFFECTS, "heal", 50).ok, "revival is for the fallen, healing for the living");
assert(reached(plan("miracle", [nardo])) === "fallen" && reached(plan("miracle", [nardo, { ...bia, hp: 0 }])) === "b", "revival finds who fell");

const packet = { type: "party_aid", packetId: "k1", id: "me", healerName: "Lia", targetId: "n", aid: "bless", amount: 0, x: 5, y: 5, updatedAt: Date.now() };
assert(JSON.stringify(parseMessage(JSON.stringify(packet))) === JSON.stringify(packet), "aid travels between phones intact", parseMessage(JSON.stringify(packet)));
assert(parseMessage(JSON.stringify({ ...packet, aid: "gold" })) === null, "an unknown aid is refused");

const vines = BRANCHES.naturalist.spells.find((spell) => spell.id === "vine_grip")!;
assert(effectsAfterCast(EMPTY_EFFECTS, vines).blindTicks > 0 && drainedHealth(vines, 20) === 8, "vines hold the monster and feed the Naturalist");
const bolt = BRANCHES.classic.spells.find((spell) => spell.id === "holy_bolt")!;
assert(sharedLight(priest, bolt, 20) === 5 && sharedLight(druid, bolt, 20) === 0, "holy damage gives a quarter back as healing");
assert(lightTarget(priest, "me", [bia])?.id === "b" && lightTarget({ ...priest, hp: 5 }, "me", [bia]) === null, "the light goes to who needs it most");
assert(!hasLearnedSpell(createInitialState("healer", true, "pt", "classic").player, "miracle"), "party spells must be learned");

for (const [branch, monster, level] of [["classic", "orc", 7], ["naturalist", "orc", 7], ["classic", "giant_spider", 9], ["naturalist", "giant_spider", 9]] as const) {
  const { win } = outcome(branch, monster, level, 1, true, true);
  assert(win >= 60, `${branch} hunts a ${monster} alone at level ${level} (${win}%)`);
}

if (failed > 0) {
  console.error(`\n${failed} healer test(s) failed`);
  process.exit(1);
}
