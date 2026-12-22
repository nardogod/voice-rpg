import type { ItemDef, ItemShape } from "./types";

function shapePath(shape: ItemShape): string {
  switch (shape) {
    case "helmet":
      return "M6 14c0-5 3-8 8-8s8 3 8 8v3H6v-3zm2 4h10v2H8v-2z";
    case "hat":
      return "M11 4h4l2 8H9l2-8zM5 13h16v3H5v-3z";
    case "armor":
      return "M8 6h10l2 4v10H6V10l2-4zm2 3v8h6V9h-6z";
    case "robe":
      return "M9 5h8l3 5-2 12H8L6 10l3-5z";
    case "legs":
      return "M8 5h10v6l-1 11h-3l-1-8-1 8H9L8 11V5z";
    case "boots":
      return "M8 6h4v9h5v4H7V10l1-4zm8 0h4l1 4v9h-5v-4h4V6z";
    case "shield":
      return "M12 3l8 3v7c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3z";
    case "buckler":
      return "M12 5a7 7 0 110 14 7 7 0 010-14zm0 3a4 4 0 100 8 4 4 0 000-8z";
    case "wand":
      return "M7 19l9-9 2 2-9 9H7v-2zm10-12l2-2 2 2-2 2-2-2z";
    case "rod":
      return "M11 3h2v14h-2V3zm-2 14h6v4H9v-4z";
    case "axe":
      return "M13 4h3v16h-3V4zM7 5h7v6c-3 0-5 1-7 3V5z";
    case "club":
      return "M10 14h4v7h-4v-7zm-1-8c0-2 2-3 3-3s3 1 3 3v7H9V6z";
    case "mace":
      return "M11 12h2v9h-2v-9zM8 5h8v7H8V5z";
    case "sword":
      return "M11 3h2v13h3v2h-3v3h-2v-3H8v-2h3V3z";
    case "spear":
      return "M11 8h2v13h-2V8zm1-5l3 5H9l3-5z";
    case "bow":
      return "M7 4c6 3 6 13 0 16M7 4c8 4 8 12 0 16M7 12h11";
    case "potion":
      return "M10 3h4v3h2l1 4v9H7v-9l1-4h2V3z";
    case "ring":
      return "M12 6a6 6 0 110 12 6 6 0 010-12zm0 3a3 3 0 100 6 3 3 0 000-6z";
    case "gold_coin":
    case "platinum_coin":
      return "M12 4a8 8 0 110 16 8 8 0 010-16zm0 3a5 5 0 100 10 5 5 0 000-10z";
    case "crystal_coin":
      return "M12 3l7 5v8l-7 5-7-5V8l7-5zm0 3.2L8 8.4v7.2l4 2.8 4-2.8V8.4L12 6.2z";
  }
}

export function ItemIcon({ item, size = 22 }: { item: ItemDef; size?: number }) {
  const { palette } = item.visual;
  return (
    <svg
      className="item-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {palette.glow ? (
        <circle cx="12" cy="12" r="10" fill={palette.glow} opacity="0.28" />
      ) : null}
      <path d={shapePath(item.visual.shape)} fill={palette.primary} stroke={palette.secondary} strokeWidth="1" />
      <circle cx="17.5" cy="6.5" r="1.6" fill={palette.accent} />
    </svg>
  );
}
