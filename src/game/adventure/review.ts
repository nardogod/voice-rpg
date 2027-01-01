import { MATERIALS } from "../player/progress";
import { HUNT_STYLES, SHARDS_PER_RARE, TOP_LEVEL, dungeonById } from "./dungeons";
import type { HuntReport, Lang } from "../types";

/**
 * What to make of a journey: what went well, what did not and why, and the one thing worth changing next time.
 * Only what the game really knows is said: the odds it was sent with, the potions, the room in the bag.
 */
export interface Review { mood: "great" | "good" | "hard" | "bad" | "none"; title: string; good: string[]; bad: string[]; tip: string }

const list = (parts: string[], pt: boolean) => parts.filter(Boolean).join(pt ? " e " : " and ");
export function reviewOf(report: HuntReport, lang: Lang, level = report.own ?? 1): Review {
  const pt = lang === "pt";
  const say = (a: string, b: string) => (pt ? a : b);
  const num = (value: number, digits = 0) => value.toLocaleString(pt ? "pt-BR" : "en", { maximumFractionDigits: digits });
  if (report.runs === 0) return { mood: "none", title: say("Ainda não terminou nenhuma masmorra", "No dungeon finished yet"), good: [], bad: [], tip: "" };
  const { runs, wins, dryRuns } = report;
  const lost = runs - wins;
  const share = wins / runs;
  const mood = lost === 0 ? "great" : share >= 0.75 ? "good" : share >= 0.4 ? "hard" : "bad";
  const title = { great: say("Deu tudo certo", "All went well"), good: say("Foi bem, com alguns tropeços", "It went well, with a few stumbles"), hard: say("Foi difícil", "It was hard going"), bad: say("Deu ruim", "It went badly") }[mood];
  const rare = MATERIALS[dungeonById(report.dungeon).rare][pt ? "namePt" : "name"];

  const good: string[] = [];
  if (wins > 0) good.push(say(`Venceu ${wins} de ${runs}`, `Cleared ${wins} of ${runs}`) + (report.expected !== undefined ? say(`. O esperado era ${num(report.expected, 1)}`, `. ${num(report.expected, 1)} were to be expected`) : ""));
  if (report.levels > 0) good.push(say(`Subiu ${report.levels} ${report.levels > 1 ? "níveis" : "nível"}`, `Rose ${report.levels} level${report.levels > 1 ? "s" : ""}`));
  else if ((report.xpShare ?? 0) >= 0.005) good.push(say(`Ganhou ${num(report.xpShare! * 100)}% de um nível`, `Gained ${num(report.xpShare! * 100)}% of a level`));
  if (report.rareDropped > 0) good.push(say(`Achou ${report.rareDropped} ${rare}, que é raro`, `Found ${report.rareDropped} ${rare}, which is rare`));
  if (report.rareJoined > 0) good.push(say(`Juntou fragmentos e fez ${report.rareJoined} ${rare}`, `Joined shards into ${report.rareJoined} ${rare}`));

  const bad: string[] = [];
  const lostDry = [...(report.trail ?? "")].filter((mark, i) => mark === "l" && report.dryTrail?.[i] === "1").length;
  if (lost > 0) bad.push(say(`Perdeu ${lost}, e cada derrota traz só 20% do prêmio`, `Lost ${lost}, and a defeat brings only 20% of the prize`) + (lostDry > 0 ? say(`. ${lostDry === lost ? (lost > 1 ? "Todas" : "Foi") : lostDry} sem poções`, `. ${lostDry === lost ? (lost > 1 ? "All of them" : "It was") : lostDry} without potions`) : ""));
  if (dryRuns > 0) {
    const from = (report.dryTrail ?? "").indexOf("1") + 1;
    const fell = report.chance !== undefined && report.chanceDry !== undefined && report.chanceDry < report.chance;
    bad.push((from > 1 ? say(`As poções acabaram na ${from}ª masmorra`, `The potions ran out at dungeon ${from}`) : say("Foi sem poções suficientes", "It went without enough potions")) + (fell ? say(`, e a chance caiu de ${report.chance}% para ${report.chanceDry}%`, `, and the odds fell from ${report.chance}% to ${report.chanceDry}%`) : ""));
  }
  if (report.goldLeft > 0) bad.push(say(`${num(report.goldLeft)} de ouro ficaram para trás: bolsa cheia`, `${num(report.goldLeft)} gold stayed behind: the bag was full`));
  if (lost > 0 && dryRuns === 0 && (report.chance ?? 0) >= 85) bad.push(say(`Foi azar: a chance era de ${report.chance}% em cada uma`, `It was bad luck: the odds were ${report.chance}% in each`));

  const sent = report.level ?? dungeonById(report.dungeon).level;
  const needs = report.needs ? list([report.needs.health > 0 ? say(`${report.needs.health} poções de vida`, `${report.needs.health} health potions`) : "", report.needs.mana > 0 ? say(`${report.needs.mana} de mana`, `${report.needs.mana} mana potions`) : ""], pt) : "";
  const safer = report.style === "defensive" ? "" : say(` ou lute no ${HUNT_STYLES.defensive.pt}`, ` or fight ${HUNT_STYLES.defensive.en}`);
  const tip = dryRuns > 0 && needs && (report.chanceDry ?? 0) < (report.chance ?? 0) ? say(`Para ${report.asked} h neste plano, leve ${needs}.`, `For ${report.asked} h on this plan, take ${needs}.`)
    : (report.chance ?? share * 100) < 75 ? say(`O nível ${sent} está alto para você. Baixe um pouco${safer}.`, `Level ${sent} is high for you. Lower it a little${safer}.`)
    : report.goldLeft > 0 ? say("Esvazie a bolsa no Depot antes de enviar.", "Empty the bag at the Depot before you send it.")
    : lost === 0 && (report.chance ?? 0) >= 90 && sent < Math.min(TOP_LEVEL, level + 5) ? say(`Está fácil: experimente o nível ${Math.min(level + 5, sent + 2)}. Mais alto paga mais.`, `It is easy: try level ${Math.min(level + 5, sent + 2)}. Higher pays more.`)
    : report.shards >= SHARDS_PER_RARE - 5 ? say(`Faltam só ${SHARDS_PER_RARE - report.shards} fragmentos para ${rare}. Vale repetir.`, `Only ${SHARDS_PER_RARE - report.shards} shards to go for ${rare}. Worth another go.`)
    : say("O plano está bom. Pode repetir.", "The plan is sound. Send it again.");
  return { mood, title, good, bad, tip };
}
