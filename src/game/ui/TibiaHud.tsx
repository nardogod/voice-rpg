import { inHand } from "../combat/shieldArm";
import { SellSpoils } from "./SellSpoils";
import { isSpoil } from "../player/progress";
import { capTone, carriedWeight, freeCap, maxCap } from "../player/capacity";
import { goldFromStacks, isCoinItem, splitCoinDisplayStacks } from "../player/coins";
import { countMaterials } from "../player/materials";
import { MATERIALS, forgeLevel, forgedName, sellPrice } from "../player/progress";
import { ItemIcon, MaterialIcon, SlotIcon } from "../art/icons";
import { equipBlock } from "../combat/weapons";
import { ELEMENT_NAMES } from "../combat/elements";
import type { DamageElement, EquipSlot, InventoryEntry, ItemDef, Lang, MaterialId, PlayerState } from "../types";

/** "craft" holds the materials: they weigh nothing and never take room in the bag. */
export type HudContainer = "bag" | "craft" | "spoils" | "depot";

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
  | { kind: "depot"; itemId: string }
  | { kind: "material"; id: MaterialId };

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

/** The bag shows at least this many slots, and grows a row at a time when it holds more. */
const BAG_SLOTS = 20;
const BAG_COLUMNS = 4;

function SlotSilhouette({ kind }: { kind: Silhouette }) {
  const shape = kind === "weapon" ? "sword" : kind === "ammo" ? "spear" : kind;
  return <SlotIcon shape={shape} />;
}

export { carriedWeight };

export function conciseItemStats(item: ItemDef): string {
  if (item.kind === "weapon") {
    const bits = [`Atk ${item.attack ?? item.maxDmg ?? 0}`, `Def ${item.defense ?? item.defBonus ?? 0}`];
    if (item.range) bits.push(`R${item.range}`);
    if (item.stun) bits.push(`Stun ${item.stun}%`);
    return bits.join(" · ");
  }
  if (item.kind === "ring") {
    return [item.power ? `+${item.power} ATK/ARQ/MAG` : `Atk ${item.atkBonus ?? 0}`, `Def ${item.defBonus ?? 0}`].join(" · ");
  }
  if (item.kind === "consumable") {
    if (!item.healHp && !item.healMana && !item.light) return "";
    if (item.light) return `Luz/Light ${item.light.minutes} min`;
    return item.healHp ? `+${item.healHp} HP` : `+${item.healMana ?? 0} MP`;
  }
  if (item.kind === "product") return "Espólio/Spoil";
  if (item.kind === "coin") {
    return `${item.value} gp`;
  }
  const held = Object.entries(item.resist ?? {}).map(([element, share]) => `${ELEMENT_NAMES[element as DamageElement].pt} ${share}%`);
  if (item.kind === "amulet") return [`+${item.power ?? 0} ATK/ARQ/MAG`, `Resist ${held.join(", ")}`].join(" · ");
  const extra = [held.length > 0 ? `Resist ${held.join(", ")}` : "", item.magicLevel ? `+${item.magicLevel} Magic Level` : "", item.power ? `+${item.power} ATK/ARQ/MAG` : "", item.manaRegen ? `+${item.manaRegen} MP` : "", item.thorns ? `Thorns ${item.thorns}` : ""].filter(Boolean);
  return [`Def ${item.defBonus ?? 0}`, ...extra].join(" · ");
}

function itemName(item: ItemDef, lang: Lang): string {
  return lang === "pt" ? item.namePt : item.name;
}

function equippedInSlot(player: PlayerState, slot: EquipSlot | "ring"): ItemDef | null {
  if (slot === "ring") return player.equippedRing;
  return player.equipment[slot] ?? null;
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
  onShowCraft: () => void;
  onShowSpoils: () => void;
  onSellSpoils: () => void;
  onShowDepot: () => void;
  onEquip: (item: ItemDef) => void;
  onUnequip: (slot: EquipSlot | "ring") => void;
  onUse: (item: ItemDef) => void;
  onForge: () => void;
  onDeposit: (item: ItemDef) => void;
  onDrop: (item: ItemDef, qty: number) => void;
  onAutoLoot: (on: boolean) => void;
  onStore: (material?: MaterialId) => void;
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
  onShowCraft,
  onShowSpoils,
  onSellSpoils,
  onShowDepot,
  onEquip,
  onUnequip,
  onUse,
  onForge,
  onDeposit,
  onDrop,
  onAutoLoot,
  onStore,
  onWithdraw,
}: TibiaHudProps) {
  const pt = lang === "pt";
  const showingDepot = inVillage && container === "depot";
  const showingCraft = container === "craft";
  const showingSpoils = container === "spoils";
  const containerItems = showingCraft ? [] : splitCoinDisplayStacks(showingDepot ? depot : player.inventory.filter(({ item }) => isSpoil(item) === showingSpoils));
  const pile = showingCraft ? player.progress.materials : showingDepot ? player.progress.stored : {};
  const materials = (Object.keys(MATERIALS) as MaterialId[]).filter((id) => (pile[id] ?? 0) > 0);
  const used = containerItems.length + materials.length;
  const slots = Math.max(BAG_SLOTS, Math.ceil(used / BAG_COLUMNS) * BAG_COLUMNS);
  const weight = freeCap(player);
  const capClass = capTone(player);

  const selectedItem = resolveSelectedItem(player, depot, selection);
  const selectedEquipSlot =
    selection?.kind === "equip" &&
    selection.slot !== "backpack" &&
    selection.slot !== "ammo" &&
    selection.slot !== "soul" &&
    selection.slot !== "cap"
      ? selection.slot
      : selectedItem
        ? slotFromItem(selectedItem)
        : null;

  if (minimized) {
    const weapon = inHand(player);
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
              item={player.equipment.amulet}
              selected={selection?.kind === "equip" && selection.slot === "amulet"}
              onClick={() => onSelect({ kind: "equip", slot: "amulet" })}
            />
            <EquipSlotButton
              label={pt ? "Capacete" : "Helmet"}
              silhouette="helmet"
              item={player.equipment.head}
              forged={forgeLevel(player, player.equipment.head)}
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
              forged={forgeLevel(player, player.equipment.weapon)}
              selected={selection?.kind === "equip" && selection.slot === "weapon"}
              onClick={() => onSelect({ kind: "equip", slot: "weapon" })}
            />
            <EquipSlotButton
              label={pt ? "Armadura" : "Armor"}
              silhouette="armor"
              item={player.equipment.armor}
              forged={forgeLevel(player, player.equipment.armor)}
              selected={selection?.kind === "equip" && selection.slot === "armor"}
              onClick={() => onSelect({ kind: "equip", slot: "armor" })}
            />
            <EquipSlotButton
              label={pt ? "Escudo" : "Shield"}
              silhouette="shield"
              item={player.equipment.shield}
              forged={forgeLevel(player, player.equipment.shield)}
              selected={selection?.kind === "equip" && selection.slot === "shield"}
              onClick={() => onSelect({ kind: "equip", slot: "shield" })}
            />
            <EquipSlotButton
              label={pt ? "Anel" : "Ring"}
              silhouette="ring"
              item={player.equippedRing}
              forged={forgeLevel(player, player.equippedRing)}
              selected={selection?.kind === "equip" && selection.slot === "ring"}
              onClick={() => onSelect({ kind: "equip", slot: "ring" })}
            />
            <EquipSlotButton
              label={pt ? "Calças" : "Legs"}
              silhouette="legs"
              item={player.equipment.legs}
              forged={forgeLevel(player, player.equipment.legs)}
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
              forged={forgeLevel(player, player.equipment.boots)}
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

        <section className="tibia-frame tibia-pack" aria-label={showingDepot ? "Depot" : showingCraft ? (pt ? "Bolsa de criação" : "Crafting bag") : pt ? "Bolsa" : "Backpack"}>
          <div className="tibia-pack-head">
            <SlotSilhouette kind="backpack" />
            <div className="tibia-pack-tabs">
              <button
                type="button"
                className={`tibia-tab${!showingDepot && !showingCraft && !showingSpoils ? " is-active" : ""}`}
                onClick={onShowBag}
              >
                {pt ? "Bolsa" : "Backpack"}
              </button>
              <button
                type="button"
                className={`tibia-tab${showingCraft ? " is-active" : ""}`}
                data-testid="craft-bag-tab"
                title={pt ? "Materiais de criação e forja. Não pesam, mas se perdem ao morrer." : "Materials for crafting and the forge. Weightless, but lost on death."}
                onClick={onShowCraft}
              >
                {pt ? "Criação" : "Crafting"}
              </button>
              <button
                type="button"
                className={`tibia-tab${showingSpoils ? " is-active" : ""}`}
                data-testid="spoils-tab"
                title={pt ? "Espólios só servem para vender." : "Spoils are only for selling."}
                onClick={onShowSpoils}
              >
                {pt ? "Espólios" : "Spoils"}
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
          {bagOpen && showingSpoils ? <SellSpoils player={player} lang={lang} inVillage={inVillage} onSell={onSellSpoils} /> : null}
          {bagOpen ? (
            <div className="tibia-slot-grid tibia-pack-grid" data-testid={`pack-${showingCraft ? "craft" : showingSpoils ? "spoils" : showingDepot ? "depot" : "bag"}`}>
              {Array.from({ length: slots }, (_, index) => {
                const entry = containerItems[index];
                const material = materials[index - containerItems.length];
                if (material) {
                  const picked = selection?.kind === "material" && selection.id === material;
                  return (
                    <button
                      key={material}
                      type="button"
                      className={`tibia-slot tibia-material${picked ? " is-selected" : ""}`}
                      aria-label={pt ? MATERIALS[material].namePt : MATERIALS[material].name}
                      data-testid={`bag-material-${material}`}
                      onClick={() => onSelect({ kind: "material", id: material })}
                    >
                      <MaterialIcon id={material} />
                      <span className="tibia-qty">{pile[material]}</span>
                    </button>
                  );
                }
                if (!entry) {
                  return <div key={`empty-${index}`} className="tibia-slot tibia-slot-empty" />;
                }
                const incompatible =
                  !showingDepot && equipBlock(player, entry.item, lang) !== null;
                const selected =
                  (selection?.kind === "bag" && !showingDepot && selection.itemId === entry.item.id) ||
                  (selection?.kind === "depot" && showingDepot && selection.itemId === entry.item.id);
                return (
                  <button
                    key={`${entry.item.id}-${index}`}
                    type="button"
                    className={`tibia-slot${selected ? " is-selected" : ""}${incompatible ? " is-incompatible" : ""}`}
                    aria-label={itemName(entry.item, lang)}
                    onClick={() =>
                      onSelect({
                        kind: showingDepot ? "depot" : "bag",
                        itemId: entry.item.id,
                      })
                    }
                  >
                    <ItemIcon item={entry.item} qty={entry.qty} />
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
          showingCraft,
          inVillage,
          weight,
          onEquip,
          onUnequip,
          onUse,
          onForge,
          onDeposit,
          onDrop,
          onAutoLoot,
          onStore,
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
  forged,
  backpack,
  selected,
  onClick,
}: {
  label: string;
  silhouette: Silhouette;
  item?: ItemDef | null;
  forged?: number;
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
      {item ? <ItemIcon item={item} /> : <SlotSilhouette kind={silhouette} />}
      {forged ? <span className="tibia-qty forge-tag">+{forged}</span> : null}
    </button>
  );
}

function slotFromItem(item: ItemDef): EquipSlot | "ring" | null {
  if (item.kind === "weapon") return "weapon";
  if (item.kind === "ring") return "ring";
  if (item.kind === "amulet") return "amulet";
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
  if (!selection || selection.kind === "material") return null;
  if (selection.kind === "bag") {
    return player.inventory.find((entry) => entry.item.id === selection.itemId)?.item ?? null;
  }
  if (selection.kind === "depot") {
    return depot.find((entry) => entry.item.id === selection.itemId)?.item ?? null;
  }
  if (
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
  showingCraft,
  inVillage,
  weight,
  onEquip,
  onUnequip,
  onUse,
  onForge,
  onDeposit,
  onDrop,
  onAutoLoot,
  onStore,
  onWithdraw,
}: {
  lang: Lang;
  player: PlayerState;
  selection: HudSelection | null;
  selectedItem: ItemDef | null;
  selectedEquipSlot: EquipSlot | "ring" | null;
  showingDepot: boolean;
  showingCraft: boolean;
  inVillage: boolean;
  weight: number;
  onEquip: (item: ItemDef) => void;
  onUnequip: (slot: EquipSlot | "ring") => void;
  onUse: (item: ItemDef) => void;
  onForge: () => void;
  onDeposit: (item: ItemDef) => void;
  onDrop: (item: ItemDef, qty: number) => void;
  onAutoLoot: (on: boolean) => void;
  onStore: (material?: MaterialId) => void;
  onWithdraw: (item: ItemDef) => void;
}) {
  const pt = lang === "pt";
  if (!selection && showingCraft) {
    const carried = countMaterials(player.progress.materials);
    return (
      <>
        <div className="tibia-action-hint">{carried === 0 ? (pt ? "Nada na bolsa de criação." : "Nothing in the crafting bag.") : pt ? `${carried} em risco: quem morre perde.` : `${carried} at risk: dying loses them.`}</div>
        {inVillage && carried > 0 ? (
          <div className="tibia-action-btns">
            <button type="button" className="btn btn-primary btn-compact" data-testid="store-all" onClick={() => onStore()}>
              {pt ? "Guardar tudo" : "Store all"}
            </button>
          </div>
        ) : null}
      </>
    );
  }
  if (!selection) {
    const auto = player.progress.autoLoot === true;
    return (
      <>
        <div className="tibia-action-hint">{pt ? "Toque um item para ver as ações." : "Tap an item to see actions."}</div>
        <div className="tibia-action-btns">
          <button type="button" className={`btn btn-compact${auto ? " is-active" : ""}`} aria-pressed={auto} data-testid="auto-loot" onClick={() => onAutoLoot(!auto)}>
            {pt ? `Loot: ${auto ? "pegar tudo sozinho" : "eu escolho"}` : `Loot: ${auto ? "automatic" : "I choose"}`}
          </button>
        </div>
      </>
    );
  }
  if (selection.kind === "material") {
    const { name, namePt, from, fromPt } = MATERIALS[selection.id];
    const carried = player.progress.materials[selection.id] ?? 0;
    const safe = player.progress.stored[selection.id] ?? 0;
    return (
      <>
        <div className="tibia-action-copy">
          <strong>
            {pt ? namePt : name} x{carried + safe}
          </strong>
          <span>{pt ? `Bolsa ${carried} · Depot ${safe}. Vem de: ${fromPt}.` : `Bag ${carried} · Depot ${safe}. From: ${from}.`}</span>
        </div>
        <div className="tibia-action-btns">
          {inVillage && carried > 0 ? (
            <button type="button" className="btn btn-primary btn-compact" onClick={() => onStore(selection.id)}>
              {pt ? "Guardar" : "Store"}
            </button>
          ) : null}
          <button type="button" className="btn btn-compact" onClick={onForge}>
            {pt ? "Forja" : "Forge"}
          </button>
        </div>
      </>
    );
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
  if (selection.kind === "equip" && selection.slot === "ammo") {
    return (
      <div className="tibia-action-copy">
        <strong>{pt ? "Munição" : "Ammo"}</strong>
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

  const equipped = selection.kind === "equip";
  const blocked = equipBlock(player, selectedItem, lang);
  return (
    <>
      <div className="tibia-action-copy">
        <strong>{forgedName(player, selectedItem, lang)}</strong>
        <span>{conciseItemStats(selectedItem)}</span>
        {sellPrice(selectedItem) > 0 ? <span className="loot-price">{pt ? "Vende por" : "Sells for"} {sellPrice(selectedItem)}g</span> : null}
        {blocked ? <span className="incompatible-tag">{blocked}</span> : null}
      </div>
      <div className="tibia-action-btns">
        {showingDepot || selection.kind === "depot" ? (
          <button type="button" className="btn btn-compact" onClick={() => onWithdraw(selectedItem)}>
            {pt ? "Retirar" : "Withdraw"}
          </button>
        ) : (
          <>
            {selectedItem.kind === "coin" || selectedItem.kind === "product" ? null : selectedItem.kind === "consumable" ? (
              <button type="button" className="btn btn-compact" onClick={() => onUse(selectedItem)}>
                {selectedItem.visual.shape === "key" ? (pt ? "Ir para a masmorra" : "Go to the dungeon") : pt ? "Usar" : "Use"}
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
            {inVillage && !equipped ? (
              <button type="button" className="btn btn-compact" onClick={() => onDeposit(selectedItem)}>
                {pt ? "Depositar" : "Deposit"}
              </button>
            ) : null}
            {equipped || selectedItem.kind === "coin" ? null : [1, player.inventory.find((entry) => entry.item.id === selectedItem.id)?.qty ?? 1].filter((qty, i, all) => all.indexOf(qty) === i).map((qty) => (
              <button key={qty} type="button" className="btn btn-compact" data-testid={`drop-${qty}`} onClick={() => onDrop(selectedItem, qty)}>
                {pt ? "Jogar fora" : "Throw away"}{qty > 1 ? ` x${qty}` : ""}
              </button>
            ))}
          </>
        )}
      </div>
    </>
  );
}
