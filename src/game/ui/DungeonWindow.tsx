import { beastSitting, heroSitting } from "../art/cast";
import { Likeness } from "../art/Likeness";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  DUNGEONS, HUNT_HOURS, HUNT_ROUTES, HUNT_STYLES, MAX_HOURS, POTIONS_PER_RUN, SHARDS_PER_RARE, TOP_LEVEL, fitLevel, foesOf, routesOpen, tripLevel, tripPrize,
  dungeonById, dungeonOdds, dungeonUnlocked, formatHuntClock, healthPotionsOf, huntIsOver, huntRemainingMs, huntRuns, manaPotionsOf, spokenReport,
} from "../adventure/dungeons";
import { MONSTERS } from "../content/data";
import { MaterialIcon } from "../art/icons";
import { hash, mix, smoothNoise } from "../art/pixelArt";
import { characterSprite, monsterSprite } from "../art/sprites";
import { PixelText } from "../art/pixelSvg";
import { MATERIALS } from "../player/progress";
import { SKILL_LABELS } from "../player/skills";
import type { DungeonDef, Trip } from "../adventure/dungeons";
import type { DungeonId, GameState, HuntRoute, HuntStyle, Lang } from "../types";

const W = 180;
const H = 176;
const STYLE_IDS = Object.keys(HUNT_STYLES) as HuntStyle[];
const ROUTE_IDS = Object.keys(HUNT_ROUTES) as HuntRoute[];
/** The last choice stays while the game is open: most people send the same journey again. */
const last: { style: HuntStyle; route: HuntRoute; hours: number } = { style: "balanced", route: "normal", hours: MAX_HOURS };
/** The land around each dungeon: colour of the ground and how far it spreads. */
const LANDS: Record<DungeonId, [ground: string, size: number]> = {
  den: ["#4f9a45", 34],
  mine: ["#8a7f78", 26],
  tomb: ["#6f7a86", 27],
  warcamp: ["#b98a4e", 28],
  nest: ["#57507d", 27],
  abyss: ["#6b3a3a", 34],
};
const spot = (at: [number, number]): [number, number] => [(at[0] / 100) * W, (at[1] / 100) * H];

/** An island in pixels: sea, beach, one kind of land for each dungeon and the trail between them. */
function paintIsland(canvas: HTMLCanvasElement, reached: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const lands = DUNGEONS.map((entry) => ({ at: spot(entry.at), ground: LANDS[entry.id][0], size: LANDS[entry.id][1] }));
  const height = (x: number, y: number) =>
    Math.max(...lands.map(({ at, size }) => 1 - Math.hypot(x - at[0], (y - at[1]) * 1.15) / (size * 1.3))) + (smoothNoise(x, y, 14, 5) - 0.5) * 0.34;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const land = height(x, y);
      if (land < 0) {
        const shore = height(x, y - 3) > 0 || height(x + 2, y) > 0 || height(x - 2, y) > 0;
        const wave = hash(Math.floor(x / 5), y, 9) > 0.965;
        dot(x, y, shore ? "#7fd0e0" : wave ? "#5aa9d6" : mix("#2f79b5", "#245f9c", smoothNoise(x, y, 20, 3)));
        continue;
      }
      if (land < 0.07) {
        dot(x, y, height(x, y + 2) < 0 ? "#c9a56a" : "#ecd7a0");
        continue;
      }
      const near = [...lands].sort((a, b) => Math.hypot(x - a.at[0], y - a.at[1]) - Math.hypot(x - b.at[0], y - b.at[1]));
      const gap = Math.hypot(x - near[1].at[0], y - near[1].at[1]) - Math.hypot(x - near[0].at[0], y - near[0].at[1]);
      const ground = gap < 5 && hash(x, y, 2) < 0.5 - gap / 10 ? near[1].ground : near[0].ground;
      dot(x, y, mix(ground, smoothNoise(x, y, 6, 8) > 0.5 ? "#ffffff" : "#1a1030", hash(x, y, 4) > 0.8 ? 0.16 : 0.06));
    }
  }
  const outline = "#1b1424";
  const tree = (x: number, y: number, leaf: string) => {
    dot(x - 3, y - 7, outline, 7, 8); dot(x - 2, y - 9, outline, 5, 2); dot(x - 2, y - 6, leaf, 5, 5); dot(x - 1, y - 8, mix(leaf, "#ffffff", 0.25), 3, 3); dot(x - 1, y + 1, "#5a3a24", 2, 2);
  };
  const peak = (x: number, y: number, rock: string, top: string) => {
    for (let row = 0; row < 12; row += 1) {
      dot(x - row * 0.8 - 1, y - 12 + row, outline, Math.round(row * 1.6) + 3);
      dot(x - row * 0.8, y - 12 + row, row < 4 ? top : rock, Math.round(row * 0.8) + 1);
      dot(x, y - 12 + row, mix(row < 4 ? top : rock, "#1a1030", 0.3), Math.round(row * 0.8) + 1);
    }
  };
  const slab = (x: number, y: number) => { dot(x - 2, y - 6, outline, 6, 8); dot(x - 1, y - 5, "#c3cad3", 4, 6); dot(x, y - 4, "#77828f", 2, 1); dot(x, y - 2, "#77828f", 2, 1); };
  const tent = (x: number, y: number) => { for (let row = 0; row < 8; row += 1) { dot(x - row - 1, y - 8 + row, outline, row * 2 + 3); dot(x - row, y - 8 + row, "#c0503c", row + 1); dot(x + 1, y - 8 + row, "#8a3228", row); } dot(x - 1, y - 3, outline, 3, 3); };
  const web = (x: number, y: number) => { for (let i = -5; i <= 5; i += 1) { dot(x + i, y + i, "#cfc8ea"); dot(x + i, y - i, "#cfc8ea"); dot(x + i, y, "#cfc8ea"); dot(x, y + i, "#cfc8ea"); } };
  const place = (id: DungeonId, dx: number, dy: number): [number, number] => { const [x, y] = spot(dungeonById(id).at); return [x + dx, y + dy]; };
  for (const [dx, dy] of [[-16, -6], [-19, 8], [14, -13], [17, 9], [-7, -17], [3, 17]]) tree(...place("den", dx, dy), "#2f7a3a");
  for (const [dx, dy] of [[-15, -3], [15, -5], [-5, -14]]) peak(...place("mine", dx, dy), "#9a8f88", "#d8d0c8");
  for (const [dx, dy] of [[-14, 4], [14, 6], [-8, -13], [9, -14], [3, 17]]) slab(...place("tomb", dx, dy));
  for (const [dx, dy] of [[-16, 2], [16, -1], [2, -15]]) tent(...place("warcamp", dx, dy));
  for (const [dx, dy] of [[-16, -7], [15, -10], [-10, 14]]) web(...place("nest", dx, dy));
  for (const [dx, dy] of [[16, 10], [-15, 11]]) tree(...place("nest", dx, dy), "#4a3a78");
  for (const [dx, dy] of [[-17, 9], [18, 8], [-26, 0], [27, 0]]) peak(...place("abyss", dx, dy), "#5a2c34", "#ff8a3c");
  for (let i = 1; i < lands.length; i += 1) {
    const [a, b] = [lands[i - 1].at, lands[i].at];
    const steps = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
    for (let s = 1; s < steps; s += 1) {
      const t = s / steps;
      const bend = Math.sin(t * Math.PI) * (i % 2 ? 7 : -7);
      const [x, y] = [a[0] + (b[0] - a[0]) * t + (b[1] - a[1] > 0 ? bend : -bend) * 0.4, a[1] + (b[1] - a[1]) * t + bend];
      dot(x - 2, y - 1, outline, 4, 4);
      dot(x - 1, y - 1, i <= reached ? "#ffe27a" : "#7d7290", 3, 3);
    }
  }
}

const chanceColor = (chance: number) => (chance >= 85 ? "#7be08a" : chance >= 60 ? "#ffd84a" : chance >= 35 ? "#ff9f43" : "#ff5a4a");
const oneDecimal = (value: number, pt: boolean) => { const text = String(Math.round(value * 10) / 10); return pt ? text.replace(".", ",") : text; };

function DungeonSheet({ dungeon, game, lang, onStart }: { dungeon: DungeonDef; game: GameState; lang: Lang; onStart: (id: DungeonId, style: HuntStyle, trip: Trip) => void }) {
  const pt = lang === "pt";
  const { player } = game;
  const [style, setStyle] = useState<HuntStyle>(last.style);
  const [wanted, setRoute] = useState<HuntRoute>(last.route);
  const [hours, setHours] = useState(last.hours);
  const [fit] = useState(() => fitLevel(player, dungeon.id));
  const [level, setLevel] = useState(fit);
  const route = routesOpen(player, dungeon.id) ? wanted : "normal";
  // The odds are played out, so they follow the slider a moment later instead of holding it back.
  const settled = useDeferredValue(level);
  const odds = useMemo(
    () => Object.fromEntries(STYLE_IDS.map((id) => [id, dungeonOdds(player, dungeon.id, id, undefined, { level: settled, route })])) as Record<HuntStyle, ReturnType<typeof dungeonOdds>>,
    // Only what changes a fight: walking around or gaining experience does not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dungeon.id, settled, route, player.level, player.branch, player.equipment, player.equippedRing, player.learnedSpells, player.skills, player.progress.forge, player.progress.quality],
  );
  const chosen = odds[style];
  const health = healthPotionsOf(player);
  const mana = manaPotionsOf(player);
  const lasts = Math.floor(Math.min(chosen.health > 0 ? health / chosen.health : Infinity, chosen.mana > 0 ? mana / chosen.mana : Infinity));
  const night = Math.floor((hours * 3_600_000) / chosen.runMs);
  const prize = tripPrize(dungeon, level, route);
  const open = dungeonUnlocked(player, dungeon.id);
  const previous = DUNGEONS[DUNGEONS.indexOf(dungeon) - 1];
  const wins = player.progress.dungeons[dungeon.id] ?? 0;
  return (
    <div className="dungeon-sheet" data-testid="dungeon-sheet">
      <div className="dungeon-title">
        <strong>{pt ? dungeon.namePt : dungeon.name}</strong>
        <span>{pt ? "Nível indicado" : "Suggested level"} {dungeon.level} · {pt ? "vencida" : "cleared"} {wins}x</span>
      </div>
      <div className="dungeon-foes">
        {[...new Set(foesOf(dungeon, route))].map((id) => (
          <span key={id}>
            <Likeness of={beastSitting(id, 0, false)} old={() => monsterSprite(id, 0, false)} height={36} />
            <small>{pt ? MONSTERS[id].namePt : MONSTERS[id].name}</small>
          </span>
        ))}
      </div>
      <div className="dungeon-loot">
        <span><MaterialIcon id={dungeon.rare} size={32} /><b className="is-rare">{pt ? MATERIALS[dungeon.rare].namePt : MATERIALS[dungeon.rare].name}</b><small>{pt ? "raro" : "rare"} · {Math.round(prize.rare * 100)}%</small></span>
        <span><MaterialIcon id={dungeon.material} size={32} /><b>{pt ? MATERIALS[dungeon.material].namePt : MATERIALS[dungeon.material].name}</b><small>{prize.common}–{prize.common + 1}</small></span>
        <span><i className="dungeon-shard" /><b>{prize.shards > 1 ? `${prize.shards} ` : ""}{pt ? (prize.shards > 1 ? "Fragmentos" : "Fragmento") : prize.shards > 1 ? "Shards" : "Shard"}</b><small>{player.progress.shards[dungeon.rare] ?? 0}/{SHARDS_PER_RARE} = 1 {pt ? "raro" : "rare"}</small></span>
      </div>
      {!open ? (
        <p className="dungeon-note">{pt ? `Vença ${previous.namePt} uma vez para abrir.` : `Clear ${previous.name} once to open it.`}</p>
      ) : (
        <>
          <label className="dungeon-level">
            <span>{pt ? "Nível da masmorra" : "Dungeon level"} <b data-testid="trip-level">{level}</b> <small>{pt ? `bom para você: ${fit}` : `good for you: ${fit}`}</small></span>
            <span className="dungeon-slide">
              <button type="button" className="btn btn-compact" aria-label={pt ? "Diminuir o nível" : "Lower the level"} disabled={level <= dungeon.level} onClick={() => setLevel(tripLevel(dungeon, level - 1))}>−</button>
              <input type="range" min={dungeon.level} max={TOP_LEVEL} value={level} data-testid="trip-slider" onChange={(event) => setLevel(Number(event.target.value))} />
              <button type="button" className="btn btn-compact" aria-label={pt ? "Aumentar o nível" : "Raise the level"} disabled={level >= TOP_LEVEL} onClick={() => setLevel(tripLevel(dungeon, level + 1))}>+</button>
            </span>
            <small>{pt ? `Cada vitória: ${Math.round(prize.gold)} de ouro e ${Math.round(prize.xp)} XP` : `Each win: ${Math.round(prize.gold)} gold and ${Math.round(prize.xp)} XP`}</small>
          </label>
          <div className="dungeon-picks" role="group" aria-label={pt ? "Variação" : "Variation"}>
            {ROUTE_IDS.map((id) => (
              <button key={id} type="button" className={`btn${route === id ? " is-active" : ""}`} data-testid={`route-${id}`} aria-pressed={route === id} disabled={id !== "normal" && !routesOpen(player, dungeon.id)} onClick={() => { setRoute(id); last.route = id; }}>
                {pt ? HUNT_ROUTES[id].pt : HUNT_ROUTES[id].en}
              </button>
            ))}
          </div>
          <p className="dungeon-note is-small">{pt ? HUNT_ROUTES[route].hintPt : HUNT_ROUTES[route].hintEn}.{routesOpen(player, dungeon.id) ? "" : pt ? " Vença uma vez para abrir Horda e Elite." : " Clear it once to open Horde and Elite."}</p>
          <div className="dungeon-picks is-hours" role="group" aria-label={pt ? "Quanto tempo fica" : "How long to stay"}>
            {HUNT_HOURS.map((value) => (
              <button key={value} type="button" className={`btn${hours === value ? " is-active" : ""}`} data-testid={`hours-${value}`} aria-pressed={hours === value} onClick={() => { setHours(value); last.hours = value; }}>
                {value} h
              </button>
            ))}
          </div>
          <div className={`dungeon-styles${settled === level ? "" : " is-counting"}`}>
            {STYLE_IDS.map((id) => (
              <button key={id} type="button" className={`btn${style === id ? " is-active" : ""}`} data-testid={`style-${id}`} aria-pressed={style === id} onClick={() => { setStyle(id); last.style = id; }}>
                <span>{pt ? HUNT_STYLES[id].pt : HUNT_STYLES[id].en}</span>
                <b style={{ color: chanceColor(odds[id].success) }}>{odds[id].success}%</b>
                <small>{oneDecimal(3_600_000 / odds[id].runMs, pt)}/h</small>
              </button>
            ))}
          </div>
          <p className="dungeon-note">
            {pt ? HUNT_STYLES[style].hintPt : HUNT_STYLES[style].hintEn}.{" "}
            {chosen.health + chosen.mana === 0
              ? pt ? "Não gasta poções." : "Uses no potions."
              : pt
                ? `Gasta em média ${oneDecimal(chosen.health, pt)} de vida e ${oneDecimal(chosen.mana, pt)} de mana por masmorra. Você tem ${health} e ${mana}: ${lasts >= night ? "dá para o tempo todo" : lasts === 0 ? "não dá para nenhuma" : `dá para ${lasts}`}.`
                : `Uses about ${chosen.health} health and ${chosen.mana} mana potions per dungeon. You have ${health} and ${mana}: ${lasts >= night ? "enough for the whole time" : lasts === 0 ? "not enough for one" : `enough for ${lasts}`}.`}
            {lasts < night && chosen.successDry < chosen.success ? (pt ? ` Sem poções, a chance cai para ${chosen.successDry}%.` : ` Without potions the chance drops to ${chosen.successDry}%.`) : ""}
          </p>
          <button type="button" className="btn btn-primary" data-testid="dungeon-start" onClick={() => onStart(dungeon.id, style, { level, route, hours })}>
            {pt ? `Enviar por ${hours} h (cerca de ${night} masmorras)` : `Send for ${hours} h (about ${night} dungeons)`}
          </button>
          <p className="dungeon-note is-small">
            {pt
              ? `Fica fora mesmo com o jogo fechado, e você pode chamar de volta antes. Se perder uma masmorra, traz só 20% do ouro. Você nunca perde itens nem XP. Leva até ${POTIONS_PER_RUN} poções de cada por masmorra.`
              : `Stays away even with the game closed, and you can call it back sooner. A lost dungeon pays only 20% of the gold. You never lose items or XP. Takes up to ${POTIONS_PER_RUN} potions of each kind per dungeon.`}
          </p>
        </>
      )}
    </div>
  );
}

export function HuntReportCard({ game, lang }: { game: GameState; lang: Lang }) {
  const report = game.huntReport;
  if (!report) return null;
  const pt = lang === "pt";
  const dungeon = dungeonById(report.dungeon);
  const rare = report.rareDropped + report.rareJoined;
  return (
    <div className="hunt-report" data-testid="hunt-report">
      <strong>{pt ? "Relatório da masmorra" : "Dungeon report"}</strong>
      <div>{spokenReport(report, lang)}</div>
      {report.runs > 0 && (
        <ul>
          {rare > 0 && <li className="is-rare"><MaterialIcon id={dungeon.rare} size={20} /> {rare}x {pt ? MATERIALS[dungeon.rare].namePt : MATERIALS[dungeon.rare].name}{report.rareJoined > 0 ? (pt ? ` (${report.rareJoined} de fragmentos)` : ` (${report.rareJoined} from shards)`) : ""}</li>}
          {report.common > 0 && <li><MaterialIcon id={dungeon.material} size={20} /> {report.common}x {pt ? MATERIALS[dungeon.material].namePt : MATERIALS[dungeon.material].name}</li>}
          <li>{pt ? "Fragmentos" : "Shards"}: {report.shards}/{SHARDS_PER_RARE}</li>
          <li>{pt ? "Poções usadas" : "Potions used"}: {report.healthPotions} {pt ? "de vida" : "health"}, {report.manaPotions} {pt ? "de mana" : "mana"}</li>
          {report.dryRuns > 0 && <li>{pt ? `${report.dryRuns} masmorra(s) sem poções` : `${report.dryRuns} dungeon(s) without potions`}</li>}
          {report.goldLeft > 0 && <li>{pt ? `${report.goldLeft} de ouro ficaram para trás: mochila cheia` : `${report.goldLeft} gold left behind: bag full`}</li>}
          <li>+{report.xp} XP{report.levels > 0 ? ` · +${report.levels} ${pt ? "nível" : "level"}` : ""}</li>
          {report.skills.map((skill) => <li key={skill.id}>{pt ? SKILL_LABELS[skill.id].pt : SKILL_LABELS[skill.id].en} {skill.from} → {skill.to}</li>)}
        </ul>
      )}
    </div>
  );
}

export function DungeonWindow({ game, lang, nowMs, onStart, onClaim, onClose }: {
  game: GameState;
  lang: Lang;
  nowMs: number;
  onStart: (id: DungeonId, style: HuntStyle, trip: Trip) => void;
  onClaim: () => void;
  onClose: () => void;
}) {
  const pt = lang === "pt";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reached = DUNGEONS.filter((entry) => dungeonUnlocked(game.player, entry.id)).length - 1;
  const [picked, setPicked] = useState<DungeonId>(game.hunt?.dungeon ?? DUNGEONS[reached].id);
  const { hunt } = game;
  const here = hunt?.dungeon ?? picked;
  useEffect(() => {
    if (canvasRef.current) paintIsland(canvasRef.current, reached);
  }, [reached]);
  return (
    <div className="map-overlay">
      <div className="map-modal hunt-modal" data-testid="dungeon-window">
        <div className="map-head">
          <PixelText text={pt ? "Masmorras AFK" : "AFK Dungeons"} />
          <button type="button" className="btn btn-compact" data-testid="dungeon-close" onClick={onClose}>
            {pt ? "Fechar" : "Close"}
          </button>
        </div>
        <div className="dungeon-map">
          <canvas ref={canvasRef} width={W} height={H} />
          {DUNGEONS.map((entry, index) => {
            const open = dungeonUnlocked(game.player, entry.id);
            const done = (game.player.progress.dungeons[entry.id] ?? 0) > 0;
            return (
              <button
                key={entry.id}
                type="button"
                className={`dungeon-node${open ? "" : " is-locked"}${done ? " is-done" : ""}${here === entry.id ? " is-here" : ""}`}
                style={{ left: `${entry.at[0]}%`, top: `${entry.at[1]}%` }}
                data-testid={`dungeon-${entry.id}`}
                aria-label={`${pt ? entry.namePt : entry.name}, ${pt ? "nível" : "level"} ${entry.level}${open ? "" : pt ? ", fechada" : ", locked"}`}
                disabled={Boolean(hunt)}
                onClick={() => setPicked(entry.id)}
              >
                {index + 1}
              </button>
            );
          })}
          <span className="dungeon-hero" style={{ left: `${dungeonById(here).at[0]}%`, top: `${dungeonById(here).at[1]}%` }}>
            <Likeness of={heroSitting(game.player.equipment, "south", "idle", 0, { branch: game.player.branch, girl: game.player.girl })} old={() => characterSprite(game.player.equipment, "south", "idle", 0, { branch: game.player.branch, girl: game.player.girl })} height={40} />
          </span>
        </div>
        {hunt ? (
          <div className="dungeon-sheet" data-testid="dungeon-away">
            <div className="dungeon-title">
              <strong>{pt ? dungeonById(hunt.dungeon).namePt : dungeonById(hunt.dungeon).name} · {pt ? "nível" : "level"} {tripLevel(dungeonById(hunt.dungeon), hunt.level)}</strong>
              <span>{pt ? HUNT_ROUTES[hunt.route ?? "normal"].pt : HUNT_ROUTES[hunt.route ?? "normal"].en} · {pt ? HUNT_STYLES[hunt.style].pt : HUNT_STYLES[hunt.style].en} · {hunt.odds.success}%</span>
            </div>
            <div className="hunt-bar">
              <div className="hunt-bar-fill" style={{ width: `${Math.min(100, ((nowMs - hunt.startedAt) / (hunt.endsAt - hunt.startedAt)) * 100)}%` }} />
            </div>
            <p className="dungeon-note">
              {huntRuns(hunt, nowMs)} {pt ? "masmorra(s) feitas" : "dungeon(s) done"} ·{" "}
              {huntIsOver(hunt, nowMs) ? (pt ? "terminou" : "finished") : `${pt ? "volta sozinho em" : "comes back in"} ${formatHuntClock(huntRemainingMs(hunt, nowMs))}`}
            </p>
            <button type="button" className="btn btn-primary" data-testid="dungeon-claim" onClick={onClaim}>
              {pt ? "Chamar de volta e ver o que trouxe" : "Call back and see the loot"}
            </button>
          </div>
        ) : (
          <>
            <HuntReportCard game={game} lang={lang} />
            <DungeonSheet key={picked} dungeon={dungeonById(picked)} game={game} lang={lang} onStart={onStart} />
          </>
        )}
      </div>
    </div>
  );
}
