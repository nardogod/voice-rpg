import { spellFxKind, spellPower, weaponFxKind } from "../../game/art/fx";
import { markElement } from "../../game/art/elementFx";
import { AREAS, CLEAVE } from "../../game/content/areas";
import { MONSTERS } from "../../game/content/data";
import { sumHauls, victims } from "../../game/combat/area";
import { spellElement } from "../../game/combat/elements";
import { basicAttackDamage, basicHit, EMPTY_EFFECTS, spellHit } from "../../game/combat/vocations";
import { equipmentAttackBonus, randInt } from "../../game/helpers";
import { spellPowerBonus } from "../../game/combat/stats";
import { withBestiaryBonus } from "../../game/player/progress";
import type { CombatEffects, GameState, MapMonster, PlayerState, SpellDef } from "../../game/types";
import { SPLAT_COLORS } from "../shared";
import type { ActionContext } from "./context";
import { callPack } from "./pack";

export interface Splash { player: PlayerState; monsters: MapMonster[]; quests: GameState["quests"]; roused: string[] | undefined; lines: { kind: "combat" | "loot"; text: string }[]; haul: PlayerState["haul"] }

/** The rest of an area spell, or of an axe swing when there is no spell: everybody else it reaches is hurt, and whoever survives joins the fight. */
export function splash(ctx: ActionContext, spell: SpellDef | null, player: PlayerState, target: MapMonster): Splash {
  const { prev, curLang } = ctx;
  const pt = curLang === "pt";
  const { pushFx, pushFlash, pushCombatFx, handleVictory, presentLevelUp } = ctx.app;
  const calm: Splash = { player, monsters: prev.monsters, quests: prev.quests, roused: prev.roused, lines: [], haul: undefined };
  const weapon = player.equippedWeapon;
  const def = spell ? AREAS[spell.id] : weapon?.weaponFamily === "axe" ? CLEAVE : undefined;
  if (!def) return calm;
  // What weighs on the main target is not on the others; what the character feels goes into every blow.
  const own: CombatEffects = { ...EMPTY_EFFECTS, rageTicks: prev.effects.rageTicks, focus: prev.effects.focus, sapTicks: prev.effects.sapTicks };
  const element = spell ? spellElement(spell) : (weapon?.element ?? "physical");
  const color = element === "physical" ? "#ea580c" : SPLAT_COLORS[element];
  const names: string[] = [];
  const out = { ...calm };
  let from: { x: number; y: number } = def.shape === "around" ? player : target;
  for (const seen of victims(def, player, target, prev.monsters)) {
    const called = callPack(ctx, out.monsters, out.monsters.find((m) => m.uid === seen.uid)!);
    out.monsters = called.monsters;
    const foe = called.foe;
    const whole = spell
      ? spellHit(own, spell, foe, randInt(spell.minVal, spell.maxVal), spellPowerBonus(player, weapon), player)
      : basicHit(own, basicAttackDamage(player, randInt(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3), player.level - 1, equipmentAttackBonus(player)), weapon?.element, foe.templateId);
    const dmg = Math.max(1, Math.round(withBestiaryBonus(player, foe.templateId, whole) * def.share));
    const hurt = { ...foe, hp: Math.max(0, foe.hp - dmg) };
    out.monsters = out.monsters.map((m) => (m.uid === hurt.uid ? hurt : m));
    pushFx(foe.x, foe.y, `-${dmg}`, color);
    pushFlash(foe.x, foe.y, color);
    pushCombatFx(spell ? spellFxKind(spell) : weaponFxKind(weapon, player.branch), from.x, from.y, foe.x, foe.y, spell ? spellPower(spell) : 0);
    markElement(foe.uid, element);
    if (def.shape === "chain") from = foe;
    const name = pt ? MONSTERS[foe.templateId].namePt : MONSTERS[foe.templateId].name;
    names.push(`${name} ${dmg}${hurt.hp === 0 ? (pt ? " (caiu)" : " (down)") : ""}`);
    if (hurt.hp > 0) {
      // In a group dungeon the threat table already decides who each one is after.
      if (!player.run?.group) out.roused = [...new Set([...(out.roused ?? []), hurt.uid])];
      continue;
    }
    const victory = handleVictory(out.player, hurt, out.monsters, out.quests, curLang);
    out.haul = sumHauls(out.haul, victory.player.haul);
    out.player = victory.player;
    out.monsters = victory.monsters;
    out.quests = victory.quests;
    out.roused = out.roused?.filter((uid) => uid !== hurt.uid);
    out.lines.push(...victory.lootLines.map((text) => ({ kind: "loot" as const, text })));
    if (victory.leveledUp) presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
  }
  if (out.haul) out.player = { ...out.player, haul: out.haul };
  if (names.length > 0) out.lines.unshift({ kind: "combat", text: pt ? `Também atingiu: ${names.join(", ")}.` : `Also hit: ${names.join(", ")}.` });
  return out;
}
