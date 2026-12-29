import { SURGE_GIVER } from "../content/surges";
import { WORLD_LORDS } from "../content/depths";
import { loadLords, waitText } from "../online/lords";
import { useEffect, useRef, type MouseEvent } from "react";
import { SHOPS } from "../content/shops";
import { signUrl } from "../art/signs";
import { useMapZoom } from "./mapZoom";
import { INITIAL_SPAWNS, MAP_W, NPCS, REGIONS, TILE_GRID, WORLD_H, floorBounds, isDeep, isFar, isKeep, isTurned, isleAt, sizeOf, zoneAt } from "../content/data";
import { getZoneName, isCityZone } from "../helpers";
import { MAP_CELL, atlasMap } from "../art/atlasMap";
import { PixelText } from "../art/pixelSvg";
import { wayToQuest } from "../adventure/guide";
import { isGone, npcMark, visibleSpots } from "../adventure/story";
import { ISLES, isle as getIsle, knowsWay } from "../adventure/home";
import { fogOver } from "../art/fog";
import { CELL, COLS, AREAS_OF_MAP, LOOKOUTS, PIECES, chartSkill, inkFor, isDrawn, isSeen, hasFound, knowsIsle, mapPrice, riddleOf, riddleText, shareSeen, walkedFor, LOST_PAGES } from "../adventure/explore";
import { GATHER_NODES, tradeSkill } from "../player/gathering";
import { MATERIALS } from "../player/progress";
import { ownedMaterial } from "../player/materials";
import { goldFromStacks } from "../player/coins";
import type { GameAction, GameState, MaterialId, IsleId, Lang } from "../types";

const LANDMARKS: Partial<Record<string, string>> = { fountain: "F", merchant: "M", board: "Q", crawl_door: "D", stairs_down: "▼", stairs_up: "▲", ship: "⛵", waystone: "◆", rift: "◈" };

/** The land, or the floor one is on. A click walks there. */
export function WorldMap({ game, lang, onWalk, onVia, onAction, onClose }: { game: GameState; lang: Lang; onWalk: (x: number, y: number) => void; onVia: (to: IsleId) => void; onAction: (action: GameAction) => void; onClose: () => void }) {
  const pt = lang === "pt";
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { player } = game;
  const below = isDeep(player.y) || isTurned(player.y) || isFar(player.y);
  const floor = (below ? floorBounds(player.x, player.y) : null) ?? { x: 0, y: 0, w: MAP_W, h: WORLD_H };
  const { x: left, y: top, w, h } = floor;

  const { view, cell, atWhole, atNearest, step, show, hand } = useMapZoom(w, h, { x: player.x - left, y: player.y - top }, below);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key.toLowerCase() === "m") onClose();
      if (event.key === "+" || event.key === "=") step(1);
      if (event.key === "-") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(atlasMap(), left * MAP_CELL, top * MAP_CELL, w * MAP_CELL, h * MAP_CELL, 0, 0, w * MAP_CELL, h * MAP_CELL);
    fogOver(ctx, player, left, top, w, h, MAP_CELL);
  }, [left, top, w, h, player.progress.charted]);

  const here = ({ x, y }: { x: number; y: number }) => x >= left && y >= top && x < left + w && y < top + h;
  /** The lands of the sheet on the table come first in the list. */
  const inView = (area: (typeof AREAS_OF_MAP)[number]) => area.squares.some((n) => here({ x: ((n % COLS) + 0.5) * CELL, y: (Math.floor(n / COLS) + 0.5) * CELL }));
  const marks: { x: number; y: number; kind: string; text: string; name?: string }[] = [];
  for (let y = top; y < top + h; y += 1) {
    for (let x = left; x < left + w; x += 1) {
      const text = LANDMARKS[TILE_GRID[y][x]];
      // Where the shops have signs of their own, a letter would only be in the way.
      if (text === "M" && NPCS.some((npc) => SHOPS[npc.id] && Math.abs(npc.x - x) < 12 && Math.abs(npc.y - y) < 12)) continue;
      if (text && isSeen(player, x, y)) marks.push({ x, y, kind: "place", text });
    }
  }
  const met = NPCS.filter((npc) => !isGone(player, npc.id) && here(npc) && isSeen(player, npc.x, npc.y));
  const shops = met.filter((npc) => SHOPS[npc.id]);
  for (const npc of met.filter((npc) => !SHOPS[npc.id] && !(npc.id === SURGE_GIVER && npcMark(player, npc.id)))) marks.push({ x: npc.x, y: npc.y, kind: npcMark(player, npc.id) ? "quest" : "person", text: npcMark(player, npc.id) ?? "", name: pt ? npc.namePt : npc.name });
  // A shop has a sign and not a dot, but work is work.
  for (const npc of shops) if (npcMark(player, npc.id)) marks.push({ x: npc.x + 1, y: npc.y - 1, kind: "quest", text: npcMark(player, npc.id)!, name: pt ? npc.namePt : npc.name });
  const master = NPCS.find((npc) => npc.id === SURGE_GIVER)!;
  if (here(master) && npcMark(player, SURGE_GIVER)) marks.push({ x: master.x, y: master.y, kind: "super", text: pt ? "★ Modo super" : "★ Super mode", name: pt ? master.namePt : master.name });
  for (const spot of visibleSpots(player).filter((spot) => here(spot) && isSeen(player, spot.x, spot.y))) marks.push({ x: spot.x, y: spot.y, kind: "spot", text: "" });
  for (const m of game.monsters) if (m.hp > 0 && here(m) && isSeen(player, m.x, m.y)) marks.push({ x: m.x, y: m.y, kind: "monster", text: "" });
  for (const stone of game.gravestones) if (stone.items.length > 0 && here(stone)) marks.push({ x: stone.x, y: stone.y, kind: "grave", text: "†" });
  const goal = isKeep(player.y) ? null : wayToQuest(player, game.monsters)?.target;
  if (goal && here(goal)) marks.push({ ...goal, kind: "goal", text: "" });
  for (const tower of LOOKOUTS) if (here(tower) && isSeen(player, tower.x, tower.y)) marks.push({ x: tower.x, y: tower.y, kind: "place", text: "⌂", name: pt ? "Mirante" : "Lookout" });
  // Only a map drawn by one's own hand shows where things grow.
  for (const area of AREAS_OF_MAP) if (isDrawn(player, area.id)) for (const node of GATHER_NODES) if (here(node) && area.squares.includes(Math.floor(node.y / CELL) * COLS + Math.floor(node.x / CELL)) && tradeSkill(player, node.trade).level >= node.needs) marks.push({ x: node.x, y: node.y, kind: `node is-grade${node.grade}`, text: "", name: MATERIALS[node.material][pt ? "namePt" : "name"] });
  // The great ones are no secret: where they live is known, and so is when they wake.
  const asleep = loadLords();
  const lords = WORLD_LORDS.flatMap((lord) => { const born = INITIAL_SPAWNS.find(({ uid }) => uid === lord.uid)!; const isle = REGIONS.find(({ id }) => id === lord.place)?.isle; return here(born) && (!isle || knowsIsle(player, isle)) ? [{ ...lord, x: born.x, y: born.y, wait: (asleep.get(lord.uid)?.at ?? 0) - Date.now() }] : []; });
  marks.push({ x: player.x, y: player.y, kind: "player", text: "" });
  const town = isCityZone(player.x, player.y);
  const gold = goldFromStacks(player.inventory);
  const skill = chartSkill(player);
  const riddle = riddleOf(player);

  const spotOf = ({ x, y }: { x: number; y: number }) => ({ left: `${((x - left + 0.5) / w) * 100}%`, top: `${((y - top + 0.5) / h) * 100}%` });
  const walk = (event: MouseEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onWalk(left + Math.floor(((event.clientX - box.left) / box.width) * w), top + Math.floor(((event.clientY - box.top) / box.height) * h));
  };

  return (
    <div className="map-overlay is-center">
      <div className="map-modal world-modal">
        <div className="map-head">
          <PixelText text={isFar(player.y) ? getIsle(isleAt(player.x, player.y)).names[lang] : below ? getZoneName(zoneAt(player.x, player.y), lang) : pt ? "Mapa do Mundo" : "World Map"} />
          <span className="map-ways">
            {ISLES.filter(({ id }) => knowsWay(player, id)).map(({ id, names }) => (
              <button key={id} type="button" className="btn btn-compact" data-testid={`via-${id}`} title={pt ? "Metade da mana e 2 poeiras" : "Half your mana and 2 dust"} onClick={() => onVia(id)}>Via {names[lang]}</button>
            ))}
          </span>
          <button type="button" className="btn btn-primary btn-compact" onClick={onClose}>
            {pt ? "Fechar Mapa" : "Close Map"}
          </button>
        </div>
        <div className="world-body">
        <div className="world-frame">
        <div className="world-zoom">
          <button type="button" className="btn btn-compact" data-testid="map-in" disabled={atNearest} title={pt ? "Aproximar (+)" : "Zoom in (+)"} aria-label={pt ? "Aproximar" : "Zoom in"} onClick={() => step(1)}>+</button>
          <button type="button" className="btn btn-compact" data-testid="map-out" disabled={atWhole} title={pt ? "Afastar (−)" : "Zoom out (−)"} aria-label={pt ? "Afastar" : "Zoom out"} onClick={() => step(-1)}>−</button>
          <button type="button" className="btn btn-compact" data-testid="map-me" title={pt ? "Onde eu estou" : "Where I am"} onClick={() => show(player.x - left, player.y - top)}>{pt ? "Eu" : "Me"}</button>
        </div>
        <div className="world-view" ref={view} {...hand}>
        <div className="world-sheet" style={{ width: w * cell, height: h * cell }} data-testid="world-sheet" onClick={walk}>
          <canvas ref={canvasRef} width={w * MAP_CELL} height={h * MAP_CELL} />
          {below ? null : REGIONS.filter((region) => !region.id.startsWith("dock")).map((region) => {
            const size = sizeOf(region.id);
            if (!isSeen(player, region.x + Math.floor(size.w / 2), region.y + Math.floor(size.h / 2))) return null;
            return (
              <span key={region.id} className={`world-name${["vale", "mirage", "greyport", "lastport", "homeport"].includes(region.id) ? " is-city" : ""}`} data-testid={`world-${region.id}`} style={spotOf({ x: region.x + size.w / 2, y: region.y - 1.2 })}>
                <strong>{region.id === "vale" ? getZoneName("village", lang) : pt ? region.namePt : region.name}</strong> {region.level}
              </span>
            );
          })}
          {marks.map((mark, index) => (
            <span key={index} title={mark.name} className={`world-mark is-${mark.kind}`} style={spotOf(mark)}>{mark.text}</span>
          ))}
          {lords.map((lord) => (
            <span key={lord.uid} className={`world-lord${lord.wait > 0 ? " is-asleep" : ""}`} data-testid={`map-${lord.uid}`} style={spotOf(lord)} title={`${lord.names[pt ? 0 : 1]} · ${pt ? "nível" : "level"} ${lord.level}`}>
              <b>♛</b> {lord.names[pt ? 0 : 1]} {lord.level}<i>{lord.wait > 0 ? (pt ? `volta em ${waitText(lord.wait)}` : `back in ${waitText(lord.wait)}`) : pt ? "acordado" : "awake"}</i>
            </span>
          ))}
          {/* From far away ten signs would be one blot: the name of the city is enough there. */}
          {cell < 4.5 ? null : shops.map((npc) => {
            const { service, label } = SHOPS[npc.id]!;
            const side = Math.max(12, Math.min(34, Math.round(cell * 2)));
            return (
              <span key={npc.id} className="world-shop" data-testid={`map-shop-${service}`} style={spotOf(npc)}>
                <img src={signUrl(service)} width={side} height={side} alt={label[lang]} draggable={false} />
                {cell >= 17 ? <b>{label[lang]}</b> : null}
              </span>
            );
          })}
        </div>
        </div>
        </div>
        <div className="area-list" data-testid="area-list">
          {shops.length > 0 ? (
            <div className="area-row" data-testid="shop-list">
              <div><strong>{pt ? "Lojas da cidade" : "Shops of the city"}</strong><span className="muted">{pt ? "mostrar no mapa" : "show on the map"}</span></div>
              <div className="shop-list">
                <button type="button" className="btn btn-compact" data-testid="find-super" onClick={() => show(master.x - left, master.y - top, 22)}>★ {pt ? "Modo super" : "Super mode"}</button>
                {shops.map((npc) => (
                  <button key={npc.id} type="button" className="btn btn-compact" title={pt ? npc.namePt : npc.name} data-testid={`find-${SHOPS[npc.id]!.service}`} onClick={() => show(npc.x - left, npc.y - top, 22)}>
                    <img src={signUrl(SHOPS[npc.id]!.service)} width={20} height={20} alt="" draggable={false} /> {SHOPS[npc.id]!.label[lang]}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <div className="area-row">
            <div><strong>{pt ? "Cartografia" : "Cartography"} {skill.level}</strong><span className="muted">{skill.next ? `${skill.xp}/${skill.next}` : ""}</span></div>
            <span className="muted">{pt ? `Explore, compre mapas na cidade ou desenhe os seus. Mapa desenhado mostra onde coletar. Páginas perdidas: ${LOST_PAGES.filter((page) => hasFound(player, page.id)).length} de ${LOST_PAGES.length}.` : `Explore, buy maps in a city or draw your own. A map you draw shows where to gather. Lost pages: ${LOST_PAGES.filter((page) => hasFound(player, page.id)).length} of ${LOST_PAGES.length}.`}</span>
            <span className="muted">{riddle ? `${pt ? "Charada" : "Riddle"}: ${riddleText(riddle, lang)}` : pt ? `Pedaços de mapa rasgado: ${player.progress.pieces ?? 0} de ${PIECES}.` : `Pieces of torn map: ${player.progress.pieces ?? 0} of ${PIECES}.`}</span>
          </div>
          {AREAS_OF_MAP.filter((area) => knowsIsle(player, area.isle)).sort((a, b) => Number(inView(b)) - Number(inView(a))).map((area) => {
            const share = shareSeen(player, area);
            const ink = Object.entries(inkFor(area)) as [MaterialId, number][];
            const drawn = isDrawn(player, area.id);
            const ready = share >= walkedFor(player) && ink.every(([id, n]) => ownedMaterial(player, id) >= n);
            return (
              <div key={area.id} className={`area-row${share >= 1 ? " is-whole" : ""}`} data-testid={`area-${area.id}`}>
                <div><strong>{share > 0 || drawn ? area.name[lang] : pt ? "Terra desconhecida" : "Unknown land"}</strong><span>{Math.floor(share * 100)}%</span></div>
                <div className="bar-track"><div className="bar-fill bar-xp" style={{ width: `${share * 100}%` }} /></div>
                <div className="area-acts">
                  {share < 1 ? <button type="button" className="btn btn-compact" disabled={!town || gold < mapPrice(area)} title={town ? "" : pt ? "Só na cidade" : "City only"} onClick={() => onAction({ type: "map_buy", area: area.id })}>{pt ? "Comprar" : "Buy"} {mapPrice(area)}g</button> : null}
                  {drawn ? <span className="muted">{pt ? "Desenhado por você" : "Drawn by you"}</span> : <button type="button" className="btn btn-compact" disabled={!ready} title={ink.map(([id, n]) => `${n} ${MATERIALS[id][pt ? "namePt" : "name"]}`).join(", ") + (pt ? ` · conhecer ${Math.round(walkedFor(player) * 100)}%` : ` · know ${Math.round(walkedFor(player) * 100)}%`)} onClick={() => onAction({ type: "map_draw", area: area.id })}>{pt ? "Desenhar" : "Draw"}</button>}
                </div>
              </div>
            );
          })}
        </div>
        </div>
        <div className="world-legend">
          <span>{pt ? "Clique para andar até lá. Roda do mouse aproxima, arrastar move." : "Click to walk there. The wheel zooms, a drag moves the map."}</span>
          <span><i className="world-mark is-player" /> {pt ? "Você" : "You"}</span>
          <span><i className="world-mark is-monster" /> {pt ? "Monstro" : "Monster"}</span>
          <span><i className="world-mark is-goal" /> {pt ? "Seu objetivo" : "Your goal"}</span>
          <span><b className="world-quest">!</b> {pt ? "Missão" : "Quest"} <b className="world-quest">?</b> {pt ? "Entregar" : "Deliver"}</span>
          <span><b className="world-quest">♛</b> {pt ? "Chefe de mundo, para um grupo" : "World boss, for a party"}</span>
          <span>⛵ {pt ? "Barco" : "Boat"} · ◆ {pt ? "Pedra do Via" : "Via stone"} · ▼ {pt ? "Escada" : "Stairs"} · D {pt ? "Masmorra" : "Dungeon"} · F {pt ? "Fonte" : "Fountain"} · M {pt ? "Mercador" : "Merchant"} · Q {pt ? "Contratos" : "Contracts"} · † {pt ? "Lápide" : "Gravestone"}</span>
        </div>
      </div>
    </div>
  );
}
