import { BRANCHES, STARTER_SPELL } from "./data";
import { EXTRA_TRAINER_SPELLS, hasLearnedSpell, trainerCatalogFor, trainerSpellStatus } from "./spells";
import type { Lang, PlayerState, SpellDef } from "./types";

export interface SkillTreeNode {
  level: number;
  spell: SpellDef | null;
  mastery: boolean;
  requiredLevel: number;
  goldCost: number;
  manaCost: number;
  descriptionPt: string;
  descriptionEn: string;
}

export type SkillTreeStatus = "learned" | "buy" | "need_level" | "need_gold" | "mastery_locked" | "mastery_ready";

const SPELL_BLURBS: Record<string, { pt: string; en: string }> = {
  exura: { pt: "Cura leve inicial de todos os personagens.", en: "Starter light heal for every character." },
  shield_slam: { pt: "Golpe de escudo que empurra e fere o alvo.", en: "Shield strike that batters the target." },
  guard: { pt: "Levanta a guarda e reduz o próximo dano.", en: "Raises guard and cuts the next hit." },
  heavy_strike: { pt: "Golpe corpo a corpo pesado.", en: "Heavy melee strike." },
  bleed: { pt: "Corta o alvo e aplica sangramento.", en: "Cuts the target and applies bleed." },
  fireball: { pt: "Explosão de fogo à distância.", en: "Ranged fire burst." },
  energy_beam: { pt: "Rajada arcana de energia.", en: "Arcane energy bolt." },
  poison: { pt: "Envenena o alvo ao longo de 3 turnos.", en: "Poisons the target over 3 turns." },
  blind: { pt: "Cega e silencia o monstro.", en: "Blinds and mutes the monster." },
  exura_heal: { pt: "Cura direta média.", en: "Medium direct heal." },
  greater_heal: { pt: "Cura dourada forte, no estilo Exura Gran.", en: "Strong golden heal, Exura Gran style." },
  thorn_lash: { pt: "Chicote de espinhos da natureza.", en: "Nature thorn whip." },
  regrowth: { pt: "Cura natural e ajuda a regenerar.", en: "Nature heal that supports regen." },
  precision_shot: { pt: "Flecha precisa com crítico garantido.", en: "Precise arrow with a guaranteed crit." },
  aimed_shot: { pt: "Tiro mirado de longo alcance.", en: "Long-range aimed shot." },
  double_shot: { pt: "Dispara duas flechas no mesmo turno.", en: "Fires two arrows in one action." },
  snare: { pt: "Armadilha que prende o monstro.", en: "Trap that snares the monster." },
  exura_sio: { pt: "Cura um aliado do grupo.", en: "Heals a party ally." },
  exeta_res: { pt: "Provoca monstros próximos para o Guardião.", en: "Taunts nearby monsters onto the Guardian." },
};

function blurb(spell: SpellDef): { pt: string; en: string } {
  return SPELL_BLURBS[spell.id] ?? { pt: spell.namePt, en: spell.name };
}

export function allGameSpells(): SpellDef[] {
  const extras = EXTRA_TRAINER_SPELLS.map((entry) => entry.spell);
  const seen = new Set<string>();
  const spells: SpellDef[] = [];
  for (const spell of [STARTER_SPELL, ...Object.values(BRANCHES).flatMap((branch) => branch.spells), ...extras]) {
    if (seen.has(spell.id)) continue;
    seen.add(spell.id);
    spells.push(spell);
  }
  return spells;
}

export function skillTreeFor(player: PlayerState): SkillTreeNode[] {
  const catalog = trainerCatalogFor(player);
  const byLevel = new Map<number, SkillTreeNode[]>();
  const starter: SkillTreeNode = {
    level: 1,
    spell: STARTER_SPELL,
    mastery: false,
    requiredLevel: 1,
    goldCost: 0,
    manaCost: STARTER_SPELL.manaCost,
    descriptionPt: blurb(STARTER_SPELL).pt,
    descriptionEn: blurb(STARTER_SPELL).en,
  };
  byLevel.set(1, [starter]);
  for (const entry of catalog) {
    const node: SkillTreeNode = {
      level: entry.requiredLevel,
      spell: entry.spell,
      mastery: false,
      requiredLevel: entry.requiredLevel,
      goldCost: entry.goldCost,
      manaCost: entry.spell.manaCost,
      descriptionPt: blurb(entry.spell).pt,
      descriptionEn: blurb(entry.spell).en,
    };
    const list = byLevel.get(entry.requiredLevel) ?? [];
    list.push(node);
    byLevel.set(entry.requiredLevel, list);
  }
  const nodes: SkillTreeNode[] = [];
  for (let level = 1; level <= 5; level += 1) {
    const tier = byLevel.get(level);
    if (tier && tier.length > 0) {
      nodes.push(...tier);
      continue;
    }
    if (level === 5) {
      nodes.push({
        level: 5,
        spell: null,
        mastery: true,
        requiredLevel: 5,
        goldCost: 0,
        manaCost: 0,
        descriptionPt: "Maestria da vocação: o personagem consolida a árvore no nível 5.",
        descriptionEn: "Vocation mastery: the tree is consolidated at level 5.",
      });
    } else {
      nodes.push({
        level,
        spell: null,
        mastery: true,
        requiredLevel: level,
        goldCost: 0,
        manaCost: 0,
        descriptionPt: `Nível ${level}: continue treinando para o próximo círculo.`,
        descriptionEn: `Level ${level}: keep training toward the next circle.`,
      });
    }
  }
  return nodes;
}

export function skillTreeStatus(player: PlayerState, node: SkillTreeNode): SkillTreeStatus {
  if (node.mastery) {
    return player.level >= node.requiredLevel ? "mastery_ready" : "mastery_locked";
  }
  if (!node.spell) return "need_level";
  if (node.spell.id === STARTER_SPELL.id || hasLearnedSpell(player, node.spell.id)) return "learned";
  const offer = trainerCatalogFor(player).find((entry) => entry.spell.id === node.spell?.id);
  if (!offer) return "need_level";
  const status = trainerSpellStatus(player, offer);
  if (status === "available") return "buy";
  if (status === "need_gold") return "need_gold";
  if (status === "need_level") return "need_level";
  return "learned";
}

export function skillTreeStatusLabel(player: PlayerState, node: SkillTreeNode, lang: Lang): string {
  const status = skillTreeStatus(player, node);
  if (status === "learned" || status === "mastery_ready") {
    return lang === "pt" ? "✅ Aprendida" : "✅ Learned";
  }
  if (status === "buy") {
    return lang === "pt" ? `💰 Comprar na Vila (${node.goldCost}g)` : `💰 Buy in Village (${node.goldCost}g)`;
  }
  if (status === "need_gold") {
    return lang === "pt" ? `💰 Comprar na Vila (${node.goldCost}g)` : `💰 Buy in Village (${node.goldCost}g)`;
  }
  return lang === "pt" ? `🔒 Nível ${node.requiredLevel}` : `🔒 Level ${node.requiredLevel}`;
}
