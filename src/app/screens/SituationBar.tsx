import { rousedOf } from "../../game/combat/area";
import { actionsPerTurn } from "../../game/combat/combat";
import { elementTips } from "../../game/combat/elements";
import { nearbyGravestone } from "../../game/player/gravestone";
import { threatColor } from "../../game/player/progress";
import { npcNear } from "../../game/adventure/story";
import type { App } from "../useGame";

/** The fight, or what is around. */
export function SituationBar({ app }: { app: App }) {
  const { peers, activeMonster, activeMonsterTpl, intent, inVillage, game, lang, runAction, openTalk } = app;

  const aim = activeMonster ? game.player.run?.targets?.[activeMonster.uid] : undefined;

  return (
    <div className={`situation-bar${activeMonster && !game.player.dead ? " combat-bar" : ""}`} data-testid="situation-bar">
      {game.player.dead ? (
        <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "respawn" })}>
          {lang === "pt" ? "Reviver na Fonte" : "Respawn at Fountain"}
        </button>
      ) : activeMonster && activeMonsterTpl ? (
        <>
          <strong>
            {lang === "pt" ? activeMonsterTpl.namePt : activeMonsterTpl.name}{" "}
            <span style={{ color: threatColor(activeMonsterTpl.level, game.player.level) }}>
              {lang === "pt" ? "Nv" : "Lv"} {activeMonsterTpl.level}
            </span>
          </strong>
          <span className="muted">
            HP {activeMonster.hp}/{activeMonster.maxHp} ·{" "}
            {aim ? (
              <strong className={aim === "me" ? "foe-heavy" : "foe-intent"} data-testid="aim">
                {lang === "pt" ? "Mira" : "After"}: {aim === "me" ? (lang === "pt" ? "VOCÊ" : "YOU") : (peers[aim]?.name ?? "?")} ·{" "}
              </strong>
            ) : null}
            {intent ? (
              <strong className={game.effects.foeCharge > 0 ? "foe-heavy" : "foe-intent"}>{intent}</strong>
            ) : (
              elementTips(activeMonster.templateId, lang)
            )}
          </span>
          {rousedOf(game).length > 0 ? <strong className="foe-heavy" data-testid="roused">+{rousedOf(game).length} {lang === "pt" ? "na luta" : "in the fight"}</strong> : null}
          <strong className="combat-actions">
            {lang === "pt" ? "Ações" : "Actions"} {game.combatTurn?.actionsLeft ?? actionsPerTurn(game.player)}/{actionsPerTurn(game.player)}
            {game.combatTurn?.autoAttack ? " · AUTO" : ""}
          </strong>
        </>
      ) : nearbyGravestone(game) ? (
        <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "recover_gravestone" })}>
          {lang === "pt" ? "Recuperar Lápide" : "Recover Gravestone"}
        </button>
      ) : npcNear(game.player.x, game.player.y) ? (
        <button type="button" className="btn btn-primary" data-testid="talk-button" onClick={() => openTalk(npcNear(game.player.x, game.player.y)!.id)}>
          {lang === "pt" ? `Falar com ${npcNear(game.player.x, game.player.y)!.namePt}` : `Talk to ${npcNear(game.player.x, game.player.y)!.name}`}
        </button>
      ) : (
        <span className="muted">
          {inVillage
            ? lang === "pt"
              ? game.player.progress.home === "mirage" ? "Miragem. Os portões ficam a norte, sul e oeste." : "Vila Segura. Saia pelo leste para caçar."
              : game.player.progress.home === "mirage" ? "Mirage. The gates are north, south and west." : "Safe Village. Leave by the east to hunt."
            : lang === "pt"
              ? "Ande até um monstro para lutar."
              : "Walk up to a monster to fight."}
        </span>
      )}
    </div>
  );
}
