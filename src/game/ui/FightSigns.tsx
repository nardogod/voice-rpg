import { ACT_WORDS, SHELL_BLOWS, CHANT_SHARE } from "../battle/acts";
import { BREATH } from "../battle/engine";
import { battleOf } from "../battle/state";
import { BEAT_EARLY, BEAT_LATE, CHAIN_MS, CLIMAX, chainOf } from "../battle/tempo";
import type { GameState, Lang } from "../types";

/** What the boss is up to and what to do about it, and the chain of spells on the beat. */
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
  const n = chainOf(battle.tempo, now);
  const whole = BREATH + BEAT_LATE;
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
      {n >= 1 ? (
        <div className={`beat${battle.tempo?.peak ? " is-peak" : ""}`} data-testid="beat" title={pt ? "Lance a próxima magia quando a luz chegar na parte dourada" : "Cast the next spell when the light reaches the golden part"}>
          <b>{battle.tempo?.peak && battle.tempo.until - CHAIN_MS + 1500 > now ? (pt ? "CLÍMAX" : "CLIMAX") : `x${n}`}</b>
          <div className="beat-track">
            <u style={{ left: `${((BREATH - BEAT_EARLY) / whole) * 100}%` }} />
            <i key={battle.breath} style={{ animationDuration: `${whole}ms`, animationDelay: `${Math.min(0, battle.breath - BREATH - now)}ms` }} />
          </div>
          <span className="beat-pips">{Array.from({ length: CLIMAX }, (_, i) => <em key={i} className={i < n ? "is-lit" : ""} />)}</span>
        </div>
      ) : null}
    </>
  );
}
