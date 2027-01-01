import { bestFriend } from "../player/catchUp";
import { fleshOf } from "../art/figures/tones";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  DUNGEONS, MARK_LEVEL, WINS_PER_MARK, HUNT_HOURS, HUNT_ROUTES, HUNT_STYLES, MAX_HOURS, SHARDS_PER_RARE, TOP_LEVEL, claimHunt, dungeonById, dungeonOdds, dungeonUnlocked, fitLevel,
  foesOf, formatHuntClock, healthPotionsOf, huntElapsedMs, huntIsOver, huntRemainingMs, huntRuns, manaPotionsOf, routesOpen, tripForecast, tripLevel, tripPrize,
} from "../adventure/dungeons";
import { reviewOf } from "../adventure/review";
import { wantedReagents, wantedStuff } from "../adventure/errands";
import { REAGENTS } from "../player/scribe";
import { REST_MOST, REST_RATE } from "../player/daily";
import type { DungeonDef, Trip } from "../adventure/dungeons";
import { openBooth } from "../art/booth";
import { cast } from "../art/cast/studio";
import { STAGE, drawArena, type Scene } from "../art/arena";
import { ItemIcon, MaterialIcon, MonsterPicture } from "../art/icons";
import { PixelText } from "../art/pixelSvg";
import { ITEMS, MONSTERS } from "../content/data";
import { isCityZone } from "../helpers";
import { MATERIALS } from "../player/progress";
import { SKILL_LABELS } from "../player/skills";
import type { DungeonId, GameState, HuntReport, HuntRoute, HuntStyle, Lang, PlayerState } from "../types";

const STYLE_IDS = Object.keys(HUNT_STYLES) as HuntStyle[];
const ROUTE_IDS = Object.keys(HUNT_ROUTES) as HuntRoute[];
/** The last choice stays while the game is open: most people send the same journey again. */
const last: { style: HuntStyle; route: HuntRoute; hours: number } = { style: "balanced", route: "normal", hours: MAX_HOURS };

const chanceColor = (chance: number) => (chance >= 85 ? "#7be08a" : chance >= 60 ? "#ffd84a" : chance >= 35 ? "#ff9f43" : "#ff6a5a");
const number = (value: number, pt: boolean, digits = 0) => value.toLocaleString(pt ? "pt-BR" : "en", { maximumFractionDigits: digits });
const matName = (id: keyof typeof MATERIALS, pt: boolean) => (pt ? MATERIALS[id].namePt : MATERIALS[id].name);

/** The stage on top of the window: who waits in there, or the fight as it goes. */
function Arena({ player, dungeon, route, share }: { player: PlayerState; dungeon: DungeonId; route: HuntRoute; share: (() => number) | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Omit<Scene, "share"> & { share: (() => number) | null }>(null!);
  scene.current = { dungeon, route, gear: player.equipment, body: fleshOf(player), share };
  useEffect(() => { if (cast.on) void openBooth().catch(() => undefined); }, []);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let [frame, before] = [0, 0];
    const loop = (now: number) => {
      // Twenty-four pictures a second are enough here.
      if (now - before > 41) { before = now; drawArena(ctx, { ...scene.current, share: scene.current.share?.() ?? null }, now, still); }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={canvas} className="hunt-stage" width={STAGE.w} height={STAGE.h} aria-hidden="true" />;
}

/** One mark for each dungeon done: won, lost, or won with a rare piece. */
function Trail({ marks, dry = "", pt }: { marks: string; dry?: string; pt: boolean }) {
  if (!marks) return null;
  const count = (mark: string) => [...marks].filter((entry) => entry === mark).length;
  const words = pt ? `${count("w") + count("r")} vitórias, ${count("l")} derrotas` : `${count("w") + count("r")} won, ${count("l")} lost`;
  return <div className="hunt-trail" role="img" aria-label={words} title={words}>{[...marks].map((mark, i) => <i key={i} className={`is-${mark}${dry[i] === "1" ? " is-dry" : ""}`}><small>{i + 1}</small>{mark === "l" ? "✕" : mark === "r" ? "★" : "✓"}</i>)}</div>;
}

/** What went well, what did not and why, and what to change. */
function Verdict({ report, lang, running = false }: { report: HuntReport; lang: Lang; running?: boolean }) {
  const pt = lang === "pt";
  const { mood, title, good, bad, tip } = reviewOf(report, lang);
  if (mood === "none") return null;
  const marks = report.trail ?? "";
  const key = [marks.includes("r") ? (pt ? "★ com peça rara" : "★ with a rare piece") : "", marks.includes("l") ? (pt ? "✕ derrota" : "✕ defeat") : "", report.dryTrail?.includes("1") ? (pt ? "borda laranja: sem poções" : "orange edge: no potions") : ""].filter(Boolean).join(" · ");
  return (
    <section className={`hunt-verdict is-${mood}`} data-testid="hunt-verdict">
      <strong>{running ? (pt ? "Até agora: " : "So far: ") : ""}{running ? title.charAt(0).toLowerCase() + title.slice(1) : title}</strong>
      <Trail marks={marks} dry={report.dryTrail} pt={pt} />
      {key ? <small>{key}</small> : null}
      {good.length > 0 ? <div className="is-good"><b>{pt ? "Deu bom" : "What went well"}</b><ul>{good.map((line) => <li key={line}>{line}</li>)}</ul></div> : null}
      {bad.length > 0 ? <div className="is-bad"><b>{pt ? "Deu ruim" : "What did not"}</b><ul>{bad.map((line) => <li key={line}>{line}</li>)}</ul></div> : null}
      {tip ? <p><b>{pt ? "Na próxima: " : "Next time: "}</b>{tip}</p> : null}
    </section>
  );
}

/** What came out of it, in tiles: the same for the fight as it goes and for the report. */
function Haul({ report, pt }: { report: HuntReport; pt: boolean }) {
  const dungeon = dungeonById(report.dungeon);
  const rare = report.rareDropped + report.rareJoined;
  return (
    <div className="hunt-haul">
      <span><b>{report.wins}<small>/{report.runs}</small></b><em>{pt ? "vencidas" : "cleared"}</em></span>
      <span><b>+{number(report.gold, pt)}</b><em>{pt ? "ouro" : "gold"}</em></span>
      <span><b>+{number(report.xp, pt)}</b><em>XP{report.levels > 0 ? ` · +${report.levels} ${pt ? "nível" : "level"}` : ""}</em></span>
      <span><MaterialIcon id={dungeon.material} size={26} /><b>{report.common}</b><em>{matName(dungeon.material, pt)}</em></span>
      <span className={rare > 0 ? "is-rare" : ""}><MaterialIcon id={dungeon.rare} size={26} /><b>{rare}</b><em>{matName(dungeon.rare, pt)}</em></span>
      <span><i className="dungeon-shard" /><b>{report.shards}<small>/{SHARDS_PER_RARE}</small></b><em>{pt ? "fragmentos" : "shards"}</em></span>
    </div>
  );
}

function Planner({ dungeon, game, lang, onStart, onRoute }: { dungeon: DungeonDef; game: GameState; lang: Lang; onStart: (id: DungeonId, style: HuntStyle, trip: Trip) => void; onRoute: (route: HuntRoute) => void }) {
  const pt = lang === "pt";
  const { player } = game;
  const [style, setStyle] = useState<HuntStyle>(last.style);
  const [wanted, setRoute] = useState<HuntRoute>(last.route);
  const [hours, setHours] = useState(last.hours);
  const [fit] = useState(() => fitLevel(player, dungeon.id));
  const [level, setLevel] = useState(fit);
  const more = routesOpen(player, dungeon.id);
  const wants = [...wantedStuff(player).map(([id, n]) => `${n} ${matName(id, pt)}`), ...wantedReagents(player, level).map(([id, n]) => `${n} ${REAGENTS[id].name[lang]}`)];
  const route = more ? wanted : "normal";
  useEffect(() => onRoute(route), [route, onRoute]);
  // The odds are played out, so they follow the slider a moment later instead of holding it back.
  const settled = useDeferredValue(level);
  const odds = useMemo(
    () => Object.fromEntries(STYLE_IDS.map((id) => [id, dungeonOdds(player, dungeon.id, id, undefined, { level: settled, route })])) as Record<HuntStyle, ReturnType<typeof dungeonOdds>>,
    // Only what changes a fight: walking around or gaining experience does not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dungeon.id, settled, route, player.level, player.branch, player.equipment, player.equippedRing, player.learnedSpells, player.skills, player.progress.mastery, player.progress.wear, player.progress.forge, player.progress.quality],
  );
  const chosen = odds[style];
  /** What each way of fighting gives with the potions in the bag, and not with those one should have. */
  const real = (id: HuntStyle) => tripForecast(player, dungeon, settled, route, hours, odds[id]);
  const plan = real(style);
  const lacks = [plan.lacks.health > 0 ? `${plan.lacks.health} ${pt ? "de vida" : "health"}` : "", plan.lacks.mana > 0 ? `${plan.lacks.mana} ${pt ? "de mana" : "mana"}` : ""].filter(Boolean).join(pt ? " e " : " and ");
  const [health, mana] = [healthPotionsOf(player), manaPotionsOf(player)];
  const short = plan.supplied < plan.runs && chosen.successDry < chosen.success;
  const inCity = isCityZone(player.x, player.y);
  return (
    <div className="hunt-plan">
      <div className="hunt-choices">
        <label className="dungeon-level">
          <span>{pt ? "Nível" : "Level"} <b data-testid="trip-level">{level}</b> <small>{level === fit ? (pt ? "indicado para você" : "suggested for you") : pt ? `indicado: ${fit}` : `suggested: ${fit}`}</small></span>
          <span className="dungeon-slide">
            <button type="button" className="btn btn-compact" aria-label={pt ? "Diminuir o nível" : "Lower the level"} disabled={level <= dungeon.level} onClick={() => setLevel(tripLevel(dungeon, level - 1))}>−</button>
            <input type="range" min={dungeon.level} max={TOP_LEVEL} value={level} data-testid="trip-slider" onChange={(event) => setLevel(Number(event.target.value))} />
            <button type="button" className="btn btn-compact" aria-label={pt ? "Aumentar o nível" : "Raise the level"} disabled={level >= TOP_LEVEL} onClick={() => setLevel(tripLevel(dungeon, level + 1))}>+</button>
          </span>
        </label>
        <div className="hunt-pick">
          <span>{pt ? "O que buscar" : "What to go for"}</span>
          <div className="dungeon-picks is-errands" role="group" aria-label={pt ? "O que buscar" : "What to go for"}>
            {ROUTE_IDS.map((id) => (
              <button key={id} type="button" className={`btn${route === id ? " is-active" : ""}`} data-testid={`route-${id}`} aria-pressed={route === id} disabled={id !== "normal" && !more} onClick={() => { setRoute(id); last.route = id; }}>{HUNT_ROUTES[id][lang]}</button>
            ))}
          </div>
          <small>{pt ? HUNT_ROUTES[route].hintPt : HUNT_ROUTES[route].hintEn}.{more ? "" : pt ? " Vença uma vez para abrir as outras buscas." : " Clear it once to open the other errands."}</small>
          {route === "horde" ? <small data-testid="hunt-wants">{wants.length > 0 ? `${pt ? "Falta para as suas magias" : "Your spells still need"}: ${wants.join(", ")}.` : pt ? "Você já tem tudo que as suas magias pedem neste nível. Aqui vem só material comum em dobro." : "You have all that your spells ask for at this level. This brings only twice the common material."}</small> : null}
        </div>
        <div className="hunt-pick">
          <span>{pt ? "Como lutar" : "How to fight"}</span>
          <div className={`dungeon-styles${settled === level ? "" : " is-counting"}`}>
            {STYLE_IDS.map((id) => (
              <button key={id} type="button" className={`btn${style === id ? " is-active" : ""}`} data-testid={`style-${id}`} aria-pressed={style === id} onClick={() => { setStyle(id); last.style = id; }}>
                <span>{HUNT_STYLES[id][lang]}</span>
                <b style={{ color: chanceColor(real(id).chance) }}>{real(id).chance}%</b>
                <small>{number(3_600_000 / odds[id].runMs, pt, 1)}/h</small>
              </button>
            ))}
          </div>
        </div>
        <div className="hunt-pick">
          <span>{pt ? "Quanto tempo" : "How long"}</span>
          <div className="dungeon-picks is-hours" role="group" aria-label={pt ? "Quanto tempo fica" : "How long to stay"}>
            {HUNT_HOURS.map((value) => (
              <button key={value} type="button" className={`btn${hours === value ? " is-active" : ""}`} data-testid={`hours-${value}`} aria-pressed={hours === value} onClick={() => { setHours(value); last.hours = value; }}>{value} h</button>
            ))}
          </div>
        </div>
      </div>
      <div className="hunt-forecast" data-testid="hunt-forecast">
        <strong>{pt ? "Previsão da viagem" : "What to expect"}</strong>
        <dl>
          <div><dt>{pt ? "Vitórias" : "Wins"}</dt><dd>{number(plan.wins, pt)} {pt ? "de" : "of"} {plan.runs}</dd></div>
          <div><dt>{pt ? "Ouro" : "Gold"}</dt><dd>{number(plan.gold, pt)}</dd></div>
          <div><dt>XP</dt><dd>{number(plan.xp, pt)} <small>({(plan.xp / player.nextXp) < 0.95 ? `${number((plan.xp / player.nextXp) * 100, pt)}% ${pt ? "de um nível" : "of a level"}` : `${pt ? "cerca de" : "about"} ${number(plan.xp / player.nextXp, pt, 1)} ${pt ? "níveis" : "levels"}`})</small></dd></div>
          <div><dt>{pt ? "Descanso" : "Rest"}</dt><dd>{pt ? "XP em dobro por" : "double XP for"} {number(Math.min(REST_MOST, hours * REST_RATE) * player.nextXp, pt)} XP</dd></div>
          {settled >= MARK_LEVEL ? <div className="is-rare"><dt>{pt ? "Marca de Caça" : "Hunt Mark"}</dt><dd>+{number(plan.marks, pt)} <small>({player.progress.afkWins ?? 0}/{WINS_PER_MARK})</small></dd></div> : null}
          <div><dt><MaterialIcon id={dungeon.material} size={20} /> {matName(dungeon.material, pt)}</dt><dd>{number(plan.common, pt)}</dd></div>
          <div className="is-rare"><dt><MaterialIcon id={dungeon.rare} size={20} /> {matName(dungeon.rare, pt)}</dt><dd>{number(plan.rare, pt)}%</dd></div>
          <div><dt>{pt ? "Fragmentos" : "Shards"}</dt><dd>+{number(plan.shards, pt)} <small>({player.progress.shards[dungeon.rare] ?? 0}/{SHARDS_PER_RARE})</small></dd></div>
          <div className={short ? "is-short" : ""}><dt>{pt ? "Poções gastas" : "Potions used"}</dt><dd><ItemIcon item={ITEMS.health_potion} size={18} />{number(plan.health, pt)}<small>/{health}</small> <ItemIcon item={ITEMS.mana_potion} size={18} />{number(plan.mana, pt)}<small>/{mana}</small></dd></div>
        </dl>
        {plan.help > 1 ? <p className="hunt-help" data-testid="hunt-help">{pt ? `${bestFriend(player)!.name} está no nível ${bestFriend(player)!.level}. Você recebe +${number((plan.help - 1) * 100, pt)}% de XP para alcançar.` : `${bestFriend(player)!.name} is at level ${bestFriend(player)!.level}. You get +${number((plan.help - 1) * 100, pt)}% XP to catch up.`}</p> : null}
        <small>{pt ? `Sobem também as maestrias da arma, da armadura e das peças.${settled < MARK_LEVEL ? ` A partir do nível ${MARK_LEVEL}, as vitórias juntam Marcas de Caça.` : ""}` : `The masteries of weapon, armour and pieces rise too.${settled < MARK_LEVEL ? ` From level ${MARK_LEVEL} on, victories add up to Hunt Marks.` : ""}`}</small>
        {short ? <p className="hunt-warn">{pt ? `Faltam poções: ${lacks}. Com elas a chance sobe de ${plan.chance}% para ${chosen.success}%.${hours > 1 ? " Um tempo menor também gasta menos." : ""}` : `Potions missing: ${lacks}. With them the chance goes from ${plan.chance}% to ${chosen.success}%.${hours > 1 ? " A shorter time also uses fewer." : ""}`}</p> : null}
        <button type="button" className="btn btn-primary" data-testid="dungeon-start" disabled={!inCity} onClick={() => onStart(dungeon.id, style, { level, route, hours })}>
          {inCity ? (pt ? `Enviar por ${hours} h` : `Send for ${hours} h`) : pt ? "Volte a uma cidade para enviar" : "Go back to a city to send"}
        </button>
        <small>{pt ? "Continua com o jogo fechado. Você nunca perde itens nem XP, e uma derrota traz só 20% do ouro." : "It goes on with the game closed. You never lose items or XP, and a defeat brings only 20% of the gold."}</small>
      </div>
    </div>
  );
}

/** While the character is out: what it has done up to now, which is what it brings if called back now. */
function Away({ game, lang, nowMs, onClaim }: { game: GameState; lang: Lang; nowMs: number; onClaim: () => void }) {
  const pt = lang === "pt";
  const hunt = game.hunt!;
  const runs = huntRuns(hunt, nowMs);
  const over = huntIsOver(hunt, nowMs);
  // The luck of a journey is set when it starts, so this is no guess.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sofar = useMemo(() => claimHunt(game, lang, nowMs).report!, [hunt.id, runs, over, lang]);
  const all = Math.floor((hunt.endsAt - hunt.startedAt) / hunt.odds.runMs);
  const until = new Date(hunt.endsAt).toLocaleTimeString(pt ? "pt-BR" : "en", { hour: "2-digit", minute: "2-digit" });
  const next = hunt.odds.runMs - (huntElapsedMs(hunt, nowMs) % hunt.odds.runMs);
  return (
    <div className="hunt-away" data-testid="dungeon-away">
      <div className="dungeon-title">
        <strong>{dungeonById(hunt.dungeon)[pt ? "namePt" : "name"]} · {pt ? "nível" : "level"} {tripLevel(dungeonById(hunt.dungeon), hunt.level)}</strong>
        <span>{HUNT_ROUTES[hunt.route ?? "normal"][lang]} · {HUNT_STYLES[hunt.style][lang]} · {hunt.odds.success}%</span>
      </div>
      <div className="hunt-bar"><div className="hunt-bar-fill" style={{ width: `${Math.min(100, ((nowMs - hunt.startedAt) / (hunt.endsAt - hunt.startedAt)) * 100)}%` }} /></div>
      <div className="hunt-clock">
        <span>{over ? (pt ? "Terminou. Pode chamar de volta." : "Done. You can call it back.") : pt ? `Volta às ${until}, em ${formatHuntClock(huntRemainingMs(hunt, nowMs))}` : `Back at ${until}, in ${formatHuntClock(huntRemainingMs(hunt, nowMs))}`}</span>
        {over || runs >= all ? null : <span>{pt ? `Masmorra ${runs + 1} de ${all}, termina em ${formatHuntClock(next)}` : `Dungeon ${runs + 1} of ${all}, ends in ${formatHuntClock(next)}`}</span>}
      </div>
      <Verdict report={sofar} lang={lang} running={!over} />
      <Haul report={sofar} pt={pt} />
      <Facts report={sofar} lang={lang} />
      <button type="button" className="btn btn-primary" data-testid="dungeon-claim" onClick={onClaim}>
        {over ? (pt ? "Receber tudo" : "Take it all") : runs === 0 ? (pt ? "Chamar de volta (ainda sem prêmio)" : "Call back (nothing yet)") : pt ? "Chamar de volta com o que já tem" : "Call back with what it has"}
      </button>
    </div>
  );
}

/** The rest of what it brought and spent. What the verdict has said is not said again. */
function Facts({ report, lang }: { report: HuntReport; lang: Lang }) {
  const pt = lang === "pt";
  const facts = [
    report.healthPotions + report.manaPotions > 0 ? (pt ? `Gastou ${report.healthPotions} poções de vida e ${report.manaPotions} de mana` : `Used ${report.healthPotions} health and ${report.manaPotions} mana potions`) : "",
    (report.finds ?? []).length > 0 ? `${pt ? "Achou também" : "Also found"}: ${report.finds!.join(", ")}` : "",
    (report.marks ?? 0) > 0 ? (pt ? `Trouxe ${report.marks} Marca${report.marks! > 1 ? "s" : ""} de Caça para Greta` : `Brought ${report.marks} Hunt Mark${report.marks! > 1 ? "s" : ""} for Greta`) : "",
    (report.helped ?? 0) > 0 ? (pt ? `+${report.helped}% de XP para alcançar seu amigo` : `+${report.helped}% XP to catch up with your friend`) : "",
    (report.rested ?? 0) > 0 ? (pt ? `Descansado: os próximos ${number(report.rested!, pt)} XP de caça vêm em dobro` : `Rested: the next ${number(report.rested!, pt)} XP of hunting come double`) : "",
    ...(report.lessons ?? []),
    ...report.skills.map(({ id, from, to }) => `${SKILL_LABELS[id][lang]} ${from} → ${to}`),
  ].filter(Boolean);
  return facts.length > 0 ? <ul className="hunt-facts">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul> : null;
}

function Report({ game, lang, onAgain, onPlan }: { game: GameState; lang: Lang; onAgain: (report: HuntReport) => void; onPlan: () => void }) {
  const pt = lang === "pt";
  const report = game.huntReport!;
  const inCity = isCityZone(game.player.x, game.player.y);
  return (
    <div className="hunt-away" data-testid="hunt-report">
      <div className="dungeon-title">
        <strong>{pt ? "De volta de" : "Back from"} {dungeonById(report.dungeon)[pt ? "namePt" : "name"]}</strong>
        <span>{report.runs === 0 ? (pt ? "Voltou antes de terminar a primeira, sem gastar nada." : "Came back before the first was done, and used nothing.") : `${HUNT_ROUTES[report.route ?? "normal"][lang]} · ${HUNT_STYLES[report.style][lang]} · ${number(report.hours, pt, 1)} h`}</span>
      </div>
      <Verdict report={report} lang={lang} />
      {report.runs > 0 ? <Haul report={report} pt={pt} /> : null}
      {report.diary ? <blockquote className="hunt-diary">“{report.diary}”</blockquote> : null}
      <Facts report={report} lang={lang} />
      <div className="hunt-next">
        <button type="button" className="btn btn-primary" data-testid="hunt-again" disabled={!inCity} onClick={() => onAgain(report)}>{pt ? `Enviar de novo por ${report.asked ?? last.hours} h` : `Send again for ${report.asked ?? last.hours} h`}</button>
        <button type="button" className="btn" data-testid="hunt-replan" onClick={onPlan}>{pt ? "Mudar o plano" : "Change the plan"}</button>
      </div>
    </div>
  );
}

/** For the side of the screen: one line that opens the window. */
export function HuntCard({ game, lang, nowMs, onOpen }: { game: GameState; lang: Lang; nowMs: number; onOpen: () => void }) {
  const pt = lang === "pt";
  const { hunt, huntReport } = game;
  const id = hunt?.dungeon ?? huntReport?.dungeon;
  if (!id) return null;
  const over = hunt ? huntIsOver(hunt, nowMs) : false;
  return (
    <button type="button" className={`hunt-card${over ? " is-ready" : ""}`} data-testid="hunt-card" onClick={onOpen}>
      <MaterialIcon id={dungeonById(id).rare} size={26} />
      <strong>{dungeonById(id)[pt ? "namePt" : "name"]}</strong>
      <span>{hunt ? (over ? (pt ? "Terminou: receber" : "Done: take it") : formatHuntClock(huntRemainingMs(hunt, nowMs))) : pt ? `${huntReport!.wins} de ${huntReport!.runs} vencidas` : `${huntReport!.wins} of ${huntReport!.runs} cleared`}</span>
      {hunt ? <i style={{ width: `${Math.min(100, ((nowMs - hunt.startedAt) / (hunt.endsAt - hunt.startedAt)) * 100)}%` }} /> : null}
    </button>
  );
}

export function DungeonWindow({ game, lang, nowMs, onStart, onClaim, onClose, onGather }: {
  game: GameState;
  lang: Lang;
  nowMs: number;
  /** Gives back what the rules answered. */
  onStart: (id: DungeonId, style: HuntStyle, trip: Trip) => string;
  onClaim: () => void;
  onClose: () => void;
  onGather: () => void;
}) {
  const pt = lang === "pt";
  const { player, hunt, huntReport } = game;
  const reached = DUNGEONS.filter((entry) => dungeonUnlocked(player, entry.id)).length - 1;
  const [picked, setPicked] = useState<DungeonId>(hunt?.dungeon ?? huntReport?.dungeon ?? DUNGEONS[reached].id);
  const [route, setRoute] = useState<HuntRoute>("normal");
  const [planning, setPlanning] = useState(!huntReport);
  const [note, setNote] = useState("");
  const here = hunt?.dungeon ?? picked;
  const dungeon = dungeonById(here);
  const index = DUNGEONS.indexOf(dungeon);
  const open = dungeonUnlocked(player, here);
  const shownRoute = hunt ? (hunt.route ?? "normal") : route;
  const start = (id: DungeonId, style: HuntStyle, trip: Trip) => setNote(onStart(id, style, trip));
  const share = useMemo(() => (hunt && !huntIsOver(hunt) ? () => (huntElapsedMs(hunt) % hunt.odds.runMs) / hunt.odds.runMs : null), [hunt]);
  return (
    <div className="map-overlay is-center">
      <div className="map-modal hunt-modal" data-testid="dungeon-window">
        <div className="map-head">
          <PixelText text={pt ? "Caça AFK" : "AFK Hunt"} />
          <span className="hunt-head">
            <button type="button" className="btn btn-compact" data-testid="hunt-gather" onClick={onGather}>{pt ? "Coleta AFK" : "AFK Gathering"}</button>
            <button type="button" className="btn btn-compact" data-testid="dungeon-close" onClick={onClose}>{pt ? "Fechar" : "Close"}</button>
          </span>
        </div>
        <div className={`hunt-columns${hunt || (huntReport && !planning) ? " is-told" : ""}`}>
          <div className="hunt-list">
            {DUNGEONS.map((entry) => {
              const free = dungeonUnlocked(player, entry.id);
              const wins = player.progress.dungeons[entry.id] ?? 0;
              return (
                <button key={entry.id} type="button" className={`hunt-place${free ? "" : " is-locked"}${here === entry.id ? " is-here" : ""}`} data-testid={`dungeon-${entry.id}`} aria-pressed={here === entry.id} disabled={Boolean(hunt) && here !== entry.id} onClick={() => { setPicked(entry.id); setPlanning(true); setNote(""); }}>
                  <MonsterPicture id={entry.foes[entry.foes.length - 1]} size={38} />
                  <strong>{pt ? entry.namePt : entry.name}</strong>
                  <small>{pt ? "Nível" : "Level"} {entry.level}{free ? ` · ${wins}x` : pt ? " · fechada" : " · locked"}</small>
                  <u title={pt ? "Fragmentos para o próximo raro" : "Shards towards the next rare piece"}><i style={{ width: `${((player.progress.shards[entry.rare] ?? 0) / SHARDS_PER_RARE) * 100}%` }} /></u>
                </button>
              );
            })}
          </div>
          <div className="hunt-body">
            <div className="hunt-view">
              <Arena player={player} dungeon={here} route={shownRoute} share={share} />
              {hunt ? null : <div className="hunt-names">{[...new Set(foesOf(dungeon, shownRoute))].map((id) => <span key={id}>{pt ? MONSTERS[id].namePt : MONSTERS[id].name}</span>)}</div>}
            </div>
            {note ? <p className="hunt-warn" role="status">{note}</p> : null}
            {hunt ? <Away game={game} lang={lang} nowMs={nowMs} onClaim={() => { setPicked(hunt.dungeon); setPlanning(false); setNote(""); onClaim(); }} />
              : huntReport && !planning ? <Report game={game} lang={lang} onPlan={() => setPlanning(true)} onAgain={(report) => start(report.dungeon, report.style, { level: report.level, route: report.route, hours: report.asked ?? last.hours })} />
              : open ? <Planner key={picked} dungeon={dungeon} game={game} lang={lang} onStart={start} onRoute={setRoute} />
              : <p className="hunt-warn">{pt ? `Vença ${DUNGEONS[index - 1].namePt} uma vez para abrir. Aqui cai ${matName(dungeon.rare, pt)}, ${Math.round(tripPrize(dungeon, dungeon.level, "normal").rare * 100)}% por vitória.` : `Clear ${DUNGEONS[index - 1].name} once to open it. ${matName(dungeon.rare, pt)} drops here, ${Math.round(tripPrize(dungeon, dungeon.level, "normal").rare * 100)}% a win.`}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
