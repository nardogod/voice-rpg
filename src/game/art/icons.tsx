import { MATERIAL_VISUALS, buildItemIcon, buildSlotIcon } from "./itemIcons";
import type { Pix } from "./pixelArt";
import type { ItemDef, MaterialId } from "../types";

const urls = new WeakMap<Pix, string>();

function pixUrl(pix: Pix): string {
  let url = urls.get(pix);
  if (!url) {
    url = pix.toCanvas().toDataURL();
    urls.set(pix, url);
  }
  return url;
}

export function PixImage({ pix, size, className, item }: { pix: Pix; size: number; className: string; item?: string }) {
  return <img data-item={item} src={pixUrl(pix)} className={className} width={size} height={size} alt="" draggable={false} />;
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
