import { useState } from "react";
import { useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** What the village offers. */
export function VillageActions({ app }: { app: App }) {
  const { inVillage, openJourney, openSkills, lang, levelUpBanner, runAction } = app;

  const wide = useWide();
  const [open, setOpen] = useState(false);

  return (
    <>
      {inVillage && wide ? <button type="button" className={`btn btn-compact town-toggle${open ? " is-active" : ""}`} data-testid="town-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{lang === "pt" ? "Serviços da cidade" : "City services"} {open ? "▾" : "▸"}</button> : null}
      {inVillage && (open || !wide) ? (
        <div className="village-actions">
          {(
            [
              ["story", "História", "Story"],
              ["contracts", "Caça", "Hunt"],
              ["gather", "Coleta", "Gather"],
              ["craft", "Criar Itens", "Craft"],
              ["forge", "Forja", "Forge"],
              ["shop", "Mercador", "Merchant"],
            ] as const
          ).map(([tab, pt, en]) => (
            <button key={tab} type="button" className="btn btn-primary btn-compact" data-testid={`open-${tab}`} onClick={() => openJourney(tab)}>
              {lang === "pt" ? pt : en}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-compact"
            data-testid="spell-trainer"
            onClick={() => openSkills("spells")}
          >
            {lang === "pt" ? "Mestre de Magias" : "Spell Trainer"}
          </button>
          <button type="button" className="btn btn-compact" onClick={() => runAction({ type: "rest" })}>
            {lang === "pt" ? "Fonte (Curar)" : "Fountain (Rest)"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => runAction({ type: "buy", itemId: "health_potion" })}
          >
            {lang === "pt" ? "Comprar HP (15g)" : "Buy HP (15g)"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => runAction({ type: "buy", itemId: "mana_potion" })}
          >
            {lang === "pt" ? "Comprar MP (15g)" : "Buy MP (15g)"}
          </button>
        </div>
      ) : null}
      {levelUpBanner ? <div className="level-up-banner">{levelUpBanner}</div> : null}
    </>
  );
}
