import type { SharedWorld } from "../hooks/useSharedWorld";
import type { GameAction, GameState, Lang, LogEntry, MapMonster } from "../../game/types";
import type { NpcId } from "../../game/content/world";
import type { Feedback } from "../hooks/useFeedback";
import type { State } from "../hooks/useGameState";
import type { MonsterLife } from "../hooks/useMonsterLife";
import type { BattleHook } from "../hooks/useBattle";

/** What an action may reach outside the game state: effects on the map, timers and victories. */
export type ActionApp = State & Feedback & Pick<SharedWorld, "tellShow"> & MonsterLife & BattleHook;

/** One action being answered. A handler returns the next state and leaves here what to say about it. */
export interface ActionContext {
  readonly app: ActionApp;
  readonly curLang: Lang;
  prev: GameState;
  activeMonster: MapMonster | null;
  /** Read aloud when the action is over. */
  spoken: string;
  /** Somebody the player walked into. */
  bumped: NpcId | null;
  logId: number;
  addLog: (logs: LogEntry[], kind: LogEntry["kind"], text: string) => LogEntry[];
  /** Sounds wait until the state is settled. */
  queueSfx: (play: () => void) => void;
}

export type ActionOf<T extends GameAction["type"]> = Extract<GameAction, { type: T }>;

export function createContext(app: ActionApp, prev: GameState, curLang: Lang, queueSfx: ActionContext["queueSfx"]): ActionContext {
  const ctx: ActionContext = {
    app,
    curLang,
    prev,
    activeMonster: null,
    spoken: "",
    bumped: null,
    logId: prev.nextLogId,
    addLog: (logs, kind, text) => [{ id: ctx.logId++, kind, text }, ...logs].slice(0, 30),
    queueSfx,
  };
  return ctx;
}
