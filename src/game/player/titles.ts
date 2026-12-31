import { inHand, shieldTrail } from "../combat/shieldArm";
import { REALMS } from "../content/realms";
import { MASTERIES, masteryOf } from "./mastery";
import { DEPTHS, WORLD_LORDS } from "../content/depths";
import { MONSTERS } from "../content/monsters";
import { CAVE_LORDS } from "../content/caveLords";
import type { Lang, PlayerState } from "../types";
import { forgeLevel } from "./progress";

/** A few words under the name that everybody sees: each one tells of something this character did. */
export interface Title { id: string; name: Record<Lang, string>; how: Record<Lang, string>; won: (player: PlayerState) => boolean }
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
const killed = (id: string) => (player: PlayerState) => (player.progress.kills[id] ?? 0) > 0;
const slain = (player: PlayerState) => Object.values(player.progress.kills).reduce((sum, n) => sum + n, 0);
const topGrade = (player: PlayerState) => Math.max(0, ...Object.values(player.progress.grades ?? {}).map((grade) => grade ?? 0));
const beat = (id: string, name: Record<Lang, string>): Title => ({ id, name, how: t(`Vença ${MONSTERS[id].namePt}`, `Beat ${MONSTERS[id].name}`), won: killed(id) });
const NAMES: Record<string, Record<Lang, string>> = {
  den: t("Filho da Matilha", "Child of the Pack"), foundry: t("Apaga-Fornos", "Furnace Queller"), chapel: t("Padrinho do Gelo", "Guest of the Ice"), hold: t("Capitão de Areia", "Captain of Sand"),
  hothouse: t("Flor de Vidro", "Glass Flower"), clocks: t("Fora de Hora", "Out of Time"), observatory: t("Conta-Estrelas", "Star Counter"), belly: t("Engasgo do Silêncio", "Choker of Silence"), caravan: t("Achou o Poço", "Found the Well"), supper: t("Repetiu o Prato", "Second Helping"),
  lord_vale: t("Derruba-Serras", "Hill Feller"), lord_mirage: t("Guarda do Sol", "Keeper of the Sun"), lord_eclipse: t("Último Convidado", "The Last Guest"), lord_broken: t("Dono da Maré", "Master of the Tide"), lord_fifth: t("Quatrocentos e Treze", "Four Hundred and Thirteen"),
};
const ARMS = MASTERIES.filter(({ id }) => !["plate", "leather", "cloth"].includes(id));
const master = (level: number, pt: string, en: string): Title[] => ARMS.map((arm) => ({ id: `${arm.id}${level}`, name: t(`${pt} em ${arm.pt}`, `${en} of ${arm.en}`), how: t(`${arm.pt} no nível ${level}`, `${arm.en} at level ${level}`), won: (p) => !(arm.id === "club" && shieldTrail(p)) && masteryOf(p, arm.id).level >= level }));
/** From the smallest deed to the greatest. */
export const TITLES: Title[] = [
  { id: "hunter100", name: t("Caçador", "Hunter"), how: t("Derrote 100 criaturas", "Defeat 100 creatures"), won: (p) => slain(p) >= 100 },
  beat("pack_mother", NAMES.den),
  beat("bell_ringer", t("Ouvinte do Sino", "Bell Listener")),
  { id: "forged5", name: t("Mão de Ferro", "Iron Hand"), how: t("Use uma arma forjada em +5", "Wield a weapon forged to +5"), won: (p) => forgeLevel(p, inHand(p)) >= 5 },
  beat("old_hill", NAMES.lord_vale),
  beat("architect", t("Achou a Saída", "Found the Way Out")),
  beat("dragon", t("Matador de Dragão", "Dragon Slayer")),
  { id: "hunter1000", name: t("Terror das Ilhas", "Terror of the Isles"), how: t("Derrote 1000 criaturas", "Defeat 1000 creatures"), won: (p) => slain(p) >= 1000 },
  ...master(50, "Mestre", "Master"),
  beat("scarab_queen", NAMES.lord_mirage),
  beat("smelter", NAMES.foundry),
  beat("ice_bride", NAMES.chapel),
  beat("dead_sun", NAMES.lord_eclipse),
  beat("eclipse_lord", t("Devolveu o Sol", "Bringer of the Sun")),
  beat("dry_captain", NAMES.hold),
  beat("head_gardener", NAMES.hothouse),
  beat("bone_leviathan", NAMES.lord_broken),
  beat("clockmaker", NAMES.clocks),
  beat("blind_astronomer", NAMES.observatory),
  { id: "grade5", name: t("Desafiante", "Challenger"), how: t("Vença o grau 5 de uma masmorra", "Win grade 5 of a dungeon"), won: (p) => topGrade(p) >= 5 },
  { id: "forged8", name: t("Lâmina Viva", "Living Blade"), how: t("Use uma arma forjada em +8", "Wield a weapon forged to +8"), won: (p) => forgeLevel(p, inHand(p)) >= 8 },
  ...CAVE_LORDS.filter(({ level }) => level <= 30).map(({ id, title }) => beat(id, t(...title))),
  { id: "all_depths", name: t("Senhor das Masmorras", "Lord of the Dungeons"), how: t("Vença o chefe de todas as masmorras", "Beat the boss of every dungeon"), won: (p) => ["bell_ringer", "architect", ...DEPTHS.map(({ lord }) => lord.id)].every((id) => killed(id)(p)) },
  { id: "all_caves", name: t("Senhor do Fundo", "Lord of the Deep"), how: t("Vença os donos de todas as cavernas até o nível 30", "Beat the owners of every cave up to level 30"), won: (p) => CAVE_LORDS.filter(({ level }) => level <= 30).every(({ id }) => killed(id)(p)) },
  { id: "all_lords", name: t("Quebra-Mundos", "World Breaker"), how: t("Vença os cinco chefes de mundo", "Beat the five world bosses"), won: (p) => WORLD_LORDS.filter(({ place }) => !place.endsWith("_land")).every(({ id }) => killed(id)(p)) },
  beat("last_driver", NAMES.caravan),
  beat("the_hostess", NAMES.supper),
  beat("hunger", NAMES.belly),
  ...master(100, "Lenda", "Legend"),
  beat("missing_name", NAMES.lord_fifth),
  ...REALMS.map(({ lord }, i) => beat(lord.id, t(["Leitor da Primeira Frase", "Alívio do Deus", "Sessenta e Um", "Ouvinte da Baleia", "Dono da Clareira", "Causa Ganha", "Quem Foi Lembrado", "Aluno do Oitavo"][i], ["Reader of the First Sentence", "Relief of the God", "Sixty-one", "Listener of the Whale", "Owner of the Clearing", "Case Won", "The Remembered One", "Pupil of the Eighth"][i]))),
  ...CAVE_LORDS.filter(({ level }) => level > 30).map(({ id, title }) => beat(id, t(...title))),
  { id: "level100", name: t("Cem", "One Hundred"), how: t("Chegue ao nível 100", "Reach level 100"), won: (p) => p.level >= 100 },
  { id: "grade15", name: t("Sem Limite", "Beyond Limits"), how: t("Vença o grau 15 de uma masmorra", "Win grade 15 of a dungeon"), won: (p) => topGrade(p) >= 15 },
  beat("nameless_king", t("Quem Lembrou o Rei", "Who Remembered the King")),
];
export const NO_TITLE = "none";
export const titleById = (id: string | undefined): Title | undefined => TITLES.find((title) => title.id === id);
/** The title a character carries: the chosen one, or the greatest it has won. */
export function titleOf(player: PlayerState): Title | undefined {
  const { title } = player.progress;
  if (title === NO_TITLE) return undefined;
  const chosen = titleById(title);
  if (chosen?.won(player)) return chosen;
  return TITLES.filter((entry) => entry.won(player)).at(-1);
}
