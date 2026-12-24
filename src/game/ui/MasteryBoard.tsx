import { useState } from "react";
import { ItemIcon, MaterialIcon } from "../art/icons";
import { SkillIcon } from "../art/spellIcons";
import { ITEMS } from "../content/data";
import { MAX_TRADE, tradeLevel } from "../player/crafting";
import { MAX_TRADE_SKILL, TRADES, TRADE_IDS, tradeSkill } from "../player/gathering";
import { MASTERIES, MAX_MASTERY, MILESTONES, chosenPerk, masteryById, masteryOf, perkText, wornMasteries } from "../player/mastery";
import type { Lang, MasteryId, MaterialId, PlayerState, TradeId } from "../types";

type NodeId = MasteryId | TradeId | "workshop" | "magic";
interface Spot { id: NodeId; x: number; y: number; hub: number }

const SIZE = 100;
const HUBS: { pt: string; en: string; angle: number }[] = [
  { pt: "Armas", en: "Weapons", angle: -90 },
  { pt: "Armaduras", en: "Armour", angle: 28 },
  { pt: "Ofícios", en: "Crafts", angle: 152 },
];
const place = (angle: number, radius: number) => ({ x: SIZE / 2 + Math.cos((angle * Math.PI) / 180) * radius, y: SIZE / 2 + Math.sin((angle * Math.PI) / 180) * radius });
const fan = (ids: NodeId[], hub: number, from: number, to: number): Spot[] => ids.map((id, i) => ({ id, hub, ...place(from + ((to - from) * i) / Math.max(1, ids.length - 1), 42) }));
const SPOTS: Spot[] = [
  ...fan(["sword", "axe", "club", "dagger", "bow", "spear", "wand", "rod"], 0, -160, -20),
  ...fan(["plate", "leather", "cloth", "shield"], 1, 2, 62),
  ...fan([...TRADE_IDS, "workshop"], 2, 84, 178),
];
const TRADE_LOOK: Record<TradeId, MaterialId> = { mining: "ore", woodcutting: "wood", harvesting: "fiber", skinning: "hide", hunting: "claw" };
const isMastery = (id: NodeId): id is MasteryId => MASTERIES.some((entry) => entry.id === id);

/** Everything a character can grow in, on one board: what is worn shines, what waits for a choice blinks. */
export function MasteryBoard({ player, lang, onPick }: { player: PlayerState; lang: Lang; onPick: (id: MasteryId, tier: number, pick: 0 | 1) => void }) {
  const pt = lang === "pt";
  const worn = wornMasteries(player);
  const [picked, setPicked] = useState<NodeId>(worn[0] ?? "sword");
  const state = (id: NodeId): { level: number; max: number; share: number; xp: number; next: number } => {
    const [now, max] = isMastery(id) ? [masteryOf(player, id), MAX_MASTERY] : id === "workshop" ? [tradeLevel(player), MAX_TRADE] : [tradeSkill(player, id as TradeId), MAX_TRADE_SKILL];
    return { ...now, max, share: now.next ? now.xp / now.next : 1 };
  };
  const waiting = (id: NodeId) => isMastery(id) && MILESTONES.some((needs, tier) => masteryOf(player, id).level >= needs && chosenPerk(player, id, tier) === null);
  const nameOf = (id: NodeId) => (isMastery(id) ? masteryById(id)[lang] : id === "workshop" ? (pt ? "Oficina" : "Workshop") : TRADES[id as TradeId][lang]);
  const icon = (id: NodeId, size: number) =>
    isMastery(id) ? <ItemIcon item={ITEMS[masteryById(id).item]} size={size} /> : id === "workshop" ? <SkillIcon skillId="club" size={size} /> : <MaterialIcon id={TRADE_LOOK[id as TradeId]} size={size} />;
  const now = state(picked);
  const how = isMastery(picked)
    ? ["plate", "leather", "cloth"].includes(picked)
      ? pt ? "Aprende com cada vitória usando 3 peças ou mais desse tipo." : "Learns from each victory with 3 or more pieces of this kind on."
      : pt ? "Aprende com cada vitória usando isso." : "Learns from each victory with it in hand."
    : picked === "workshop" ? (pt ? "Treina criando itens." : "Trains by crafting.")
    : picked === "hunting" ? (pt ? "Treina cumprindo tarefas do Mestre de Caça." : "Trains by doing the Hunt Master's tasks.")
    : picked === "skinning" ? (pt ? "Treina a cada fera derrubada." : "Trains with every beast that falls.")
    : pt ? "Treina coletando no mapa." : "Trains by gathering on the map.";

  return (
    <div className="mastery" data-testid="mastery-board">
      <div className="mastery-board">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          {HUBS.map((hub) => { const at = place(hub.angle, 19); return <line key={hub.en} x1={SIZE / 2} y1={SIZE / 2} x2={at.x} y2={at.y} />; })}
          {SPOTS.map((spot) => { const from = place(HUBS[spot.hub].angle, 19); return <line key={spot.id} className={isMastery(spot.id) && worn.includes(spot.id) ? "is-worn" : undefined} x1={from.x} y1={from.y} x2={spot.x} y2={spot.y} />; })}
        </svg>
        <div className="mastery-core" style={{ left: "50%", top: "50%" }}><small>{pt ? "Nível" : "Level"}</small><strong>{player.level}</strong></div>
        {HUBS.map((hub) => { const at = place(hub.angle, 19); return <span key={hub.en} className="mastery-hub" style={{ left: `${at.x}%`, top: `${at.y}%` }}>{hub[lang]}</span>; })}
        {SPOTS.map((spot) => {
          const { level, max, share } = state(spot.id);
          return (
            <button
              key={spot.id}
              type="button"
              className={`mastery-node${isMastery(spot.id) && worn.includes(spot.id) ? " is-worn" : ""}${picked === spot.id ? " is-picked" : ""}${waiting(spot.id) ? " is-waiting" : ""}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, "--share": `${Math.round((level >= max ? 1 : share) * 360)}deg` } as React.CSSProperties}
              data-testid={`mastery-${spot.id}`}
              title={`${nameOf(spot.id)} ${level}`}
              aria-label={`${nameOf(spot.id)}, ${pt ? "nível" : "level"} ${level}`}
              onClick={() => setPicked(spot.id)}
            >
              <span>{icon(spot.id, 26)}</span>
              <b>{level}</b>
            </button>
          );
        })}
      </div>
      <div className="journey-row mastery-detail">
        {icon(picked, 40)}
        <div className="journey-copy">
          <strong>{nameOf(picked)} · {pt ? "nível" : "level"} {now.level}/{now.max}</strong>
          <div className="bar-track"><div className="bar-fill bar-skill" style={{ width: `${Math.round(now.share * 100)}%` }} /></div>
          <span className="journey-reward">{now.next ? `${now.xp}/${now.next} XP` : pt ? "Dominada" : "Mastered"} · {how}</span>
        </div>
      </div>
      {isMastery(picked)
        ? masteryById(picked).perks.map((pair, tier) => {
            const open = now.level >= MILESTONES[tier];
            const pick = chosenPerk(player, picked, tier);
            return (
              <div key={tier} className={`mastery-tier${open ? "" : " is-locked"}`}>
                <strong>{pt ? "Nível" : "Level"} {MILESTONES[tier]}</strong>
                {pair.map((entry, i) => (
                  <button key={entry.kind} type="button" className={`btn btn-compact${pick === i ? " btn-primary" : ""}`} data-testid={`perk-${picked}-${tier}-${i}`} aria-pressed={pick === i} disabled={!open} onClick={() => onPick(picked, tier, i as 0 | 1)}>
                    {perkText(entry, lang)}
                  </button>
                ))}
              </div>
            );
          })
        : null}
      {isMastery(picked) ? <div className="faint">{worn.includes(picked) ? (pt ? "Em uso: os bônus escolhidos estão valendo." : "In use: the gifts you picked are working.") : pt ? "Os bônus só valem enquanto você usa esse equipamento." : "The gifts only work while you wear this gear."}</div> : null}
    </div>
  );
}
