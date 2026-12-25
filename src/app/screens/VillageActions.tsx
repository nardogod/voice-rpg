import { TEST_ALLOW_VOCATION_SWITCH } from "../../game/content/config";
import { BRANCHES, VOCATIONS } from "../../game/content/data";
import { unlockAudio } from "../../game/audio/sfx";
import type { BranchId, VocationId } from "../../game/types";
import { CITIES, FARE, homeId } from "../../game/adventure/home";
import type { App } from "../useGame";

/** What the village offers. */
export function VillageActions({ app }: { app: App }) {
  const { inVillage, openJourney, openSkills, lang, setShowVocSwitch, showVocSwitch, game, levelUpBanner, runAction } = app;

  const other = homeId(game.player) === "mirage" ? "village" : "mirage";

  return (
    <>
      {inVillage ? (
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
          {TEST_ALLOW_VOCATION_SWITCH ? (
            <button
              type="button"
              className="btn btn-compact"
              data-testid="test-vocation-switch"
              onClick={() => setShowVocSwitch((open) => !open)}
            >
              {lang === "pt" ? "[Modo Teste] Trocar Vocação" : "[Test Mode] Switch Vocation"}
            </button>
          ) : null}
          <button type="button" className="btn btn-compact" data-testid="caravan" onClick={() => runAction({ type: "caravan", to: other })}>
            {lang === "pt" ? `Caravana: ${CITIES[other].names.pt} (${FARE}g)` : `Caravan: ${CITIES[other].names.en} (${FARE}g)`}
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
      {TEST_ALLOW_VOCATION_SWITCH && inVillage && showVocSwitch ? (
        <div className="voc-switch-panel" data-testid="voc-switch-panel">
          <div className="log-title">
            {lang === "pt" ? "[Modo Teste] Trocar Vocação" : "[Test Mode] Switch Vocation"}
          </div>
          <div className="account-picks">
            {(
              [
                ["knight", "guardian"],
                ["knight", "berserker"],
                ["mage", "elemental"],
                ["mage", "curse"],
                ["healer", "classic"],
                ["healer", "naturalist"],
                ["archer", "assassin"],
                ["archer", "hunter"],
              ] as Array<[VocationId, BranchId]>
            ).map(([vocation, branchId]) => (
              <button
                key={branchId}
                type="button"
                className={`btn btn-compact${game.player.branch === branchId ? " is-active" : ""}`}
                data-testid={`switch-${branchId}`}
                onClick={() => {
                  unlockAudio();
                  runAction({ type: "class_switch", vocation, branch: branchId });
                }}
              >
                {lang === "pt" ? VOCATIONS[vocation].namePt : VOCATIONS[vocation].name}{" "}
                {lang === "pt" ? BRANCHES[branchId].namePt : BRANCHES[branchId].name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {levelUpBanner ? <div className="level-up-banner">{levelUpBanner}</div> : null}
    </>
  );
}
