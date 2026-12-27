import { slotForItem } from "../../game/helpers";
import { ItemIcon } from "../../game/art/icons";
import type { InventoryEntry, QuestState } from "../../game/types";
import { equipBlock } from "../../game/combat/weapons";
import { itemBonusLabel } from "../shared";
import type { App } from "../useGame";

/** Inventory and quests as lists. */
export function BagPanel({ app }: { app: App }) {
  const { activeTab, setActiveTab, lang, game, runAction } = app;

  return (
    <div className="panel bag-panel">
      <div className="tabs">
        <button
          type="button"
          className={activeTab === "inventory" ? "btn btn-primary" : "btn"}
          onClick={() => setActiveTab("inventory")}
        >
          {lang === "pt" ? "Bolsa" : "Bag"} ({game.player.inventory.length})
        </button>
        <button
          type="button"
          className={activeTab === "quests" ? "btn btn-primary" : "btn"}
          onClick={() => setActiveTab("quests")}
        >
          {lang === "pt" ? "Missões" : "Quests"} (
          {game.quests.filter((q: QuestState) => q.completed).length}/{game.quests.length})
        </button>
      </div>

      {activeTab === "inventory" ? (
        <div className="inv-list">
          {game.player.inventory.map((entry: InventoryEntry) => {
            const incompatible =
              equipBlock(game.player, entry.item, lang) !== null;
            const label = lang === "pt" ? entry.item.namePt : entry.item.name;
            return (
              <div key={entry.item.id} className={`inv-row${incompatible ? " is-incompatible" : ""}`}>
                <div className="inv-main">
                  <ItemIcon item={entry.item} qty={entry.qty} />
                  <span className="inv-name">
                    {label} {entry.qty > 1 ? `x${entry.qty}` : ""}
                  </span>
                  <span className="faint" style={{ marginLeft: 6 }}>
                    {itemBonusLabel(entry.item)}
                  </span>
                  {incompatible ? (
                    <span className="incompatible-tag">
                      {lang === "pt" ? "Incompatível" : "Incompatible"}
                    </span>
                  ) : null}
                </div>
                {entry.item.kind === "consumable" ? (
                  <button
                    type="button"
                    className="btn btn-compact"
                    onClick={() => runAction({ type: "use_item", itemQuery: entry.item.name })}
                  >
                    {entry.item.visual.shape === "key" ? (lang === "pt" ? "Ir para a masmorra" : "Go to the dungeon") : lang === "pt" ? "Usar" : "Use"}
                  </button>
                ) : slotForItem(entry.item) === null ? null : (
                  <button
                    type="button"
                    className="btn btn-compact"
                    onClick={() => runAction({ type: "equip_item", itemQuery: entry.item.name })}
                  >
                    {lang === "pt" ? "Equipar" : "Equip"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="quest-list">
          {game.quests.map((q: QuestState) => (
            <div key={q.id} className="quest-row">
              <span className={q.completed ? "quest-done" : undefined}>
                {lang === "pt" ? q.titlePt : q.title}
              </span>
              <span className="muted">
                {q.completed
                  ? lang === "pt"
                    ? "Concluída"
                    : "Done"
                  : `${q.progress}/${q.required} (+${q.rewardGold}g)`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
