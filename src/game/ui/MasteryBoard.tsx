import { WEAR_SLOTS, type WearSlot } from "../battle/pieces";
import { SLOT_NAMES, makeOf, openPiece, pieceOf } from "../player/pieces";
import { PieceBoard } from "./PieceBoard";
import { useState } from "react";
import { nextStep, roadOf } from "../player/growth";
import { GrowthRoad } from "./GrowthRoad";
import { ItemIcon, MaterialIcon } from "../art/icons";
import { ITEMS } from "../content/data";
import { CRAFTS, CRAFT_IDS, craftSkill } from "../player/crafting";
import { MAX_TRADE_SKILL, TRADES, TRADE_IDS, tradeSkill } from "../player/gathering";
import { BOTH, LEGEND, MASTERIES, MAX_MASTERY, MILESTONES, chosenPerk, roadsOf, masteryName, isArm, masteryById, masteryOf, perksOf, trailIndex, perkText, piecesOn, STYLE_PIECES, wornMasteries, type Make } from "../player/mastery";
import { STYLES } from "../battle/arts";
import type { CraftId, Lang, MasteryId, MaterialId, PlayerState, TradeId } from "../types";

type NodeId = MasteryId | TradeId | CraftId | WearSlot;
interface Spot { id: NodeId; x: number; y: number; hub: number }

const SIZE = 100;
const HUBS: { pt: string; en: string; angle: number }[] = [
  { pt: "Armas", en: "Weapons", angle: -102 },
  { pt: "Armaduras", en: "Armour", angle: -8 },
  { pt: "Ofícios", en: "Crafts", angle: 117 },
];
const place = (angle: number, radius: number) => ({ x: SIZE / 2 + Math.cos((angle * Math.PI) / 180) * radius, y: SIZE / 2 + Math.sin((angle * Math.PI) / 180) * radius });
const fan = (ids: NodeId[], hub: number, from: number, to: number): Spot[] => ids.map((id, i) => ({ id, hub, ...place(from + ((to - from) * i) / Math.max(1, ids.length - 1), 42) }));
/** Only what this calling can wear: the weapons above, the clothes at the side. */
const BODY: MasteryId[] = ["plate", "leather", "cloth", "shield"];
const spread = (ids: NodeId[], hub: number, middle: number, step: number): Spot[] => ids.map((id, i) => ({ id, hub, ...place(middle + (i - (ids.length - 1) / 2) * step, 42) }));
const spotsFor = (player: PlayerState): Spot[] => [
  ...spread(roadsOf(player).filter((id) => !BODY.includes(id)), 0, -102, 36),
  // From the head down to the feet: the helmet, the clothes as a whole, the legs and the boots.
  ...spread(["head", ...roadsOf(player).filter((id) => BODY.includes(id)), "legs", "boots"], 1, -8, 21),
  ...fan([...CRAFT_IDS, ...TRADE_IDS], 2, 55, 179),
];
const TRADE_LOOK: Record<TradeId, MaterialId> = { mining: "ore", woodcutting: "wood", harvesting: "fiber", skinning: "hide", hunting: "claw" };
const CRAFT_LOOK: Record<CraftId, MaterialId> = { smithing: "ironbar", woodwork: "plank", tailoring: "linen", tanning: "leather", enchanting: "gem", alchemy: "venom" };
const isPiece = (id: NodeId): id is WearSlot => (WEAR_SLOTS as string[]).includes(id);
const PIECE_LOOK: Record<WearSlot, string> = { head: "leather_helmet", legs: "leather_legs", boots: "leather_boots" };
const isCraft = (id: NodeId): id is CraftId => (CRAFT_IDS as string[]).includes(id);
const isMastery = (id: NodeId): id is MasteryId => MASTERIES.some((entry) => entry.id === id);

/** Everything a character can grow in, on one board: what is worn shines, what waits for a choice blinks. */
export function MasteryBoard({ player, lang, focus, onPick, onWear }: { onWear: (slot: WearSlot, what: "power" | "gift", pick: number) => void; player: PlayerState; lang: Lang; focus?: string | null; onPick: (id: MasteryId, tier: number, pick: 0 | 1) => void }) {
  const pt = lang === "pt";
  const worn = wornMasteries(player);
  const SPOTS = spotsFor(player);
  const trail = STYLES[player.branch][lang][trailIndex(player)];
  const [picked, setPicked] = useState<NodeId>((SPOTS.find((spot) => spot.id === focus)?.id ?? worn.find((id) => SPOTS.some((spot) => spot.id === id))) ?? roadsOf(player)[0]);
  const state = (id: NodeId): { level: number; max: number; share: number; xp: number; next: number } => {
    if (isPiece(id)) { const now = pieceOf(player, id); return { ...now, max: MAX_MASTERY, share: now.next ? now.xp / now.next : 1 }; }
    const [now, max] = isMastery(id) ? [masteryOf(player, id), MAX_MASTERY] : isCraft(id) ? [craftSkill(player, id), MAX_TRADE_SKILL] : [tradeSkill(player, id as TradeId), MAX_TRADE_SKILL];
    return { ...now, max, share: now.next ? now.xp / now.next : 1 };
  };
  const waiting = (id: NodeId) => isPiece(id) ? openPiece(player, id) : isMastery(id) && MILESTONES.some((needs, tier) => masteryOf(player, id).level >= needs && masteryOf(player, id).level < (BOTH[tier] ?? Infinity) && chosenPerk(player, id, tier) === null);
  const nameOf = (id: NodeId): string => (isPiece(id) ? SLOT_NAMES[id][lang] : isMastery(id) ? masteryName(player, id, lang) : isCraft(id) ? CRAFTS[id][lang] : TRADES[id as TradeId][lang]);
  const hint = (id: NodeId, level: number) => { if (isPiece(id)) return `${nameOf(id)} ${level}`; const next = nextStep(roadOf(player, id, lang)); return `${nameOf(id)} ${level}${next ? `. ${pt ? "Próximo no nível" : "Next at level"} ${next.level}: ${next.opens[0].text}` : ""}`; };
  const lit = (id: NodeId) => (isPiece(id) ? makeOf(player, id) !== null : isMastery(id) && worn.includes(id));
  const icon = (id: NodeId, size: number) =>
    isPiece(id) ? <ItemIcon item={player.equipment[id] ?? ITEMS[PIECE_LOOK[id]]} size={size} /> : isMastery(id) ? <ItemIcon item={ITEMS[masteryById(id).item]} size={size} /> : isCraft(id) ? <MaterialIcon id={CRAFT_LOOK[id]} size={size} /> : <MaterialIcon id={TRADE_LOOK[id as TradeId]} size={size} />;
  const lower = (picked: Exclude<NodeId, WearSlot>) => {
  const road = roadOf(player, picked, lang);
  const ahead = nextStep(road);
  const now = state(picked);
  const how = isMastery(picked)
    ? ["plate", "leather", "cloth"].includes(picked)
      ? pt ? `Cada peça desse tipo treina a cada vitória; com ${STYLE_PIECES} o treino é completo. Você veste ${piecesOn(player)[picked as Make]} de 4.` : `Each piece of this kind trains with every victory; ${STYLE_PIECES} give the full training. You wear ${piecesOn(player)[picked as Make]} of 4.`
      : isArm(picked) ? (pt ? "Toda a experiência que você ganha nesta trilha conta aqui. Nas outras trilhas, não." : "All the experience you earn on this trail counts here. On the other trails it does not.") : pt ? "Aprende com cada vitória usando isso." : "Learns from each victory with it in hand."
    : isCraft(picked) ? (pt ? `Treina na oficina: ${CRAFTS[picked].makes.pt}.` : `Trains in the workshop: ${CRAFTS[picked].makes.en}.`)
    : picked === "hunting" ? (pt ? "Treina cumprindo tarefas do Mestre de Caça." : "Trains by doing the Hunt Master's tasks.")
    : picked === "skinning" ? (pt ? "Treina a cada fera derrubada." : "Trains with every beast that falls.")
    : pt ? "Treina coletando no mapa." : "Trains by gathering on the map.";

  return (
    <>
      <div className="journey-row mastery-detail">
        {icon(picked, 40)}
        <div className="journey-copy">
          <strong>{nameOf(picked)} · {pt ? "nível" : "level"} {now.level}/{now.max}</strong>
          <div className="bar-track"><div className="bar-fill bar-skill" style={{ width: `${Math.round(now.share * 100)}%` }} /></div>
          <span className="journey-reward">{now.next ? (pt ? `Faltam ${(now.next - now.xp).toLocaleString("pt-BR")} XP para o ${now.level + 1}` : `${(now.next - now.xp).toLocaleString("en")} XP to ${now.level + 1}`) : pt ? "Dominada" : "Mastered"} · {how}</span>
          <span className="growth-now" data-testid="growth-now"><b>{pt ? "Agora" : "Now"}</b> {road.now}</span>
          {now.next ? <span className="growth-now" data-testid="growth-each"><b>{pt ? "Cada nível" : "Each level"}</b> {road.each}</span> : null}
          {ahead ? <span className="growth-now"><b>{pt ? `Nível ${ahead.level}` : `Level ${ahead.level}`}</b> {ahead.opens[0].text}{ahead.opens.length > 1 ? (pt ? ` e mais ${ahead.opens.length - 1}` : ` and ${ahead.opens.length - 1} more`) : ""}</span> : null}
        </div>
      </div>
      {isMastery(picked) && picked !== "shield" ? <div className="mastery-trail" data-testid="mastery-trail">{pt ? "Bônus da trilha" : "Gifts of the trail"} <b>{trail}</b></div> : null}
      {isMastery(picked)
        ? <>
            <div className="mastery-line" aria-hidden="true">
              <i style={{ width: `${now.level}%` }} />
              {[...MILESTONES, ...BOTH, MAX_MASTERY].map((level) => <b key={level} className={now.level >= level ? "is-on" : undefined} style={{ left: `${level}%` }}>{level}</b>)}
            </div>
            {perksOf(player, picked).map((pair, tier) => {
              const open = now.level >= MILESTONES[tier];
              const pick = chosenPerk(player, picked, tier);
              const both = now.level >= (BOTH[tier] ?? Infinity);
              const legend = tier === BOTH.length && now.level >= MAX_MASTERY;
              return (
                <div key={tier} className={`mastery-tier${open ? "" : " is-locked"}`}>
                  <strong>{pt ? "Nível" : "Level"} {MILESTONES[tier]}</strong>
                  {pair.map((entry, i) => (
                    <button key={i} type="button" className={`btn btn-compact${both || pick === i ? " btn-primary" : ""}`} data-testid={`perk-${picked}-${tier}-${i}`} aria-pressed={both || pick === i} disabled={!open || both} onClick={() => onPick(picked, tier, i as 0 | 1)}>
                      {entry.name ? <b>{entry.name[lang]}</b> : null}
                      <span>{perkText(legend ? { ...entry, value: entry.value * LEGEND } : entry, lang)}</span>
                    </button>
                  ))}
                  <small className="mastery-later">
                    {tier < BOTH.length
                      ? both ? (pt ? "✓ Os dois valem juntos" : "✓ Both work together") : pt ? `No nível ${BOTH[tier]}, os dois valem juntos` : `At level ${BOTH[tier]}, both work together`
                      : legend ? (pt ? "✓ Lenda: vale metade a mais" : "✓ Legend: worth half as much again") : pt ? `No nível ${MAX_MASTERY}, vale metade a mais e dá o título de Lenda` : `At level ${MAX_MASTERY}, worth half as much again, with the title of Legend`}
                  </small>
                </div>
              );
            })}
          </>
        : <GrowthRoad key={picked} steps={road.steps} level={now.level} lang={lang} />}
      {isMastery(picked) ? <div className="faint">{worn.includes(picked) ? (pt ? "Em uso: os níveis e os bônus escolhidos estão valendo." : "In use: the levels and the gifts you picked are working.") : ["plate", "leather", "cloth"].includes(picked) ? (pt ? `Os níveis e os bônus passam a valer com ${STYLE_PIECES} peças desse tipo vestidas.` : `Levels and gifts start working with ${STYLE_PIECES} pieces of this kind on.`) : pt ? "Níveis e bônus só valem enquanto você usa esse equipamento." : "Levels and gifts only work while you wear this gear."}</div> : null}
    </>
  );
  };

  return (
    <div className="mastery" data-testid="mastery-board">
      <div className="mastery-board">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          {HUBS.map((hub) => { const at = place(hub.angle, 19); return <line key={hub.en} x1={SIZE / 2} y1={SIZE / 2} x2={at.x} y2={at.y} />; })}
          {SPOTS.map((spot) => { const from = place(HUBS[spot.hub].angle, 19); return <line key={spot.id} className={lit(spot.id) ? "is-worn" : undefined} x1={from.x} y1={from.y} x2={spot.x} y2={spot.y} />; })}
        </svg>
        <div className="mastery-core" style={{ left: "50%", top: "50%" }}><small>{pt ? "Nível" : "Level"}</small><strong>{player.level}</strong></div>
        {HUBS.map((hub) => { const at = place(hub.angle, 19); return <span key={hub.en} className="mastery-hub" style={{ left: `${at.x}%`, top: `${at.y}%` }}>{hub[lang]}</span>; })}
        {SPOTS.map((spot) => {
          const { level, max, share } = state(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              className={`mastery-node${lit(spot.id) ? " is-worn" : ""}${picked === spot.id ? " is-picked" : ""}${waiting(spot.id) ? " is-waiting" : ""}${isMastery(spot.id) ? "" : isPiece(spot.id) ? " is-piece" : " is-small"}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--share": `${Math.round((level >= max ? 1 : share) * 360)}deg` } as React.CSSProperties}
              data-testid={`mastery-${spot.id}`}
              title={hint(spot.id, level)}
              aria-label={`${nameOf(spot.id)}, ${pt ? "nível" : "level"} ${level}`}
              onClick={() => setPicked(spot.id)}
            >
              <span>{icon(spot.id, isMastery(spot.id) || isPiece(spot.id) ? 26 : 22)}</span>
              <b>{level}</b>
            </button>
          );
        })}
      </div>
      {isPiece(picked) ? <PieceBoard slot={picked} player={player} lang={lang} onChoose={onWear} /> : lower(picked)}
    </div>
  );
}
