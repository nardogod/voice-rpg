import { WEAR_SLOTS } from "../../game/battle/pieces";
import { inHand } from "../../game/combat/shieldArm";
import { forceOf, standing, trailName } from "../../game/player/calling";
import { nearestTarget } from "../../game/battle/engine";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CrawlBar } from "../../game/ui/CrawlBar";
import { GatherBar } from "../../game/ui/GatherBar";
import { firstStep } from "../../game/player/firstSteps";
import { FirstSteps } from "../../game/ui/FirstSteps";
import { GoalCard } from "../../game/ui/Journey";
import { HuntCard } from "../../game/ui/DungeonWindow";
import { HuntPanel } from "../../game/ui/HuntPanel";
import { LootBar, PortalBar } from "../../game/ui/LootBar";
import { MiniMap } from "../../game/ui/MiniMap";
import { TrainBar } from "../../game/ui/TrainBar";
import { PierBar, ThingBar } from "../../game/ui/ThingBar";
import { RiddleBar, ToilBar } from "../../game/ui/WanderBar";
import { ItemIcon } from "../../game/art/icons";
import { SkillIcon } from "../../game/art/spellIcons";
import { portalMinutes, portalOpen, portalToDungeon } from "../../game/adventure/portal";
import { npcNear } from "../../game/adventure/story";
import { huntIsOver } from "../../game/adventure/dungeons";
import { unlockAudio } from "../../game/audio/sfx";
import { ROW } from "../../game/player/barPlan";
import { barOf, moveTo } from "../../game/player/hotbar";
import { formatDeathReport } from "../../game/player/death";
import { nodeNear } from "../../game/player/gathering";
import { nearbyGravestone } from "../../game/player/gravestone";
import type { Direction } from "../../game/types";
import { deedText, handDeed } from "../deeds";
import { canFill, fillScreen, isInstalled } from "../full";
import type { App } from "../useGame";
import { AllyCard } from "./AllyCard";
import { useFaces } from "./barFaces";
import { BagPanel } from "./BagPanel";
import { ChatPanel } from "./ChatPanel";
import { GearPanel } from "./GearPanel";
import { HandIcon, type HandIconId } from "./handIcons";
import { Header } from "./Header";
import { OnlinePanels } from "./OnlinePanels";
import { SituationBar } from "./SituationBar";
import { StatsPanel } from "./StatsPanel";
import { TradePanel } from "./TradePanel";
import { VillageActions } from "./VillageActions";
import { VoicePanel } from "./VoicePanel";
import { WorldTales } from "./WorldTales";
import { WorldView } from "./WorldView";

/** Lengths of the thumbs: `--u` is a pixel on a phone 390 high, and grows with the screen. */
const u = (n: number) => `calc(var(--u) * ${n})`;

/** The left thumb: it may land anywhere on its side, and the stick comes to it. A short tap goes through to the world. */
function Stick({ app }: { app: App }) {
  const { heldWalk, tapAt, stopAutoWalk } = app;
  const [from, setFrom] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const held = useRef<{ id: number; x: number; y: number; at: number; pulled: boolean } | null>(null);
  useEffect(() => () => heldWalk.steer([]), [heldWalk]);
  const reach = 46;
  const point = (dx: number, dy: number): Direction[] => {
    const [side, up]: Direction[] = [dx > 0 ? "east" : "west", dy > 0 ? "south" : "north"];
    const turn = Math.abs(Math.atan2(Math.abs(dy), Math.abs(dx)) - Math.PI / 4);
    // Within a sixth of a right angle of the diagonal the steps take turns.
    return turn < 0.27 ? [side, up] : [Math.abs(dx) > Math.abs(dy) ? side : up];
  };
  const end = (tap: boolean, x = 0, y = 0) => {
    const was = held.current;
    held.current = null;
    heldWalk.steer([]);
    setFrom(null);
    if (tap && was && !was.pulled && Date.now() - was.at < 350) tapAt(x, y);
  };
  return (
    <div className="hand-stick" data-testid="hand-stick"
      onPointerDown={(event) => {
        if (held.current) return;
        unlockAudio();
        event.currentTarget.setPointerCapture(event.pointerId);
        held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, at: Date.now(), pulled: false };
        setFrom({ x: event.clientX, y: event.clientY, dx: 0, dy: 0 });
      }}
      onPointerMove={(event) => {
        const was = held.current;
        if (!was || was.id !== event.pointerId) return;
        const [dx, dy] = [event.clientX - was.x, event.clientY - was.y];
        const far = Math.hypot(dx, dy);
        const share = Math.min(1, reach / Math.max(1, far));
        setFrom({ x: was.x, y: was.y, dx: dx * share, dy: dy * share });
        if (far < 14) { if (was.pulled) heldWalk.steer([]); return; }
        if (!was.pulled) stopAutoWalk();
        was.pulled = true;
        heldWalk.steer(point(dx, dy));
      }}
      onPointerUp={(event) => { if (held.current?.id === event.pointerId) end(true, event.clientX, event.clientY); }}
      onPointerCancel={(event) => { if (held.current?.id === event.pointerId) end(false); }}
    >
      <span className={`stick-base${from ? " is-held" : ""}`} style={from ? { left: from.x, top: from.y, bottom: "auto" } : undefined}>
        <i style={from ? { transform: `translate(${from.dx}px, ${from.dy}px)` } : undefined} />
      </span>
    </div>
  );
}

/** The browser sends a click right after the finger leaves. By then a window may lie under it, and the click would close it. */
function swallowClick() {
  const eat = (event: Event) => { event.stopPropagation(); event.preventDefault(); };
  window.addEventListener("click", eat, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", eat, true), 350);
}
/** A button that answers while another finger holds the stick, which a plain click does not on every phone. */
function Thumb({ className, style, label, testid, onTap, onHold, children, disabled }: { className: string; style?: CSSProperties; label: string; testid: string; /** `late` is a short tap that a slow phone had already taken for a long one. */ onTap: (late: boolean) => void; onHold?: () => void; children: ReactNode; disabled?: boolean }) {
  const press = useRef<{ timer: number; long: boolean; at: number } | null>(null);
  const [down, setDown] = useState(false);
  const letGo = (tap: boolean, at = 0) => {
    const was = press.current;
    press.current = null;
    setDown(false);
    if (!was) return;
    window.clearTimeout(was.timer);
    const late = was.long && at - was.at < 380;
    if (tap && (!was.long || late)) { unlockAudio(); swallowClick(); onTap(late); }
  };
  useEffect(() => () => window.clearTimeout(press.current?.timer), []);
  return (
    <button type="button" className={`${className}${down ? " is-down" : ""}`} style={style} aria-label={label} data-testid={testid} disabled={disabled}
      onPointerDown={(event) => {
        const now = { timer: 0, long: false, at: event.timeStamp };
        if (onHold) now.timer = window.setTimeout(() => { now.long = true; onHold(); }, 420);
        press.current = now;
        setDown(true);
      }}
      onPointerUp={(event) => letGo(true, event.timeStamp)} onPointerCancel={() => letGo(false)} onPointerLeave={() => letGo(false)}
      onClick={(event) => { if (event.detail === 0) onTap(false); }} onContextMenu={(event) => event.preventDefault()}>
      {children}
    </button>
  );
}

/** Around the big button: four spells within easy reach of the thumb and five farther out. */
const SEATS = [0, 1, 2, 3].map((i) => ({ angle: (i / 3) * 90, far: 104 })).concat([0, 1, 2, 3, 4].map((i) => ({ angle: (i / 4) * 90, far: 166 })));

/** The right thumb: strike, spells and potions. */
function Arc({ app }: { app: App }) {
  const { game, lang, runAction, activeMonster, inFight, openTalk } = app;
  const pt = lang === "pt";
  const { player } = game;
  const { faceOf } = useFaces(app);
  const [page, setPage] = useState(0);
  const [held, setHeld] = useState<string | null>(null);
  const { slots, out } = barOf(player);
  const all = [...slots.slice(ROW), ...slots.slice(0, ROW), ...out].filter((entry): entry is string => entry !== null);
  const arts = all.filter((entry) => entry.startsWith("art:"));
  const rest = all.filter((entry) => !entry.startsWith("art:") && !["tool:hp", "tool:mp", "tool:aim"].includes(entry));
  const shown = (page === 0 ? arts : rest).slice(0, SEATS.length);
  const about = held ? faceOf(held) : null;
  const use = (entry: string, late: boolean) => {
    if (late) setHeld(null);
    if (held === null || late) return faceOf(entry)?.use(false);
    if (held !== entry && !held.startsWith("wear:")) { const [from, to] = [slots.indexOf(held), slots.indexOf(entry)]; if (to >= 0) runAction({ type: "set_bar", bar: moveTo(player, from >= 0 ? from : held, to) }); }
    setHeld(null);
  };
  const npc = npcNear(player.x, player.y);
  const grave = nearbyGravestone(game);
  const deed = handDeed(game);
  const node = !player.run && nodeNear(player);
  // A monster right there goes before the tree behind it.
  const beside = game.monsters.some((m) => m.uid === nearestTarget(game) && Math.hypot(m.x - player.x, m.y - player.y) < 3.6);
  const blade = inHand(player) ? <ItemIcon item={inHand(player)!} size={42} /> : <SkillIcon skillId="sword" size={42} />;
  const main: { icon: ReactNode; text: string; go: () => void } = player.dead ? { icon: <HandIcon id="swap" />, text: pt ? "Reviver" : "Respawn", go: () => runAction({ type: "respawn" }) }
    : player.dig ? { icon: <HandIcon id="hand" />, text: pt ? "Golpe" : "Strike", go: () => runAction({ type: "strike" }) }
    : inFight || activeMonster || beside ? { icon: blade, text: pt ? "Atacar" : "Attack", go: () => runAction({ type: "aim", near: true }) }
    : grave ? { icon: <HandIcon id="hand" />, text: pt ? "Lápide" : "Grave", go: () => runAction({ type: "recover_gravestone" }) }
    : deed ? { icon: <HandIcon id="hand" />, text: deedText(game, lang).split(" ")[0], go: () => runAction(deed) }
    : npc ? { icon: <HandIcon id="talk" />, text: pt ? "Falar" : "Talk", go: () => openTalk(npc.id) }
    : node ? { icon: <HandIcon id="hand" />, text: pt ? "Coletar" : "Gather", go: () => runAction({ type: "gather" }) }
    : { icon: blade, text: pt ? "Atacar" : "Attack", go: () => runAction({ type: "aim", near: true }) };
  const [hp, mp] = [faceOf("tool:hp"), faceOf("tool:mp")];
  // The great state shows itself when it is ready, whatever page is open.
  const surge = player.level >= 10 ? faceOf("tool:surge") : null;
  return (
    <div className="hand-arc" data-testid="hand-arc">
      {shown.map((entry, i) => {
        const face = faceOf(entry);
        if (!face) return null;
        const { angle, far } = SEATS[i];
        const turn = (angle * Math.PI) / 180;
        const share = Math.min(1, face.share ?? 0);
        return (
          <Thumb key={entry} testid={`hand-${entry.replace(":", "-")}`} label={face.name} onTap={(late) => use(entry, late)} onHold={face.shut ? undefined : () => setHeld(entry)}
            className={`arc-slot${face.kind ? ` is-${face.kind}` : ""}${face.dim ? " is-dry" : ""}${face.on ? " is-on" : ""}${face.wanted ? " is-wanted" : ""}${face.shut ? " is-shut" : ""}${held === entry ? " is-held" : ""}`}
            style={{ right: u(56 + Math.cos(turn) * far - 26), bottom: u(56 + Math.sin(turn) * far - 26) }}>
            {face.icon}
            {share > 0 ? <i style={{ height: `${share * 100}%` }} /> : null}
            {(face.rest ?? 0) > 950 ? <b>{Math.ceil(face.rest! / 1000)}</b> : null}
            {face.shut ? <small>{face.name}</small> : page === 1 && face.note ? <small>{face.note}</small> : null}
          </Thumb>
        );
      })}
      <Thumb className={`arc-main${activeMonster ? " is-fight" : ""}`} testid="hand-main" label={main.text} onTap={main.go}>{main.icon}<small>{main.text}</small></Thumb>
      {activeMonster && !player.dead ? <Thumb className="arc-page arc-next" testid="hand-next" label={pt ? "Trocar de alvo" : "Next target"} onTap={() => runAction({ type: "aim", next: true })}><HandIcon id="target" /><small>{pt ? "Trocar" : "Next"}</small></Thumb> : null}
      <Thumb className={`arc-page${page ? " is-on" : ""}`} testid="hand-page" label={pt ? "Outros botões" : "Other buttons"} onTap={() => { setPage(1 - page); setHeld(null); }}><HandIcon id="swap" /></Thumb>
      {surge?.wanted || surge?.on ? <Thumb className={`arc-sip arc-surge${surge.on ? " is-on" : ""}`} testid="hand-surge" label={surge.name} onTap={() => surge.use(false)} style={{ right: u(420) }}>{surge.icon}<small>{surge.on || surge.note === (pt ? "missão" : "quest") ? surge.note : "Super"}</small></Thumb> : null}
      {[hp, mp].map((face, i) => face ? (
        <Thumb key={i} className={`arc-sip${face.dim ? " is-dry" : ""}`} testid={i ? "hand-mp" : "hand-hp"} label={face.name} onTap={() => face.use(false)} style={{ right: u(i ? 312 : 366) }}>
          {face.icon}{(face.share ?? 0) > 0 ? <i style={{ height: `${Math.min(1, face.share!) * 100}%` }} /> : null}<small>{face.note}</small>
        </Thumb>
      ) : null)}
      {WEAR_SLOTS.map((id, i) => {
        const face = faceOf(`wear:${i}`);
        return face ? (
          <Thumb key={id} className={`arc-sip arc-piece${face.dim ? " is-dry" : ""}${face.wanted ? " is-wanted" : ""}`} testid={`hand-wear-${id}`} label={face.name} onTap={(late) => { if (late || held === null) face.use(false); setHeld(null); }} onHold={() => setHeld(`wear:${i}`)} style={{ right: u(312 + (2 - i) * 54) }}>
            {face.icon}{(face.share ?? 0) > 0 ? <i style={{ height: `${Math.min(1, face.share!) * 100}%` }} /> : null}{(face.rest ?? 0) > 950 ? <b>{Math.ceil(face.rest! / 1000)}</b> : null}
          </Thumb>
        ) : null;
      })}
      {about ? (
        <div className="hand-about" role="status">
          <strong>{about.name}</strong>
          {about.about ? <em>{about.about}</em> : null}
          {about.hint.map((line) => <span key={line}>{line}</span>)}
          <small>{held?.startsWith("wear:") ? (pt ? "Troque o poder em Habilidades, Maestrias." : "Change the power in Skills, Masteries.") : pt ? "Toque em outro botão para trocar os dois de lugar." : "Tap another button to swap the two."}</small>
          <button type="button" className="btn btn-compact" onClick={() => setHeld(null)}>{pt ? "Fechar" : "Close"}</button>
        </div>
      ) : null}
    </div>
  );
}

/** Who one is, at the top left. */
function Plate({ app }: { app: App }) {
  const { game, hpPct, mpPct, xpPct, lang } = app;
  const { player } = game;
  const mastery = standing(player);
  return (
    <button type="button" className="hand-plate" data-testid="hand-plate" aria-label={lang === "pt" ? "Habilidades" : "Skills"} onClick={() => app.openSkills("skills")}>
      <b className="plate-level" style={{ background: `conic-gradient(#f0cc5c ${xpPct}%, #2a3444 0)` }}><i>{player.level}</i></b>
      <span className="plate-name">{game.profileName}</span>
      <span className="plate-bar is-hp"><i style={{ width: `${hpPct}%` }} /><em>{player.hp}/{player.maxHp}{player.overheal ? ` +${player.overheal}` : ""}</em></span>
      <span className="plate-bar is-mp"><i style={{ width: `${mpPct}%` }} /><em>{player.mana}/{player.maxMana}</em></span>
      <span className={`plate-mastery${forceOf(player).hurt > 0 ? " is-green" : ""}`} data-testid="hand-mastery"><i style={{ width: `${mastery.next ? (mastery.xp / mastery.next) * 100 : 100}%` }} /><em>{trailName(player, lang)} {mastery.level}{forceOf(player).hurt > 0 ? ` · ${forceOf(player).damage}%` : ""}</em></span>
    </button>
  );
}

/** Every window of the game, behind one button. */
function Menu({ app, onClose, onVoice }: { app: App; onClose: () => void; onVoice: () => void }) {
  const { lang, game, openJourney, openSkills, setShowMap, setShowHunt, setShowCrawls, setShowOnlineList, peers, inVillage, showMenu, setShowMenu, setAccountDraft, setProfileDraft, setShowAccount } = app;
  const pt = lang === "pt";
  const go = (open: () => void) => () => { onClose(); open(); };
  const tiles: [HandIconId, string, () => void, string?][] = [
    ["bag", pt ? "Bolsa" : "Bag", go(() => app.setPackOpen(true))],
    ["story", pt ? "Jornada" : "Journey", go(() => openJourney("story"))],
    ["skills", pt ? "Habilidades" : "Skills", go(() => openSkills("skills"))],
    ["spells", pt ? "Magias" : "Spells", go(() => openSkills("spells"))],
    ["crawls", pt ? "Masmorras" : "Dungeons", go(() => setShowCrawls(true))],
    ["map", pt ? "Mapa" : "Map", go(() => setShowMap(true))],
    ["items", pt ? "Itens" : "Items", go(() => openJourney("items"))],
    ["bestiary", pt ? "Bestiário" : "Bestiary", go(() => openJourney("bestiary"))],
    ["hunt", pt ? "Caça AFK" : "AFK Hunt", go(() => setShowHunt(true)), game.hunt && huntIsOver(game.hunt, app.nowMs) ? "!" : undefined],
    ["people", pt ? "Jogadores" : "Players", go(() => setShowOnlineList(true)), String(1 + Object.keys(peers).length)],
    ["mic", pt ? "Voz" : "Voice", go(onVoice)],
    ["news", pt ? "Novidades" : "News", go(() => openJourney("news"))],
    ["account", pt ? "Conta" : "Account", go(() => { setAccountDraft(game.accountName); setProfileDraft(game.profileName); setShowAccount(true); })],
    ...(canFill() ? [["full", pt ? "Tela cheia" : "Full screen", go(() => { if (document.fullscreenElement) void document.exitFullscreen(); else void fillScreen(); })] as [HandIconId, string, () => void]] : []),
  ];
  return (
    <div className="map-overlay hand-menu" data-testid="hand-menu" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="map-modal">
        <div className="map-head">
          <strong>Menu</strong>
          <button type="button" className="btn btn-compact" data-testid="hand-menu-close" onClick={onClose}>{pt ? "Fechar" : "Close"}</button>
        </div>
        <div className="hand-tiles">
          {tiles.map(([id, text, open, badge]) => <button key={id} type="button" className="hand-tile" data-testid={`tile-${id}`} onClick={open}><HandIcon id={id} /><span>{text}</span>{badge ? <b>{badge}</b> : null}</button>)}
        </div>
        <HuntPanel player={game.player} lang={lang} />
        {inVillage ? <><h4>{pt ? "Nesta cidade" : "In this town"}</h4><div className="hand-town" onClick={onClose}><VillageActions app={app} /></div></> : null}
        <h4>{pt ? "Ajustes" : "Settings"}</h4>
        {showMenu ? <Header app={app} /> : <button type="button" className="btn btn-compact" data-testid="hand-settings" onClick={() => setShowMenu(true)}>{pt ? "Som, visual, idioma e mundo" : "Sound, look, language and world"}</button>}
        {!canFill() && !isInstalled() ? <p className="muted">{pt ? "No iPhone, para jogar em tela cheia: toque em Compartilhar no Safari e depois em Adicionar à Tela de Início." : "On an iPhone, to play on the whole screen: tap Share in Safari, then Add to Home Screen."}</p> : null}
      </div>
    </div>
  );
}

/** The game on a phone lying on its side: the world fills the screen, one thumb walks and the other fights. */
export function HandScreen({ app }: { app: App }) {
  const { game, lang, runAction, peers, openDoor, openJourney, setShowMap, listening, handsFree, needsMicTap, chatOpen, setChatOpen } = app;
  const pt = lang === "pt";
  const { player } = game;
  const [menu, setMenu] = useState(false);
  const [voice, setVoice] = useState(false);
  const { showMenu, setShowMenu } = app;
  useEffect(() => { if (!menu && showMenu) setShowMenu(false); }, [menu]);
  const mic = listening || handsFree;
  const fight = Boolean(app.activeMonster) || player.dead;
  const lines = game.logs.slice(0, 2);
  return (
    <>
      <div className="game-stage"><WorldView app={app} /></div>
      <Stick app={app} />
      <div className="hand-left">
        <Plate app={app} />
        {fight ? null : <FirstSteps player={game.player} lang={lang} small onDone={() => runAction({ type: "first_step" })} onSkip={() => runAction({ type: "first_step", skip: true })} onOpen={(door) => app.openStep(door)} />}
        {fight || firstStep(game.player) ? null : <GoalCard player={player} quests={game.quests} lang={lang} onOpen={openJourney} onUse={(itemQuery) => runAction({ type: "use_item", itemQuery })} onFollow={(quest) => runAction({ type: "follow", quest, quiet: true })} />}
      </div>
      <div className="hand-mid">
        {fight ? <SituationBar app={app} /> : null}
        {player.dead && game.deathReport ? <div className="death-report">{formatDeathReport(game.deathReport, lang)}</div> : null}
        <WorldTales app={app} />
        <AllyCard app={app} />
        <OnlinePanels app={app} />
      </div>
      <div className="hand-right">
        <div className="hand-tools">
          <button type="button" data-testid="hand-menu-open" aria-label="Menu" onClick={() => setMenu(true)}><HandIcon id="menu" /></button>
          <button type="button" data-testid="hand-bag" aria-label={pt ? "Bolsa" : "Bag"} className={app.packOpen ? "is-on" : ""} onClick={() => app.setPackOpen((open) => !open)}><HandIcon id="bag" /></button>
          <button type="button" data-testid="hand-chat" aria-label="Chat" className={chatOpen ? "is-on" : ""} onClick={() => setChatOpen((open) => !open)}><HandIcon id="chat" /></button>
          <button type="button" data-testid="hand-mic" aria-label={pt ? "Falar com o jogo" : "Speak to the game"} aria-pressed={mic} className={needsMicTap ? "is-asking" : mic ? "is-live" : ""} onClick={() => (needsMicTap ? app.startGameMic(true) : app.toggleMic())}><HandIcon id="mic" /></button>
        </div>
        <MiniMap game={game} peers={Object.values(peers)} lang={lang} onOpen={() => setShowMap(true)} />
      </div>
      {app.packOpen ? null : <Arc app={app} />}
      <div className="hand-low">
        <LootBar player={player} fighting={app.inFight} lang={lang} onAction={runAction} />
        {portalOpen(game) && app.inVillage && !app.inFight ? <PortalBar minutes={portalMinutes(game)} dungeon={portalToDungeon(game)} lang={lang} onEnter={() => runAction({ type: "portal" })} /> : null}
        <CrawlBar onMenu={() => app.setShowCrawls(true)} openDoor={openDoor} friends={1 + Object.values(peers).filter((peer) => player.run?.group && peer.run === player.run.group).length} player={player} fighting={app.inFight} lang={lang} onEnter={(grade) => runAction({ type: "crawl_enter", grade })} onPutAway={() => runAction({ type: "crawl_put_away" })} onQuit={app.askToQuitCrawl} />
        <PierBar player={player} fighting={app.inFight} lang={lang} onAction={runAction} />
            <TrainBar player={player} fighting={app.inFight} lang={lang} onAction={runAction} />
        <ThingBar player={player} fighting={app.inFight} lang={lang} onAction={runAction} />
        <ToilBar player={player} lang={lang} onAction={runAction} />
        <RiddleBar player={player} fighting={app.inFight} lang={lang} onAction={runAction} />
        <GatherBar player={player} fighting={app.inFight} lang={lang} onStrike={() => runAction({ type: "strike" })} onStart={() => runAction({ type: "gather" })} onStop={() => runAction({ type: "stop_auto" })} />
        <HuntCard game={game} lang={lang} nowMs={app.nowMs} onOpen={() => app.setShowHunt(true)} />
        <div className="hand-log" aria-live="polite">
          {mic && (app.interimHeard || app.voiceStatus) ? <p className="is-voice">{app.interimHeard || app.voiceStatus}</p> : null}
          {lines.map((entry) => <p key={entry.id} className={entry.kind === "loot" ? "log-loot" : entry.kind === "blocked" ? "log-blocked" : ""}>{entry.text.replace("aperte Espaço", "toque no botão grande").replace("press Space", "tap the big button")}</p>)}
        </div>
      </div>
      {app.levelUpBanner ? <div className="level-up-banner">{app.levelUpBanner}</div> : null}
      <TradePanel app={app} />
      {chatOpen ? <div className="hand-chat"><ChatPanel app={app} /></div> : null}
      {app.packOpen ? (
        <div className="hand-pack" data-testid="hand-pack">
          <button type="button" className="hand-shut" aria-label={pt ? "Fechar a bolsa" : "Close the bag"} data-testid="hand-pack-close" onClick={() => app.setPackOpen(false)}><HandIcon id="close" /></button>
          <GearPanel app={app} />
          <StatsPanel app={app} />
          <BagPanel app={app} />
        </div>
      ) : null}
      {menu ? <Menu app={app} onClose={() => setMenu(false)} onVoice={() => setVoice(true)} /> : null}
      {voice ? (
        <div className="map-overlay">
          <div className="map-modal">
            <div className="map-head"><strong>{pt ? "Voz e comandos" : "Voice and commands"}</strong><button type="button" className="btn btn-compact" onClick={() => setVoice(false)}>{pt ? "Fechar" : "Close"}</button></div>
            <VoicePanel app={app} />
          </div>
        </div>
      ) : null}
    </>
  );
}

const KEPT = "voice-rpg-upright";
/** Held upright: the game asks to be turned, and plays the old way for who prefers it. */
export function TurnCard({ app }: { app: App }) {
  const pt = app.lang === "pt";
  const [fine, setFine] = useState(() => { try { return sessionStorage.getItem(KEPT) === "1"; } catch { return false; } });
  if (fine) return null;
  return (
    <div className="map-overlay is-center turn-card" data-testid="turn-card">
      <div className="map-modal">
        <span className="turn-phone" aria-hidden="true" />
        <strong>{pt ? "Vire o celular de lado" : "Turn your phone on its side"}</strong>
        <span className="muted">{pt ? "Se a tela não virar, desligue a trava de rotação do celular." : "If the screen does not turn, switch off the rotation lock of the phone."}</span>
        {canFill() ? <button type="button" className="btn btn-primary" onClick={() => void fillScreen()}>{pt ? "Virar e usar a tela toda" : "Turn and fill the screen"}</button> : null}
        <button type="button" className="btn" data-testid="turn-stay" onClick={() => { try { sessionStorage.setItem(KEPT, "1"); } catch { /* private window */ } setFine(true); }}>{pt ? "Jogar em pé" : "Play upright"}</button>
      </div>
    </div>
  );
}
