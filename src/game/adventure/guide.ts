import { GATHER_SPOTS, INITIAL_SPAWNS, MAP_H, MAP_W, MONSTERS, NPCS, inSight, isKeep, stairsAt } from "../content/data";
import { BEHIND, NAME_ALONE, SWARM, floorsWith, type TombDoor } from "../content/tombs";
import { ALTARS, FAR_THINGS, KING, OIL_QUEST, RIFTS, SLABS, STONE_DOORS, THINGS } from "../content/mysteries";
import { CRAWL_LIST } from "./crawl";
import { ISLES } from "./home";
import { hasOil, isSolved, isSpent, knows, nameRead } from "./mysteries";
import { RITE, RITE_AT, atRite, QUESTS, QUEST_ITEMS, STUDY_KILLS, canMeet, canStepOn, questById, questStatus, receiverOf, surgeErrand, wantedItems, type QuestDef } from "./story";
import type { NpcId } from "../content/world";
import type { Lang, MapMonster, PlayerState, QuestState } from "../types";

/**
 * Who is hunted for a quest, and the way to the next step of one of them. The arrow follows the quest
 * picked by the player (`progress.follow`) or, with none picked, the same one as the goal card.
 */
type Spot = { x: number; y: number };
export const FOLLOW_CONTRACT = "contract";
export const FOLLOW_OFF = "off";
/** A creature picked in the bestiary or among the hunts: the arrow leads to the nearest of its kind, one after the other. */
const BEAST = "beast:";
export const trackOf = (templateId: string): string => BEAST + templateId;
export const trackedBeast = (player: PlayerState): string | null => { const { follow } = player.progress; const id = follow?.startsWith(BEAST) ? follow.slice(BEAST.length) : ""; return id in MONSTERS ? id : null; };
/** Where its kind lives; for those of a dungeon with a key, its door. */
export function hauntsOf(templateId: string): Spot[] {
  const open = INITIAL_SPAWNS.filter((spawn) => spawn.templateId === templateId && !isKeep(spawn.y));
  return open.length > 0 ? open : CRAWL_LIST.filter(({ spawns }) => spawns.some((spawn) => spawn.templateId === templateId)).map(({ door }) => door);
}

const missing = (player: PlayerState, quest: QuestDef): string[] => Object.entries(quest.items).filter(([id, need]) => (player.progress.questItems[id] ?? 0) < need).map(([id]) => id);

/** Every creature that something asks for right now: "quest" for the story, errands and the hunt task, "goal" for the plain goals of the village. */
export function questPrey(player: PlayerState, quests: QuestState[]): Map<string, "quest" | "goal"> {
  const prey = new Map<string, "quest" | "goal">();
  for (const quest of quests) if (!quest.completed) for (const id of quest.targetIds) prey.set(id, "goal");
  for (const item of wantedItems(player)) for (const id of QUEST_ITEMS[item].from?.monsters ?? []) prey.set(id, "quest");
  if (player.progress.contract) prey.set(player.progress.contract.templateId, "quest");
  const tracked = trackedBeast(player);
  if (tracked) prey.set(tracked, "quest");
  return prey;
}

/** What the arrow follows now: the hunt task, a quest, or nothing. */
export function followed(player: PlayerState): string | null {
  const { follow, contract } = player.progress;
  if (follow === FOLLOW_OFF) return null;
  if (follow === FOLLOW_CONTRACT && contract) return follow;
  if (trackedBeast(player)) return follow!;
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
  // In the Necropolis whoever is behind a shut door is not the next step: what opens the door is.
  const opens = (door: TombDoor): Spot[] => {
    const still = (what: string) => FAR_THINGS.filter((thing) => thing.what === what && !isSpent(player, thing));
    if (door === "light") return still("mirror");
    if (door === "water") return still("sluice");
    if (door === "queens") return ALTARS.filter((altar) => !isSpent(player, altar));
    if (door === "scarabs") return beasts((beast) => beast === SWARM.kinds[0]);
    if (!player.progress.kills[NAME_ALONE]) return barred(NAME_ALONE) ?? beasts((beast) => beast === NAME_ALONE);
    return still("feather").length > 0 ? still("feather") : still("scale");
  };
  const barred = (beast: string): Spot[] | null => { const floors = floorsWith(beast); if (floors.length === 0 || floors.some((floor) => BEHIND[floor].every((door) => isSolved(player, door)))) return null; return opens(BEHIND[floors[0]].find((door) => !isSolved(player, door))!); };
  const tracked = trackedBeast(player);
  if (tracked && barred(tracked)) return barred(tracked)!;
  if (tracked) { const alive = monsters.filter((m) => m.hp > 0 && !isKeep(m.y) && m.templateId === tracked); return alive.length > 0 ? alive : hauntsOf(tracked); }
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
  if (atRite(player) && id === RITE) return [RITE_AT];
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
  const shut = items.flatMap((item) => (QUEST_ITEMS[item].from?.monsters ?? []).flatMap((beast) => barred(beast) ?? []));
  if (shut.length > 0) return shut;
  const found = items.flatMap((item) => [
    ...GATHER_SPOTS.filter((spot) => spot.itemId === item && !player.progress.gathered.includes(spot.id)),
    ...(QUEST_ITEMS[item].from ? beasts((beast) => QUEST_ITEMS[item].from!.monsters.includes(beast)) : []),
  ]);
  if (found.length > 0 || !quest.study) return found;
  return beasts((beast) => (player.progress.kills[beast] ?? 0) < STUDY_KILLS && MONSTERS[beast].level <= player.level + 1 && canMeet(player, beast));
}

export interface Way { target: Spot; steps: number; /** The first tiles of the way, as far as one can see. */ path: Spot[]; /** The first tile out of sight. */ exit?: Spot; /** All of it, for the maps. */ all?: Spot[] }

const PIERS = new Set(ISLES.map(({ pier }) => pier.y * MAP_W + pier.x));
const keyOf = ({ x, y }: Spot) => y * MAP_W + x;
const spotOf = (key: number): Spot => ({ x: key % MAP_W, y: Math.floor(key / MAP_W) });
/**
 * A search over the whole map that can be put down and taken up again: far goals mean hundreds of thousands of tiles,
 * and nobody should feel that in their feet. `run` works for so many milliseconds and says whether it is over.
 */
class Search {
  readonly start: number;
  private from = new Int32Array(MAP_W * MAP_H).fill(-1);
  private queue: number[];
  private at = 0;
  private goals: Set<number>;
  private end = -1;
  private player: PlayerState;
  constructor(player: PlayerState, spots: Spot[]) {
    this.player = player;
    this.goals = new Set(spots.map(keyOf));
    this.start = keyOf(player);
    this.from[this.start] = this.start;
    this.queue = [this.start];
    if (this.goals.has(this.start)) this.end = this.start;
  }
  run(ms = Infinity, most = Infinity): boolean {
    const { from, queue, goals, player } = this;
    const until = ms === Infinity ? Infinity : performance.now() + ms;
    for (; this.at < queue.length && this.end < 0; this.at += 1) {
      if (this.at >= most) return true;
      if (this.at % 256 === 255 && this.at !== this.stopped && performance.now() > until) { this.stopped = this.at; return false; }
      const here = queue[this.at];
      const [x, y] = [here % MAP_W, Math.floor(here / MAP_W)];
      for (let side = 0; side < 4; side += 1) {
        const [nx, ny] = [x + (side === 1 ? 1 : side === 3 ? -1 : 0), y + (side === 0 ? -1 : side === 2 ? 1 : 0)];
        if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
        const next = ny * MAP_W + nx;
        if (from[next] >= 0) continue;
        const goal = goals.has(next);
        if (!goal && !canStepOn(player, nx, ny)) continue;
        from[next] = here;
        if (goal) { this.end = next; break; }
        const stairs = stairsAt(nx, ny);
        if (!stairs) {
          queue.push(next);
          // From one pier a ship reaches all the others.
          if (PIERS.has(next)) for (const pier of PIERS) if (from[pier] < 0) { from[pier] = next; queue.push(pier); }
          continue;
        }
        const landing = keyOf(stairs);
        if (from[landing] >= 0) continue;
        from[landing] = next;
        if (goals.has(landing)) { this.end = landing; break; }
        queue.push(landing);
      }
    }
    return true;
  }
  private stopped = -1;
  /** The way found, without the first tile. */
  path(): Spot[] | null {
    if (this.end < 0) return null;
    const path: Spot[] = [];
    for (let at = this.end; at !== this.start; at = this.from[at]) path.push(spotOf(at));
    return path.reverse();
  }
}
/** The shortest walk to the nearest of these spots, stairs included. People stand on their tile: the way ends on it all the same. */
export function routeTo(player: PlayerState, spots: Spot[]): Spot[] | null {
  if (isKeep(player.y) || spots.length === 0) return null;
  const search = new Search(player, spots);
  search.run();
  return search.path();
}
const wayAlong = (player: PlayerState, all: Spot[]): Way => {
  const leaves = all.findIndex((spot) => !inSight(spot.x, spot.y, player.x, player.y));
  return { target: all[all.length - 1] ?? { x: player.x, y: player.y }, steps: all.length, all, ...(leaves < 0 ? { path: all } : { path: all.slice(0, leaves), exit: all[leaves] }) };
};

/** The way to the next step of the followed quest, worked out on the spot. */
export function wayToQuest(player: PlayerState, monsters: MapMonster[]): Way | null {
  const all = routeTo(player, targets(player, monsters));
  return all && wayAlong(player, all);
}

/** What is followed and how far it has come: when it changes, so does the place to go. It only moves with the progress. */
let errand: { progress: PlayerState["progress"]; level: number; xp: number; id: string } | null = null;
function errandOf(player: PlayerState): string {
  if (errand?.progress === player.progress && errand.level === player.level && errand.xp === player.xp) return errand.id;
  const id = followed(player);
  const quest = id ? questById(id) : undefined;
  const { contract } = player.progress;
  errand = { progress: player.progress, level: player.level, xp: player.xp, id: `${id}:${id === FOLLOW_CONTRACT ? contract?.templateId : ""}:${quest ? `${questStatus(player, quest)}:${missing(player, quest)}` : ""}` };
  return errand.id;
}

/** What is shown between one search and the next: the way last found, walked along as the character walks. */
let kept: { who: string; id: string; /** From the tile of the character on. */ all: Spot[] | null; at: number; look: number } | null = null;
let search: { work: Search; who: string; id: string } | null = null;
/** So much of a frame may go into looking for the way. */
const SHARE_MS = 2.5;
/** The same way for whoever draws, sixty times a second: it follows the steps along what is known, and looks again a little at a time. */
export function guideWay(player: PlayerState, monsters: MapMonster[], who = "", now = performance.now()): Way | null {
  if (isKeep(player.y)) return null;
  const here = keyOf(player);
  const id = errandOf(player);
  if (kept && (kept.id !== id || kept.who !== who)) kept = null;
  if (search && (search.id !== id || search.who !== who)) search = null;
  if (search?.work.run(SHARE_MS)) {
    const path = search.work.path();
    kept = { who, id, all: path && [spotOf(search.work.start), ...path], at: now, look: now };
    search = null;
  }
  let lost = false;
  if (kept?.all) {
    const seat = kept.all.findIndex((spot) => keyOf(spot) === here);
    if (seat > 0) kept.all = kept.all.slice(seat);
    else if (seat < 0) {
      // A few steps beside it: back to it by the shortest way. Farther off, it is looked for anew.
      const back = new Search(player, kept.all.slice(0, 40));
      back.run(Infinity, 500);
      const join = back.path();
      lost = true;
      if (join) { const last = join[join.length - 1] ?? player; kept.all = [spotOf(here), ...join, ...kept.all.slice(kept.all.findIndex((spot) => keyOf(spot) === keyOf(last)) + 1)]; }
    }
  }
  // What is near moves and matters; what is far can wait.
  const patience = !kept ? 0 : !kept.all ? 10_000 : kept.all.length < 40 ? 700 : 6000;
  if (!search && (!kept || lost || now - kept.at > patience)) { if (!kept || now - kept.look > 250 || !lost) { const spots = targets(player, monsters); if (spots.length > 0) search = { work: new Search(player, spots), who, id }; else kept = { who, id, all: null, at: now, look: now }; if (kept) kept.look = now; } }
  if (search && !kept && search.work.run(SHARE_MS)) return guideWay(player, monsters, who, now);
  return kept?.all ? wayAlong(player, kept.all.slice(1)) : null;
}

export function setFollow(player: PlayerState, follow: string | null, lang: Lang): { player: PlayerState; message: string } {
  const pt = lang === "pt";
  const { follow: _before, ...progress } = player.progress;
  const next = { ...player, progress: follow ? { ...progress, follow } : progress };
  const quest = follow ? questById(follow) : undefined;
  const beast = trackedBeast(next);
  const message = follow === FOLLOW_OFF ? (pt ? "Trilha de pontos desligada." : "Dotted trail off.")
    : beast ? (pt ? `Rastreando: ${player.progress.kills[beast] ? MONSTERS[beast].namePt : "criatura desconhecida"}. Siga os pontos dourados.` : `Tracking: ${player.progress.kills[beast] ? MONSTERS[beast].name : "unknown creature"}. Follow the golden dots.`)
    : quest ? (pt ? `Os pontos no chão agora levam a: ${quest.title.pt}.` : `The dots on the ground now lead to: ${quest.title.en}.`)
    : follow === FOLLOW_CONTRACT ? (pt ? "A seta agora segue a tarefa de caça." : "The arrow now follows the hunt task.")
    : pt ? "Seta de missão ligada: ela segue o seu objetivo." : "Quest arrow on: it follows your goal.";
  return { player: next, message };
}
