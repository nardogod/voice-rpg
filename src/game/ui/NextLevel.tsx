import { nextLevel } from "../player/nextLevel";
import type { Lang, PlayerState, SkillId } from "../types";

/** What the character does now, and what it will do one level on: the numbers of the fight, side by side. */
export function NextLevel({ player, what, lang }: { player: PlayerState; what: SkillId | "level"; lang: Lang }) {
  const pt = lang === "pt";
  return (
    <table className="next-level" data-testid={`next-${what}`}>
      <thead><tr><th /><th>{pt ? "Agora" : "Now"}</th><th /><th>{pt ? "Nível" : "Level"} {(what === "level" ? player.level : player.skills[what].level) + 1}</th></tr></thead>
      <tbody>
        {nextLevel(player, what, lang).map(({ id, label, now, then }) => <tr key={id} className={now === then ? "is-same" : ""}><td>{label}</td><td>{now}</td><td aria-hidden="true">→</td><td><strong>{then}</strong></td></tr>)}
      </tbody>
    </table>
  );
}
