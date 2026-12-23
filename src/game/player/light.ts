import type { ItemDef, Lang, LightState, PlayerState, SpellDef, TileType } from "../types";

/**
 * Day, night and the lights a character can carry. The clock is the real one, so everybody online
 * shares the same sky. Pure rules: lighting.ts does the painting.
 */
export const DAY_MS = 24 * 60_000;
const DUSK_FROM = 0.54;
const NIGHT_FROM = 0.63;
const DAWN_FROM = 0.9;

/** 1 at full day, 0 in the middle of the night. */
export function daylight(now: number): number {
  const t = (now % DAY_MS) / DAY_MS;
  if (t < DUSK_FROM) return 1;
  if (t < NIGHT_FROM) return 1 - (t - DUSK_FROM) / (NIGHT_FROM - DUSK_FROM);
  if (t < DAWN_FROM) return 0;
  return (t - DAWN_FROM) / (1 - DAWN_FROM);
}

export function skyName(now: number, lang: Lang): string {
  const light = daylight(now);
  const pt = lang === "pt";
  if (light === 1) return pt ? "Dia" : "Day";
  if (light === 0) return pt ? "Noite" : "Night";
  return (now % DAY_MS) / DAY_MS < NIGHT_FROM ? (pt ? "Entardecer" : "Dusk") : pt ? "Amanhecer" : "Dawn";
}

const UNDERGROUND: TileType[] = ["cave_floor", "cave_wall", "crypt_floor", "crawl_gate", "tomb", "lava"];
export const isUnderground = (tile: TileType) => UNDERGROUND.includes(tile);

/** How well one can see on a tile that no lamp reaches, from 0 to 1. */
export function ambientLight(tile: TileType, now: number): number {
  return isUnderground(tile) ? 0.3 : 0.32 + 0.68 * daylight(now);
}

export const DARK_BELOW = 0.55;

export function activeLight(player: Pick<PlayerState, "light">, now: number): LightState | null {
  return player.light && player.light.until > now ? player.light : null;
}

/** A weaker light never replaces a stronger one; the same light starts over. */
export function lightUp(player: PlayerState, source: NonNullable<ItemDef["light"]>, kind: LightState["kind"], now: number): PlayerState | null {
  const current = activeLight(player, now);
  if (current && current.radius > source.radius) return null;
  return { ...player, light: { radius: source.radius, kind, until: now + source.minutes * 60_000 } };
}

export function minutesLeft(light: LightState, now: number): number {
  return Math.max(1, Math.ceil((light.until - now) / 60_000));
}

export function sanitizeLight(raw: unknown, now = Date.now()): LightState | null {
  const row = raw as Partial<LightState> | null | undefined;
  if (!row || typeof row !== "object") return null;
  const radius = Number(row.radius);
  const until = Number(row.until);
  if (!(radius >= 1 && radius <= 12) || !(until > now)) return null;
  return { radius, until: Math.min(until, now + 60 * 60_000), kind: row.kind === "torch" ? "torch" : "spell" };
}

export function lightMessage(name: string, spell: SpellDef | null, minutes: number, ok: boolean, lang: Lang): string {
  const cost = spell ? ` (-${spell.manaCost} MP)` : "";
  if (lang === "pt") return ok ? `${name}${cost} ilumina o caminho por ${minutes} minutos.` : `Você já tem uma luz mais forte que ${name}.`;
  return ok ? `${name}${cost} lights the way for ${minutes} minutes.` : `You already carry a stronger light than ${name}.`;
}
