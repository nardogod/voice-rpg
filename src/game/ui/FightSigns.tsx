import { ACT_WORDS, SHELL_BLOWS, CHANT_SHARE } from "../battle/acts";
import type { CSSProperties } from "react";
import { battleOf } from "../battle/state";
import { GIFTS_OF, dotsOf } from "../battle/gifts";
import type { GameState, Lang } from "../types";

/** What the boss is up to and what to do about it, and the dots that lead to the gift of the calling. */
export function FightSigns({ game, lang }: { game: GameState; lang: Lang }) {
  const pt = lang === "pt";
  const now = Date.now();
  const battle = battleOf(game);
  if (game.player.dead) return null;
  const found = Object.entries(battle.foes).find(([, mind]) => mind.act);
  const act = found?.[1].act;
  const boss = found && game.monsters.find((monster) => monster.uid === found[0]);
  const words = act && ACT_WORDS[act.kind][lang];
  const left = !act || !boss ? 0
    : act.kind === "shell" ? act.left / SHELL_BLOWS
    : act.kind === "chant" ? 1 - (act.left - boss.hp) / (boss.maxHp * CHANT_SHARE)
    : (act.until - now) / Math.max(1, act.until - act.from);
  const time = act ? Math.max(0, Math.ceil((act.until - now) / 1000)) : 0;
  const gift = GIFTS_OF[game.player.branch];
  const n = dotsOf(battle.dots, now);
  const fired = (battle.dots?.at ?? 0) > now - 1200;
  return (
    <>
      {act && boss && words ? (
        <div className={`act-sign is-${act.kind}`} data-testid="act-sign" role="status">
          <strong>{words[0]}</strong>
          <span>{words[1]}</span>
          <div className="act-track"><i style={{ width: `${Math.max(0, Math.min(1, left)) * 100}%` }} /></div>
          <small>{act.kind === "shell" ? (pt ? `Faltam ${Math.max(0, act.left)} golpes · ${time} s` : `${Math.max(0, act.left)} blows left · ${time} s`) : `${time} s`}</small>
        </div>
      ) : null}
      {n >= 1 || fired ? (
        <div className={`beat${fired ? " is-peak" : ""}`} data-testid="gift" title={`${gift.names[lang]}: ${gift.rule[lang]}`} style={{ "--gift": gift.color } as CSSProperties}>
          <b>{fired ? `${gift.names[lang]}!` : gift.names[lang]}</b>
          <span className="beat-pips">{Array.from({ length: gift.need }, (_, i) => <em key={i} className={fired || i < n ? "is-lit" : ""} />)}</span>
        </div>
      ) : null}
    </>
  );
}
