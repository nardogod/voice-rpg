/**
 * Spells that reach more than one monster. `around` spreads from the caster, `burst` from the target,
 * `chain` jumps from one monster to the next, and `line` goes on through the target. The others take only
 * a share of the blow: a spell still wins a single fight by its main hit.
 */
export interface AreaDef { shape: "around" | "burst" | "chain" | "line"; radius: number; most: number; share: number }
const area = (shape: AreaDef["shape"], radius: number, most: number, share = 0.5): AreaDef => ({ shape, radius, most, share });

export const AREAS: Record<string, AreaDef> = {
  // Knights strike what stands around them.
  whirlwind: area("around", 2, 2), earthshaker: area("around", 2, 3), oath_hammer: area("around", 2, 4, 0.6), red_gale: area("around", 2, 4, 0.6), rampage: area("around", 2, 2), last_breath: area("around", 2, 4, 0.6),
  // The Elementalist owns the field.
  energy_beam: area("line", 4, 2), fire_breath: area("line", 4, 2), ice_ray: area("line", 4, 2), eruption: area("burst", 2, 2), tempest: area("burst", 2, 2), avalanche: area("burst", 2, 2), flame_wave: area("burst", 2, 2), arcane_burst: area("burst", 2, 2), chain_lightning: area("chain", 3, 3, 0.6),
  glacial_grip: area("burst", 2, 3), meteor: area("burst", 2, 4), white_silence: area("burst", 3, 4), furnace: area("burst", 2, 4, 0.6), storm_eye: area("chain", 3, 4, 0.6),
  falling_star: area("burst", 3, 5, 0.6), sunfall: area("burst", 3, 5, 0.6), winter_crown: area("burst", 3, 5, 0.6),
  plague: area("chain", 2, 2), black_bloom: area("burst", 2, 4), harvest: area("burst", 3, 5, 0.6),
  divine_light: area("burst", 2, 2), judgement: area("burst", 2, 3), noon_verdict: area("burst", 3, 5, 0.6),
  wild_storm: area("burst", 2, 3), ancient_roots: area("burst", 2, 3), hungry_grove: area("burst", 3, 4), mountain_wakes: area("burst", 3, 5, 0.6),
  fan_of_knives: area("around", 2, 3), death_dance: area("around", 2, 2), thousand_cuts: area("around", 2, 4, 0.6),
  explosive_arrow: area("burst", 2, 2), arrow_rain: area("burst", 2, 3), volley: area("burst", 2, 3), comet_arrow: area("burst", 2, 4, 0.6),
};
/** An axe swings wide: one more monster beside the character feels it. */
export const CLEAVE: AreaDef = area("around", 1, 1, 0.4);

export function areaText(spellId: string): { pt: string; en: string } | null {
  const def = AREAS[spellId];
  if (!def) return null;
  const [pt, en] = def.shape === "around" ? ["ao seu redor", "around you"] : def.shape === "chain" ? ["saltando de um para outro", "jumping from one to the next"] : def.shape === "line" ? ["atrás do alvo", "behind the target"] : ["perto do alvo", "near the target"];
  return { pt: `Atinge até mais ${def.most} ${pt}, com ${Math.round(def.share * 100)}% do dano.`, en: `Hits up to ${def.most} more ${en}, for ${Math.round(def.share * 100)}% of the damage.` };
}
