import { dailyKey, dailyPay, dailyText } from "../player/daily";
import { SellSpoils } from "./SellSpoils";
import { GRADES, gradeOf } from "../content/drops";
import { TROPHY_CHANCE, trophyOf } from "../content/trophies";
import { stunChance } from "../combat/vocations";
import { useEffect, useState } from "react";
import { PrizeRow } from "./PrizeRow";
import { ItemIcon, MaterialIcon, MonsterPicture } from "../art/icons";
import { goldFromStacks } from "../player/coins";
import { CLASS_NAMES, LORE } from "../content/creatures";
import { CRAWL_LIST } from "../adventure/crawl";
import { INITIAL_SPAWNS, ITEMS, MONSTERS } from "../content/data";
import { giftLines } from "../player/mastery";
import { gripOf } from "../battle/ways";
import { shotCost } from "../battle/might";
import { NEWS } from "../content/news";
import { ItemsTab } from "./ItemsTab";
import { ELEMENT_NAMES, elementTips } from "../combat/elements";
import { getZoneAt, getZoneName, potionGives, potionWait } from "../helpers";
import { PixelText } from "../art/pixelSvg";
import { FOLLOW_CONTRACT, FOLLOW_OFF, followed, hauntsOf, trackOf, trackedBeast } from "../adventure/guide";
import { QUESTS, STORY_TITLE, isFor, npcName, questGold, questParts, questStatus, questXp, rewardItems, type QuestDef } from "../adventure/story";
import { TRADES, tradeSkill } from "../player/gathering";
import { GatherTab } from "./GatherTab";
import { QuestPartIcon } from "./TalkWindow";
import { MAKE_NAMES, gearFits } from "../combat/weapons";
import { Price, WorkshopTab } from "./WorkshopTab";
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
  almostDone,
  goalsOf,
  bigPrize,
} from "../player/progress";
import { QUEST_ITEMS } from "../adventure/story";
import { ChronicleTab } from "./ChronicleTab";
import type { DamageElement, GameAction, ItemDef, JourneyTab, Lang, PlayerState, QuestState } from "../types";

const TABS: { id: JourneyTab; pt: string; en: string }[] = [
  { id: "story", pt: "História", en: "Story" },
  { id: "chronicles", pt: "Crônicas", en: "Chronicles" },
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
    item.weaponFamily ? gripOf(item).tells[lang] : "",
    item.magicLevel ? `${lang === "pt" ? "Magia" : "Magic"} +${item.magicLevel}` : "",
    item.defBonus ? `DEF +${item.defBonus}` : "",
    item.atkBonus ? `ATK +${item.atkBonus}` : "",
    item.spellBonus ? `MAG +${item.spellBonus}` : "",
    item.power ? `${powerName(player)} +${item.power}` : "",
    shotCost(item) ? `${shotCost(item)} ${lang === "pt" ? "mana por tiro" : "mana a shot"}` : "",
    item.manaRegen ? `+${item.manaRegen} MP/2 s` : "",
    item.stun ? `${lang === "pt" ? "Atordoa" : "Stuns"} ${stunChance(player, item)}%` : "",
    ...Object.entries(item.resist ?? {}).map(([element, share]) => `${lang === "pt" ? "Resiste a" : "Resists"} ${ELEMENT_NAMES[element as DamageElement][lang].toLowerCase()} ${share}%`),
    item.thorns ? `${lang === "pt" ? "Espinhos" : "Thorns"} ${item.thorns}` : "",
    ...giftLines(player, item, lang),
    item.light ? `${lang === "pt" ? "Luz por" : "Light for"} ${item.light.minutes} min` : "",
    item.healHp ? `+${potionGives(player, item, "healHp")} HP` : "",
    item.healMana ? `+${potionGives(player, item, "healMana")} MP` : "",
    item.kind === "consumable" && (item.healHp || item.healMana) ? `${lang === "pt" ? "Espera" : "Wait"} ${(potionWait(item) / 1000).toLocaleString(lang === "pt" ? "pt-BR" : "en")} s` : "",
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

/** Always answers "what do I do next?", and lets one look at everything else there is to do. */
export function GoalCard({ player, quests, lang, onOpen, onFollow, onUse }: { onUse: (item: string) => void; player: PlayerState; quests: QuestState[]; lang: Lang; onOpen: (tab: JourneyTab) => void; onFollow: (quest: string) => void }) {
  const pt = lang === "pt";
  const tracked = trackedBeast(player);
  const goals = [...(tracked ? [{ id: trackOf(tracked), follow: trackOf(tracked), title: `${pt ? "Rastreando" : "Tracking"}: ${player.progress.kills[tracked] ? MONSTERS[tracked][pt ? "namePt" : "name"] : "???"}`, detail: `${pt ? "Nível" : "Level"} ${MONSTERS[tracked].level} · ${[...new Set(hauntsOf(tracked).map(({ x, y }) => getZoneName(getZoneAt(x, y), lang)))].slice(0, 2).join(", ")}`, value: 0, max: 0, tab: "bestiary" as JourneyTab, ready: false }] : []), ...goalsOf(player, quests, lang)];
  const [picked, setPicked] = useState<string | null>(player.progress.follow ?? null);
  // What is picked elsewhere comes to the front here as well.
  useEffect(() => { if (player.progress.follow && player.progress.follow !== FOLLOW_OFF) setPicked(player.progress.follow); }, [player.progress.follow]);
  const seat = Math.max(0, goals.findIndex((goal) => goal.id === picked || goal.follow === picked));
  const goal = goals[seat];
  const near = almostDone(goals);
  const turn = (by: number) => {
    const next = goals[(seat + by + goals.length) % goals.length];
    setPicked(next.id);
    // The arrow on the ground goes along, unless it was turned off.
    if (next.follow && player.progress.follow !== FOLLOW_OFF) onFollow(next.follow);
  };
  return (
    <div className={`goal-card${goal.ready ? " is-ready" : ""}${near?.id === goal.id ? " is-near" : ""}`}>
      <button type="button" className="goal-main" data-testid="goal-card" onClick={() => (goal.use ? onUse(goal.use) : onOpen(goal.tab))}>
        <span className="goal-kicker">{pt ? "Objetivo" : "Goal"}</span>
        <span className="goal-text">
          <strong>{goal.title}</strong>
          <small>{goal.detail}</small>
          {goal.prize ? <small className="goal-prize">{pt ? "Prêmio" : "Prize"}: {goal.prize}</small> : null}
        </span>
        {goal.max > 0 ? <Meter value={goal.value} max={goal.max} /> : null}
      </button>
      {near && near.id !== goal.id ? (
        <button type="button" className="goal-near" data-testid="goal-near" onClick={() => setPicked(near.id)}>
          <b>{pt ? "Quase lá" : "Almost there"}</b> <span>{near.title}</span> <i>{Math.floor((near.value / near.max) * 100)}%</i>
        </button>
      ) : null}
      {goals.length > 1 ? (
        <div className="goal-turn">
          <button type="button" data-testid="goal-back" aria-label={pt ? "Objetivo anterior" : "Previous goal"} onClick={() => turn(-1)}>▲</button>
          <span data-testid="goal-seat">{seat + 1}/{goals.length}</span>
          <button type="button" data-testid="goal-next" aria-label={pt ? "Próximo objetivo" : "Next goal"} onClick={() => turn(1)}>▼</button>
        </div>
      ) : null}
    </div>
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
  onAction, onHunt,
}: {
  /** Walks to the nearest of the creature that is being tracked. */
  onHunt: () => void;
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

  const following = followed(player);
  const followButton = (id: string) => (
    <button type="button" className={`btn btn-compact${following === id ? " is-active" : ""}`} aria-pressed={following === id} data-testid={`follow-${id}`} onClick={() => onAction({ type: "follow", quest: id })}>
      {following === id ? (pt ? "Seguindo" : "Following") : pt ? "Seguir" : "Follow"}
    </button>
  );

  /** Any picture of a creature can be touched: from then on the arrow leads to it. */
  const track = (id: string) => onAction({ type: "follow", quest: following === trackOf(id) ? null : trackOf(id) });
  const face = (id: string, size?: number) => <button type="button" className="beast-face" data-testid={`face-${id}`} title={pt ? "Rastrear esta criatura" : "Track this creature"} aria-label={`${pt ? "Rastrear" : "Track"} ${progress.kills[id] ? monsterName(id) : "???"}`} disabled={hauntsOf(id).length === 0} onClick={() => track(id)}><MonsterPortrait id={id} size={size} /></button>;
  const trackButton = (id: string) => {
    const on = following === trackOf(id);
    if (hauntsOf(id).length === 0) return null;
    return (
      <span className="track">
        <button type="button" className={`btn btn-compact${on ? " is-active" : ""}`} aria-pressed={on} data-testid={`track-${id}`} onClick={() => track(id)}>{on ? (pt ? "Rastreando" : "Tracking") : pt ? "Rastrear" : "Track"}</button>
        {on ? <button type="button" className="btn btn-primary btn-compact" data-testid={`walk-${id}`} onClick={onHunt}>{pt ? "Ir até lá" : "Walk there"}</button> : null}
      </span>
    );
  };

  const [toldQuest, setToldQuest] = useState<string | null>(null);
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
            {status === "done" ? (
              <button type="button" className="chronicle-title" aria-expanded={toldQuest === quest.id} data-testid={`retell-${quest.id}`} onClick={() => setToldQuest(toldQuest === quest.id ? null : quest.id)}>{quest.title[lang]}</button>
            ) : <strong>{mystery && quest.chapter ? "???" : quest.title[lang]}</strong>}
            {status === "done" && toldQuest === quest.id ? <p className="retold">{npcName(quest.giver, lang)}: {quest.offer[lang]}</p> : null}
            {status === "done" && toldQuest === quest.id ? <p className="retold">{npcName(quest.receiver ?? quest.giver, lang)}: {quest.thanks[lang]}</p> : null}
            {status === "done" ? <span className="journey-reward">{pt ? "Concluída" : "Done"}</span> : null}
            {mystery ? <span className="journey-reward">{pt ? "Nível" : "Level"} {quest.level}</span> : null}
            {status === "offer" ? <span className="journey-reward">{pt ? "Fale com" : "Talk to"} {npcName(quest.giver, lang)}</span> : null}
            {running ? (
              <>
                <span className="quest-parts">
                  {questParts(player, quest, lang).map((part) => (
                    <span key={part.id} className={part.have >= part.need ? "is-complete" : undefined}>
                      {QUEST_ITEMS[part.id] || part.id === "study" ? <QuestPartIcon id={part.id} size={22} /> : null} {part.label} {part.have}/{part.need}
                    </span>
                  ))}
                </span>
                <span className="journey-reward">
                  {status === "ready" ? `${pt ? "Entregue a" : "Deliver to"} ${npcName(quest.receiver ?? quest.giver, lang)}` : quest.hint[lang]}
                </span>
              </>
            ) : null}
            {status === "done" ? null : <PrizeRow prize={{ gold: questGold(quest), xp: questXp(quest), items: rewardItems(player, quest), materials: quest.reward.materials, art: quest.reward.vita ? "vita" : quest.reward.art }} lang={lang} />}
          </div>
          {running ? followButton(quest.id) : null}
        </div>
      );
    };
    const side = QUESTS.filter((quest) => !quest.chapter && isFor(player, quest));
    const rank = { ready: 0, active: 1, offer: 2, locked: 3, done: 4 };
    side.sort((a, b) => rank[questStatus(player, a)] - rank[questStatus(player, b)] || a.level - b.level);
    return (
      <>
        <div className="journey-row is-slim">
          <div className="journey-copy"><span className="journey-reward">{pt ? "Os pontos dourados no chão levam até a missão que você seguir. Monstros dela têm uma seta sobre a cabeça; os das metas da vila, uma prateada." : "The golden dots on the ground lead to the quest you follow. Its monsters have an arrow overhead; those of the village goals, a silver one."}</span></div>
          <button type="button" className="btn btn-compact" data-testid="follow-toggle" onClick={() => onAction({ type: "follow", quest: progress.follow === FOLLOW_OFF ? null : FOLLOW_OFF })}>
            {progress.follow === FOLLOW_OFF ? (pt ? "Ligar seta" : "Arrow on") : pt ? "Desligar" : "Turn off"}
          </button>
        </div>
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
      const offer = contractFor(templateId, required, elite, player);
      return (
        <>
        <PrizeRow prize={{ gold: offer.gold, xp: offer.xp, items: offer.items, materials: { [offer.material]: offer.materialQty, ...(offer.elite ? { dust: 8 + (offer.material === "dust" ? offer.materialQty : 0) } : {}) } }} lang={lang} />
        <span className="journey-reward">
          {TRADES.hunting[lang]} +{offer.hunting}
        </span>
        </>
      );
    };
    const big = bigPrize(player);
    const hunting = tradeSkill(player, "hunting");
    const today = progress.daily;
    const pay = dailyPay(player);
    return (
      <>
        {today ? (
          <>
            <div className="log-title">{pt ? "HOJE" : "TODAY"}{today.more > 0 ? (pt ? ` · mais ${today.more} ${today.more === 1 ? "dia guardado" : "dias guardados"}` : ` · ${today.more} more ${today.more === 1 ? "day" : "days"} kept`) : ""}</div>
            {today.tasks.map((task, i) => (
              <div key={i} className={`journey-row is-slim${task.progress >= task.required ? " is-done" : ""}`} data-testid={`daily-${i}`}>
                {task.templateId ? face(task.templateId, 34) : null}
                <div className="journey-copy">
                  <strong>{task.progress >= task.required ? "✓ " : ""}{dailyText(task, lang)}</strong>
                  <Meter value={task.progress} max={task.required} />
                  <span className="journey-reward">{task.progress}/{task.required} · {pay.gold}g · {pay.xp} XP</span>
                  {task.templateId && task.progress < task.required ? trackButton(task.templateId) : null}
                </div>
              </div>
            ))}
            <p className="faint">{today.tasks.every((task) => task.progress >= task.required) ? (pt ? "Tudo feito. Amanhã tem mais três." : "All done. Three more tomorrow.") : `${pt ? "As três feitas dão:" : "All three bring:"} ${ITEMS[dailyKey(player)][pt ? "namePt" : "name"]}. ${pt ? "Se faltar um dia, ele fica guardado (até dois)." : "A missed day is kept for you (up to two)."}`}</p>
          </>
        ) : null}
        <div className="journey-row is-slim">
          <div className="journey-copy">
            <strong>{pt ? "Mestre de Caça" : "Hunt Master"} · {TRADES.hunting[lang]} {hunting.level}</strong>
            <Meter value={hunting.next ? hunting.xp : 1} max={hunting.next || 1} />
            <span className="journey-reward">
              {hunting.level < ELITE_HUNTING ? (pt ? `No nível ${ELITE_HUNTING}, ele libera a caçada de elite: presa mais forte, prêmio em dobro.` : `At level ${ELITE_HUNTING} he opens the elite hunt: stronger prey, double prize.`) : pt ? "A tarefa com estrela é a caçada de elite." : "The task with a star is the elite hunt."}
            </span>
          </div>
        </div>
        {big.itemId ? (
          <div className="journey-row is-slim" data-testid="big-prize">
            <ItemIcon item={ITEMS[big.itemId]} size={34} />
            <div className="journey-copy"><strong>{pt ? "Prêmio maior" : "Big prize"}: {pt ? ITEMS[big.itemId].namePt : ITEMS[big.itemId].name}</strong><span className="journey-reward">{big.left === 1 ? (pt ? "Vem com a próxima tarefa cumprida." : "It comes with the next finished task.") : pt ? `Faltam ${big.left} tarefas de caça.` : `${big.left} hunting tasks to go.`}</span></div>
          </div>
        ) : null}
        {active ? (
          <div className="journey-row is-active">
            {face(active.templateId)}
            <div className="journey-copy">
              <strong>
                {monsterName(active.templateId)} {active.progress}/{active.required}
              </strong>
              <Meter value={active.progress} max={active.required} />
              {reward(active.templateId, active.required, active.elite)}
            </div>
            {followButton(FOLLOW_CONTRACT)}
            {following === FOLLOW_CONTRACT ? <button type="button" className="btn btn-primary btn-compact" data-testid="walk-contract" onClick={onHunt}>{pt ? "Ir até lá" : "Walk there"}</button> : null}
            <button type="button" className="btn btn-compact" onClick={() => onAction({ type: "contract_drop" })}>
              {pt ? "Largar" : "Drop"}
            </button>
          </div>
        ) : (
          contractOffers(player).map((offer) => (
            <div key={offer.templateId} className="journey-row">
              {face(offer.templateId)}
              <div className="journey-copy">
                <strong>
                  {offer.elite ? "★ " : ""}{pt ? "Derrotar" : "Defeat"} {offer.required}x {monsterName(offer.templateId)}
                </strong>
                {reward(offer.templateId, offer.required, offer.elite)}
                {trackButton(offer.templateId)}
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
              {quest.completed ? (pt ? "Concluída" : "Done") : `${quest.progress}/${quest.required} (+${quest.rewardGold}g, +${quest.rewardXp} XP)`}
            </span>
          </div>
        ))}
      </>
    );
  };

  const forge = () => {
    const worn = Object.values(player.equipment).filter((item): item is ItemDef => canForge(item));
    return (
      <>
        {worn.map((item) => {
          const level = forgeLevel(player, item);
          const cost = forgeCost(item, level);
          return (
            <div key={item.id} className="journey-row">
              <ItemIcon item={item} size={40} />
              <div className="journey-copy">
                <strong>{forgedName(player, item, lang)}</strong>
                {cost ? (
                  <Price player={player} lang={lang} cost={cost} />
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
        <div className="faint">{pt ? "A forja melhora o que você está usando. Toda peça vai até +5; as de nível 15 em diante, até +8." : "The forge improves what you are wearing. Every piece reaches +5; those of level 15 and up, +8."}</div>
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
      <SellSpoils player={player} lang={lang} inVillage={inVillage} onSell={() => onAction({ type: "sell_spoils" })} />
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
            {sellableQty(player, item) > 1 ? (
              <button type="button" className="btn btn-compact" data-testid={`sell-all-${item.id}`} disabled={!inVillage} onClick={() => onAction({ type: "shop_sell", itemId: item.id, all: true })}>
                {pt ? "Todos" : "All"} +{sellPrice(item) * sellableQty(player, item)}g
              </button>
            ) : null}
          </div>
        ))}
    </>
  );

  const bestiary = () => {
    const ids = Object.keys(MONSTER_LEVEL);
    const seen = ids.filter((id) => progress.kills[id] > 0).length;
    const rarity = (chance: number) => <span style={{ color: GRADES[gradeOf(chance)].color }}>{GRADES[gradeOf(chance)][lang]}</span>;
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
              {face(id)}
              <div className="journey-copy">
                <strong>{known ? monsterName(id) : "???"}</strong>
                {trackButton(id)}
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
                      const shown = stage >= 2 || gradeOf(drop.chance) === "common";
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
        {!inVillage && tab !== "bestiary" && tab !== "items" && tab !== "news" && tab !== "story" && tab !== "chronicles" && tab !== "gather" ? (
          <div className="journey-notice">{pt ? "Volte a uma cidade para negociar." : "Return to a city to do business."}</div>
        ) : null}
        <div className="journey-list">
          {tab === "story" ? story() : tab === "chronicles" ? <ChronicleTab player={player} lang={lang} onAction={onAction} /> : tab === "contracts" ? contracts() : tab === "gather" ? <GatherTab player={player} lang={lang} onAction={onAction} /> : tab === "craft" ? <WorkshopTab player={player} lang={lang} inVillage={inVillage} stats={(item) => itemStats(item, player, lang)} onAction={onAction} /> : tab === "forge" ? forge() : tab === "shop" ? shop() : tab === "items" ? <ItemsTab player={player} lang={lang} stats={(item) => itemStats(item, player, lang)} /> : tab === "news" ? news() : bestiary()}
        </div>
      </div>
    </div>
  );
}
