import { MaterialIcon, PixImage } from "../art/icons";
import { buildCharacter } from "../art/pixelSprites";
import {
  BUNDLE, BUNDLED, GATHER_NODES, HAUL_PER_CAPE, MASTERIES, MAX_TRADE_SKILL, TRADES, TRADE_IDS, bundleId, capeName, capeTier, haulCount, haulSize, tradeSkill,
} from "../player/gathering";
import { MATERIALS } from "../player/progress";
import { getZoneAt, getZoneName } from "../helpers";
import type { GameAction, Lang, MaterialId, PlayerState } from "../types";

/** The crafts, the load on the way, bundles for friends and the cape. */
export function GatherTab({ player, lang, onAction }: { player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const tier = capeTier(player);
  const load = Object.entries(player.progress.haul ?? {}).filter(([, qty]) => qty > 0) as [MaterialId, number][];
  const places = (trade: string, needs: number) => [...new Set(GATHER_NODES.filter((node) => node.trade === trade && node.needs === needs).map((node) => getZoneName(getZoneAt(node.x, node.y), lang)))].join(", ");
  const hint: Record<string, string> = {
    skinning: pt ? "Treina a cada fera derrubada. Couro grosso a partir do nível 15, das feras grandes." : "Trains with every beast that falls. Thick hide from level 15, off the great ones.",
    hunting: pt ? "Treina cumprindo as tarefas do Mestre de Caça." : "Trains by doing the Hunt Master's tasks.",
  };
  return (
    <>
      <div className="journey-row" data-testid="cape-row">
        <PixImage pix={buildCharacter(player.equipment, "north", "idle", Math.max(1, tier))} size={56} className="monster-portrait" />
        <div className="journey-copy">
          <strong>{tier > 0 ? capeName(tier, lang) : pt ? "Nenhuma capa ainda" : "No cape yet"}</strong>
          <span className="journey-reward">
            {pt ? `Ofícios dominados: ${tier}/${MASTERIES}. Cada um no nível ${MAX_TRADE_SKILL} funde mais uma capa.` : `Crafts mastered: ${tier}/${MASTERIES}. Each one at level ${MAX_TRADE_SKILL} joins one more cape.`}
          </span>
          <span className="journey-reward">
            {pt ? `Cada capa: +${HAUL_PER_CAPE} de carga e coleta mais rápida. Com 3, o Retorno não custa ouro. A Capa Máxima corta a espera dele pela metade.` : `Each cape: +${HAUL_PER_CAPE} load and faster work. With 3, the way home costs no gold. The Max Cape halves its wait.`}
          </span>
        </div>
      </div>
      <div className="journey-row is-slim" data-testid="haul-row">
        <div className="journey-copy">
          <strong>
            {pt ? "Carga" : "Load"}: {haulCount(player)}/{haulSize(player)}
          </strong>
          <span className="journey-reward">
            {load.length > 0 ? load.map(([id, qty]) => <span key={id}><MaterialIcon id={id} size={18} /> {qty}</span>) : pt ? "Vazia" : "Empty"}
          </span>
          <span className="journey-reward">{pt ? "Vira material ao chegar na vila. Quem morre perde a carga." : "It becomes material in the village. Dying loses it."}</span>
        </div>
      </div>
      {TRADE_IDS.map((trade) => {
        const { level, xp, next } = tradeSkill(player, trade);
        return (
          <div key={trade} className="journey-row is-slim" data-testid={`trade-${trade}`}>
            <div className="journey-copy">
              <strong>
                {TRADES[trade][lang]} {level}
              </strong>
              <div className="bar-track">
                <div className="bar-fill bar-xp" style={{ width: `${next ? (xp / next) * 100 : 100}%` }} />
              </div>
              <span className="journey-reward">{next ? `${xp}/${next} XP` : pt ? "Dominado" : "Mastered"}</span>
              <span className="journey-reward">{hint[trade] ?? (pt ? `${places(trade, 1)}. Nível 15: ${places(trade, 15)}.` : `${places(trade, 1)}. Level 15: ${places(trade, 15)}.`)}</span>
            </div>
          </div>
        );
      })}
      <div className="log-title">{pt ? `FARDOS DE ${BUNDLE}: PARA TROCAR OU VENDER` : `BUNDLES OF ${BUNDLE}: TO TRADE OR SELL`}</div>
      {BUNDLED.filter((id) => (player.progress.materials[id] ?? 0) >= BUNDLE || player.inventory.some((entry) => entry.item.id === bundleId(id))).map((id) => {
        const tied = player.inventory.find((entry) => entry.item.id === bundleId(id))?.qty ?? 0;
        return (
          <div key={id} className="journey-row is-slim">
            <MaterialIcon id={id} size={26} />
            <div className="journey-copy">
              <strong>
                {MATERIALS[id][pt ? "namePt" : "name"]}: {player.progress.materials[id] ?? 0}
              </strong>
              <span className="journey-reward">{pt ? `Fardos na mochila: ${tied}` : `Bundles in the bag: ${tied}`}</span>
            </div>
            <button type="button" className="btn btn-compact" data-testid={`bundle-${id}`} disabled={(player.progress.materials[id] ?? 0) < BUNDLE} onClick={() => onAction({ type: "bundle", material: id })}>
              {pt ? "Amarrar" : "Tie"}
            </button>
            <button type="button" className="btn btn-compact" disabled={tied === 0} onClick={() => onAction({ type: "bundle", material: id, open: true })}>
              {pt ? "Abrir" : "Open"}
            </button>
          </div>
        );
      })}
    </>
  );
}
