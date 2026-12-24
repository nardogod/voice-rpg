import { isCrawlMonster } from "../../game/adventure/crawl";
import { rally } from "../../game/combat/might";
import { nearbyPartyCount } from "../../game/online/party";
import type { MapMonster } from "../../game/types";
import type { ActionContext } from "./context";

/** When a fight starts: the monster grows to face the party around it, and the player hears what it is. */
export function callPack(ctx: ActionContext, monsters: MapMonster[], target: MapMonster): { monsters: MapMonster[]; foe: MapMonster; note: string } {
  const pt = ctx.curLang === "pt";
  const { partyRef, peersRef, playerIdRef } = ctx.app;
  const friends = partyRef.current.memberIds.filter((id) => id !== playerIdRef.current).flatMap((id) => (peersRef.current[id] ? [peersRef.current[id]] : []));
  const { x, y } = ctx.prev.player;
  // The player is beside it by now, wherever the step began.
  const people = Math.max(1, nearbyPartyCount({ id: playerIdRef.current, x, y }, friends, target));
  const foe = isCrawlMonster(target.uid) ? target : rally(target, friends.length > 0 ? people : 1);
  const notes = [
    foe.rare ? (pt ? "É uma versão rara: mais forte, e com o melhor prêmio dela garantido." : "It is a rare one: stronger, and sure to leave its best prize.") : "",
    (foe.pack ?? 1) > 1 ? (pt ? `Ele cresce para enfrentar ${foe.pack} do grupo.` : `It grows to face ${foe.pack} of the party.`) : "",
  ].filter(Boolean);
  return { monsters: foe === target ? monsters : monsters.map((monster) => (monster.uid === foe.uid ? foe : monster)), foe, note: notes.length > 0 ? ` ${notes.join(" ")}` : "" };
}
