import { BRANCHES, LIGHT_SPELLS, STARTER_SPELL } from "./data";
import { spendGoldValue, goldFromStacks } from "./coins";
import { findSpellInList, getZoneAt, normalizeText } from "./helpers";
import type { BranchId, GameState, Lang, PlayerState, SpellDef, VocationId } from "./types";

export const STARTER_SPELL_ID = STARTER_SPELL.id;

export interface TrainerSpell {
  spell: SpellDef;
  vocation: VocationId | "all";
  branch?: BranchId;
  requiredLevel: number;
  goldCost: number;
}

const BRANCH_COSTS: Array<{ requiredLevel: number; goldCost: number }> = [
  { requiredLevel: 2, goldCost: 30 },
  { requiredLevel: 3, goldCost: 60 },
];

export const EXTRA_TRAINER_SPELLS: TrainerSpell[] = [
  {
    spell: {
      id: "exura_sio",
      name: "Exura Sio",
      namePt: "Exura Sio",
      manaCost: 10,
      kind: "heal",
      minVal: 12,
      maxVal: 24,
      fxColor: "#2ecc71",
      aliases: ["exura sio", "sio", "curar amigo", "heal friend"],
    },
    vocation: "healer",
    requiredLevel: 4,
    goldCost: 100,
  },
  {
    spell: {
      id: "exeta_res",
      name: "Exeta Res",
      namePt: "Exeta Res",
      manaCost: 8,
      kind: "shield",
      minVal: 0,
      maxVal: 0,
      fxColor: "#f1c40f",
      aliases: ["exeta res", "provocar", "taunt"],
    },
    vocation: "knight",
    branch: "guardian",
    requiredLevel: 3,
    goldCost: 60,
  },
];

export function starterLearnedSpells(): string[] {
  return [STARTER_SPELL_ID];
}

export function sanitizeLearnedSpells(raw: unknown): string[] {
  const known = new Set(starterLearnedSpells());
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (typeof id === "string" && id.trim()) known.add(id.trim());
    }
  }
  return [...known];
}

export function hasLearnedSpell(player: PlayerState, spellId: string): boolean {
  const learned = player.learnedSpells ?? starterLearnedSpells();
  return learned.includes(spellId);
}

export function trainerCatalogFor(player: PlayerState): TrainerSpell[] {
  const branch = BRANCHES[player.branch];
  const branchSpells = branch.spells.map((spell, index) => ({
    spell,
    vocation: player.vocation,
    branch: player.branch,
    requiredLevel: spell.level ?? BRANCH_COSTS[index]?.requiredLevel ?? 3,
    goldCost: spell.goldCost ?? BRANCH_COSTS[index]?.goldCost ?? 60,
  }));
  const extras = EXTRA_TRAINER_SPELLS.filter((entry) => {
    if (entry.vocation !== "all" && entry.vocation !== player.vocation) return false;
    if (entry.branch && entry.branch !== player.branch) return false;
    return true;
  });
  const lights = LIGHT_SPELLS.filter((entry) => entry.vocations.includes(player.vocation)).map(({ spell }) => ({
    spell,
    vocation: "all" as const,
    requiredLevel: spell.level ?? 2,
    goldCost: spell.goldCost ?? 20,
  }));
  return [...branchSpells, ...extras, ...lights];
}

export function findTrainerSpell(player: PlayerState, query: string): TrainerSpell | null {
  const q = normalizeText(query);
  if (!q) return null;
  const catalog = trainerCatalogFor(player);
  const said = findSpellInList(catalog.map((entry) => entry.spell), q);
  const match = said ?? catalog.find(({ spell }) => [spell.id, spell.name, spell.namePt, ...spell.aliases].some((name) => normalizeText(name).includes(q)))?.spell;
  return catalog.find((entry) => entry.spell === match) ?? null;
}

export function unlearnedSpellMessage(spell: SpellDef, player: PlayerState, lang: Lang): string {
  const offer = trainerCatalogFor(player).find((entry) => entry.spell.id === spell.id);
  const name = lang === "pt" ? spell.namePt : spell.name;
  const level = offer?.requiredLevel ?? 2;
  const cost = offer?.goldCost ?? 30;
  if (lang === "pt") {
    return `Você ainda não aprendeu ${name}. Fale com o Mestre de Magias na Vila (Nível ${level}, ${cost}g).`;
  }
  return `You have not learned ${name} yet. Talk to the Spell Trainer in the Village (Level ${level}, ${cost}g).`;
}

export function trainerSpellStatus(
  player: PlayerState,
  entry: TrainerSpell,
): "learned" | "available" | "need_level" | "need_gold" {
  if (hasLearnedSpell(player, entry.spell.id)) return "learned";
  if (player.level < entry.requiredLevel) return "need_level";
  if (goldFromStacks(player.inventory) < entry.goldCost) return "need_gold";
  return "available";
}

export function tryLearnSpell(
  state: GameState,
  query: string,
  lang: Lang,
): { ok: boolean; state: GameState; message: string } {
  if (getZoneAt(state.player.x, state.player.y) !== "village") {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "O Mestre de Magias só ensina na Vila Segura."
          : "The Spell Trainer only teaches in Safe Village.",
    };
  }
  const offer = findTrainerSpell(state.player, query);
  if (!offer) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? `O Mestre de Magias não ensina "${query}" para a sua vocação.`
          : `The Spell Trainer does not teach "${query}" to your vocation.`,
    };
  }
  const spellName = lang === "pt" ? offer.spell.namePt : offer.spell.name;
  if (hasLearnedSpell(state.player, offer.spell.id)) {
    return {
      ok: false,
      state,
      message: lang === "pt" ? `${spellName} já foi aprendida.` : `${spellName} is already learned.`,
    };
  }
  if (state.player.level < offer.requiredLevel) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? `🔒 Requer Nível ${offer.requiredLevel} para aprender ${spellName}.`
          : `🔒 Requires Level ${offer.requiredLevel} to learn ${spellName}.`,
    };
  }
  const paid = spendGoldValue(state.player, offer.goldCost);
  if (!paid) {
    const missing = offer.goldCost - goldFromStacks(state.player.inventory);
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? `Faltam ${missing}g para aprender ${spellName}.`
          : `You need ${missing}g more to learn ${spellName}.`,
    };
  }
  const learnedSpells = sanitizeLearnedSpells([...(paid.learnedSpells ?? []), offer.spell.id]);
  return {
    ok: true,
    state: {
      ...state,
      player: { ...paid, learnedSpells },
    },
    message:
      lang === "pt"
        ? `Você aprendeu ${spellName} por ${offer.goldCost}g.`
        : `You learned ${spellName} for ${offer.goldCost}g.`,
  };
}

export function listTrainerLines(player: PlayerState, lang: Lang): string[] {
  return trainerCatalogFor(player).map((entry) => {
    const name = lang === "pt" ? entry.spell.namePt : entry.spell.name;
    const status = trainerSpellStatus(player, entry);
    if (status === "learned") return `✅ ${name}`;
    if (status === "need_level") {
      return lang === "pt" ? `🔒 ${name} — Requer Nível ${entry.requiredLevel}` : `🔒 ${name} — Requires Level ${entry.requiredLevel}`;
    }
    if (status === "need_gold") {
      const missing = entry.goldCost - goldFromStacks(player.inventory);
      return lang === "pt" ? `${name} — Faltam ${missing}g` : `${name} — Need ${missing}g more`;
    }
    return lang === "pt" ? `${name} — Aprender — ${entry.goldCost}g` : `${name} — Learn — ${entry.goldCost}g`;
  });
}
