import { useEffect, useMemo, useRef, useState } from "react";
import { CRAWLS, BLADE_CHANCE, CRAWL_LIST, TREASURE_CHANCE, bladesAt, doorMs, keysOf, type CrawlDef, type CrawlId, type OpenDoor } from "../adventure/crawl";
import { GLORY, GRADE_LEVELS, RULES, bestGrade, gloryOf, gloryTier, gradeFor, markGrade, openGrade, parMs, richer, rulesOf } from "../adventure/grades";
import { atlasMap, MAP_CELL } from "../art/atlasMap";
import { ItemIcon, MaterialIcon, MonsterPicture } from "../art/icons";
import { PixelText } from "../art/pixelSvg";
import { ACT_WORDS, LAST_ACT_FROM, actsOf } from "../battle/acts";
import { ELEMENT_NAMES } from "../combat/elements";
import { gearFits } from "../combat/weapons";
import { fighting } from "../battle/state";
import { at } from "../content/atlas";
import { ITEMS, MONSTERS } from "../content/data";
import { depthById } from "../content/depths";
import { KEEPS, KEEP_H, KEEP_W } from "../content/keeps";
import { getZoneName } from "../helpers";
import { MATERIALS } from "../player/progress";
import type { GameState, Lang, MaterialId } from "../types";

type Filter = "all" | "solo" | "group" | "keys";
type Page = "way" | "boss" | "prize";
/** What was open last time stays open. */
const last: { id: CrawlId | null; filter: Filter; page: Page } = { id: null, filter: "all", page: "way" };
const TELLS: Partial<Record<CrawlId, Record<Lang, string>>> = {
  belfry: { pt: "O sineiro tocou por cada enterro da vila até não caber mais nome no sino. Ainda toca.", en: "The ringer tolled for every burial until the bell had no room for names. He still tolls." },
  maze: { pt: "Quem desenhou estes corredores nunca marcou a saída na planta.", en: "Whoever drew these halls never marked the way out on the plan." },
};
const tellsOf = (id: CrawlId, lang: Lang): string => depthById(id)?.tells[lang] ?? TELLS[id]?.[lang] ?? "";
const bossOf = (def: CrawlDef): string => def.spawns[def.spawns.length - 1].templateId;
const nameOf = (id: string, pt: boolean): string => (pt ? MONSTERS[id].namePt : MONSTERS[id].name);
const count = (value: number, pt: boolean): string => Math.round(value).toLocaleString(pt ? "pt-BR" : "en");

/** The floor of the dungeon, drawn from the very halls one is going to walk. */
function Floor({ def, player, lang }: { def: CrawlDef; player: GameState["player"]; lang: Lang }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pt = lang === "pt";
  const corner = at(`${def.id}_keep`, 0, 0);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, KEEP_W * MAP_CELL, KEEP_H * MAP_CELL);
    ctx.drawImage(atlasMap(), corner.x * MAP_CELL, corner.y * MAP_CELL, KEEP_W * MAP_CELL, KEEP_H * MAP_CELL, 0, 0, KEEP_W * MAP_CELL, KEEP_H * MAP_CELL);
  }, [corner.x, corner.y]);
  const place = (x: number, y: number) => ({ left: `${((x + 0.5) / KEEP_W) * 100}%`, top: `${((y + 0.5) / KEEP_H) * 100}%` });
  const { inside } = KEEPS[def.id];
  const here = player.run?.crawl === def.id;
  return (
    <div className="keep-map">
      <canvas ref={ref} width={KEEP_W * MAP_CELL} height={KEEP_H * MAP_CELL} role="img" aria-label={pt ? `Mapa de ${def.names.pt}` : `Map of ${def.names.en}`} />
      <span className="keep-mark is-door" style={place(inside.x + 2, inside.y)}>{pt ? "Entrada" : "Way in"}</span>
      {def.spawns.map((entry) => {
        const boss = entry === def.spawns[def.spawns.length - 1];
        const champion = def.champions.includes(entry.uid);
        const down = here && !player.run!.alive.some((uid) => uid.split("#")[0] === entry.uid);
        return <i key={entry.uid} className={`keep-dot${boss ? " is-boss" : champion ? " is-champion" : ""}${down ? " is-down" : ""}`} style={place(entry.x - corner.x, entry.y - corner.y)} title={nameOf(entry.templateId, pt)} />;
      })}
      {here ? <i className="keep-dot is-me" style={place(player.x - corner.x, player.y - corner.y)} title={pt ? "Você" : "You"} /> : null}
    </div>
  );
}

/** The menu of the dungeons: which there are, what waits in each, how hard to make it, and the way in. */
export function CrawlMenu({ game, lang, openDoor, party, onEnter, onClose, onMap, onAfk }: {
  game: GameState; lang: Lang; openDoor: OpenDoor | null; /** People in the party, oneself included. */ party: number;
  onEnter: (keyId: string | undefined, grade: number) => string; onClose: () => void; onMap: () => void; onAfk: () => void;
}) {
  const pt = lang === "pt";
  const { player } = game;
  const call = openDoor && Date.now() < openDoor.openedAt + doorMs(CRAWLS[openDoor.crawl]) && !player.run ? openDoor : null;
  const [picked, setPicked] = useState<CrawlId>(() => player.run?.crawl ?? call?.crawl ?? last.id ?? (CRAWL_LIST.filter((def) => keysOf(player, def) > 0).at(-1) ?? CRAWL_LIST.filter(({ level }) => level <= player.level).at(-1) ?? CRAWL_LIST[0]).id);
  const [filter, setFilter] = useState<Filter>(last.filter);
  const [page, setPage] = useState<Page>(last.page);
  const [note, setNote] = useState("");
  const [, again] = useState(0);
  Object.assign(last, { id: picked, filter, page });
  useEffect(() => { if (call) setPicked(call.crawl); }, [call?.runId]);

  // On a phone the list runs sideways: the one chosen is brought into sight.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.querySelector(".is-here")?.scrollIntoView({ block: "nearest", inline: "center" }); }, [picked, filter]);

  const def = CRAWLS[picked];
  const boss = MONSTERS[bossOf(def)];
  const keys = keysOf(player, def);
  const follows = call?.crawl === def.id ? call : null;
  const most = openGrade(player, def.id, def.level);
  const grade = follows ? follows.grade ?? 0 : gradeFor(player, def.id, def.level);
  const level = def.level + grade * GRADE_LEVELS;
  const rules = follows ? follows.rules ?? [] : rulesOf(def.id, grade);
  const more = richer(grade);
  const pick = (to: number) => { markGrade(def.id, Math.max(0, Math.min(most, to))); setNote(""); again((n) => n + 1); };
  const sources = useMemo(() => Object.values(MONSTERS).filter((tpl) => tpl.drops.some((drop) => drop.itemId === def.keyId)).sort((a, b) => Number(a.boss ?? false) - Number(b.boss ?? false) || a.level - b.level), [def.keyId]);
  const pieces = useMemo(() => { const all = bladesAt(def, grade); const mine = all.filter((id) => gearFits(player, ITEMS[id])); return (mine.length > 0 ? mine : all).slice(0, 14); }, [def, grade, player.branch, player.vocation]);
  const guards = [...new Set(def.spawns.slice(0, -1).map(({ templateId }) => templateId))];
  const glory = gloryOf(player);
  const nextGlory = GLORY[gloryTier(glory)];
  const shown = CRAWL_LIST.filter((entry) => filter === "all" || (filter === "solo" ? entry.people === 1 : filter === "group" ? entry.people > 1 : keysOf(player, entry) > 0));
  const gap = level - player.level;
  const ready = gap <= 0 ? { cls: "is-good", text: pt ? "No seu nível" : "At your level" } : gap <= 3 ? { cls: "is-hard", text: pt ? `Difícil: ${gap} ${gap === 1 ? "nível" : "níveis"} acima` : `Hard: ${gap} ${gap === 1 ? "level" : "levels"} above` } : { cls: "is-risky", text: pt ? `Arriscado: ${gap} níveis acima` : `Risky: ${gap} levels above` };
  const why = player.run ? (pt ? "Você já está em uma masmorra" : "You are already in a dungeon") : player.dead ? (pt ? "Você caiu" : "You have fallen") : fighting(game) ? (pt ? "Termine a luta primeiro" : "Finish the fight first") : !follows && keys === 0 ? (pt ? "Falta a chave" : "Key needed") : "";
  const enter = () => {
    const said = onEnter(follows ? undefined : def.keyId, grade);
    setNote(said);
  };
  const filters: [Filter, string][] = [["all", pt ? "Todas" : "All"], ["solo", "Solo"], ["group", pt ? "Grupo" : "Group"], ["keys", pt ? "Com chave" : "With key"]];
  const pages: [Page, string][] = [["way", pt ? "Mapa" : "Map"], ["boss", pt ? "Chefe" : "Boss"], ["prize", pt ? "Prêmios" : "Rewards"]];
  const elements = (list: typeof boss.weak) => (list ?? []).map((id) => <b key={id} style={{ color: ELEMENT_NAMES[id].color }}>{ELEMENT_NAMES[id][lang]}</b>);

  return (
    <div className="map-overlay is-center">
      <div className="map-modal crawl-menu" data-testid="crawl-menu" role="dialog" aria-label={pt ? "Masmorras" : "Dungeons"}>
        <div className="map-head">
          <PixelText text={pt ? "Masmorras" : "Dungeons"} />
          <span className="crawl-glory" title={pt ? "Soma dos seus recordes. Ela acende a luz em volta do personagem." : "The sum of your records. It lights the glow around the character."}>
            {pt ? "Soma dos graus" : "Sum of grades"} <b>{glory}</b>{nextGlory ? <small> {pt ? `· ${nextGlory.name.pt} com ${nextGlory.at}` : `· ${nextGlory.name.en} at ${nextGlory.at}`}</small> : null}
          </span>
          <span className="hunt-head">
            <button type="button" className="btn btn-compact" onClick={onAfk}>{pt ? "Caça AFK" : "AFK Hunt"}</button>
            <button type="button" className="btn btn-compact" data-testid="crawl-menu-close" onClick={onClose}>{pt ? "Fechar" : "Close"}</button>
          </span>
        </div>
        {call ? <p className="crawl-call" role="status">{pt ? `${call.hostName} abriu ${CRAWLS[call.crawl].names.pt}. Entre antes que a porta feche.` : `${call.hostName} opened ${CRAWLS[call.crawl].names.en}. Go in before the door shuts.`}</p> : null}
        <div className="crawl-columns">
          <div className="crawl-side">
            <div className="crawl-filters" role="group" aria-label={pt ? "Filtrar" : "Filter"}>
              {filters.map(([id, text]) => <button key={id} type="button" className={`btn btn-compact${filter === id ? " is-active" : ""}`} aria-pressed={filter === id} data-testid={`crawl-filter-${id}`} onClick={() => setFilter(id)}>{text}</button>)}
            </div>
            <div className="crawl-list" ref={list}>
              {shown.length === 0 ? <p className="muted">{pt ? "Nenhuma chave na bolsa. Cada masmorra mostra de quem a dela cai." : "No key in the bag. Each dungeon tells who drops its own."}</p> : null}
              {shown.map((entry) => {
                const held = keysOf(player, entry);
                const best = bestGrade(player, entry.id);
                return (
                  <button key={entry.id} type="button" className={`crawl-place${picked === entry.id ? " is-here" : ""}${entry.level > player.level + 3 ? " is-far" : ""}`} aria-pressed={picked === entry.id} data-testid={`crawl-${entry.id}`} onClick={() => { setPicked(entry.id); setNote(""); }}>
                    <MonsterPicture id={bossOf(entry)} size={52} />
                    <strong>{entry.names[lang]}</strong>
                    <small>{pt ? "Nível" : "Level"} {entry.level} · {entry.people === 1 ? "Solo" : pt ? `Até ${entry.people}` : `Up to ${entry.people}`}</small>
                    <span className="crawl-tags">
                      {held > 0 ? <em className="is-key">{held} {pt ? (held === 1 ? "chave" : "chaves") : held === 1 ? "key" : "keys"}</em> : null}
                      {best > 0 ? <em>{pt ? "Recorde" : "Best"} {best}</em> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="crawl-body">
            <div className="crawl-hero" style={{ ["--glow" as string]: boss.eyeColor }}>
              <MonsterPicture id={boss.id} size={132} />
              <div>
                <h3>{def.names[lang]}</h3>
                <p>{tellsOf(def.id, lang)}</p>
                <span className="crawl-facts">
                  <b>{pt ? "Nível" : "Level"} {level}</b>
                  <b className={ready.cls}>{ready.text}</b>
                  <span>{def.people === 1 ? (pt ? "Uma pessoa" : "One person") : pt ? `Até ${def.people} pessoas, você está com ${party}` : `Up to ${def.people} people, you are ${party}`}</span>
                  <span>{pt ? `${def.rooms} salas, 2 campeões, 1 chefe` : `${def.rooms} halls, 2 champions, 1 boss`}</span>
                </span>
              </div>
            </div>
            <div className="crawl-pages" role="tablist">
              {pages.map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={page === id} className={`btn btn-compact${page === id ? " is-active" : ""}`} data-testid={`crawl-page-${id}`} onClick={() => setPage(id)}>{text}</button>)}
            </div>
            {page === "way" ? (
              <div className="crawl-page">
                <Floor def={def} player={player} lang={lang} />
                <div className="crawl-foes">
                  {guards.map((id) => <span key={id}><MonsterPicture id={id} size={40} />{nameOf(id, pt)}</span>)}
                </div>
                <p className="muted">{pt ? `Vença ${def.opensAt}% dos guardas para abrir a sala do chefe. Com 100%, o baú vira ouro.` : `Beat ${def.opensAt}% of the guards to open the boss chamber. At 100% the chest turns to gold.`}</p>
              </div>
            ) : page === "boss" ? (
              <div className="crawl-page">
                <h4>{nameOf(boss.id, pt)}</h4>
                <p className="crawl-elements">
                  {(boss.weak ?? []).length > 0 ? <span>{pt ? "Fraco contra" : "Weak to"} {elements(boss.weak)}</span> : null}
                  {(boss.resist ?? []).length > 0 ? <span>{pt ? "Resiste a" : "Resists"} {elements(boss.resist)}</span> : null}
                </p>
                <ul className="crawl-moves">
                  {boss.magic ? <li><b>{boss.magic[lang]}</b><span>{pt ? `Magia de ${ELEMENT_NAMES[boss.magic.element].pt}. Saia do chão vermelho.` : `A spell of ${ELEMENT_NAMES[boss.magic.element].en}. Step out of the red ground.`}</span></li> : null}
                  {actsOf(boss.id).map((kind, i) => <li key={kind}><b>{ACT_WORDS[kind][lang][0]}</b><span>{ACT_WORDS[kind][lang][1]}. <small>{pt ? `Com ${i === 0 ? 70 : 35}% de vida` : `At ${i === 0 ? 70 : 35}% health`}</small></span></li>)}
                  {grade >= LAST_ACT_FROM ? <li><b>{pt ? "Último fôlego" : "Last breath"}</b><span>{pt ? "O primeiro momento volta com 12% de vida." : "The first moment comes back at 12% health."}</span></li> : null}
                </ul>
              </div>
            ) : (
              <div className="crawl-page">
                {def.treasure ? (
                  <div className="crawl-treasure">
                    <ItemIcon item={ITEMS[def.treasure]} size={48} />
                    <span><b>{pt ? ITEMS[def.treasure].namePt : ITEMS[def.treasure].name}</b><small>{pt ? `Só existe aqui. ${Math.round((TREASURE_CHANCE + more.treasure) * 100)}% de chance no baú dourado.` : `Found only here. ${Math.round((TREASURE_CHANCE + more.treasure) * 100)}% chance in the golden chest.`}</small></span>
                  </div>
                ) : null}
                <div className="crawl-loot">
                  <span><b>{count(def.chest.gold[0] * more.gold, pt)}–{count(def.chest.gold[1] * more.gold, pt)}</b> {pt ? "ouro" : "gold"}</span>
                  {(Object.entries(def.chest.materials) as [MaterialId, number][]).map(([id, qty]) => <span key={id} title={pt ? MATERIALS[id].namePt : MATERIALS[id].name}><MaterialIcon id={id} size={26} /><b>{Math.floor(qty * more.materials)}</b></span>)}
                  {Object.entries(def.chest.loot).map(([id, qty]) => <span key={id} title={pt ? ITEMS[id].namePt : ITEMS[id].name}><ItemIcon item={ITEMS[id]} size={26} /><b>{qty}</b></span>)}
                </div>
                <h4>{pt ? `Baú dourado: ${1 + more.pieces} ${more.pieces ? "peças simples certas" : "peça simples certa"}, e ${Math.round((BLADE_CHANCE + more.blade) * 100)}% de chance de uma arma rara:` : `Golden chest: ${1 + more.pieces} plain ${more.pieces ? "pieces" : "piece"} for sure, and a ${Math.round((BLADE_CHANCE + more.blade) * 100)}% chance of a rare weapon:`}</h4>
                <div className="crawl-gear">
                  {pieces.map((id) => <span key={id} title={pt ? ITEMS[id].namePt : ITEMS[id].name}><ItemIcon item={ITEMS[id]} size={34} /><small>{pt ? ITEMS[id].namePt : ITEMS[id].name}</small></span>)}
                </div>
              </div>
            )}
          </div>
          <div className="crawl-go">
            <h4>{pt ? "Dificuldade" : "Difficulty"}</h4>
            <div className="grade-row">
              <button type="button" className="btn" data-testid="menu-grade-less" disabled={Boolean(follows) || grade <= 0} aria-label={pt ? "Mais fácil" : "Easier"} onClick={() => pick(grade - 1)}>−</button>
              <output data-testid="menu-grade">{grade === 0 ? "Normal" : `${pt ? "Grau" : "Grade"} ${grade}`}</output>
              <button type="button" className="btn" data-testid="menu-grade-more" disabled={Boolean(follows) || grade >= most} aria-label={pt ? "Mais difícil" : "Harder"} onClick={() => pick(grade + 1)}>+</button>
            </div>
            <small className="muted">{pt ? `Aberto até ${most === 0 ? "o Normal" : `o grau ${most}`}. Seu recorde: ${bestGrade(player, def.id)}.` : `Open up to ${most === 0 ? "Normal" : `grade ${most}`}. Your best: ${bestGrade(player, def.id)}.`}{most === 0 ? (pt ? " Vença uma vez para abrir o grau 1." : " Clear it once to open grade 1.") : ""}</small>
            {most > 1 && grade < most && !follows ? <button type="button" className="btn btn-compact" onClick={() => pick(most)}>{pt ? `Ir ao grau ${most}` : `Go to grade ${most}`}</button> : null}
            {rules.length > 0 ? (
              <>
                <h4>{pt ? "Regras de hoje" : "Rules of the day"}</h4>
                <ul className="grade-rules">{rules.map((id) => <li key={id}><b>{RULES[id].name[lang]}.</b> {RULES[id].text[lang]}</li>)}</ul>
              </>
            ) : null}
            <p className="muted">{pt ? `Baú dourado${grade > 0 ? ` em até ${parMs(def.people) / 60_000} minutos: mais uma peça.` : ": vença todos os guardas."}` : `Golden chest${grade > 0 ? ` within ${parMs(def.people) / 60_000} minutes: one more piece.` : ": beat every guard."}`}</p>
            <div className="crawl-key">
              <ItemIcon item={ITEMS[def.keyId]} size={34} />
              <span><b>{pt ? ITEMS[def.keyId].namePt : ITEMS[def.keyId].name}</b><small>{keys > 0 ? (pt ? `Você tem ${keys}. Leva você direto para lá.` : `You have ${keys}. It takes you straight there.`) : pt ? "Você não tem nenhuma." : "You have none."}</small></span>
            </div>
            {keys === 0 && !follows ? (
              <div className="crawl-hunt">
                <small>{pt ? "Cai de:" : "Dropped by:"}</small>
                <ul>{sources.slice(0, 5).map((tpl) => <li key={tpl.id}><MonsterPicture id={tpl.id} size={26} /><span>{nameOf(tpl.id, pt)} <small>{pt ? "nível" : "level"} {tpl.level}, {getZoneName(tpl.zone, lang)}</small></span></li>)}</ul>
                <button type="button" className="btn btn-compact" onClick={onMap}>{pt ? "Abrir o mapa" : "Open the map"}</button>
              </div>
            ) : null}
            {note ? <p className="hunt-warn" role="status">{note}</p> : null}
            <button type="button" className="btn btn-primary crawl-enter" data-testid="crawl-menu-enter" disabled={why !== ""} onClick={enter}>
              {why || (follows ? (pt ? `Entrar com ${follows.hostName}` : `Follow ${follows.hostName}`) : pt ? "Entrar" : "Enter")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
