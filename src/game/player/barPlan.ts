import type { BarPlan, Lang } from "../types";

/** What a saved bar may hold. Apart from hotbar.ts, so that reading a save asks for nothing else. */
export const ROW = 10;
export const SLOTS = ROW * 2;
export const DEFAULT_KEYS = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "f10", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
/** Walking, typing and the windows: no slot may take these. */
export const TAKEN: Record<string, Record<Lang, string>> = {
  ...Object.fromEntries(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].map((key) => [key, { pt: "andar", en: "walking" }])),
  enter: { pt: "escrever", en: "typing" }, escape: { pt: "fechar janelas", en: "closing windows" }, tab: { pt: "trocar de alvo", en: "the next target" }, " ": { pt: "atacar e bater no ritmo", en: "attacking and striking" },
  c: { pt: "escolher um amigo", en: "choosing a friend" }, r: { pt: "seguir o amigo", en: "following the friend" }, v: { pt: "a Bolsa", en: "the Bag" },
  j: { pt: "a Jornada", en: "the Journey" }, k: { pt: "as Habilidades", en: "the Skills" }, i: { pt: "os Itens", en: "the Items" }, b: { pt: "o Bestiário", en: "the Bestiary" }, m: { pt: "o Mapa", en: "the Map" }, l: { pt: "conversar", en: "talking" }, h: { pt: "a Caça AFK", en: "the AFK Hunt" },
  f11: { pt: "a tela cheia do navegador", en: "the full screen of the browser" }, f12: { pt: "o navegador", en: "the browser" },
};

export function sanitizeBar(raw: unknown): BarPlan | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { slots, keys, off } = raw as Partial<Record<keyof BarPlan, unknown>>;
  if (!Array.isArray(slots) || slots.length !== SLOTS || !Array.isArray(keys) || keys.length !== SLOTS) return undefined;
  const known = (entry: unknown): entry is string => typeof entry === "string" && /^(?:art:[0-8]|rare:[0-2]|staff:[a-z]{1,12}|tool:(?:hp|mp|torch|chase|guard|aim|veil|surge)|cast:[a-z0-9_]{1,30})$/.test(entry);
  const seen = new Set<string>();
  const once = (entry: unknown): entry is string => known(entry) && !seen.has(entry) && Boolean(seen.add(entry));
  const good = keys.every((key) => typeof key === "string" && key.length > 0 && key.length < 20 && !(key.replace("shift+", "") in TAKEN)) && new Set(keys).size === SLOTS;
  return { slots: slots.map((entry) => (once(entry) ? entry : null)), keys: good ? (keys as string[]) : DEFAULT_KEYS, off: (Array.isArray(off) ? off : []).filter(once) };
}
