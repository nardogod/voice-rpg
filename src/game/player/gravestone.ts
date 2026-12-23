import { tryAddItem } from "./capacity";
import { chebyshev } from "../combat/combat";
import { ITEMS } from "../content/data";
import type { DeathDrop, GameState, Gravestone, InventoryEntry, Lang } from "../types";

export function dropsToStacks(drops: DeathDrop[]): InventoryEntry[] {
  const items: InventoryEntry[] = [];
  for (const drop of drops) {
    const item = ITEMS[drop.itemId];
    if (!item || drop.qty <= 0) continue;
    const existing = items.find((entry) => entry.item.id === item.id);
    if (existing) existing.qty += drop.qty;
    else items.push({ item, qty: drop.qty });
  }
  return items;
}

export function spawnGravestone(state: GameState, drops: DeathDrop[], diedAt = Date.now()): GameState {
  const items = dropsToStacks(drops);
  if (items.length === 0) return state;
  const stone: Gravestone = {
    id: `grave-${diedAt}-${state.player.x}-${state.player.y}-${state.gravestones.length}`,
    x: state.player.x,
    y: state.player.y,
    diedAt,
    items,
  };
  return { ...state, gravestones: [...(state.gravestones ?? []), stone] };
}

export function nearbyGravestone(state: GameState): Gravestone | null {
  const reachable = (state.gravestones ?? []).filter(
    (stone) => stone.items.length > 0 && chebyshev(state.player.x, state.player.y, stone.x, stone.y) <= 1,
  );
  if (reachable.length === 0) return null;
  reachable.sort(
    (a, b) =>
      chebyshev(state.player.x, state.player.y, a.x, a.y) - chebyshev(state.player.x, state.player.y, b.x, b.y),
  );
  return reachable[0];
}

export function recoverGravestone(
  state: GameState,
  lang: Lang,
): { ok: boolean; state: GameState; message: string } {
  if (state.player.dead) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Reviva antes de recuperar a lápide."
          : "RULE BLOCKED: Respawn before recovering a gravestone.",
    };
  }
  const stone = nearbyGravestone(state);
  if (!stone) {
    return {
      ok: false,
      state,
      message:
        lang === "pt"
          ? "REGRA BLOQUEADA: Chegue perto da sua lápide para recuperar os itens."
          : "RULE BLOCKED: Stand on or next to your gravestone to recover the items.",
    };
  }

  let player = state.player;
  const leftover: InventoryEntry[] = [];
  const taken: string[] = [];
  for (const stack of stone.items) {
    const result = tryAddItem(player, stack.item, stack.qty, lang);
    player = result.player;
    if (result.taken > 0) {
      const name = lang === "pt" ? stack.item.namePt : stack.item.name;
      taken.push(result.taken > 1 ? `${name} x${result.taken}` : name);
    }
    if (result.left > 0) leftover.push({ item: stack.item, qty: result.left });
  }

  const gravestones =
    leftover.length === 0
      ? state.gravestones.filter((entry) => entry.id !== stone.id)
      : state.gravestones.map((entry) => (entry.id === stone.id ? { ...entry, items: leftover } : entry));

  if (taken.length === 0) {
    return {
      ok: false,
      state: { ...state, player, gravestones },
      message:
        lang === "pt"
          ? "Capacidade cheia: os itens continuam na lápide até você abrir espaço."
          : "Cap is full: the items stay on the gravestone until you free space.",
    };
  }

  const recovered = taken.join(", ");
  const message =
    leftover.length === 0
      ? lang === "pt"
        ? `Você recuperou ${recovered} da lápide em (${stone.x}, ${stone.y}).`
        : `You recovered ${recovered} from the gravestone at (${stone.x}, ${stone.y}).`
      : lang === "pt"
        ? `Você recuperou ${recovered}. Alguns itens ficaram na lápide por falta de Cap.`
        : `You recovered ${recovered}. Some items stayed on the gravestone because Cap is full.`;

  return {
    ok: true,
    state: { ...state, player, gravestones },
    message,
  };
}
