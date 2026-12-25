import { spoilsOf } from "../player/progress";
import type { Lang, PlayerState } from "../types";

/** One button for everything that only serves to be sold. */
export function SellSpoils({ player, lang, inVillage, onSell }: { player: PlayerState; lang: Lang; inVillage: boolean; onSell: () => void }) {
  const pt = lang === "pt";
  const { qty, gold } = spoilsOf(player);
  return (
    <button type="button" className={`btn btn-compact sell-spoils${qty > 0 && inVillage ? " btn-primary" : ""}`} data-testid="sell-spoils" disabled={qty === 0 || !inVillage} onClick={onSell}>
      {qty === 0 ? (pt ? "Nenhum espólio para vender" : "No spoils to sell") : !inVillage ? (pt ? `Venda na cidade: ${gold}g` : `Sell in a city: ${gold}g`) : pt ? `Vender todos os espólios: +${gold}g` : `Sell all spoils: +${gold}g`}
    </button>
  );
}
