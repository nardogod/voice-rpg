import { useEffect } from "react";
import { BRANCHES, MONSTERS, VOCATIONS } from "../../game/content/data";
import { getZoneAt, isCityZone } from "../../game/helpers";
import { activeLight } from "../../game/player/light";
import { foeIntent } from "../../game/combat/monsterTurn";
import type { MapMonster } from "../../game/types";
import type { State } from "./useGameState";

/** Values the screen derives from the game on every render. */
export function useScene(app: State) {
  const { game, lang, hudContainer, setHudContainer } = app;

  const intent = foeIntent(game.effects, lang);
  const voc = VOCATIONS[game.player.vocation];
  const branch = BRANCHES[game.player.branch];
  const activeMonster = game.activeMonsterUid
    ? (game.monsters.find((m: MapMonster) => m.uid === game.activeMonsterUid) ?? null)
    : null;
  const activeMonsterTpl = activeMonster ? MONSTERS[activeMonster.templateId] : null;
  const currentZone = getZoneAt(game.player.x, game.player.y);
  const inVillage = isCityZone(game.player.x, game.player.y);
  const light = activeLight(game.player, Date.now());

  useEffect(() => {
    if (!inVillage && hudContainer === "depot") {
      setHudContainer("bag");
    }
  }, [inVillage, hudContainer]);

  const hpPct = Math.round((game.player.hp / game.player.maxHp) * 100);
  const mpPct = Math.round((game.player.mana / game.player.maxMana) * 100);
  const xpPct = Math.round((game.player.xp / game.player.nextXp) * 100);

  return {
    voc,
    branch,
    currentZone,
    hpPct,
    mpPct,
    xpPct,
    activeMonster,
    activeMonsterTpl,
    intent,
    inVillage,
    light,
  };
}

export type Scene = ReturnType<typeof useScene>;
