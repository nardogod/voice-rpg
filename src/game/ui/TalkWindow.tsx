import { ColdAnvil } from "./ColdAnvil";
import { TRADES_FOR, marksOf, sealsOf, type Trade } from "../adventure/coffers";
import { SURGES, SURGE_FORCE, SURGE_SECONDS } from "../content/surges";
import { startAt } from "./WorkshopTab";
import { Likeness } from "../art/Likeness";
import { useEffect } from "react";
import { ITEMS, type NpcId } from "../content/data";
import { SHOPS } from "../content/shops";
import { LookBook } from "./LookBook";
import { PrizeRow } from "./PrizeRow";
import { ItemIcon, PixImage } from "../art/icons";
import { buildItemIcon } from "../art/itemIcons";
import { npcSprite, npcWho } from "../art/npcArt";
import { QUEST_ITEMS, npcName, questParts, questGold, questXp, rewardItems, fateOptions, isGone, smallTalk, talkEntries } from "../adventure/story";
import type { Lang, GameAction, PlayerState } from "../types";

export function QuestPartIcon({ id, size }: { id: string; size: number }) {
  const item = QUEST_ITEMS[id];
  return item ? <PixImage pix={buildItemIcon(item.visual).trimmed()} size={size} className="item-icon" /> : null;
}

/** Talking to somebody on the map: what they need, and one button for each thing you can do. */
export function TalkWindow({
  npcId,
  lang,
  player,
  notice,
  onAction,
  onClose,
  onShop,
}: {
  npcId: NpcId;
  lang: Lang;
  player: PlayerState;
  notice: string;
  onAction: (action: GameAction) => void;
  onClose: () => void;
  onShop: () => void;
}) {
  const pt = lang === "pt";
  const entries = talkEntries(player, npcId, lang);
  const gone = isGone(player, npcId);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="map-overlay talk-overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="map-modal talk-modal" data-testid="talk-window" role="dialog" aria-modal="true" aria-label={npcName(npcId, lang)}>
        <div className="talk-head">
          {gone ? null : <Likeness who={npcWho(npcId)} old={() => npcSprite(npcId, 0)} width={64} height={64} className="monster-portrait" />}
          <strong>{gone && !notice ? (pt ? "Uma cadeira vazia" : "An empty chair") : npcName(npcId, lang)}</strong>
          <button type="button" className="btn btn-compact" data-testid="talk-close" onClick={onClose}>
            {pt ? "Fechar" : "Close"}
          </button>
        </div>
        {notice ? <div className="talk-text is-told" role="status">{notice.replaceAll(" ⭐", "\n⭐")}</div> : null}
        {entries.length === 0 && !notice ? <p className="talk-text">{smallTalk(npcId, lang, player)}</p> : null}
        {SHOPS[npcId]?.service === "looks" ? <LookBook lang={lang} girl={Boolean(player.girl)} tone={player.tone} /> : null}
        {SHOPS[npcId]?.service === "potions" ? (
          <div className="talk-wares">
            {(["health_potion", "mana_potion"] as const).map((id) => (
              <button key={id} type="button" className="btn btn-primary" data-testid={`ware-${id}`} onClick={() => onAction({ type: "buy", itemId: id })}>
                <ItemIcon item={ITEMS[id]} size={28} /> {pt ? ITEMS[id].namePt : ITEMS[id].name} · {ITEMS[id].value}g
              </button>
            ))}
            <button type="button" className="btn" data-testid="talk-alchemy" onClick={() => { startAt.craft = "alchemy"; onShop(); }}>{pt ? "Fazer poções" : "Brew potions"}</button>
            <small className="muted">{pt ? "À venda, só a mais simples. As mais fortes se fazem com Alquimia." : "Only the plainest is for sale. The stronger ones are made with Alchemy."}</small>
          </div>
        ) : null}
        {SHOPS[npcId] && !["potions", "heal", "depot", "looks"].includes(SHOPS[npcId]!.service) ? (
          <button type="button" className="btn" data-testid="talk-shop" onClick={onShop}>{pt ? "Abrir" : "Open"}: {SHOPS[npcId]!.label[lang]}</button>
        ) : null}
        {npcId === "bento" ? <ColdAnvil player={player} lang={lang} onAction={onAction} /> : null}
        {npcId === "greta" ? (
          <section className="talk-quest" data-testid="marks">
            <div className="talk-title">{pt ? `Marcas de Caça: ${marksOf(player)}` : `Hunt Marks: ${marksOf(player)}`}{sealsOf(player) > 0 ? ` · ${TRADES_FOR.seal.name[lang]}: ${sealsOf(player)}` : ""}</div>
            <p className="talk-text">{pt ? "Cada caverna funda tem um dono, no andar 3. Vencer um deles vale uma marca." : "Every deep cave has an owner, on floor 3. Beating one of them is worth a mark."}</p>
            <div className="talk-wares">
              {(Object.keys(TRADES_FOR) as Trade[]).map((what) => (
                <button key={what} type="button" className="btn btn-primary" data-testid={`marks-${what}`} disabled={marksOf(player) < TRADES_FOR[what].marks} title={TRADES_FOR[what].tells[lang]} onClick={() => onAction({ type: "marks", what })}>
                  {TRADES_FOR[what].name[lang]} · {TRADES_FOR[what].marks} {pt ? "marcas" : "marks"}
                </button>
              ))}
              <small className="muted">{TRADES_FOR.seal.name[lang]}: {TRADES_FOR.seal.tells[lang]}</small>
            </div>
          </section>
        ) : null}
        {entries.map(({ quest, status, text }) => (
          <section key={quest.id} className="talk-quest">
            <div className="talk-title">
              {quest.chapter ? `${pt ? "Capítulo" : "Chapter"} ${quest.chapter}: ` : ""}
              {quest.surge ? `${pt ? "Modo super" : "Super mode"} ${quest.surge}/3: ` : ""}
              {quest.title[lang]}
            </div>
            {quest.surge ? <p className="talk-text"><b style={{ color: SURGES[quest.branch!].color }}>{SURGES[quest.branch!].name[lang]}</b>: {pt ? `+${Math.round(SURGE_FORCE[quest.surge] * 100)}% de dano por ${SURGE_SECONDS[quest.surge]} segundos, e ${SURGES[quest.branch!].does.pt}.` : `+${Math.round(SURGE_FORCE[quest.surge] * 100)}% damage for ${SURGE_SECONDS[quest.surge]} seconds, and it ${SURGES[quest.branch!].does.en}.`}</p> : null}
            <p className="talk-text">{text}</p>
            <div className="quest-parts">
              {questParts(player, quest, lang).map((part) => (
                <span key={part.id} className={part.have >= part.need ? "is-complete" : undefined}>
                  <QuestPartIcon id={part.id} size={26} /> {part.label} {part.have}/{part.need}
                </span>
              ))}
            </div>
            <PrizeRow prize={{ gold: questGold(quest), xp: questXp(quest), items: rewardItems(player, quest), materials: quest.reward.materials, art: quest.reward.vita ? "vita" : quest.reward.art }} lang={lang} />
            {status === "ready" && fateOptions(player, quest.id).length > 0 ? (
              <div className="fate-options">
                {fateOptions(player, quest.id).map((option, i) => (
                  <button key={option.id} type="button" className="btn" data-testid={`fate-${quest.id}-${option.id}`} onClick={() => onAction({ type: "quest_deliver", questId: quest.id, pick: option.id })}>
                    <b>{i + 1}</b> {option.label[lang]}
                  </button>
                ))}
                <small className="muted">{pt ? "Ninguém vai dizer qual é a certa. Não dá para voltar atrás." : "Nobody will say which one is right. It cannot be undone."}</small>
              </div>
            ) : status === "active" ? null : (
              <button
                type="button"
                className="btn btn-primary"
                data-testid={`talk-${status === "ready" ? "deliver" : "accept"}-${quest.id}`}
                onClick={() => onAction({ type: status === "ready" ? "quest_deliver" : "quest_accept", questId: quest.id })}
              >
                {status === "ready" ? (pt ? "Entregar" : "Deliver") : pt ? "Aceitar missão" : "Accept quest"}
              </button>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
