import { stunChance } from "./vocations";
import { useEffect } from "react";
import { ItemIcon, MaterialIcon, PixImage } from "./icons";
import { goldFromStacks } from "./coins";
import { ITEMS, MONSTERS } from "./data";
import { elementTips } from "./elements";
import { buildMonster } from "./pixelSprites";
import { PixelText } from "./pixelSvg";
import { canCraft, hasQuality, qualityOdds, recipesFor, tradeLevel } from "./crafting";
import {
  BESTIARY_STAGES,
  MATERIALS,
  MONSTER_LEVEL,
  SHOP_ITEMS,
  bestiaryStage,
  canAffordForge,
  canForge,
  contractFor,
  contractOffers,
  forgeBonusText,
  forgeCost,
  forgeLevel,
  forgedName,
  powerName,
  threatColor,
  sellPrice,
  sellableQty,
  type Goal,
} from "./progress";
import type { ItemDef, JourneyAction, JourneyTab, Lang, MaterialId, PlayerState, QuestState } from "./types";

const TABS: { id: JourneyTab; pt: string; en: string }[] = [
  { id: "contracts", pt: "Contratos", en: "Contracts" },
  { id: "craft", pt: "Criar", en: "Craft" },
  { id: "forge", pt: "Forja", en: "Forge" },
  { id: "shop", pt: "Mercador", en: "Merchant" },
  { id: "bestiary", pt: "Bestiário", en: "Bestiary" },
];

const itemStats = (item: ItemDef, player: PlayerState, lang: Lang) =>
  [
    item.maxDmg ? `${item.minDmg}–${item.maxDmg}` : "",
    item.defBonus ? `DEF +${item.defBonus}` : "",
    item.atkBonus ? `ATK +${item.atkBonus}` : "",
    item.spellBonus ? `MAG +${item.spellBonus}` : "",
    item.power ? `${powerName(player)} +${item.power}` : "",
    item.manaRegen ? `+${item.manaRegen} MP/${lang === "pt" ? "turno" : "turn"}` : "",
    item.stun ? `${lang === "pt" ? "Atordoa" : "Stuns"} ${stunChance(player, item)}%` : "",
    item.thorns ? `${lang === "pt" ? "Espinhos" : "Thorns"} ${item.thorns}` : "",
    item.light ? `${lang === "pt" ? "Luz por" : "Light for"} ${item.light.minutes} min` : "",
    item.healHp ? `+${item.healHp} HP` : "",
    item.healMana ? `+${item.healMana} MP` : "",
  ]
    .filter(Boolean)
    .join(" · ");

function MonsterPortrait({ id, size = 44 }: { id: string; size?: number }) {
  return <PixImage pix={buildMonster(id, 0, false)} size={size} className="monster-portrait" />;
}

function Meter({ value, max }: { value: number; max: number }) {
  return (
    <div className="journey-meter">
      <div style={{ width: `${Math.min(100, (value / Math.max(1, max)) * 100)}%` }} />
    </div>
  );
}

/** One line that always answers "what do I do next?". */
export function GoalCard({ goal, lang, onOpen }: { goal: Goal; lang: Lang; onOpen: (tab: JourneyTab) => void }) {
  return (
    <button type="button" className={`goal-card${goal.ready ? " is-ready" : ""}`} data-testid="goal-card" onClick={() => onOpen(goal.tab)}>
      <span className="goal-kicker">{lang === "pt" ? "Objetivo" : "Goal"}</span>
      <span className="goal-text">
        <strong>{goal.title}</strong>
        <small>{goal.detail}</small>
      </span>
      {goal.max > 0 ? <Meter value={goal.value} max={goal.max} /> : null}
    </button>
  );
}

export function JourneyModal({
  tab,
  lang,
  player,
  quests,
  inVillage,
  notice,
  onTab,
  onClose,
  onAction,
}: {
  tab: JourneyTab;
  lang: Lang;
  player: PlayerState;
  quests: QuestState[];
  inVillage: boolean;
  notice: string;
  onTab: (tab: JourneyTab) => void;
  onClose: () => void;
  onAction: (action: JourneyAction) => void;
}) {
  const pt = lang === "pt";
  const { progress } = player;
  const gold = goldFromStacks(player.inventory);
  const monsterName = (id: string) => (pt ? MONSTERS[id].namePt : MONSTERS[id].name);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const contracts = () => {
    const active = progress.contract;
    const reward = (templateId: string, required: number) => {
      const offer = contractFor(templateId, required);
      return (
        <span className="journey-reward">
          {offer.gold}g · {offer.xp} XP · <MaterialIcon id={offer.material} size={18} /> x{offer.materialQty}
        </span>
      );
    };
    return (
      <>
        {active ? (
          <div className="journey-row is-active">
            <MonsterPortrait id={active.templateId} />
            <div className="journey-copy">
              <strong>
                {monsterName(active.templateId)} {active.progress}/{active.required}
              </strong>
              <Meter value={active.progress} max={active.required} />
              {reward(active.templateId, active.required)}
            </div>
            <button type="button" className="btn btn-compact" onClick={() => onAction({ type: "contract_drop" })}>
              {pt ? "Largar" : "Drop"}
            </button>
          </div>
        ) : (
          contractOffers(player).map((offer) => (
            <div key={offer.templateId} className="journey-row">
              <MonsterPortrait id={offer.templateId} />
              <div className="journey-copy">
                <strong>
                  {pt ? "Derrotar" : "Defeat"} {offer.required}x {monsterName(offer.templateId)}
                </strong>
                {reward(offer.templateId, offer.required)}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-compact"
                data-testid={`contract-${offer.templateId}`}
                disabled={!inVillage}
                onClick={() => onAction({ type: "contract_take", templateId: offer.templateId })}
              >
                {pt ? "Aceitar" : "Accept"}
              </button>
            </div>
          ))
        )}
        <div className="faint">
          {pt ? `Contratos cumpridos: ${progress.contractsDone}` : `Contracts completed: ${progress.contractsDone}`}
        </div>
        <div className="log-title">{pt ? "MISSÕES DA VILA" : "VILLAGE QUESTS"}</div>
        {quests.map((quest) => (
          <div key={quest.id} className="quest-row">
            <span className={quest.completed ? "quest-done" : undefined}>{pt ? quest.titlePt : quest.title}</span>
            <span className="muted">
              {quest.completed ? (pt ? "Concluída" : "Done") : `${quest.progress}/${quest.required} (+${quest.rewardGold}g)`}
            </span>
          </div>
        ))}
      </>
    );
  };

  const materialRow = () => (
    <div className="material-row">
      {(Object.keys(MATERIALS) as MaterialId[]).map((id) => (
        <div key={id} className="material-chip" title={pt ? `Vem de: ${MATERIALS[id].fromPt}` : `From: ${MATERIALS[id].from}`}>
          <MaterialIcon id={id} />
          <strong>{progress.materials[id] ?? 0}</strong>
          <small>{pt ? MATERIALS[id].fromPt : MATERIALS[id].from}</small>
        </div>
      ))}
    </div>
  );
  const price = (cost: { gold: number; materials: Partial<Record<MaterialId, number>> }) => (
    <span className="journey-reward">
      <span className={gold < cost.gold ? "is-missing" : undefined}>{cost.gold}g</span>
      {Object.entries(cost.materials).map(([id, qty]) => {
        const have = progress.materials[id as MaterialId] ?? 0;
        return (
          <span key={id} className={have < qty ? "is-missing" : undefined}>
            <MaterialIcon id={id as MaterialId} size={18} /> {have}/{qty}
          </span>
        );
      })}
    </span>
  );

  const craft = () => {
    const trade = tradeLevel(player);
    return (
      <>
        <div className="journey-row is-slim">
          <div className="journey-copy">
            <strong>
              {pt ? "Ofício" : "Trade"} {trade.level}
            </strong>
            <Meter value={trade.next ? trade.xp : 1} max={trade.next || 1} />
            <span className="journey-reward">
              {trade.next ? `${trade.xp}/${trade.next} XP` : pt ? "Nível máximo" : "Maximum level"} · {pt ? "criar treina o ofício" : "crafting trains it"}
            </span>
          </div>
        </div>
        {materialRow()}
        {recipesFor(player).map((entry) => {
          const item = ITEMS[entry.itemId];
          const far = trade.level < entry.trade;
          const odds = qualityOdds(player, entry);
          return (
            <div key={item.id} className={`journey-row${far ? " is-far" : ""}`} data-testid={`recipe-${item.id}`}>
              <ItemIcon item={item} size={40} />
              <div className="journey-copy">
                <strong>
                  {forgedName(player, item, lang)}
                  {entry.qty > 1 ? ` x${entry.qty}` : ""}
                </strong>
                <span className="journey-reward">
                  {itemStats(item, player, lang)}
                  {item.minLevel ? <span className={player.level < item.minLevel ? "is-missing" : undefined}>{pt ? "Nível" : "Level"} {item.minLevel}</span> : null}
                </span>
                {price(entry)}
                {hasQuality(item) && !far ? (
                  <span className="journey-reward">
                    ★ {odds[2]}% · ★★ {odds[1]}% · ★★★ {odds[0]}%
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-compact"
                data-testid={`craft-${item.id}`}
                disabled={!inVillage || !canCraft(player, entry)}
                onClick={() => onAction({ type: "craft", itemId: item.id })}
              >
                {far ? `${pt ? "Ofício" : "Trade"} ${entry.trade}` : pt ? "Criar" : "Craft"}
                <small>+{entry.xp} XP</small>
              </button>
            </div>
          );
        })}
        <div className="faint">
          {pt ? `Cada ★ dá +1 de ataque ou defesa e, nas armaduras, +2 ${powerName(player)}. Só peças criadas ou forjadas dão ${powerName(player)}.` : `Each ★ adds +1 attack or defence and, on armour, +2 ${powerName(player)}. Only crafted or forged pieces give ${powerName(player)}.`}
        </div>
      </>
    );
  };

  const forge = () => {
    const worn = Object.values(player.equipment).filter((item): item is ItemDef => canForge(item));
    return (
      <>
        {materialRow()}
        {worn.map((item) => {
          const level = forgeLevel(player, item);
          const cost = forgeCost(level);
          return (
            <div key={item.id} className="journey-row">
              <ItemIcon item={item} size={40} />
              <div className="journey-copy">
                <strong>{forgedName(player, item, lang)}</strong>
                {cost ? (
                  price(cost)
                ) : (
                  <span className="journey-reward">{pt ? "Nível máximo" : "Maximum level"}</span>
                )}
              </div>
              {cost ? (
                <button
                  type="button"
                  className="btn btn-primary btn-compact"
                  data-testid={`forge-${item.id}`}
                  disabled={!inVillage || !canAffordForge(player, item)}
                  onClick={() => onAction({ type: "forge", itemId: item.id })}
                >
                  +{level + 1}
                  <small>{forgeBonusText(player, item)}</small>
                </button>
              ) : null}
            </div>
          );
        })}
        <div className="faint">{pt ? "A forja melhora o que você está usando." : "The forge improves what you are wearing."}</div>
      </>
    );
  };

  const shop = () => (
    <>
      {SHOP_ITEMS.map((id) => ITEMS[id])
        .filter((item) => !item.allowedVocations || item.allowedVocations.includes(player.vocation))
        .map((item) => (
          <div key={item.id} className="journey-row is-slim">
            <ItemIcon item={item} />
            <div className="journey-copy">
              <strong>{pt ? item.namePt : item.name}</strong>
              <span className="journey-reward">{itemStats(item, player, lang)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-compact"
              data-testid={`buy-${item.id}`}
              disabled={!inVillage || gold < item.value}
              onClick={() => onAction({ type: "shop_buy", itemId: item.id })}
            >
              {item.value}g
            </button>
          </div>
        ))}
      <div className="log-title">{pt ? "VENDER (O QUE NÃO ESTÁ EM USO)" : "SELL (WHAT YOU ARE NOT WEARING)"}</div>
      {player.inventory
        .filter((entry) => sellableQty(player, entry.item) > 0)
        .map(({ item }) => (
          <div key={item.id} className="journey-row is-slim">
            <ItemIcon item={item} />
            <div className="journey-copy">
              <strong>
                {forgedName(player, item, lang)} x{sellableQty(player, item)}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-compact"
              data-testid={`sell-${item.id}`}
              disabled={!inVillage}
              onClick={() => onAction({ type: "shop_sell", itemId: item.id })}
            >
              +{sellPrice(item)}g
            </button>
          </div>
        ))}
    </>
  );

  const bestiary = () =>
    Object.keys(MONSTER_LEVEL).map((id) => {
      const kills = progress.kills[id] ?? 0;
      const stage = bestiaryStage(player, id);
      const next = BESTIARY_STAGES[stage];
      const known = kills > 0;
      return (
        <div key={id} className={`journey-row${known ? "" : " is-unknown"}`}>
          <MonsterPortrait id={id} />
          <div className="journey-copy">
            <strong>{known ? monsterName(id) : "???"}</strong>
            <Meter value={kills} max={next?.kills ?? kills} />
            <span className="journey-reward">
              {next
                ? `${kills}/${next.kills} → +${Math.round(next.bonus * 100)}% ${pt ? "de dano" : "damage"}`
                : pt
                  ? `${kills} derrotados · completo`
                  : `${kills} defeated · complete`}
            </span>
            {known ? <span className="journey-reward">{elementTips(id, lang)}</span> : null}
          </div>
          <strong style={{ color: threatColor(MONSTER_LEVEL[id], player.level) }}>{pt ? "Nv" : "Lv"} {MONSTER_LEVEL[id]}</strong>
        </div>
      );
    });

  return (
    <div className="map-overlay journey-overlay">
      <div className="map-modal journey-modal" data-testid="journey-modal" role="dialog" aria-modal="true">
        <div className="map-head">
          <PixelText text={pt ? "Jornada" : "Journey"} />
          <span className="journey-gold">
            <ItemIcon item={ITEMS.gold_coin} qty={10} size={24} /> {gold}g
          </span>
          <button type="button" className="btn btn-compact" data-testid="journey-close" onClick={onClose}>
            {pt ? "Fechar" : "Close"}
          </button>
        </div>
        <div className="journey-tabs">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              className={`btn btn-compact${tab === entry.id ? " btn-primary" : ""}`}
              data-testid={`journey-tab-${entry.id}`}
              onClick={() => onTab(entry.id)}
            >
              {pt ? entry.pt : entry.en}
            </button>
          ))}
        </div>
        {notice ? (
          <div className="journey-notice" role="status">
            {notice}
          </div>
        ) : null}
        {!inVillage && tab !== "bestiary" ? (
          <div className="journey-notice">{pt ? "Volte à Vila Segura para negociar." : "Return to Safe Village to do business."}</div>
        ) : null}
        <div className="journey-list">
          {tab === "contracts" ? contracts() : tab === "craft" ? craft() : tab === "forge" ? forge() : tab === "shop" ? shop() : bestiary()}
        </div>
      </div>
    </div>
  );
}
