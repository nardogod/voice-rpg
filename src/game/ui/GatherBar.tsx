import { GRADES, TRADES, nodeNear, nodeOf, nodeReady, tradeSkill } from "../player/gathering";
import { MATERIALS } from "../player/progress";
import type { Lang, PlayerState } from "../types";

/** Beside a vein, a log or flax: what it gives, and the button that starts the work. */
export function GatherBar({ player, fighting, lang, onStart, onStop, onStrike }: { player: PlayerState; fighting: boolean; lang: Lang; onStart: () => void; onStop: () => void; onStrike: () => void }) {
  const pt = lang === "pt";
  const node = player.dig ? nodeOf(player.dig.node) : nodeNear(player);
  if (!node || fighting || player.dead || player.run) return null;
  const { level } = tradeSkill(player, node.trade);
  const able = level >= node.needs;
  const ready = nodeReady(player, node, Date.now());
  const held = player.progress.materials[node.material] ?? 0;
  const calls = player.dig?.mark !== undefined && player.dig.mark > Date.now();
  const combo = player.dig?.combo ?? 0;
  return (
    <div className="crawl-bar" data-testid="gather-bar">
      <strong>
        {MATERIALS[node.material][pt ? "namePt" : "name"]}{node.grade ? ` ${GRADES[node.grade][lang]}` : ""}{player.dig ? ` · ${player.dig.left}` : ""}{" "}
        <span className="muted">
          {TRADES[node.trade][lang]} {level}
          {able ? "" : pt ? ` · exige ${node.needs}` : ` · needs ${node.needs}`} · {pt ? `em risco na bolsa: ${held}` : `at risk in the bag: ${held}`}
        </span>
      </strong>
      {player.dig ? (
        <button type="button" key={player.dig.mark ?? 0} className={`btn btn-compact strike${calls ? " is-now" : ""}`} data-testid="gather-strike" onClick={onStrike}>
          {calls ? (pt ? "Agora!" : "Now!") : pt ? "Golpe certo" : "Right moment"} <kbd>{pt ? "Espaço" : "Space"}</kbd>{combo > 0 ? ` x${combo}` : ""}
        </button>
      ) : null}
      {player.dig ? (
        <button type="button" className="btn btn-compact" data-testid="gather-stop" onClick={onStop}>
          {pt ? "Parar" : "Stop"}
        </button>
      ) : (
        <button type="button" className="btn btn-primary btn-compact" data-testid="gather-start" disabled={!able || !ready} onClick={onStart}>
          {ready ? TRADES[node.trade].verb[lang] : pt ? "Volta em breve" : "Back soon"}
        </button>
      )}
    </div>
  );
}
