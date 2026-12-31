import { WEAR_ARTS } from "../battle/pieces";
import { ARTS, SPECIALS, artsOf, VITA, variantOf, type Art } from "../battle/arts";
import { BEAST_ARTS } from "../battle/beastArts";
import { soundKey } from "./powerWords";
import type { BranchId } from "../types";

/** What speech recognition writes instead of a name, where the sound alone is not close enough. */
const HEARD: Record<string, string[]> = {
  Vita: ["vida", "fita", "evita", "cura", "curar", "heal"], Titan: ["titã", "titans"], Lumen: ["lume", "lúmen", "human"], Égide: ["egidio", "agile", "e gide"], Rubra: ["rubro", "ruby"],
  Flama: ["fama", "chama", "flame", "bola de fogo", "fireball"], Fulgor: ["fulgo", "vulgar"], Vórtex: ["vortice", "vortex"], Cicuta: ["sicuta", "secuta"], Umbra: ["ombra", "um bra", "sombra"], Anátema: ["anatema", "ana tema"],
  Gêmeo: ["gemeos", "gemea"], Cronos: ["chronos", "quronos"], Leviatã: ["leviata", "leviathan"], Draco: ["drago", "dragon"], Lupus: ["lupos", "lopes"], Instinto: ["instintos", "extinto", "distinto"], Quimera: ["quimeira", "chimera"], Corvos: ["corvo"],
  Nexus: ["nexo", "lexus"], Sagita: ["sagitta", "sagitario", "sagita"], Trinca: ["trinta"], Presa: ["pressa"], Bote: ["bot", "boti"], Leque: ["lek", "leck"], Zênite: ["zenit", "senite"],
  Oráculo: ["oracle"], Faísca: ["fa isca"], Juízo: ["juizo"], Fênix: ["fenix", "phoenix"], Ceifa: ["seifa", "safe"], Flora: ["flor"], Gume: ["gumes", "gome", "volume"], Fenda: ["fendas", "tenda", "venda"], Pacto: ["impacto"],
};
function apart(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** The spell of this calling that was said, whether it is on the bar or not. Loose: close enough will do, once nothing else fits. */
export function hearArt(text: string, branch: BranchId, loose = false): Art | null {
  const said = text.trim().replace(/\s+(?:ii|dois|two|2)$/i, "").replace(/^(?:lan[cç]ar|conjurar|usar|cast|use)\s+/i, "");
  const words = said.split(/\s+/).filter(Boolean);
  if (words.length === 0 || words.length > 3) return null;
  const list = [...artsOf(branch), VITA, ...(branch === "naturalist" ? BEAST_ARTS : []), ...WEAR_ARTS, ...SPECIALS.flatMap(({ art }) => (art.branch && art.branch !== branch ? [] : [ARTS[variantOf(art.id, branch)]]))];
  const heard = [said, ...(words.every((word) => soundKey(word) === soundKey(words[0])) ? [words[0]] : [])].map(soundKey);
  const exact = list.find((art) => [art.name, ...(HEARD[art.name] ?? [])].some((name) => heard.includes(soundKey(name))));
  if (exact || !loose || words.length > 1) return exact ?? null;
  const [key] = heard;
  const near = list.map((art) => ({ art, off: apart(key, soundKey(art.name)), size: soundKey(art.name).length })).filter(({ off, size }) => size >= 5 && off <= (size >= 7 ? 2 : 1)).sort((a, b) => a.off - b.off);
  return near.length > 0 && (near.length === 1 || near[0].off < near[1].off) ? near[0].art : null;
}
