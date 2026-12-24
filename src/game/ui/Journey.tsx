import { ownedMaterial } from "../player/materials";
import { TROPHY_CHANCE, trophyOf } from "../content/trophies";
import { stunChance } from "../combat/vocations";
import { useEffect } from "react";
import { ItemIcon, MaterialIcon, MonsterPicture } from "../art/icons";
import { goldFromStacks } from "../player/coins";
import { CLASS_NAMES, LORE } from "../content/creatures";
import { CRAWL_LIST } from "../adventure/crawl";
import { INITIAL_SPAWNS, ITEMS, MONSTERS } from "../content/data";
import { NEWS } from "../content/news";
import { ItemsTab } from "./ItemsTab";
import { ELEMENT_NAMES, elementTips } from "../combat/elements";
import { getZoneAt, getZoneName } from "../helpers";
import { PixelText } from "../art/pixelSvg";
import { QUESTS, STORY_TITLE, npcName, questParts, questStatus, rewardText, type QuestDef } from "../adventure/story";
import { TRADES, tradeSkill } from "../player/gathering";
import { GatherTab } from "./GatherTab";
import { QuestPartIcon } from "./TalkWindow";
import { MAKE_NAMES, gearFits } from "../combat/weapons";
import { canCraft, hasQuality, qualityOdds, recipesFor, tradeLevel } from "../player/crafting";
import {
  BESTIARY_STAGES,
  ELITE_HUNTING,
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
} from "../player/progress";
import type { DamageElement, GameAction, ItemDef, JourneyTab, Lang, MaterialId, PlayerState, QuestState } from "../types";

const TABS: { id: JourneyTab; pt: string; en: string }[] = [
  { id: "story", pt: "História", en: "Story" },
  { id: "contracts", pt: "Caça", en: "Hunt" },
  { id: "gather", pt: "Coleta", en: "Gather" },
  { id: "craft", pt: "Criar", en: "Craft" },
  { id: "forge", pt: "Forja", en: "Forge" },
  { id: "shop", pt: "Mercador", en: "Merchant" },
  { id: "bestiary", pt: "Bestiário", en: "Bestiary" },
  { id: "items", pt: "Itens", en: "Items" },
  { id: "news", pt: "Novidades", en: "News" },
];

const itemStats = (item: ItemDef, player: PlayerState, lang: Lang) =>
  [
    item.make ? MAKE_NAMES[item.make][lang] : "",
    item.maxDmg ? `${item.minDmg}–${item.maxDmg}` : "",
    item.magicLevel ? `${lang === "pt" ? "Magia" : "Magic"} +${item.magicLevel}` : "",
    item.defBonus ? `DEF +${item.defBonus}` : "",
    item.atkBonus ? `ATK +${item.atkBonus}` : "",
    item.spellBonus ? `MAG +${item.spellBonus}` : "",
    item.power ? `${powerName(player)} +${item.power}` : "",
    item.manaRegen ? `+${item.manaRegen} MP/${lang === "pt" ? "turno" : "turn"}` : "",
    item.stun ? `${lang === "pt" ? "Atordoa" : "Stuns"} ${stunChance(player, item)}%` : "",
    ...Object.entries(item.resist ?? {}).map(([element, share]) => `${lang === "pt" ? "Resiste a" : "Resists"} ${ELEMENT_NAMES[element as DamageElement][lang].toLowerCase()} ${share}%`),
    item.thorns ? `${lang === "pt" ? "Espinhos" : "Thorns"} ${item.thorns}` : "",
    item.light ? `${lang === "pt" ? "Luz por" : "Light for"} ${item.light.minutes} min` : "",
    item.healHp ? `+${item.healHp} HP` : "",
    item.healMana ? `+${item.healMana} MP` : "",
  ]
    .filter(Boolean)
    .join(" · ");

function MonsterPortrait({ id, size = 44 }: { id: string; size?: number }) {
  return <MonsterPicture id={id} size={size} />;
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
  onAction: (action: GameAction) => void;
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

  const story = () => {
    const done = QUESTS.filter((quest) => quest.chapter && questStatus(player, quest) === "done").length;
    const chapters = QUESTS.filter((quest) => quest.chapter);
    const row = (quest: QuestDef) => {
      const status = questStatus(player, quest);
      const running = status === "active" || status === "ready";
      const mystery = status === "locked";
      return (
        <div key={quest.id} className={`journey-row story-row is-${status}`} data-testid={`quest-${quest.id}`}>
          <div className="story-mark">{status === "done" ? "✓" : (quest.chapter ?? (running ? "•" : mystery ? "–" : "!"))}</div>
          <div className="journey-copy">
            <strong>{mystery && quest.chapter ? "???" : quest.title[lang]}</strong>
            {status === "done" ? <span className="journey-reward">{pt ? "Concluída" : "Done"}</span> : null}
            {mystery ? <span className="journey-reward">{pt ? "Nível" : "Level"} {quest.level}</span> : null}
            {status === "offer" ? <span className="journey-reward">{pt ? "Fale com" : "Talk to"} {npcName(quest.giver, lang)}</span> : null}
            {running ? (
              <>
                <span className="quest-parts">
                  {questParts(player, quest, lang).map((part) => (
                    <span key={part.id} className={part.have >= part.need ? "is-complete" : undefined}>
                      <QuestPartIcon id={part.id} size={22} /> {part.label} {part.have}/{part.need}
                    </span>
                  ))}
                </span>
                <span className="journey-reward">
                  {status === "ready" ? `${pt ? "Entregue a" : "Deliver to"} ${npcName(quest.receiver ?? quest.giver, lang)}` : quest.hint[lang]}
                </span>
                <span className="journey-reward">{rewardText(quest, lang, player)}</span>
              </>
            ) : null}
          </div>
        </div>
      );
    };
    const side = QUESTS.filter((quest) => !quest.chapter);
    const rank = { ready: 0, active: 1, offer: 2, locked: 3, done: 4 };
    side.sort((a, b) => rank[questStatus(player, a)] - rank[questStatus(player, b)] || a.level - b.level);
    return (
      <>
        <div className="log-title">{STORY_TITLE[lang].toUpperCase()} · {done}/{chapters.length}</div>
        {chapters.map(row)}
        <div className="log-title">{pt ? "MISSÕES DO POVO" : "ERRANDS"}</div>
        {side.map(row)}
      </>
    );
  };

  const contracts = () => {
    const active = progress.contract;
    const reward = (templateId: string, required: number, elite?: boolean) => {
      const offer = contractFor(templateId, required, elite);
      return (
        <span className="journey-reward">
          {offer.gold}g · {offer.xp} XP · {TRADES.hunting[lang]} +{offer.hunting}{offer.elite ? (pt ? " · 5 poeiras" : " · 5 dust") : ""} · <MaterialIcon id={offer.material} size={18} /> x{offer.materialQty}
        </span>
      );
    };
    const hunting = tradeSkill(player, "hunting");
    return (
      <>
        <div className="journey-row is-slim">
          <div className="journey-copy">
            <strong>{pt ? "Mestre de Caça" : "Hunt Master"} · {TRADES.hunting[lang]} {hunting.level}</strong>
            <Meter value={hunting.next ? hunting.xp : 1} max={hunting.next || 1} />
            <span className="journey-reward">
              {hunting.level < ELITE_HUNTING ? (pt ? `No nível ${ELITE_HUNTING}, ele libera a caçada de elite: presa mais forte, prêmio em dobro.` : `At level ${ELITE_HUNTING} he opens the elite hunt: stronger prey, double prize.`) : pt ? "A tarefa com estrela é a caçada de elite." : "The task with a star is the elite hunt."}
            </span>
          </div>
        </div>
        {active ? (
          <div className="journey-row is-active">
            <MonsterPortrait id={active.templateId} />
            <div className="journey-copy">
              <strong>
                {monsterName(active.templateId)} {active.progress}/{active.required}
              </strong>
              <Meter value={active.progress} max={active.required} />
              {reward(active.templateId, active.required, active.elite)}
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
                  {offer.elite ? "★ " : ""}{pt ? "Derrotar" : "Defeat"} {offer.required}x {monsterName(offer.templateId)}
                </strong>
                {reward(offer.templateId, offer.required, offer.elite)}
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
          {pt ? `Tarefas cumpridas: ${progress.contractsDone}` : `Contracts completed: ${progress.contractsDone}`}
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
      {(Object.keys(MATERIALS) as MaterialId[]).filter((id) => ownedMaterial(player, id) || ["hide", "ore", "tusk", "silk", "wood", "fiber"].includes(id)).map((id) => (
        <div key={id} className="material-chip" title={pt ? `Vem de: ${MATERIALS[id].fromPt}` : `From: ${MATERIALS[id].from}`}>
          <MaterialIcon id={id} />
          <strong>{ownedMaterial(player, id)}</strong>
          <small>{pt ? MATERIALS[id].fromPt : MATERIALS[id].from}</small>
        </div>
      ))}
    </div>
  );
  const price = (cost: { gold: number; materials: Partial<Record<MaterialId, number>> }) => (
    <span className="journey-reward">
      <span className={gold < cost.gold ? "is-missing" : undefined}>{cost.gold}g</span>
      {Object.entries(cost.materials).map(([id, qty]) => {
        const have = ownedMaterial(player, id as MaterialId);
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
        .filter((item) => (!item.allowedVocations || item.allowedVocations.includes(player.vocation)) && (!item.make || gearFits(player, item)))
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

  const bestiary = () => {
    const ids = Object.keys(MONSTER_LEVEL);
    const seen = ids.filter((id) => progress.kills[id] > 0).length;
    const rarity = (chance: number) =>
      chance >= 0.3 ? (pt ? "comum" : "common") : chance >= 0.15 ? (pt ? "incomum" : "uncommon") : chance >= 0.1 ? (pt ? "semirraro" : "semi-rare") : pt ? "raro" : "rare";
    return (
      <>
        <div className="log-title">{pt ? `CRIATURAS CONHECIDAS: ${seen}/${ids.length}` : `CREATURES KNOWN: ${seen}/${ids.length}`}</div>
        {ids.map((id) => {
          const kills = progress.kills[id] ?? 0;
          const stage = bestiaryStage(player, id);
          const next = BESTIARY_STAGES[stage];
          const known = kills > 0;
          const tpl = MONSTERS[id];
          const trophy = trophyOf(id);
          const places = [...new Set([...INITIAL_SPAWNS, ...CRAWL_LIST.flatMap((entry) => entry.spawns)].filter((spawn) => spawn.templateId === id).map((spawn) => getZoneName(getZoneAt(spawn.x, spawn.y), lang)))];
          return (
            <div key={id} className={`journey-row bestiary-row${known ? "" : " is-unknown"}`} data-testid={`beast-${id}`}>
              <MonsterPortrait id={id} />
              <div className="journey-copy">
                <strong>{known ? monsterName(id) : "???"}</strong>
                <span className="journey-reward">
                  {CLASS_NAMES[LORE[id].type][lang]} · {places.join(", ")}
                </span>
                {known ? <span className="bestiary-lore">{LORE[id][lang]}</span> : null}
                <Meter value={kills} max={next?.kills ?? kills} />
                <span className="journey-reward">
                  {next
                    ? `${kills}/${next.kills} → +${Math.round(next.bonus * 100)}% ${pt ? "de dano" : "damage"}${stage === 2 ? (pt ? " e 25% mais itens" : " and 25% more loot") : stage === 3 ? (pt ? " e +1 em todos os atributos" : " and +1 to every attribute") : ""}`
                    : pt
                      ? `${kills} derrotados · dominado: +1 em todos os atributos`
                      : `${kills} defeated · mastered: +1 to every attribute`}
                </span>
                {known ? <span className="journey-reward">{elementTips(id, lang)}</span> : null}
                {stage >= 1 ? (
                  <span className="journey-reward">
                    HP {tpl.maxHp} · XP {tpl.xp} · {pt ? "Dano" : "Damage"} {tpl.minAtk}–{tpl.maxAtk} · {tpl.minGold}–{tpl.maxGold}g
                  </span>
                ) : known ? (
                  <span className="journey-reward">{pt ? "Derrote 5 para ver vida, dano e itens." : "Defeat 5 to see health, damage and loot."}</span>
                ) : null}
                {stage >= 1 ? (
                  <span className="bestiary-loot">
                    {tpl.drops.map((drop) => {
                      const shown = stage >= 2 || drop.chance >= 0.2;
                      const item = ITEMS[drop.itemId];
                      return (
                        <span key={drop.itemId} title={shown ? (pt ? item.namePt : item.name) : "???"}>
                          {shown ? <ItemIcon item={item} size={22} /> : "?"} {rarity(drop.chance)}
                        </span>
                      );
                    })}
                    {trophy ? (
                      <span title={MATERIALS[trophy][pt ? "namePt" : "name"]}>
                        <MaterialIcon id={trophy} size={22} /> {tpl.boss ? "x2" : rarity(TROPHY_CHANCE)}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </div>
              <strong style={{ color: threatColor(MONSTER_LEVEL[id], player.level) }}>{pt ? "Nv" : "Lv"} {MONSTER_LEVEL[id]}</strong>
            </div>
          );
        })}
      </>
    );
  };

  const news = () =>
    NEWS.map((entry) => (
      <article key={entry.id} className="news" data-testid={`news-${entry.id}`}>
        <small>{entry.date[lang]}</small>
        <h3>{entry.title[lang]}</h3>
        {entry.groups.map((group) => (
          <section key={group.title.en}>
            <strong>{group.title[lang]}</strong>
            <ul>{group.lines[lang].map((line) => <li key={line}>{line}</li>)}</ul>
          </section>
        ))}
      </article>
    ));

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
        {!inVillage && tab !== "bestiary" && tab !== "items" && tab !== "news" && tab !== "story" && tab !== "gather" ? (
          <div className="journey-notice">{pt ? "Volte à Vila Segura para negociar." : "Return to Safe Village to do business."}</div>
        ) : null}
        <div className="journey-list">
          {tab === "story" ? story() : tab === "contracts" ? contracts() : tab === "gather" ? <GatherTab player={player} lang={lang} onAction={onAction} /> : tab === "craft" ? craft() : tab === "forge" ? forge() : tab === "shop" ? shop() : tab === "items" ? <ItemsTab player={player} lang={lang} stats={(item) => itemStats(item, player, lang)} /> : tab === "news" ? news() : bestiary()}
        </div>
      </div>
    </div>
  );
}
