import type { LogEntry } from "../../game/types";
import type { App } from "../useGame";

/** What happened. */
export function LogPanel({ app }: { app: App }) {
  const { lang, game } = app;

  return (
    <div className="panel">
      <div className="log-title">
        {lang === "pt" ? "NARRADOR & MOTOR DE REGRAS" : "NARRATOR & RULE ENGINE LOG"}
      </div>
      {game.logs.slice(0, 6).map((entry: LogEntry) => {
        const cls =
          entry.kind === "blocked"
            ? "log-line log-blocked"
            : entry.kind === "loot"
              ? "log-line log-loot"
              : entry.kind === "combat"
                ? "log-line log-combat"
                : "log-line log-other";
        return (
          <div key={entry.id} className={cls}>
            {entry.text}
          </div>
        );
      })}
    </div>
  );
}
