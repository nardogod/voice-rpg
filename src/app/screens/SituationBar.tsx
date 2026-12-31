import { KIN_FORCE, kinOf, levelFor } from "../../game/combat/might";
import { deedText, handDeed } from "../deeds";
import { isGone } from "../../game/adventure/story";
import { getZoneAt, getZoneName } from "../../game/helpers";
import { battleOf } from "../../game/battle/state";
import { temperLine } from "../../game/battle/temper";
import { elementTips } from "../../game/combat/elements";
import { nearbyGravestone } from "../../game/player/gravestone";
import { threatColor } from "../../game/player/progress";
import { npcNear } from "../../game/adventure/story";
import { MonsterPicture } from "../../game/art/icons";
import type { App } from "../useGame";

/** The fight, or what is around. */
export function SituationBar({ app }: { app: App }) {
  const { peers, activeMonster, activeMonsterTpl, inVillage, game, lang, runAction, openTalk } = app;

  const aim = activeMonster ? game.player.run?.targets?.[activeMonster.uid] : undefined;

  const others = Object.keys(battleOf(game).foes).filter((uid) => uid !== game.activeMonsterUid).length;

  return (
    <div className={`situation-bar${activeMonster && !game.player.dead ? " combat-bar" : ""}`} data-testid="situation-bar">
      {game.player.dead ? (
        <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "respawn" })}>
          {lang === "pt" ? "Reviver na Fonte" : "Respawn at Fountain"}
        </button>
      ) : activeMonster && activeMonsterTpl ? (
        <>
          <span className="foe-face"><MonsterPicture id={activeMonster.templateId} size={28} /></span>
          <strong>
            {lang === "pt" ? activeMonsterTpl.namePt : activeMonsterTpl.name}{" "}
            <span style={{ color: threatColor(levelFor(game.player.level, activeMonster), game.player.level) }}>
              {lang === "pt" ? "Nv" : "Lv"} {levelFor(game.player.level, activeMonster)}
            </span>
          </strong>
          <span className="foe-life" role="img" aria-label={`HP ${activeMonster.hp}/${activeMonster.maxHp}`}>
            <i style={{ width: `${Math.max(0, Math.min(100, (activeMonster.hp / activeMonster.maxHp) * 100))}%` }} />
            <b>{activeMonster.hp}/{activeMonster.maxHp}</b>
          </span>
          <span className="muted">
            {aim ? (
              <strong className={aim === "me" ? "foe-heavy" : "foe-intent"} data-testid="aim">
                {lang === "pt" ? "Mira" : "After"}: {aim === "me" ? (lang === "pt" ? "VOCÊ" : "YOU") : (peers[aim]?.name ?? "?")} ·{" "}
              </strong>
            ) : null}
            {kinOf(activeMonster) ? <strong className="foe-heavy" data-testid="kin">{lang === "pt" ? "Em bando" : "In a band"}: +{KIN_FORCE * 100}% {lang === "pt" ? "de força" : "strength"} · </strong> : null}
            {temperLine(activeMonster.templateId, lang)} · {elementTips(activeMonster.templateId, lang)}
          </span>
          {others > 0 ? <strong className="foe-heavy" data-testid="roused">+{others} {lang === "pt" ? "na luta" : "in the fight"}</strong> : null}
        </>
      ) : nearbyGravestone(game) ? (
        <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "recover_gravestone" })}>
          {lang === "pt" ? "Recuperar Lápide" : "Recover Gravestone"}
        </button>
      ) : handDeed(game) ? (
        <button type="button" className="btn btn-primary" data-testid="deed-button" onClick={() => runAction(handDeed(game)!)}>
          {deedText(game, lang)} <span className="deed-key">{lang === "pt" ? "Espaço" : "Space"}</span>
        </button>
      ) : npcNear(game.player.x, game.player.y) ? (
        <button type="button" className="btn btn-primary" data-testid="talk-button" onClick={() => openTalk(npcNear(game.player.x, game.player.y)!.id)}>
          {isGone(game.player, npcNear(game.player.x, game.player.y)!.id) ? (lang === "pt" ? "Olhar a cadeira vazia" : "Look at the empty chair") : lang === "pt" ? `Falar com ${npcNear(game.player.x, game.player.y)!.namePt}` : `Talk to ${npcNear(game.player.x, game.player.y)!.name}`}
        </button>
      ) : (
        <span className="muted">
          {inVillage
            ? lang === "pt"
              ? `${getZoneName(getZoneAt(game.player.x, game.player.y), "pt")}. Aqui dentro ninguém ataca você.`
              : `${getZoneName(getZoneAt(game.player.x, game.player.y), "en")}. Nobody attacks you in here.`
            : lang === "pt"
              ? "Toque em um monstro ou aperte Tab para lutar."
              : "Click a monster or press Tab to fight."}
        </span>
      )}
    </div>
  );
}
