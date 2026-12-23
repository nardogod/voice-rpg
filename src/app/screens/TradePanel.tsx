import { ITEMS } from "../../game/content/data";
import { PixelText } from "../../game/art/pixelSvg";
import type { App } from "../useGame";

/** The trade between two players. */
export function TradePanel({ app }: { app: App }) {
  const { trade, lang, game, cancelCurrentTrade, updateLocalTradeOffer, confirmCurrentTrade } = app;

  return trade ? (
    <div className="map-overlay">
      <div className="map-modal trade-modal" data-testid="trade-modal">
        <div className="map-head">
          <PixelText text={lang === "pt" ? "Troca Segura" : "Safe Trade"} />
          <button type="button" className="btn btn-compact" data-testid="trade-cancel" disabled={trade.cancelling} onClick={() => cancelCurrentTrade()}>
            {trade.cancelling ? (lang === "pt" ? "Cancelando..." : "Cancelling...") : lang === "pt" ? "Cancelar" : "Cancel"}
          </button>
        </div>
        <div className="trade-cols">
          <div>
            <strong>{lang === "pt" ? "Sua oferta" : "Your offer"}</strong>
            {trade.myOffer.stacks.length === 0 ? <div className="faint">{lang === "pt" ? "Nada ainda." : "Nothing yet."}</div> : null}
            {trade.myOffer.stacks.map((stack) => (
              <div key={stack.itemId} className="trade-line">
                {(lang === "pt" ? ITEMS[stack.itemId]?.namePt : ITEMS[stack.itemId]?.name) ?? stack.itemId} x{stack.qty}
              </div>
            ))}
            <div className="faint">{trade.myConfirmed ? (lang === "pt" ? "Você confirmou." : "You confirmed.") : lang === "pt" ? "Aguardando sua confirmação." : "Waiting for your confirm."}</div>
          </div>
          <div>
            <strong>{lang === "pt" ? "Oferta do amigo" : "Friend's offer"}</strong>
            {trade.theirOffer.stacks.length === 0 ? <div className="faint">{lang === "pt" ? "Nada ainda." : "Nothing yet."}</div> : null}
            {trade.theirOffer.stacks.map((stack) => (
              <div key={stack.itemId} className="trade-line">
                {(lang === "pt" ? ITEMS[stack.itemId]?.namePt : ITEMS[stack.itemId]?.name) ?? stack.itemId} x{stack.qty}
              </div>
            ))}
            <div className="faint">{trade.theirConfirmed ? (lang === "pt" ? "Amigo confirmou." : "Friend confirmed.") : lang === "pt" ? "Aguardando o amigo." : "Waiting for friend."}</div>
          </div>
        </div>
        {trade.status === "open" ? (
          <div className="trade-bag">
            {game.player.inventory.map((entry) => (
              <button
                key={entry.item.id}
                type="button"
                className="btn btn-compact"
                data-testid={`trade-add-${entry.item.id}`}
                disabled={trade.myConfirmed || trade.cancelling}
                onClick={() => updateLocalTradeOffer(entry.item.id, 1)}
              >
                + {lang === "pt" ? entry.item.namePt : entry.item.name}
              </button>
            ))}
          </div>
        ) : (
          <div className="faint">{lang === "pt" ? "Aguardando o amigo aceitar..." : "Waiting for friend to accept..."}</div>
        )}
        <button
          type="button"
          className="btn btn-primary"
          data-testid="trade-confirm"
          disabled={trade.status !== "open" || trade.myConfirmed || trade.cancelling}
          onClick={() => confirmCurrentTrade()}
        >
          {lang === "pt" ? "Confirmar Troca" : "Confirm Trade"}
        </button>
      </div>
    </div>
  ) : null;
}
