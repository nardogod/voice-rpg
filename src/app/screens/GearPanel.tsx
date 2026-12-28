import { TibiaHud } from "../../game/ui/TibiaHud";
import { useHand, useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** What is worn, and the bag beside it. */
export function GearPanel({ app }: { app: App }) {
  const {
    lang, game, bagOpen, hudMinimized, hudContainer, hudSelection, setHudSelection, bagOpenRef, setBagOpen,
    setHudContainer, hudMinimizedRef, setHudMinimized, inVillage, runAction, openJourney,
  } = app;
  // On a computer there is room: the bag never folds.
  const [desk, hand] = [useWide(), useHand()];
  const wide = desk || hand;

  return (
    <div className="panel gear-panel">
      <TibiaHud
        lang={lang}
        player={game.player}
        depot={game.depot}
        bagOpen={bagOpen}
        minimized={hudMinimized && !wide}
        container={hudContainer}
        inVillage={inVillage}
        selection={hudSelection}
        onSelect={setHudSelection}
        onToggleBag={() => {
          const nextOpen = !bagOpenRef.current;
          bagOpenRef.current = nextOpen;
          setBagOpen(nextOpen);
          if (!nextOpen) setHudContainer("bag");
        }}
        onOpenBag={() => {
          bagOpenRef.current = true;
          setBagOpen(true);
        }}
        onMinimize={() => {
          hudMinimizedRef.current = true;
          setHudMinimized(true);
        }}
        onExpand={() => {
          hudMinimizedRef.current = false;
          setHudMinimized(false);
        }}
        onShowBag={() => {
          setHudContainer("bag");
          bagOpenRef.current = true;
          setBagOpen(true);
        }}
        onShowCraft={() => {
          setHudContainer("craft");
          setHudSelection(null);
          bagOpenRef.current = true;
          setBagOpen(true);
        }}
        onShowSpoils={() => {
          setHudContainer("spoils");
          setHudSelection(null);
          bagOpenRef.current = true;
          setBagOpen(true);
        }}
        onSellSpoils={() => runAction({ type: "sell_spoils" })}
        onShowDepot={() => {
          if (!inVillage) {
            runAction({
              type: "blocked",
              reason:
                lang === "pt"
                  ? "REGRA BLOQUEADA: O Depot só pode ser usado dentro da cidade."
                  : "RULE BLOCKED: The Depot can only be used inside the city.",
            });
            return;
          }
          setHudContainer("depot");
          bagOpenRef.current = true;
          setBagOpen(true);
        }}
        onEquip={(item) => {
          runAction({ type: "equip_item", itemQuery: item.name });
          setHudSelection(null);
        }}
        onUnequip={(slot) => {
          runAction({ type: "unequip_item", slot });
          setHudSelection(null);
        }}
        onUse={(item) => runAction({ type: "use_item", itemQuery: item.name })}
        onForge={() => openJourney("forge")}
        onDeposit={(item) =>
          runAction({
            type: "depot_deposit",
            itemQuery: item.name,
            qty: item.kind === "coin" ? game.player.inventory.find((entry) => entry.item.id === item.id)?.qty ?? 1 : 1,
          })
        }
        onDrop={(item, qty) => {
          runAction({ type: "drop_item", itemQuery: item.name, qty });
          setHudSelection(null);
        }}
        onAutoLoot={(on) => runAction({ type: "loot_auto", on })}
        onStore={(material) => runAction({ type: "depot_store", material })}
        onWithdraw={(item) =>
          runAction({
            type: "depot_withdraw",
            itemQuery: item.name,
            qty: item.kind === "coin" ? game.depot.find((entry) => entry.item.id === item.id)?.qty ?? 1 : 1,
          })
        }
      />
    </div>
  );
}
