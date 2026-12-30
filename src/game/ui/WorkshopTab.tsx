import { useState, type ReactNode } from "react";
import { ItemIcon, MaterialIcon } from "../art/icons";
import { ITEMS } from "../content/data";
import { LINES, LINE_IDS, TIER_NEEDS, TOOLS, TOOL_HIDE, TOOL_SPEED } from "../content/tiers";
import { goldFromStacks } from "../player/coins";
import {
  CRAFTS, CRAFT_IDS, REFINE_XP, canCraft, craftTimes, canMakeTool, canRefine, craftSkill, hasQuality, nextTool, qualityOdds, recipesFor, refining, salvage, toolName, toolTier, type Recipe,
} from "../player/crafting";
import { TRADES, tradeSkill } from "../player/gathering";
import { ownedMaterial } from "../player/materials";
import { MATERIALS, forgeLevel, forgedName, powerName } from "../player/progress";
import { masteryBlock } from "../combat/weapons";
import { trailName } from "../player/calling";
import { BooksBench, WingsBench } from "./MagicBenches";
import type { CraftId, GameAction, ItemDef, Lang, MaterialId, PlayerState } from "../types";

type Pile = Partial<Record<MaterialId, number>>;

/** What something costs, with names: a phone has no pointer to rest on an icon. */
export function Price({ player, lang, cost }: { player: PlayerState; lang: Lang; cost: { gold: number; materials: Pile } }) {
  const pt = lang === "pt";
  return (
    <span className="journey-reward">
      <span className={goldFromStacks(player.inventory) < cost.gold ? "is-missing" : undefined}>{cost.gold}g</span>
      {(Object.entries(cost.materials) as [MaterialId, number][]).map(([id, qty]) => {
        const have = ownedMaterial(player, id);
        return (
          <span key={id} className={have < qty ? "is-missing" : undefined} title={pt ? MATERIALS[id].fromPt : MATERIALS[id].from}>
            <MaterialIcon id={id} size={18} /> {MATERIALS[id][pt ? "namePt" : "name"]} {have}/{qty}
          </span>
        );
      })}
    </span>
  );
}

/** How many times to make it: one at a time with the buttons, by hand, or all there is material for. */
function Batch({ entry, most, times, lang, onTimes, onOk, onCancel }: { entry: Recipe; most: number; times: number; lang: Lang; onTimes: (times: number) => void; onOk: (times: number) => void; onCancel: () => void }) {
  const pt = lang === "pt";
  const set = (value: number) => onTimes(Math.max(1, Math.min(most, Math.floor(value) || 1)));
  return (
    <form className="batch" data-testid="batch" ref={(form) => { if (form && !form.dataset.shown) { form.dataset.shown = "1"; form.scrollIntoView({ block: "nearest" }); } }} onSubmit={(event) => { event.preventDefault(); onOk(times); }}>
      <span>{pt ? `Quantas vezes? (até ${most})` : `How many times? (up to ${most})`}</span>
      <span className="batch-row">
        <button type="button" className="btn btn-compact" aria-label={pt ? "Menos" : "Less"} disabled={times <= 1} onClick={() => set(times - 1)}>−</button>
        <input type="number" inputMode="numeric" min={1} max={most} value={times} data-testid="batch-times" aria-label={pt ? "Quantidade" : "Quantity"} autoFocus onFocus={(event) => event.target.select()} onKeyDown={(event) => event.stopPropagation()} onChange={(event) => set(Number(event.target.value))} />
        <button type="button" className="btn btn-compact" aria-label={pt ? "Mais" : "More"} data-testid="batch-more" disabled={times >= most} onClick={() => set(times + 1)}>+</button>
        <button type="button" className="btn btn-compact" data-testid="batch-most" onClick={() => set(most)}>{pt ? "Máximo" : "Most"}</button>
      </span>
      <span className="journey-reward">{pt ? "Faz" : "Makes"} {entry.qty * times} · {entry.gold * times}g{(Object.entries(entry.materials) as [MaterialId, number][]).map(([id, qty]) => ` · ${qty * times} ${MATERIALS[id][pt ? "namePt" : "name"]}`).join("")} · +{entry.xp * times} XP</span>
      <span className="batch-row">
        <button type="submit" className="btn btn-primary btn-compact" data-testid="batch-ok">OK</button>
        <button type="button" className="btn btn-compact" onClick={onCancel}>{pt ? "Cancelar" : "Cancel"}</button>
      </span>
    </form>
  );
}

type Bench = "refine" | "make" | "books" | "wings" | "tools" | "apart";
const BENCHES: { id: Bench; pt: string; en: string }[] = [
  { id: "make", pt: "Peças", en: "Pieces" },
  { id: "refine", pt: "Refinar", en: "Refine" },
  { id: "books", pt: "Livros de magia", en: "Spell books" },
  { id: "wings", pt: "Asas", en: "Wings" },
  { id: "tools", pt: "Ferramentas", en: "Tools" },
  { id: "apart", pt: "Desmontar", en: "Take apart" },
];

/** The craft the workshop opens on, when somebody sends one there for it. */
export const startAt: { craft: CraftId | null } = { craft: null };
/** The workshop: raw material is refined, refined material becomes gear and tools, and old gear goes back to material. */
export function WorkshopTab({ player, lang, inVillage, stats, onAction }: { player: PlayerState; lang: Lang; inVillage: boolean; stats: (item: ItemDef) => string; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const [bench, setBench] = useState<Bench>("make");
  const [batch, setBatch] = useState<{ id: string; times: number } | null>(null);
  const recipes = recipesFor(player);
  const mine = new Set(recipes.map((entry) => entry.craft));
  const [craft, setCraft] = useState<CraftId>(() => { const { craft: wanted } = startAt; startAt.craft = null; return wanted ?? recipes.find((entry) => ITEMS[entry.itemId].kind === "weapon")?.craft ?? "enchanting"; });

  const row = (key: string, icon: ReactNode, title: string, body: ReactNode, buttons: ReactNode, far = false) => (
    <div key={key} className={`journey-row${far ? " is-far" : ""}`} data-testid={key}>
      {icon}
      <div className="journey-copy">
        <strong>{title}</strong>
        {body}
      </div>
      {buttons}
    </div>
  );
  /** The crafts as buttons with their level: they are both the menu and the progress. */
  const crafts = (ids: CraftId[]) => (
    <div className="craft-picks">
      {ids.map((id) => {
        const { level, xp, next } = craftSkill(player, id);
        return (
          <button key={id} type="button" className={`craft-pick${craft === id ? " is-active" : ""}`} aria-pressed={craft === id} data-testid={`pick-${id}`} onClick={() => setCraft(id)}>
            <span>{CRAFTS[id][lang]}</span>
            <b>{level}</b>
            <i style={{ width: `${next ? (xp / next) * 100 : 100}%` }} />
          </button>
        );
      })}
    </div>
  );

  const make = () => (
    <>
      {crafts(CRAFT_IDS.filter((id) => mine.has(id)))}
      <div className="faint">{pt ? `Faz ${CRAFTS[craft].makes.pt}.` : `Makes ${CRAFTS[craft].makes.en}.`}</div>
      {recipes.filter((entry) => entry.craft === craft).map((entry) => {
        const item = ITEMS[entry.itemId];
        const far = craftSkill(player, entry.craft).level < entry.needs;
        const odds = qualityOdds(player, entry);
        // Potions, scrolls and the like are wanted by the dozen; of a piece of armour one is enough.
        const most = item.kind === "consumable" ? craftTimes(player, entry) : 0;
        const many = most > 1;
        return row(
          `recipe-${item.id}`,
          <ItemIcon item={item} size={40} />,
          `${forgedName(player, item, lang)}${entry.qty > 1 ? ` x${entry.qty}` : ""}`,
          <>
            <span className="journey-reward">
              {stats(item)}
              {item.minLevel ? (item.kind === "weapon" || item.kind === "shield") ? <span className={masteryBlock(player, item, lang) || player.level < item.minLevel ? "is-missing" : undefined}>{pt ? "Maestria em" : "Mastery in"} {trailName(player, lang)} {item.minLevel}</span> : <span className={player.level < item.minLevel ? "is-missing" : undefined}>{pt ? "Nível" : "Level"} {item.minLevel}</span> : null}
            </span>
            <Price player={player} lang={lang} cost={entry} />
            {batch?.id === item.id && inVillage && most > 0 ? <Batch entry={entry} most={most} times={Math.min(batch.times, most)} lang={lang} onTimes={(times) => setBatch({ id: item.id, times })} onOk={(times) => { onAction({ type: "craft", itemId: item.id, times }); setBatch(null); }} onCancel={() => setBatch(null)} /> : null}
            {hasQuality(item) && !far ? <span className="journey-reward">★ {odds[2]}% · ★★ {odds[1]}% · ★★★ {odds[0]}%</span> : null}
          </>,
          batch?.id === item.id && many ? null : <button type="button" className="btn btn-primary btn-compact" data-testid={`craft-${item.id}`} disabled={!inVillage || !canCraft(player, entry)} onClick={() => (many ? setBatch({ id: item.id, times: 1 }) : onAction({ type: "craft", itemId: item.id }))}>
            {far ? `${pt ? "Nível" : "Level"} ${entry.needs}` : pt ? "Criar" : "Craft"}
            <small>+{entry.xp} XP</small>
          </button>,
          far,
        );
      })}
      <div className="faint">
        {pt ? `Cada ★ dá +1 de ataque ou defesa e, nas armaduras, +2 ${powerName(player)}. Nível acima do pedido aumenta a chance.` : `Each ★ adds +1 attack or defence and, on armour, +2 ${powerName(player)}. A level above what is asked raises the odds.`}
      </div>
    </>
  );

  const refineBench = () => (
    <>
      <button type="button" className="btn btn-primary" data-testid="refine-all" disabled={!inVillage || !LINE_IDS.some((line) => LINES[line].made.some(({ id }) => canRefine(player, id) > 0))} onClick={() => onAction({ type: "refine" })}>
        {pt ? "Refinar tudo que der" : "Refine all I can"}
      </button>
      {LINE_IDS.map((line) => {
        const { made, craft: id } = LINES[line];
        const { level, xp, next } = craftSkill(player, id);
        // The next locked step is on show, to have something to aim at.
        const seen = TIER_NEEDS.filter((needs) => level >= needs).length + 1;
        return (
          <div key={line} className="bench-line">
            <div className="log-title">{CRAFTS[id][lang]} {level}{next ? <small> · {xp}/{next} XP</small> : null}</div>
            {made.slice(0, seen).map((entry) => {
              const way = refining(entry.id)!;
              const can = canRefine(player, entry.id);
              const far = level < way.needs;
              return row(
                `refine-${entry.id}`,
                <MaterialIcon id={entry.id} size={34} />,
                `${entry[lang]}: ${ownedMaterial(player, entry.id)}`,
                <Price player={player} lang={lang} cost={way} />,
                far ? (
                  <button type="button" className="btn btn-compact" disabled>{pt ? "Nível" : "Level"} {way.needs}</button>
                ) : (
                  <button type="button" className="btn btn-primary btn-compact" data-testid={`refine-go-${entry.id}`} disabled={!inVillage || can === 0} onClick={() => onAction({ type: "refine", material: entry.id, all: true })}>
                    {pt ? "Fazer" : "Make"} {can > 0 ? can : ""}
                    <small>+{REFINE_XP[way.tier] * Math.max(1, can)} XP</small>
                  </button>
                ),
                far,
              );
            })}
          </div>
        );
      })}
      <div className="faint">{pt ? "Dois do material bruto e um refinado do degrau anterior fazem um. O que você refina vai para o Depot e não se perde ao morrer." : "Two of the raw material and one refined piece of the step below make one. What you refine goes to the Depot and is not lost on death."}</div>
    </>
  );

  const tools = () => (
    <>
      {TOOLS.map(({ trade, shape }) => {
        const now = toolTier(player, trade);
        const next = nextTool(player, trade);
        const { level } = tradeSkill(player, trade);
        const line = LINES[LINE_IDS.find((id) => LINES[id].trade === trade)!];
        const palette = LINES.metal.made[Math.max(0, now - (next ? 0 : 1))].palette;
        const wood = LINES.wood.made[Math.max(0, now - (next ? 0 : 1))].palette;
        const gain = trade === "skinning" ? (pt ? `+${Math.round(TOOL_HIDE * 100)}% de chance de mais pele por degrau` : `+${Math.round(TOOL_HIDE * 100)}% chance of more hide each step`) : pt ? `+${Math.round(TOOL_SPEED * 100)}% de velocidade por degrau` : `+${Math.round(TOOL_SPEED * 100)}% speed each step`;
        return row(
          `tool-${trade}`,
          <ItemIcon item={{ visual: { shape, finish: "metal", palette: { primary: palette.primary, secondary: wood.primary, accent: palette.accent } } } as ItemDef} size={40} />,
          next ? toolName(trade, next.tier, lang) : toolName(trade, now, lang),
          <>
            <span className="journey-reward">{now > 0 ? `${pt ? "Em uso" : "In use"}: ${toolName(trade, now, lang)} · ` : ""}{gain}</span>
            {next && next.tier < line.raw.length ? <span className="journey-reward">{pt ? "Só com ela dá para" : "Only with it can one"} {trade === "skinning" ? (pt ? "tirar" : "take") : pt ? "coletar" : "gather"}: <b>{line.raw[next.tier][lang]}</b></span> : null}
            {next ? <Price player={player} lang={lang} cost={next} /> : <span className="journey-reward">{pt ? "A melhor de todas" : "The best there is"}</span>}
            {next && level < next.needs ? <span className="journey-reward"><span className="is-missing">{TRADES[trade][lang]} {level}/{next.needs}</span></span> : null}
          </>,
          next ? (
            <button type="button" className="btn btn-primary btn-compact" data-testid={`tool-go-${trade}`} disabled={!inVillage || !canMakeTool(player, trade)} onClick={() => onAction({ type: "tool", trade })}>
              {pt ? "Criar" : "Make"}
            </button>
          ) : null,
        );
      })}
      <div className="faint">{pt ? "Ferramentas não pesam, não ocupam a mochila e não se perdem ao morrer." : "Tools weigh nothing, take no room in the bag and are not lost on death."}</div>
    </>
  );

  const apart = () => {
    const pieces = player.inventory.filter((entry) => Object.keys(salvage(entry.item)).length > 0);
    return (
      <>
        {pieces.map(({ item, qty }) => {
          const [[id, back]] = Object.entries(salvage(item)) as [MaterialId, number][];
          const marked = forgeLevel(player, item) > 0 || (player.progress.quality[item.id] ?? 0) > 0;
          return row(
            `apart-${item.id}`,
            <ItemIcon item={item} size={36} />,
            `${forgedName(player, item, lang)} x${qty}`,
            <span className="journey-reward">
              <span><MaterialIcon id={id} size={18} /> +{back} {MATERIALS[id][pt ? "namePt" : "name"]}</span>
              {marked && qty === 1 ? <span className="is-missing">{pt ? "peça forjada" : "forged piece"}</span> : null}
            </span>,
            <button type="button" className="btn btn-compact" data-testid={`apart-go-${item.id}`} disabled={!inVillage} onClick={() => onAction({ type: "dismantle", itemId: item.id })}>
              {pt ? "Desmontar" : "Take apart"}
            </button>,
          );
        })}
        <div className="faint">{pieces.length === 0 ? (pt ? "Nenhuma arma ou armadura sobrando na mochila. O que você está usando não aparece aqui." : "No spare weapon or armour in the bag. What you are wearing is not shown here.") : pt ? "Uma peça que não serve para você devolve cerca de um terço do material. A forja e as estrelas ficam guardadas para quando você tiver outra igual." : "A piece you cannot use gives back about a third of its material. Its forge level and stars wait for the next one like it."}</div>
      </>
    );
  };

  return (
    <>
      <div className="journey-tabs is-benches">
        {BENCHES.map((entry) => (
          <button key={entry.id} type="button" className={`btn btn-compact${bench === entry.id ? " is-active" : ""}`} aria-pressed={bench === entry.id} data-testid={`bench-${entry.id}`} onClick={() => setBench(entry.id)}>
            {entry[lang]}
          </button>
        ))}
      </div>
      {bench === "make" ? make() : bench === "refine" ? refineBench() : bench === "books" ? <BooksBench player={player} lang={lang} inVillage={inVillage} onAction={onAction} /> : bench === "wings" ? <WingsBench player={player} lang={lang} inVillage={inVillage} onAction={onAction} /> : bench === "tools" ? tools() : apart()}
    </>
  );
}
