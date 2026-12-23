import { capTone, carriedWeight, freeCap, maxCap } from "./capacity";
import { goldFromStacks, isCoinItem, splitCoinDisplayStacks } from "./coins";
import { ItemIcon } from "./icons";
import { isItemEquipped } from "./helpers";
import { weaponAllowedFor, weaponRestrictionMessage } from "./weapons";
import type { EquipSlot, InventoryEntry, ItemDef, Lang, PlayerState } from "./types";

export type HudContainer = "bag" | "depot";

export type HudSelection =
  | {
      kind: "equip";
      slot:
        | "amulet"
        | "head"
        | "backpack"
        | "weapon"
        | "armor"
        | "shield"
        | "ring"
        | "legs"
        | "ammo"
        | "boots"
        | "soul"
        | "cap";
    }
  | { kind: "bag"; itemId: string }
  | { kind: "depot"; itemId: string };

type Silhouette =
  | "amulet"
  | "helmet"
  | "backpack"
  | "weapon"
  | "armor"
  | "shield"
  | "ring"
  | "legs"
  | "ammo"
  | "boots";

const BAG_SLOTS = 20;

function silhouettePath(kind: Silhouette): string {
  switch (kind) {
    case "amulet":
      return "M12 4a3 3 0 110 6 3 3 0 010-6zm-1 7h2v3l3 5H8l3-5v-3z";
    case "helmet":
      return "M6 14c0-5 3-8 8-8s8 3 8 8v3H6v-3zm2 4h10v2H8v-2z";
    case "backpack":
      return "M8 8h8l2 3v9H6v-9l2-3zm2-3h4v3h-4V5zm-1 8h6v2H9v-2z";
    case "weapon":
      return "M11 3h2v13h3v2h-3v3h-2v-3H8v-2h3V3z";
    case "armor":
      return "M8 6h10l2 4v10H6V10l2-4zm2 3v8h6V9h-6z";
    case "shield":
      return "M12 3l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3z";
    case "ring":
      return "M12 6a6 6 0 110 12 6 6 0 010-12zm0 3a3 3 0 100 6 3 3 0 000-6z";
    case "legs":
      return "M8 5h10v6l-1 11h-3l-1-8-1 8H9L8 11V5z";
    case "ammo":
      return "M11 3l2 4v12h-2V7L9 5l2-2zm-4 14h10v3H7v-3z";
    case "boots":
      return "M8 6h4v9h5v4H7V10l1-4zm8 0h4l1 4v9h-5v-4h4V6z";
  }
}

function SlotSilhouette({ kind }: { kind: Silhouette }) {
  return (
    <svg className="slot-silhouette" viewBox="0 0 24 24" aria-hidden="true">
      <path d={silhouettePath(kind)} fill="#3a3a3a" />
    </svg>
  );
}

export { carriedWeight };

export function conciseItemStats(item: ItemDef): string {
  if (item.kind === "weapon") {
    const bits = [`Atk ${item.attack ?? item.maxDmg ?? 0}`, `Def ${item.defense ?? item.defBonus ?? 0}`];
    if (item.range) bits.push(`R${item.range}`);
    return bits.join(" · ");
  }
  if (item.kind === "ring") {
    return `Atk ${item.atkBonus ?? 0} · Def ${item.defBonus ?? 0}`;
  }
  if (item.kind === "consumable") {
    return item.healHp ? `+${item.healHp} HP` : `+${item.healMana ?? 0} MP`;
  }
  if (item.kind === "coin") {
    return `${item.value} gp`;
  }
  return `Def ${item.defBonus ?? 0}`;
}

function itemName(item: ItemDef, lang: Lang): string {
  return lang === "pt" ? item.namePt : item.name;
}

function equippedInSlot(player: PlayerState, slot: EquipSlot | "ring"): ItemDef | null {
  if (slot === "ring") return player.equippedRing;
  return player.equipment[slot];
}

interface TibiaHudProps {
  lang: Lang;
  player: PlayerState;
  depot: InventoryEntry[];
  bagOpen: boolean;
  minimized: boolean;
  container: HudContainer;
  inVillage: boolean;
  selection: HudSelection | null;
  onSelect: (selection: HudSelection | null) => void;
  onToggleBag: () => void;
  onOpenBag: () => void;
  onMinimize: () => void;
  onExpand: () => void;
  onShowBag: () => void;
  onShowDepot: () => void;
  onEquip: (item: ItemDef) => void;
  onUnequip: (slot: EquipSlot | "ring") => void;
  onUse: (item: ItemDef) => void;
  onDeposit: (item: ItemDef) => void;
  onWithdraw: (item: ItemDef) => void;
}

export function TibiaHud({
  lang,
  player,
  depot,
  bagOpen,
  minimized,
  container,
  inVillage,
  selection,
  onSelect,
  onToggleBag,
  onOpenBag,
  onMinimize,
  onExpand,
  onShowBag,
  onShowDepot,
  onEquip,
  onUnequip,
  onUse,
  onDeposit,
  onWithdraw,
}: TibiaHudProps) {
  const pt = lang === "pt";
  const showingDepot = inVillage && container === "depot";
  const containerItems = splitCoinDisplayStacks(showingDepot ? depot : player.inventory);
  const weight = freeCap(player);
  const capClass = capTone(player);

  const selectedItem = resolveSelectedItem(player, depot, selection);
  const selectedEquipSlot =
    selection?.kind === "equip" &&
    selection.slot !== "amulet" &&
    selection.slot !== "backpack" &&
    selection.slot !== "ammo" &&
    selection.slot !== "soul" &&
    selection.slot !== "cap"
      ? selection.slot
      : selectedItem
        ? slotFromItem(selectedItem)
        : null;

  if (minimized) {
    const weapon = player.equipment.weapon;
    return (
      <div className="tibia-hud tibia-hud-min">
        <div className="tibia-min-bar">
          <span className="tibia-min-title">{pt ? "Itens & Bolsa" : "Items & Bag"}</span>
          <span className="tibia-min-weapon">
            {weapon ? <ItemIcon item={weapon} size={18} /> : null}
            <span>{weapon ? itemName(weapon, lang) : pt ? "Mãos" : "Fists"}</span>
          </span>
          <span className="tibia-min-stat">{goldFromStacks(player.inventory)}g</span>
          <span className={`tibia-min-stat cap-${capClass}`}>Cap {weight}</span>
          <button type="button" className="tibia-min-toggle" onClick={onExpand}>
            {pt ? "▸ Expandir" : "▸ Expand"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tibia-hud">
      <div className="tibia-hud-toolbar">
        <button type="button" className="tibia-min-toggle" onClick={onMinimize}>
          {pt ? "▾ Minimizar" : "▾ Minimize"}
        </button>
      </div>
      <div className="tibia-hud-grid">
        <section className="tibia-frame tibia-equip" aria-label={pt ? "Equipamento" : "Equipment"}>
          <div className="tibia-slot-grid tibia-equip-grid">
            <EquipSlotButton
              label={pt ? "Amuleto" : "Amulet"}
              silhouette="amulet"
              selected={selection?.kind === "equip" && selection.slot === "amulet"}
              onClick={() => onSelect({ kind: "equip", slot: "amulet" })}
            />
            <EquipSlotButton
              label={pt ? "Capacete" : "Helmet"}
              silhouette="helmet"
              item={player.equipment.head}
              selected={selection?.kind === "equip" && selection.slot === "head"}
              onClick={() => onSelect({ kind: "equip", slot: "head" })}
            />
            <EquipSlotButton
              label={pt ? "Mochila" : "Backpack"}
              silhouette="backpack"
              backpack
              selected={selection?.kind === "equip" && selection.slot === "backpack"}
              onClick={() => {
                if (bagOpen) onToggleBag();
                else onOpenBag();
                onSelect({ kind: "equip", slot: "backpack" });
              }}
            />
            <EquipSlotButton
              label={pt ? "Arma" : "Weapon"}
              silhouette="weapon"
              item={player.equipment.weapon}
              selected={selection?.kind === "equip" && selection.slot === "weapon"}
              onClick={() => onSelect({ kind: "equip", slot: "weapon" })}
            />
            <EquipSlotButton
              label={pt ? "Armadura" : "Armor"}
              silhouette="armor"
              item={player.equipment.armor}
              selected={selection?.kind === "equip" && selection.slot === "armor"}
              onClick={() => onSelect({ kind: "equip", slot: "armor" })}
            />
            <EquipSlotButton
              label={pt ? "Escudo" : "Shield"}
              silhouette="shield"
              item={player.equipment.shield}
              selected={selection?.kind === "equip" && selection.slot === "shield"}
              onClick={() => onSelect({ kind: "equip", slot: "shield" })}
            />
            <EquipSlotButton
              label={pt ? "Anel" : "Ring"}
              silhouette="ring"
              item={player.equippedRing}
              selected={selection?.kind === "equip" && selection.slot === "ring"}
              onClick={() => onSelect({ kind: "equip", slot: "ring" })}
            />
            <EquipSlotButton
              label={pt ? "Calças" : "Legs"}
              silhouette="legs"
              item={player.equipment.legs}
              selected={selection?.kind === "equip" && selection.slot === "legs"}
              onClick={() => onSelect({ kind: "equip", slot: "legs" })}
            />
            <EquipSlotButton
              label={pt ? "Munição" : "Ammo"}
              silhouette="ammo"
              selected={selection?.kind === "equip" && selection.slot === "ammo"}
              onClick={() => onSelect({ kind: "equip", slot: "ammo" })}
            />
            <button
              type="button"
              className={`tibia-slot tibia-mini${selection?.kind === "equip" && selection.slot === "soul" ? " is-selected" : ""}`}
              aria-label={pt ? `Nível ${player.level}` : `Level ${player.level}`}
              onClick={() => onSelect({ kind: "equip", slot: "soul" })}
            >
              <span className="tibia-mini-k">Lv</span>
              <span className="tibia-mini-v">{player.level}</span>
            </button>
            <EquipSlotButton
              label={pt ? "Botas" : "Boots"}
              silhouette="boots"
              item={player.equipment.boots}
              selected={selection?.kind === "equip" && selection.slot === "boots"}
              onClick={() => onSelect({ kind: "equip", slot: "boots" })}
            />
            <button
              type="button"
              className={`tibia-slot tibia-mini cap-${capClass}${selection?.kind === "equip" && selection.slot === "cap" ? " is-selected" : ""}`}
              aria-label={pt ? `Capacidade livre ${weight}` : `Free capacity ${weight}`}
              onClick={() => onSelect({ kind: "equip", slot: "cap" })}
            >
              <span className="tibia-mini-k">Cap</span>
              <span className="tibia-mini-v">{weight}</span>
            </button>
          </div>
        </section>

        <section className="tibia-frame tibia-pack" aria-label={showingDepot ? "Depot" : pt ? "Bolsa" : "Backpack"}>
          <div className="tibia-pack-head">
            <SlotSilhouette kind="backpack" />
            <div className="tibia-pack-tabs">
              <button
                type="button"
                className={`tibia-tab${!showingDepot ? " is-active" : ""}`}
                onClick={onShowBag}
              >
                {pt ? "Bolsa" : "Backpack"}
              </button>
              {inVillage ? (
                <button
                  type="button"
                  className={`tibia-tab${showingDepot ? " is-active" : ""}`}
                  onClick={onShowDepot}
                >
                  Depot
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="tibia-close"
              aria-label={pt ? "Fechar bolsa" : "Close backpack"}
              onClick={onToggleBag}
            >
              ×
            </button>
          </div>
          {bagOpen ? (
            <div className="tibia-slot-grid tibia-pack-grid">
              {Array.from({ length: BAG_SLOTS }, (_, index) => {
                const entry = containerItems[index];
                if (!entry) {
                  return <div key={`empty-${index}`} className="tibia-slot tibia-slot-empty" />;
                }
                const equipped = !showingDepot && isItemEquipped(player, entry.item.id);
                const incompatible =
                  !showingDepot && entry.item.kind === "weapon" && !weaponAllowedFor(player, entry.item);
                const selected =
                  (selection?.kind === "bag" && !showingDepot && selection.itemId === entry.item.id) ||
                  (selection?.kind === "depot" && showingDepot && selection.itemId === entry.item.id);
                return (
                  <button
                    key={`${entry.item.id}-${index}`}
                    type="button"
                    className={`tibia-slot${equipped ? " is-equipped" : ""}${selected ? " is-selected" : ""}${incompatible ? " is-incompatible" : ""}`}
                    aria-label={itemName(entry.item, lang)}
                    onClick={() =>
                      onSelect({
                        kind: showingDepot ? "depot" : "bag",
                        itemId: entry.item.id,
                      })
                    }
                  >
                    <ItemIcon item={entry.item} size={28} />
                    {entry.qty > 1 || isCoinItem(entry.item) ? <span className="tibia-qty">{entry.qty}</span> : null}
                  </button>
                );
              })}
            </div>
          ) : (
            <button type="button" className="tibia-pack-closed" onClick={onOpenBag}>
              {pt ? "Bolsa fechada" : "Backpack closed"}
            </button>
          )}
        </section>
      </div>

      <div className="tibia-action-bar">
        {renderActionBar({
          lang,
          player,
          selection,
          selectedItem,
          selectedEquipSlot,
          showingDepot,
          inVillage,
          weight,
          onEquip,
          onUnequip,
          onUse,
          onDeposit,
          onWithdraw,
        })}
      </div>
    </div>
  );
}

function EquipSlotButton({
  label,
  silhouette,
  item,
  backpack,
  selected,
  onClick,
}: {
  label: string;
  silhouette: Silhouette;
  item?: ItemDef | null;
  backpack?: boolean;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`tibia-slot${backpack ? " tibia-backpack-slot" : ""}${selected ? " is-selected" : ""}`}
      aria-label={label}
      onClick={onClick}
    >
      {item ? <ItemIcon item={item} size={28} /> : <SlotSilhouette kind={silhouette} />}
    </button>
  );
}

function slotFromItem(item: ItemDef): EquipSlot | "ring" | null {
  if (item.kind === "weapon") return "weapon";
  if (item.kind === "ring") return "ring";
  if (item.kind === "helmet") return "head";
  if (item.kind === "armor") return "armor";
  if (item.kind === "legs") return "legs";
  if (item.kind === "boots") return "boots";
  if (item.kind === "shield") return "shield";
  return null;
}

function resolveSelectedItem(
  player: PlayerState,
  depot: InventoryEntry[],
  selection: HudSelection | null,
): ItemDef | null {
  if (!selection) return null;
  if (selection.kind === "bag") {
    return player.inventory.find((entry) => entry.item.id === selection.itemId)?.item ?? null;
  }
  if (selection.kind === "depot") {
    return depot.find((entry) => entry.item.id === selection.itemId)?.item ?? null;
  }
  if (
    selection.slot === "amulet" ||
    selection.slot === "backpack" ||
    selection.slot === "ammo" ||
    selection.slot === "soul" ||
    selection.slot === "cap"
  ) {
    return null;
  }
  return equippedInSlot(player, selection.slot);
}

function renderActionBar({
  lang,
  player,
  selection,
  selectedItem,
  selectedEquipSlot,
  showingDepot,
  inVillage,
  weight,
  onEquip,
  onUnequip,
  onUse,
  onDeposit,
  onWithdraw,
}: {
  lang: Lang;
  player: PlayerState;
  selection: HudSelection | null;
  selectedItem: ItemDef | null;
  selectedEquipSlot: EquipSlot | "ring" | null;
  showingDepot: boolean;
  inVillage: boolean;
  weight: number;
  onEquip: (item: ItemDef) => void;
  onUnequip: (slot: EquipSlot | "ring") => void;
  onUse: (item: ItemDef) => void;
  onDeposit: (item: ItemDef) => void;
  onWithdraw: (item: ItemDef) => void;
}) {
  const pt = lang === "pt";
  if (!selection) {
    return <div className="tibia-action-hint">{pt ? "Toque um item para ver as ações." : "Tap an item to see actions."}</div>;
  }
  if (selection.kind === "equip" && selection.slot === "soul") {
    return (
      <div className="tibia-action-copy">
        <strong>Lv {player.level}</strong>
        <span>
          HP {player.hp}/{player.maxHp} · MP {player.mana}/{player.maxMana}
        </span>
      </div>
    );
  }
  if (selection.kind === "equip" && selection.slot === "cap") {
    return (
      <div className="tibia-action-copy">
        <strong>Cap {weight}</strong>
        <span>
          {pt
            ? `Capacidade livre. Máx ${maxCap(player)} oz · carregado ${carriedWeight(player)} oz.`
            : `Free capacity. Max ${maxCap(player)} oz · carried ${carriedWeight(player)} oz.`}
        </span>
      </div>
    );
  }
  if (selection.kind === "equip" && (selection.slot === "amulet" || selection.slot === "ammo")) {
    return (
      <div className="tibia-action-copy">
        <strong>{selection.slot === "amulet" ? (pt ? "Amuleto" : "Amulet") : pt ? "Munição" : "Ammo"}</strong>
        <span>{pt ? "Slot vazio." : "Empty slot."}</span>
      </div>
    );
  }
  if (selection.kind === "equip" && selection.slot === "backpack") {
    return (
      <div className="tibia-action-copy">
        <strong>{pt ? "Mochila" : "Backpack"}</strong>
        <span>{pt ? "Toque de novo para abrir ou fechar a bolsa." : "Tap again to open or close the bag."}</span>
      </div>
    );
  }
  if (!selectedItem) {
    return (
      <div className="tibia-action-copy">
        <strong>{pt ? "Vazio" : "Empty"}</strong>
        <span>{pt ? "Nenhum item neste slot." : "No item in this slot."}</span>
      </div>
    );
  }

  const equipped = isItemEquipped(player, selectedItem.id);
  const incompatible = selectedItem.kind === "weapon" && !weaponAllowedFor(player, selectedItem);
  return (
    <>
      <div className="tibia-action-copy">
        <strong>{itemName(selectedItem, lang)}</strong>
        <span>{conciseItemStats(selectedItem)}</span>
        {incompatible ? <span className="incompatible-tag">{weaponRestrictionMessage(player.vocation, lang)}</span> : null}
      </div>
      <div className="tibia-action-btns">
        {showingDepot || selection.kind === "depot" ? (
          <button type="button" className="btn btn-compact" onClick={() => onWithdraw(selectedItem)}>
            {pt ? "Retirar" : "Withdraw"}
          </button>
        ) : (
          <>
            {selectedItem.kind === "coin" ? null : selectedItem.kind === "consumable" ? (
              <button type="button" className="btn btn-compact" onClick={() => onUse(selectedItem)}>
                {pt ? "Usar" : "Use"}
              </button>
            ) : equipped && selectedEquipSlot ? (
              <button type="button" className="btn btn-compact" onClick={() => onUnequip(selectedEquipSlot)}>
                {pt ? "Desequipar" : "Unequip"}
              </button>
            ) : (
              <button type="button" className="btn btn-compact" onClick={() => onEquip(selectedItem)}>
                {pt ? "Equipar" : "Equip"}
              </button>
            )}
            {inVillage ? (
              <button type="button" className="btn btn-compact" onClick={() => onDeposit(selectedItem)}>
                {pt ? "Depositar" : "Deposit"}
              </button>
            ) : null}
          </>
        )}
      </div>
    </>
  );
}
