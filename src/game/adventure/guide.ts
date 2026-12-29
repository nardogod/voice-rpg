import { GATHER_SPOTS, INITIAL_SPAWNS, MAP_H, MAP_W, MONSTERS, NPCS, inSight, isKeep, stairsAt } from "../content/data";
import { KING, OIL_QUEST, RIFTS, SLABS, STONE_DOORS, THINGS } from "../content/mysteries";
import { ISLES } from "./home";
import { hasOil, isSolved, knows, nameRead } from "./mysteries";
import { QUESTS, QUEST_ITEMS, STUDY_KILLS, canMeet, canStepOn, questById, questStatus, receiverOf, surgeErrand, wantedItems, type QuestDef } from "./story";
import type { NpcId } from "../content/world";
import type { Lang, MapMonster, PlayerState, QuestState } from "../types";

/**
 * Who is hunted for a quest, and the way to the next step of one of them. The arrow follows the quest
 * picked by the player (`progress.follow`) or, with none picked, the same one as the goal card.
 */
type Spot = { x: number; y: number };
export const FOLLOW_CONTRACT = "contract";
export const FOLLOW_OFF = "off";

const missing = (player: PlayerState, quest: QuestDef): string[] => Object.entries(quest.items).filter(([id, need]) => (player.progress.questItems[id] ?? 0) < need).map(([id]) => id);

/** Every creature that something asks for right now: "quest" for the story, errands and the hunt task, "goal" for the plain goals of the village. */
export function questPrey(player: PlayerState, quests: QuestState[]): Map<string, "quest" | "goal"> {
  const prey = new Map<string, "quest" | "goal">();
  for (const quest of quests) if (!quest.completed) for (const id of quest.targetIds) prey.set(id, "goal");
  for (const item of wantedItems(player)) for (const id of QUEST_ITEMS[item].from?.monsters ?? []) prey.set(id, "quest");
  if (player.progress.contract) prey.set(player.progress.contract.templateId, "quest");
  return prey;
}

/** What the arrow follows now: the hunt task, a quest, or nothing. */
export function followed(player: PlayerState): string | null {
  const { follow, contract } = player.progress;
  if (follow === FOLLOW_OFF) return null;
  if (follow === FOLLOW_CONTRACT && contract) return follow;
  const picked = follow ? questById(follow) : undefined;
  if (picked && ["active", "ready", "offer"].includes(questStatus(player, picked))) return picked.id;
  const surge = surgeErrand(player);
  if (surge && surge.status !== "active") return surge.quest.id;
  const ready = QUESTS.find((quest) => questStatus(player, quest) === "ready");
  if (ready && !contract) return ready.id;
  if (contract) return FOLLOW_CONTRACT;
  const active = QUESTS.filter((quest) => questStatus(player, quest) === "active").sort((a, b) => Number(b.level <= player.level) - Number(a.level <= player.level) || (a.chapter ?? 99) - (b.chapter ?? 99))[0];
  return (active ?? QUESTS.find((quest) => questStatus(player, quest) === "offer"))?.id ?? null;
}

/** Places that would move the followed quest on. */
function targets(player: PlayerState, monsters: MapMonster[]): Spot[] {
  const id = followed(player);
  if (!id) return [];
  // The living ones first; when all are down, the place where they come back.
  const beasts = (wanted: (templateId: string) => boolean): Spot[] => {
    const alive = monsters.filter((m) => m.hp > 0 && !isKeep(m.y) && wanted(m.templateId));
    return alive.length > 0 ? alive : INITIAL_SPAWNS.filter((spawn) => wanted(spawn.templateId));
  };
  const person = (npc: NpcId) => NPCS.filter((entry) => entry.id === npc);
  if (id === FOLLOW_CONTRACT) return beasts((beast) => beast === player.progress.contract!.templateId);
  const quest = questById(id)!;
  const status = questStatus(player, quest);
  if (status === "ready") return person(receiverOf(quest));
  if (status === "offer") return person(quest.giver);
  if (quest.secret) {
    // The unread slabs first, nearest by nearest, and then the throne.
    const unread = SLABS.filter((slab) => !nameRead(player).includes(slab.piece));
    return unread.length > 0 ? unread : monsters.some((m) => m.templateId === KING && m.hp > 0) ? beasts((beast) => beast === KING) : [RIFTS[0]];
  }
  const items = missing(player, quest);
  // Behind a door that is still shut: first the door.
  if (items.includes("bull_oath") && !isSolved(player, "pyramid")) {
    // One of the levers is rusted fast: before the door comes the oil, and before the oil whatever Zara asks for it.
    if (!hasOil(player)) {
      const oil = questById(OIL_QUEST)!;
      if (questStatus(player, oil) !== "active") return person(oil.giver);
      return missing(player, oil).flatMap((item) => beasts((beast) => QUEST_ITEMS[item].from!.monsters.includes(beast)));
    }
    if (!knows(player, "read:book_bull")) return THINGS.filter((thing) => thing.kind === "writing" && thing.id === "book_bull");
    return STONE_DOORS.filter((door) => door.mystery === "pyramid");
  }
  const found = items.flatMap((item) => [
    ...GATHER_SPOTS.filter((spot) => spot.itemId === item && !player.progress.gathered.includes(spot.id)),
    ...(QUEST_ITEMS[item].from ? beasts((beast) => QUEST_ITEMS[item].from!.monsters.includes(beast)) : []),
  ]);
  if (found.length > 0 || !quest.study) return found;
  return beasts((beast) => (player.progress.kills[beast] ?? 0) < STUDY_KILLS && MONSTERS[beast].level <= player.level + 1 && canMeet(player, beast));
}

export interface Way { target: Spot; steps: number; /** The first tiles of the way, as far as one can see. */ path: Spot[]; /** The first tile out of sight. */ exit?: Spot }

const PIERS = new Set(ISLES.map(({ pier }) => pier.y * MAP_W + pier.x));
/** The shortest walk to the nearest of these spots, stairs included. People stand on their tile: the way ends on it all the same. */
export function routeTo(player: PlayerState, spots: Spot[]): Spot[] | null {
  if (isKeep(player.y) || spots.length === 0) return null;
  const key = ({ x, y }: Spot) => y * MAP_W + x;
  const goals = new Set(spots.map(key));
  const start = key(player);
  const from = new Int32Array(MAP_W * MAP_H).fill(-1);
  from[start] = start;
  const queue = [start];
  let end = goals.has(start) ? start : -1;
  for (let i = 0; i < queue.length && end < 0; i += 1) {
    const [x, y] = [queue[i] % MAP_W, Math.floor(queue[i] / MAP_W)];
    for (const [nx, ny] of [[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]]) {
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const next = ny * MAP_W + nx;
      if (from[next] >= 0) continue;
      const goal = goals.has(next);
      if (!goal && !canStepOn(player, nx, ny)) continue;
      from[next] = queue[i];
      if (goal) { end = next; break; }
      const stairs = stairsAt(nx, ny);
      if (!stairs) {
        queue.push(next);
        // From one pier a ship reaches all the others.
        if (PIERS.has(next)) for (const pier of PIERS) if (from[pier] < 0) { from[pier] = next; queue.push(pier); }
        continue;
      }
      const landing = key(stairs);
      if (from[landing] >= 0) continue;
      from[landing] = next;
      if (goals.has(landing)) { end = landing; break; }
      queue.push(landing);
    }
  }
  if (end < 0) return null;
  const path: Spot[] = [];
  for (let at = end; at !== start; at = from[at]) path.unshift({ x: at % MAP_W, y: Math.floor(at / MAP_W) });
  return path;
}

/** The way to the next step of the followed quest. */
export function wayToQuest(player: PlayerState, monsters: MapMonster[]): Way | null {
  const all = routeTo(player, targets(player, monsters));
  if (!all) return null;
  const leaves = all.findIndex((spot) => !inSight(spot.x, spot.y, player.x, player.y));
  return { target: all[all.length - 1] ?? { x: player.x, y: player.y }, steps: all.length, ...(leaves < 0 ? { path: all } : { path: all.slice(0, leaves), exit: all[leaves] }) };
}

export function setFollow(player: PlayerState, follow: string | null, lang: Lang): { player: PlayerState; message: string } {
  const pt = lang === "pt";
  const { follow: _before, ...progress } = player.progress;
  const next = { ...player, progress: follow ? { ...progress, follow } : progress };
  const quest = follow ? questById(follow) : undefined;
  const message = follow === FOLLOW_OFF ? (pt ? "Seta de missão desligada." : "Quest arrow off.")
    : quest ? (pt ? `A seta agora segue: ${quest.title.pt}.` : `The arrow now follows: ${quest.title.en}.`)
    : follow === FOLLOW_CONTRACT ? (pt ? "A seta agora segue a tarefa de caça." : "The arrow now follows the hunt task.")
    : pt ? "Seta de missão ligada: ela segue o seu objetivo." : "Quest arrow on: it follows your goal.";
  return { player: next, message };
}
