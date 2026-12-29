import { Likeness } from "../art/Likeness";
import { MaterialIcon } from "../art/icons";
import { characterSprite } from "../art/sprites";
import {
  BUNDLE, BUNDLED, toilLack, toilList, toilRate, GATHER_NODES, CAP_PER_CAPE, MASTERIES, MAX_TRADE_SKILL, TRADES, TRADE_IDS, bundleId, capeName, capeTier, tradeSkill,
} from "../player/gathering";
import { ownedMaterial } from "../player/materials";
import { MATERIALS } from "../player/progress";
import { toolName, toolTier } from "../player/crafting";
import { HIDE_LEVELS, LINES, LINE_IDS, TIER_NEEDS } from "../content/tiers";
import { getZoneAt, isCityZone, getZoneName } from "../helpers";
import type { TradeId, GameAction, Lang, MaterialId, PlayerState } from "../types";

/** The crafts, bundles for friends and the cape. */
export function GatherTab({ player, lang, onAction }: { player: PlayerState; lang: Lang; onAction: (action: GameAction) => void }) {
  const pt = lang === "pt";
  const tier = capeTier(player);
  const inTown = isCityZone(player.x, player.y);
  const have = (id: MaterialId) => (inTown ? ownedMaterial(player, id) : (player.progress.materials[id] ?? 0));
  const places = (trade: string, needs: number) => [...new Set(GATHER_NODES.filter((node) => node.trade === trade && node.needs === needs).map((node) => getZoneName(getZoneAt(node.x, node.y), lang)))].join(", ");
  const tool = (trade: TradeId, step: number) => (step > 0 ? ` · ${toolName(trade, step, lang)}${toolTier(player, trade) >= step ? " ✓" : ""}` : "");
  const hint: Record<string, string[]> = {
    skinning: [pt ? "Treina a cada fera derrubada. Feras mais fortes dão peles melhores:" : "Trains with every beast that falls. Stronger beasts leave better hides:", ...LINES.leather.raw.map((entry, i) => `${entry[lang]}: ${pt ? "fera de nível" : "beast of level"} ${HIDE_LEVELS[i]}+, ${pt ? "Esfola" : "Skinning"} ${TIER_NEEDS[i]}${tool("skinning", i)}`)],
    hunting: [pt ? "Treina cumprindo as tarefas do Mestre de Caça." : "Trains by doing the Hunt Master's tasks."],
  };
  return (
    <>
      <div className="journey-row" data-testid="cape-row">
        <Likeness who={{ gear: player.equipment, body: { branch: player.branch, girl: player.girl }, cape: Math.max(1, tier) }} face={2.7} old={() => characterSprite(player.equipment, "north", "idle", Math.max(1, tier), { branch: player.branch, girl: player.girl })} width={56} height={56} className="monster-portrait" />
        <div className="journey-copy">
          <strong>{tier > 0 ? capeName(tier, lang) : pt ? "Nenhuma capa ainda" : "No cape yet"}</strong>
          <span className="journey-reward">
            {pt ? `Ofícios dominados: ${tier}/${MASTERIES}. Cada um no nível ${MAX_TRADE_SKILL} funde mais uma capa.` : `Crafts mastered: ${tier}/${MASTERIES}. Each one at level ${MAX_TRADE_SKILL} joins one more cape.`}
          </span>
          <span className="journey-reward">
            {pt ? `Cada capa: +${CAP_PER_CAPE} de Cap e coleta mais rápida. Com 3, o Retorno não custa ouro. A Capa Máxima corta a espera dele pela metade.` : `Each cape: +${CAP_PER_CAPE} Cap and faster work. With 3, the way home costs no gold. The Max Cape halves its wait.`}
          </span>
        </div>
      </div>
      <span className="journey-reward">{pt ? "Tudo que você coleta vai direto para a bolsa de criação, sem pesar. Quem morre perde a bolsa: guarde no Depot da vila." : "All you gather goes straight to the crafting bag, weightless. Dying loses the bag: store it in the village Depot."}</span>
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
              {(hint[trade] ?? LINES[LINE_IDS.find((line) => LINES[line].trade === trade)!].raw.map((entry, i) => `${TIER_NEEDS[i]} · ${entry[lang]}: ${places(trade, TIER_NEEDS[i])}${tool(trade, i)}`)).map((text, i) => (
                <span key={text} className={`journey-reward${trade !== "hunting" && level < TIER_NEEDS[Math.max(0, trade === "skinning" ? i - 1 : i)] ? " is-locked-step" : ""}`}>{text}</span>
              ))}
            </div>
          </div>
        );
      })}
      <div className="log-title">{pt ? "COLETA AFK: MAIS LENTA, MAS SOZINHA" : "AFK GATHERING: SLOWER, BUT ALONE"}</div>
      <span className="journey-reward">{pt ? "O personagem sai da cidade e coleta por até 10 horas, mesmo com o jogo fechado. Vai tudo para o Depot. Com as próprias mãos rende umas dez vezes mais." : "The character leaves the city and gathers for up to 10 hours, even with the game closed. It all goes to the Depot. By hand you make some ten times more."}</span>
      {player.progress.toil ? <span className="journey-reward is-missing">{pt ? `Seu personagem já está coletando ${MATERIALS[player.progress.toil.material].namePt}. Encerre essa coleta para escolher outra.` : `Your character is already gathering ${MATERIALS[player.progress.toil.material].name}. End that to pick another.`}</span> : inTown ? null : <span className="journey-reward is-missing">{pt ? "Para começar, vá até uma cidade." : "To begin, go to a city."}</span>}
      <div className="toil-list">
        {toilList(player).map((id) => {
          const lack = toilLack(player, id, lang);
          return (
            <button key={id} type="button" className={`btn btn-compact${lack ? " is-lacking" : ""}`} data-testid={`toil-${id}`} disabled={!inTown || lack !== null || Boolean(player.progress.toil)} onClick={() => onAction({ type: "toil", material: id })}>
              <MaterialIcon id={id} size={22} /> {MATERIALS[id][pt ? "namePt" : "name"]} <small>{lack ?? `${toilRate(player, id)}/h`}</small>
            </button>
          );
        })}
      </div>
      <div className="log-title">{pt ? `FARDOS DE ${BUNDLE}: PARA TROCAR OU VENDER` : `BUNDLES OF ${BUNDLE}: TO TRADE OR SELL`}</div>
      {BUNDLED.filter((id) => (have(id)) >= BUNDLE || player.inventory.some((entry) => entry.item.id === bundleId(id))).map((id) => {
        const tied = player.inventory.find((entry) => entry.item.id === bundleId(id))?.qty ?? 0;
        return (
          <div key={id} className="journey-row is-slim">
            <MaterialIcon id={id} size={26} />
            <div className="journey-copy">
              <strong>
                {MATERIALS[id][pt ? "namePt" : "name"]}: {have(id)}
              </strong>
              <span className="journey-reward">{pt ? `Fardos na mochila: ${tied}` : `Bundles in the bag: ${tied}`}</span>
            </div>
            <button type="button" className="btn btn-compact" data-testid={`bundle-${id}`} disabled={(have(id)) < BUNDLE} onClick={() => onAction({ type: "bundle", material: id })}>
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
