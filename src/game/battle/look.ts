import type { Art, Shape } from "./arts";
import type { BranchId, CombatFxKind, DamageElement, Lang } from "../types";

const KINDS: Record<DamageElement, [bolt: CombatFxKind, wide: CombatFxKind, shield: CombatFxKind]> = {
  physical: ["slash", "slash", "shield_wave"], fire: ["fire_bolt", "fire_burst", "fire_shield"], ice: ["ice_bolt", "frost", "ice_shield"], energy: ["energy_bolt", "lightning", "storm_shield"],
  earth: ["earth_bolt", "poison_bubbles", "shield_wave"], holy: ["lightning", "heal_sparkles", "shield_wave"], death: ["death_bolt", "sigil", "sigil"],
};
/** The drawing that goes with a spell of the bar. */
export function artFxKind(art: Art): CombatFxKind {
  const [bolt, wide, shield] = KINDS[art.element];
  if (art.shape === "self") return art.fx.heal || art.fx.regen ? "heal_sparkles" : art.fx.rage || art.fx.haste || art.fx.undying ? "blessing" : shield;
  if (art.branch === "hunter" && art.shape !== "zone") return art.shape === "one" ? "crit_arrow" : "arrow";
  if (art.shape === "one") return art.element === "physical" ? (art.fx.dot ? "bleed_slash" : art.branch === "guardian" ? "blunt" : "slash") : bolt;
  return art.shape === "ally" || art.shape === "back" ? "sigil" : wide;
}
export const artPower = (art: Art): number => [0, 1, 1, 3, 1, 1, 1, 3, 0, 3, 3, 3][art.slot];

/** The picture of each spell on the bar, three to a place. */
const ICONS: Record<BranchId, string> = {
  guardian: "shield_slam holy_strike living_rampart | earthshaker judgement battle_cry | guard oath_hammer mirror_wall | iron_wall noon_verdict crushing_blow",
  berserker: "bleed heavy_strike reckless_swing | blood_thirst battle_cry whirlwind | blood_price rampage frenzy | last_breath execute red_gale",
  elemental: "fireball energy_beam ice_orb | fire_breath volt_lance glacial_grip | furnace static_spark frostbite | meteor tempest avalanche",
  curse: "poison life_drain hex | plague harvest shackles | blind dark_pact bound_shade | black_bloom death_strike widows_kiss",
  classic: "holy_bolt dawn_chorus judgement | divine_light guardian_light noon_verdict | renew ward absolution | miracle glory bastion",
  naturalist: "thorn_lash vine_grip grove_beast | wild_storm ancient_roots bloom | bark_skin regrowth harmony | springtime hungry_grove mountain_wakes",
  assassin: "envenom expose_weakness thousand_cuts | smoke_bomb fan_of_knives quick_hands | shadow_veil shadow_strike vanish | widows_kiss assassinate death_dance",
  hunter: "double_shot snare volley | comet_arrow explosive_arrow arrow_rain | eagle_eye vine_grip hunting_hawk | prey_mark steady_aim end_of_the_hunt",
};
export const artIcon = (art: Art): string => (art.branch ? ICONS[art.branch].split(" | ")[art.slot % 4].split(" ")[art.pick] : "exura");

/** How a spell reaches the foes, in one or two words. */
/** What to call the shape of a spell. */
export const shapeName = (art: Art, lang: Lang): string => (art.fx.roam ? (lang === "pt" ? "persegue os monstros" : "hunts the monsters") : SHAPE_NAMES[art.shape][lang]);
export const SHAPE_NAMES: Record<Shape, Record<Lang, string>> = {
  one: { pt: "um alvo", en: "one target" }, cone: { pt: "leque à frente", en: "cone ahead" }, line: { pt: "linha reta", en: "straight line" }, around: { pt: "em volta de você", en: "around you" },
  rain: { pt: "área no alvo", en: "area on the target" }, chain: { pt: "salta entre alvos", en: "jumps between targets" }, rush: { pt: "avança no alvo", en: "rushes the target" }, back: { pt: "recua", en: "leaps back" },
  zone: { pt: "fica no chão", en: "stays on the ground" }, self: { pt: "em você", en: "on you" }, ally: { pt: "chama aliado", en: "calls an ally" },
};
