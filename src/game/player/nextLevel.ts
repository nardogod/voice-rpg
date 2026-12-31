import { SPELL_WEIGHT, TURN } from "../battle/engine";
import { trailArts } from "../battle/arts";
import { BLOCK_MOST, BLOCK_STEP, TAUGHT, blockChance, blowOn, foeHide, handOf, healForce, spellForce, swingForce, unitOf, usualBlow, vitaShare } from "../battle/might";
import { artFor, knowsArt, trailOf } from "../battle/state";
import { holdOf } from "../battle/ways";
import { armInHand } from "../combat/shieldArm";
import { combatStats } from "../combat/stats";
import { statsForLevel } from "./death";
import { xpForLevel } from "../content/config";
import { trainCalling } from "./calling";
import type { Lang, PlayerState, SkillId } from "../types";
import { armSkill, skillCounted } from "./skills";

/** One number of the character, as it is and as it will be one level on. */
export interface Step { id: string; label: string; now: string; then: string }

const raised = (player: PlayerState, what: SkillId | "level"): PlayerState => {
  if (what !== "level") return { ...player, skills: { ...player.skills, [what]: { level: player.skills[what].level + 1, tries: 0 } } };
  const [now, then] = [statsForLevel(player, player.level), statsForLevel(player, player.level + 1)];
  // The experience that is missing teaches the trail in use as well.
  return { ...trainCalling(player, Math.max(0, xpForLevel(player.level) - player.xp)), level: player.level + 1, maxHp: player.maxHp + then.maxHp - now.maxHp, maxMana: player.maxMana + then.maxMana - now.maxMana };
};

/** What is struck, healed and withstood, read from the rules of the fight themselves, against a monster of today's level. */
function measures(player: PlayerState, foe: number): Record<"hit" | "spell" | "heal" | "block" | "bears" | "hp" | "mp" | "def", number> {
  const hide = foeHide(foe);
  const arts = trailArts(player.branch, trailOf(player)).filter((art) => art.power > 0 && art.shape !== "ally" && knowsArt(player, art)).map((art) => artFor(player, art.id).power);
  const block = blockChance(player, false);
  return {
    hit: handOf(player, 0.5) * (TURN / 1800) * holdOf(player, armInHand(player)).blow * swingForce(player) * hide,
    spell: unitOf(player) * spellForce(player) * SPELL_WEIGHT * hide * Math.max(0, ...arts),
    heal: vitaShare(player, artFor(player, "vita")) * player.maxHp * healForce(player),
    block: block * 100,
    bears: player.maxHp / blowOn(player, usualBlow(foe)) / (1 - Math.min(0.9, block)),
    hp: player.maxHp, mp: player.maxMana, def: combatStats(player).def,
  };
}
const NAMES = {
  hit: ["Golpe básico", "Basic blow"], spell: ["Magia mais forte", "Strongest spell"], heal: ["Cura (Vita)", "Heal (Vita)"], block: ["Bloqueia com o escudo", "Blocks with the shield"],
  bears: ["Aguenta golpes", "Blows withstood"], hp: ["Vida", "Health"], mp: ["Mana", "Mana"], def: ["Defesa", "Defence"],
} as const;

/** What one more level of a skill, or of the character, changes. */
export function nextLevel(player: PlayerState, what: SkillId | "level", lang: Lang): Step[] {
  const pt = lang === "pt";
  // A place after the comma only where whole numbers would hide the step.
  const say = (value: number, other: number, unit = "") => value.toLocaleString(pt ? "pt-BR" : "en", { maximumFractionDigits: Math.round(value) === Math.round(other) || Math.max(value, other) < 20 ? 1 : 0 }) + unit;
  const step = (id: string, label: string, now: number, then: number, unit = ""): Step => {
    const [a, b] = [say(now, then, unit), say(then, now, unit)];
    // Smaller than a tenth: said with two places, so that nobody reads "nothing".
    return a === b && Math.abs(then - now) > 0.004 ? { id, label, now: now.toFixed(2).replace(".", pt ? "," : ".") + unit, then: then.toFixed(2).replace(".", pt ? "," : ".") + unit } : { id, label, now: a, then: b };
  };
  const [now, then] = [measures(player, player.level), measures(raised(player, what), player.level)];
  const pick = (ids: (keyof typeof NAMES)[]) => ids.filter((id) => now[id] > 0 || then[id] > 0).map((id) => step(id, NAMES[id][pt ? 0 : 1], now[id], then[id], id === "block" ? "%" : ""));
  if (what === "level") return pick(["hit", "spell", "heal", "bears", "hp", "mp", "def"]);
  if (what === "magic") return pick(["spell", "heal"]);
  const held = armSkill(player) === what;
  // What is not in the hand is told as the share it adds to whoever holds it.
  const share = (label: string, each: number, base = 0, most = Infinity) => { const at = (level: number) => Math.min(most, base + skillCounted(level, player.level, 10) * each); const { level } = player.skills[what]; return step("share", label, at(level), at(level + 1), "%"); };
  if (what === "shielding") return [...(held ? pick(["hit", "spell"]) : []), ...(player.equipment.shield ? pick(["block", "bears"]) : [share(pt ? "Bloqueio, com um escudo" : "Block, with a shield", BLOCK_STEP, 5, BLOCK_MOST)])];
  return held ? pick(["hit", ...(TAUGHT[player.branch].arm > 0 ? ["spell" as const] : [])]) : [share(pt ? "Golpe, com essa arma na mão" : "Blow, with such a weapon in hand", TAUGHT[player.branch].swing * 100, 100)];
}
