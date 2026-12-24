import { MATERIAL_VISUALS, buildItemIcon, buildSlotIcon } from "./itemIcons";
import { monsterSprite } from "./sprites";
import { solidUrl } from "./solid";
import type { Pix } from "./pixelArt";
import type { ItemDef, MaterialId } from "../types";

const flat = new WeakMap<Pix, string>();

/** The empty slot outlines stay flat: they are marks, not things. */
function flatUrl(pix: Pix): string {
  let url = flat.get(pix);
  if (!url) flat.set(pix, (url = pix.toCanvas().toDataURL()));
  return url;
}

const portraits = new Map<string, string>();
export function MonsterPicture({ id, size }: { id: string; size: number }) {
  let url = portraits.get(id);
  if (!url) portraits.set(id, (url = solidUrl(monsterSprite(id, 0, false))));
  return <img src={url} className="monster-portrait" width={size} height={size} alt="" draggable={false} />;
}

export function PixImage({ pix, size, className, item }: { pix: Pix | HTMLCanvasElement; size: number; className: string; item?: string }) {
  return <img data-item={item} src={className === "slot-silhouette" && !(pix instanceof HTMLCanvasElement) ? flatUrl(pix) : solidUrl(pix)} className={className} width={size} height={size} alt="" draggable={false} />;
}

export function ItemIcon({ item, size = 32, qty = 1 }: { item: ItemDef; size?: number; qty?: number }) {
  const pix = buildItemIcon(item.visual, qty);
  return <PixImage pix={size < 32 ? pix.trimmed() : pix} className="item-icon" size={size} item={item.id} />;
}

export function MaterialIcon({ id, size = 32 }: { id: MaterialId; size?: number }) {
  return <PixImage pix={buildItemIcon(MATERIAL_VISUALS[id])} className="item-icon" size={size} />;
}

export function SlotIcon({ shape }: { shape: Parameters<typeof buildSlotIcon>[0] }) {
  return <PixImage pix={buildSlotIcon(shape)} className="slot-silhouette" size={32} />;
}
