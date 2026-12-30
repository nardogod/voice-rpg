import { SKINS } from "../content/looks";
import { bodyOf, gearOf } from "./lookGear";
import type { PlayerState } from "../types";

/**
 * A look at a skin in the world before anybody can have it: `?provar=sereia` in the address dresses the character of this
 * screen alone. Nothing is saved, nobody else sees it, and it changes no number.
 */
const NAMES: Record<string, string> = { brasas: "ember", lua: "moon", baile: "masque", espinhos: "thorn", aurora: "dawn", corsario: "corsair", inverno: "winter", praga: "plague", crepusculo: "dusk", andarilho: "nameless", caveira: "wizard", sereia: "abyss", tritao: "abyss", espelho: "wonder" };
const asked = typeof window === "undefined" ? "" : (new URLSearchParams(window.location?.search ?? "").get("provar") ?? "").toLowerCase();
const skin = SKINS.find(({ id }) => id === `skin_${NAMES[asked] ?? asked}`);
export function tried(player: PlayerState) {
  if (!skin) return null;
  const girl = asked === "sereia" || (asked !== "tritao" && Boolean(player.girl));
  return { gear: gearOf(skin, girl), body: bodyOf(skin, girl, player.tone), cape: 0, costume: skin.id };
}
