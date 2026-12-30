import { spellReached } from "../battle/practice";
import { ITEMS } from "../content/data";
import { equipBlock } from "../combat/weapons";
import { addGoldValue } from "./coins";
import { tryAddItem } from "./capacity";
import { putOnGround } from "./ground";
import { RECIPES } from "./crafting";
import { MATERIALS, forgeCost } from "./progress";
import { toolCost } from "../content/tiers";
import { ownedEntries } from "../helpers";
import type { ItemDef, JourneyTab, Lang, MaterialId, PlayerState } from "../types";

/**
 * The first half hour, one thing at a time: dress, fight, brew, make a weapon, forge it, put a point into a spell, take
 * a task and hear the story. Each step says where the menu is, hands over what the next one needs, and closes by itself.
 */
type Text = Record<Lang, string>;
const t = (pt: string, en: string): Text => ({ pt, en });
export type StepDoor = { bag: true } | { journey: JourneyTab } | { spells: true } | { map: true };
export interface Prize { gold: number; items: Record<string, number>; materials: Partial<Record<MaterialId, number>> }
interface Step { id: string; title: (player: PlayerState) => Text; /** How it is done, with the mouse and with the thumbs. */ how: Text; open: StepDoor; door: Text; done: (player: PlayerState) => boolean; prize: (player: PlayerState) => Prize }

const prize = (gold: number, items: Prize["items"] = {}, materials: Prize["materials"] = {}): Prize => ({ gold, items, materials });
const WEAPON: Record<PlayerState["branch"], string> = { guardian: "wolf_mace", berserker: "wolf_blade", elemental: "wolf_wand", curse: "wolf_wand", classic: "wolf_rod", naturalist: "wolf_rod", assassin: "wolf_dagger", hunter: "wolf_bow" };
/** The piece in the bag of whoever is born: something plain that the calling may wear. */
const gown = (player: PlayerState): ItemDef => Object.values(ITEMS).filter((item) => (item.kind === "boots" || item.kind === "helmet") && (item.minLevel ?? 1) <= 1 && !item.gifts?.length && !equipBlock({ ...player, level: 1 }, item, "en")).sort((a, b) => Number(b.kind === "boots") - Number(a.kind === "boots") || a.value - b.value)[0] ?? ITEMS.leather_boots;
const BY_TRAIL: Record<string, string> = { guardian0: "briar_shield", guardian1: "wolf_blade", berserker0: "wolf_axe", hunter2: "wolf_shortbow", naturalist1: "wolf_werewolf_staff" };
const armOf = (player: PlayerState): ItemDef => ITEMS[BY_TRAIL[`${player.branch}${player.progress.arts?.[0] ?? 0}`] ?? WEAPON[player.branch]];
const nameOf = (item: ItemDef): Text => t(item.namePt, item.name);

export const FIRST_STEPS: Step[] = [
  {
    id: "wear", open: { bag: true }, door: t("Abrir a bolsa", "Open the bag"),
    title: (p) => t(`Vista: ${nameOf(gown(p)).pt}`, `Put on: ${nameOf(gown(p)).en}`),
    how: t("Abra a Bolsa (V) e clique na peça. Armadura agora faz muita diferença: vista tudo o que puder.", "Open the Bag (V) and click the piece. Armour makes a great difference: wear all you can."),
    done: ({ equipment }) => Boolean(equipment.head ?? equipment.armor ?? equipment.legs ?? equipment.boots),
    prize: () => prize(20, { health_potion: 2 }),
  },
  {
    id: "fight", open: { map: true }, door: t("Abrir o mapa", "Open the map"),
    title: () => t("Derrote 3 monstros fora da vila", "Defeat 3 monsters outside the village"),
    how: t("Clique no monstro para atacar e use a magia 1; outras abrem com o nível. Cada magia acende uma bolinha; a última dispara a sua passiva. Vida baixa? Vita é a tecla 9.", "Click a monster to attack and use spell 1; others open with your level. Each spell lights a dot; the last one sets off your passive. Low on health? Vita is key 9."),
    done: ({ progress }) => Object.values(progress.kills).reduce((sum, n) => sum + n, 0) >= 3,
    prize: () => prize(40, {}, { fiber: 4, hide: 2 }),
  },
  {
    id: "brew", open: { journey: "craft" }, door: t("Abrir a oficina", "Open the workshop"),
    title: () => t("Crie poções na oficina", "Brew potions in the workshop"),
    how: t("Na cidade, abra Jornada (J) > Criar > Alquimia e faça uma Poção de Vida ou de Mana. O material você acabou de ganhar.", "In a city, open Journey (J) > Craft > Alchemy and brew a Health or a Mana Potion. You have just been given the material."),
    done: ({ progress }) => Object.values(progress.crafts ?? {}).some((xp) => xp > 0),
    prize: (p) => prize(60, {}, { ...RECIPES.find(({ itemId }) => itemId === armOf(p).id)!.materials }),
  },
  {
    id: "arm", open: { journey: "craft" }, door: t("Abrir a oficina", "Open the workshop"),
    title: (p) => t(`Crie a sua arma: ${nameOf(armOf(p)).pt}`, `Make your weapon: ${nameOf(armOf(p)).en}`),
    how: t("Jornada (J) > Criar, na cidade. Depois você mesmo junta: minério, lenha e fibra se coletam no mato, couro vem dos bichos, e tudo se refina na mesma janela. Ela pede nível 3 para usar.", "Journey (J) > Craft, in a city. Later you gather your own: ore, wood and fibre in the wild, leather from beasts, all refined in the same window. It takes level 3 to wield."),
    done: (p) => ownedEntries(p).some(({ item }) => item.id === armOf(p).id) || Object.keys(p.progress.quality).length > 0,
    prize: (p) => { const cost = forgeCost(armOf(p), 0); return prize((cost?.gold ?? 0) + 30, {}, cost?.materials ?? {}); },
  },
  {
    id: "forge", open: { journey: "forge" }, door: t("Abrir a forja", "Open the forge"),
    title: () => t("Forje uma peça até +1", "Forge a piece to +1"),
    how: t("Vista a peça e abra Jornada (J) > Forja, na cidade. Cada + deixa a peça mais forte para sempre.", "Put the piece on and open Journey (J) > Forge, in a city. Each + makes the piece stronger for good."),
    done: ({ progress }) => Object.values(progress.forge).some((level) => level > 0),
    prize: () => { const { gold, materials } = toolCost(0); return prize(50 + gold, {}, materials); },
  },
  {
    id: "tool", open: { journey: "craft" }, door: t("Abrir a oficina", "Open the workshop"),
    title: () => t("Faça a sua primeira ferramenta", "Make your first tool"),
    how: t("Jornada (J) > Criar > Ferramentas, na cidade. Escolha faca, picareta, machadinha ou foice. Material melhor só sai com ferramenta melhor, e ela nunca se perde.", "Journey (J) > Craft > Tools, in a city. Choose a knife, a pickaxe, a hatchet or a sickle. Better material only comes with a better tool, and you never lose it."),
    done: ({ progress }) => Object.values(progress.tools ?? {}).some((tier) => (tier ?? 0) > 0),
    prize: () => prize(60, { mana_potion: 3 }),
  },
  {
    id: "spell", open: { spells: true }, door: t("Abrir as magias", "Open the spells"),
    title: () => t("Suba uma magia de nível", "Raise a spell a level"),
    how: t("Magia sobe sozinha, de tanto ser usada na luta. Use a tecla 1 algumas vezes contra monstros. Em Magias (K) você vê quanto falta, e também escolhe a sua trilha: cada uma luta de um jeito.", "Spells rise by themselves, from being used in a fight. Use key 1 a few times on monsters. Spells (K) shows what is left, and there you also choose your trail: each one fights in its own way."),
    done: ({ progress }) => Object.values(progress.spells ?? {}).some((xp) => xp >= spellReached(2)),
    prize: () => prize(80, { health_potion: 3, mana_potion: 3 }),
  },
  {
    id: "task", open: { journey: "contracts" }, door: t("Ver as caçadas", "See the hunts"),
    title: () => t("Aceite uma tarefa de caça", "Take a hunting task"),
    how: t("Jornada (J) > Caça, na cidade. A tarefa mostra o prêmio antes, paga sozinha ao terminar, e a cada 5 vem uma peça para a sua classe.", "Journey (J) > Hunt, in a city. The task shows its prize first, pays by itself when done, and every fifth brings a piece for your calling."),
    done: ({ progress }) => Boolean(progress.contract) || progress.contractsDone > 0,
    prize: () => prize(100, { health_potion: 3 }),
  },
  {
    id: "tale", open: { journey: "story" }, door: t("Ver as missões", "See the quests"),
    title: () => t("Aceite a primeira missão", "Accept the first quest"),
    how: t("Fale com quem tem ! na cabeça. Os pontos dourados no chão levam até lá. O prêmio aparece antes de você aceitar.", "Talk to whoever has a ! overhead. The golden dots on the ground lead there. The prize is shown before you accept."),
    done: ({ progress }) => Object.keys(progress.story).length > 0,
    prize: (p) => { const cloth = Object.values(ITEMS).filter((item) => (item.kind === "armor" || item.kind === "legs") && (item.minLevel ?? 1) <= 5 && !equipBlock({ ...p, level: 5 }, item, "en")).sort((a, b) => Number(b.kind === "armor") - Number(a.kind === "armor") || (a.minLevel ?? 1) - (b.minLevel ?? 1))[0]; return prize(150, { ...(cloth ? { [cloth.id]: 1 } : {}), torch: 2 }); },
  },
];

/** The step in hand, or null for whoever has finished, skipped, or was here before there were any. */
export const firstStep = (player: PlayerState): Step | null => (player.progress.first === undefined ? null : FIRST_STEPS[player.progress.first] ?? null);

function hand(player: PlayerState, { gold, items, materials }: Prize, lang: Lang): PlayerState {
  let next = gold > 0 ? addGoldValue(player, gold) : player;
  for (const [id, qty] of Object.entries(items)) { const got = tryAddItem(next, ITEMS[id], qty, lang); next = got.taken >= qty ? got.player : putOnGround(got.player, id, qty - got.taken, got.player); }
  const pile = { ...next.progress.materials };
  for (const [id, qty] of Object.entries(materials) as [MaterialId, number][]) pile[id] = (pile[id] ?? 0) + qty;
  return { ...next, progress: { ...next.progress, materials: pile } };
}
export function prizeText({ gold, items, materials }: Prize, lang: Lang): string {
  const pt = lang === "pt";
  return [...(gold > 0 ? [`${gold}g`] : []), ...Object.entries(items).map(([id, qty]) => `${qty}x ${pt ? ITEMS[id].namePt : ITEMS[id].name}`), ...Object.entries(materials).map(([id, qty]) => `${qty}x ${pt ? MATERIALS[id as MaterialId].namePt : MATERIALS[id as MaterialId].name}`)].join(" · ");
}
/** Closes the step in hand if it is done, or all of them for whoever knows the way. */
export function nextStep(player: PlayerState, skip: boolean, lang: Lang): { player: PlayerState; message: string; done: boolean } {
  const pt = lang === "pt";
  const step = firstStep(player);
  if (!step) return { player, message: "", done: false };
  const at = (first: number): PlayerState => ({ ...player, progress: { ...player.progress, first } });
  if (skip) return { player: at(FIRST_STEPS.length), message: pt ? "Tutorial pulado. Boa caçada." : "Tutorial skipped. Good hunting.", done: true };
  if (!step.done(player)) return { player, message: "", done: false };
  const got = step.prize(player);
  const after = player.progress.first! + 1;
  const last = after >= FIRST_STEPS.length ? (pt ? " Você já sabe se virar." : " You know your way now.") : "";
  return { player: hand(at(after), got, lang), message: `${pt ? "Passo concluído! Você ganhou" : "Step done! You were given"}: ${prizeText(got, lang)}.${last}`, done: true };
}
/** What somebody just born finds in the bag. */
export function starterKit(player: PlayerState, lang: Lang): PlayerState {
  return { ...hand(player, prize(30, { ...(player.branch === "guardian" ? { wooden_shield: 1 } : {}), [gown(player).id]: 1, health_potion: 5, mana_potion: 3, torch: 2 }), lang), progress: { ...player.progress, first: 0 } };
}
