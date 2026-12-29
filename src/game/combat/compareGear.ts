import { armInHand, shieldTrail } from "./shieldArm";
import { ELEMENT_NAMES } from "./elements";
import { slotForItem } from "../helpers";
import { gearMagicLevel } from "../player/skills";
import { basicAttackBonus, combatStats, gearResist, healPowerBonus, spellPowerBonus } from "./stats";
import { basicAttackDamage, stunChance, thornDamage } from "./vocations";
import { giftsOf } from "../player/mastery";
import { equipBlock, gearFits } from "./weapons";
import type { EquipSlot, ItemDef, Lang, PlayerState } from "../types";

/** One line of the card: what the character has now and what they would have. */
export interface GearRow {
  label: string;
  before: string;
  after: string;
  change: number;
}
export interface GearCard {
  worn: ItemDef | null;
  /** The very item that is on: the lines then say what it gives. */
  same: boolean;
  /** Why it cannot be worn now. A level that is still missing keeps the comparison. */
  block: string | null;
  verdict: "better" | "worse" | "mixed" | "equal" | null;
  rows: GearRow[];
}

const inSlot = (player: PlayerState, slot: EquipSlot | "ring"): ItemDef | null => (slot === "ring" ? player.equippedRing : (player.equipment[slot] ?? null));

function dressed(player: PlayerState, slot: EquipSlot | "ring", item: ItemDef | null): PlayerState {
  if (slot === "ring") return { ...player, equippedRing: item };
  const equipment = { ...player.equipment, [slot]: item };
  return { ...player, equipment, equippedWeapon: equipment.weapon };
}

function hit(player: PlayerState): [low: number, high: number] {
  const weapon = armInHand(player);
  const deal = (rolled: number) => basicAttackDamage(player, rolled, 0, basicAttackBonus(player));
  return [deal(weapon?.minDmg ?? 1), deal(weapon?.maxDmg ?? 3)];
}

/** The numbers come from the same formulas as the fight, forge and stars included, not from the item's label. */
export function compareGear(player: PlayerState, item: ItemDef, lang: Lang): GearCard | null {
  const slot = slotForItem(item);
  if (!slot) return null;
  const worn = inSlot(player, slot);
  const same = worn?.id === item.id;
  const block = equipBlock(player, item, lang);
  if (!gearFits(player, item)) {
    const pt = lang === "pt";
    return { worn, same, block: block ?? (pt ? "Só o Guardião usa escudo." : "Only the Guardian carries a shield."), verdict: null, rows: [] };
  }
  const pt = lang === "pt";
  const from = dressed(player, slot, same ? null : worn);
  const to = dressed(player, slot, item);
  const rows: GearRow[] = [];
  const row = (label: string, before: number, after: number, unit = "", always = false) => {
    if (before !== after || always) rows.push({ label, before: `${before}${unit}`, after: `${after}${unit}`, change: after - before });
  };
  if (slot === "weapon" || (slot === "shield" && shieldTrail(player))) {
    const [a, b] = [hit(from), hit(to)];
    rows.push({ label: pt ? "Golpe" : "Hit", before: `${a[0]}–${a[1]}`, after: `${b[0]}–${b[1]}`, change: (b[0] + b[1] - a[0] - a[1]) / 2 });
  }
  const [was, will] = [combatStats(from), combatStats(to)];
  row("DEF", was.def, will.def);
  row("ATK", was.atk, will.atk);
  row("ARQ", was.arq, will.arq);
  row("MAG", was.mag, will.mag);
  row(pt ? "Força das magias" : "Spell power", spellPowerBonus(from, armInHand(from)), spellPowerBonus(to, armInHand(to)));
  if (player.vocation === "healer") row(pt ? "Força da cura" : "Healing power", healPowerBonus(from), healPowerBonus(to));
  row("Magic Level", gearMagicLevel(from), gearMagicLevel(to));
  const mana = (who: PlayerState) => Object.values(who.equipment).reduce((sum: number, piece) => sum + (piece?.manaRegen ?? 0), 0);
  row(pt ? "Mana por turno" : "Mana per turn", mana(from), mana(to));
  if (slot === "weapon") {
    row(pt ? "Alcance" : "Range", from.equipment.weapon?.range ?? 1, to.equipment.weapon?.range ?? 1);
    row(pt ? "Atordoar" : "Stun", stunChance(from), stunChance(to), "%");
  }
  for (const element of ["fire", "ice", "energy", "earth", "death"] as const) row(`${pt ? "Resiste a" : "Resists"} ${ELEMENT_NAMES[element][lang].toLowerCase()}`, gearResist(from, element), gearResist(to, element), "%");
  row(pt ? "Espinhos" : "Thorns", thornDamage(from), thornDamage(to));
  // What a piece gives besides numbers counts for one side or the other.
  const [now, then] = [worn ? giftsOf(player, worn) : [], giftsOf(player, item)].map((gifts) => new Map(gifts.map((gift) => [gift.kind, gift.value])));
  const more = (a: Map<string, number>, b: Map<string, number>) => [...a].some(([kind, value]) => value > (b.get(kind) ?? 0));
  const up = rows.some((entry) => entry.change > 0) || more(then, now);
  const down = rows.some((entry) => entry.change < 0) || more(now, then);
  return { worn, same, block, verdict: same ? null : up && down ? "mixed" : up ? "better" : down ? "worse" : "equal", rows };
}
