import type { LogEntry } from "../../game/types";
import { useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** What happened. */
export function LogPanel({ app }: { app: App }) {
  const { lang, game } = app;
  const wide = useWide();

  return (
    <div className="panel log-panel" data-testid="log">
      <div className="log-title">
        {lang === "pt" ? "NARRADOR & MOTOR DE REGRAS" : "NARRATOR & RULE ENGINE LOG"}
      </div>
      {game.logs.slice(0, wide ? 30 : 6).map((entry: LogEntry) => {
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
