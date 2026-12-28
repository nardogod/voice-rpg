import type { Shares, Turns } from "../../game/online/spoils";
import type { MonsterKillPacket } from "../../game/online/multiplayer";
import type { Claim, Rest, SharedPacket } from "../../game/online/sharedWorld";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { ActiveTaunt } from "../../game/combat/coop";
import type { NpcId } from "../../game/content/data";
import { createInitialState } from "../../game/helpers";
import {
  type ChatPacket, type ConnectionStatus, loadOnlinePreference, loadOrCreatePlayerId, type MultiplayerTransport,
  readWorldFromSearch, type RemotePeer, type CrawlPacket } from "../../game/online/multiplayer";
import type { OpenDoor } from "../../game/adventure/crawl";
import type { Threat } from "../../game/adventure/groupLoot";
import { loadMusicPreference } from "../../game/audio/music";
import { emptyPartyState, type PartyState } from "../../game/online/party";
import type { SkillsTab } from "../../game/ui/SkillsWindow";
import { loadHudMinimized, loadVoiceMinimized } from "../../game/player/storage";
import type { HudContainer, HudSelection } from "../../game/ui/TibiaHud";
import type { TradeSession } from "../../game/online/trade";
import type {
  BranchId, CombatFx, Direction, FloatingFx, GameAction, GameState, JourneyTab, Lang, SpellFlash, VocationId,
} from "../../game/types";
import { createContinuousSpeechCursor, type SpeechRecognitionLike } from "../../game/voice/speech";

/** A choice about the screen that this browser remembers. */
function useKept(key: string, usual: boolean): [boolean, Dispatch<SetStateAction<boolean>>] {
  const [on, set] = useState<boolean>(() => { try { const kept = localStorage.getItem(key); return kept === null ? usual : kept === "1"; } catch { return usual; } });
  useEffect(() => { try { localStorage.setItem(key, on ? "1" : "0"); } catch { /* private window */ } }, [key, on]);
  return [on, set];
}

/** Everything the game screen remembers: the state React draws from and the refs that timers and network callbacks read. */
export function useGameState() {
  const [lang, setLang] = useState<Lang>("pt");
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(false);
  const [sfxEnabled, setSfxEnabledState] = useState<boolean>(true);
  const [game, setGame] = useState<GameState>(() => createInitialState("mage", false, "pt"));
  const [cmdText, setCmdText] = useState<string>("");
  const [listening, setListening] = useState<boolean>(false);
  const [handsFree, setHandsFree] = useState<boolean>(false);
  const [needsMicTap, setNeedsMicTap] = useState<boolean>(false);
  const [micNote, setMicNote] = useState<string>("");
  const [lastHeard, setLastHeard] = useState<string>("");
  const [interimHeard, setInterimHeard] = useState<string>("");
  const [voiceStatus, setVoiceStatus] = useState<string>("");
  /** Spell under the mouse, for the map to show its reach. */
  const [aimed, setAimed] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"inventory" | "quests">("inventory");
  const [showMap, setShowMap] = useState<boolean>(false);
  const [bagOpen, setBagOpen] = useState<boolean>(true);
  const [hudMinimized, setHudMinimized] = useState<boolean>(() => loadHudMinimized());
  const [voiceMinimized, setVoiceMinimized] = useState<boolean>(() => loadVoiceMinimized());
  const [hudContainer, setHudContainer] = useState<HudContainer>("bag");
  const [hudSelection, setHudSelection] = useState<HudSelection | null>(null);
  const [showAccount, setShowAccount] = useState<boolean>(false);
  const [showHunt, setShowHunt] = useState<boolean>(false);
  const [showCrawls, setShowCrawls] = useState<boolean>(false);
  const [skillsTab, setSkillsTab] = useState<SkillsTab | null>(null);
  const [skillsNotice, setSkillsNotice] = useState("");
  /** Which circle of the board to open on: the one that has just gone up. */
  const [skillsFocus, setSkillsFocus] = useState<string | null>(null);
  const [journeyTab, setJourneyTab] = useState<JourneyTab | null>(null);
  const [journeyNotice, setJourneyNotice] = useState<string>("");
  const [talkTo, setTalkTo] = useState<NpcId | null>(null);
  const [talkNotice, setTalkNotice] = useState("");
  const [musicEnabled, setMusicEnabledState] = useState<boolean>(loadMusicPreference);
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [starterName, setStarterName] = useState<string>("");
  const [starterError, setStarterError] = useState<string>("");
  const [starterBranch, setStarterBranch] = useState<BranchId>("guardian");
  const [accountDraft, setAccountDraft] = useState<string>("");
  const [profileDraft, setProfileDraft] = useState<string>("");
  const [newProfileName, setNewProfileName] = useState<string>("");
  const [newProfileVoc, setNewProfileVoc] = useState<VocationId>("knight");
  const [newProfileBranch, setNewProfileBranch] = useState<BranchId>("guardian");
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [levelUpBanner, setLevelUpBanner] = useState<string>("");
  const [pulsedStats, setPulsedStats] = useState<{ atk: boolean; def: boolean; mag: boolean; arq: boolean }>({
    atk: false,
    def: false,
    mag: false,
    arq: false,
  });
  const [onlineEnabled, setOnlineEnabled] = useState<boolean>(() => loadOnlinePreference());
  const [showMenu, setShowMenu] = useState(false);
  const [mmoStatus, setMmoStatus] = useState<ConnectionStatus>("offline");
  const [worldId, setWorldId] = useState<string>(() =>
    typeof window === "undefined" ? "mundo-1" : readWorldFromSearch(window.location.search),
  );
  const [worldDraft, setWorldDraft] = useState<string>("");
  const [showWorldPicker, setShowWorldPicker] = useState<boolean>(false);
  const [showOnlineList, setShowOnlineList] = useState<boolean>(false);
  const [peers, setPeers] = useState<Record<string, RemotePeer>>({});
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatDraft, setChatDraft] = useState<string>("");
  const [chatMessages, setChatMessages] = useState<ChatPacket[]>([]);
  const [inviteToast, setInviteToast] = useState<string>("");
  const [saveCodeDraft, setSaveCodeDraft] = useState<string>("");
  const [exportedSaveCode, setExportedSaveCode] = useState<string>("");
  const [party, setParty] = useState<PartyState>(() => emptyPartyState());
  const [trade, setTrade] = useState<TradeSession | null>(null);
  const [incomingTrade, setIncomingTrade] = useState<{ tradeId: string; fromId: string; fromName: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const counterTimerRef = useRef<number | null>(null);
  const monsterActionTimerRef = useRef<number | null>(null);
  const autoWalkTimerRef = useRef<number | null>(null);
  const autoAttackTimerRef = useRef<number | null>(null);
  const autoWalkRef = useRef<{ dir: Direction; remaining: number | null } | null>(null);
  const openTalkRef = useRef<(id: NpcId) => string>(() => "");
  const aidReadyAtRef = useRef<Record<string, number>>({});
  const runActionRef = useRef<(action: GameAction) => string>(() => "");
  const lastSavedRef = useRef<GameState | null>(null);
  /** Monsters another player is fighting, and until when they stay put. */
  const heldMonstersRef = useRef(new Map<string, number>());
  /** The dead of the open world, and when each is back. */
  const goneRef = useRef(new Map<string, Rest>());
  /** Monsters a friend is moving. */
  const claimsRef = useRef(new Map<string, Claim>());
  /** What this player told of each death, to say it again to whoever missed it, and when each monster was last struck here. */
  const killsRef = useRef(new Map<string, MonsterKillPacket>());
  /** What is to be told of the parts of each monster, and how many turns everybody of the party has had. */
  const spoilsRef = useRef(new Map<string, { shares: Shares; turns: Turns }>());
  const turnsRef = useRef<Turns>({});
  const blowsRef = useRef(new Map<string, number>());
  const sharedInboxRef = useRef<(packet: SharedPacket) => void>(() => undefined);
  const exploreStepsRef = useRef(0);
  const gameRef = useRef<GameState>(game);
  const langRef = useRef<Lang>(lang);
  const fxRef = useRef<FloatingFx[]>([]);
  const flashRef = useRef<SpellFlash[]>([]);
  const combatFxRef = useRef<CombatFx[]>([]);
  const fxIdRef = useRef<number>(1);
  const showMapRef = useRef<boolean>(false);
  const bagOpenRef = useRef<boolean>(true);
  const hudMinimizedRef = useRef<boolean>(loadHudMinimized());
  const voiceMinimizedRef = useRef<boolean>(loadVoiceMinimized());
  const speechCursorRef = useRef(createContinuousSpeechCursor());
  const latestFullTranscriptRef = useRef("");
  const latestTailRef = useRef("");
  const parseAndExecuteCommandRef = useRef<(rawInput: string) => string>(() => "");
  const quietRestartTriedRef = useRef(false);
  const silenceTimerRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const ttsFallbackRef = useRef<number | null>(null);
  const handsFreeRef = useRef(false);
  const speakingRef = useRef(false);
  const pausedForSpeechRef = useRef(false);
  const diagnosticOpenRef = useRef(false);
  const userStoppedMicRef = useRef(false);
  const startGameMicRef = useRef<(fromUserGesture?: boolean) => void>(() => {});
  const speakGenRef = useRef(0);
  const needsMicTapRef = useRef(false);
  const playerIdRef = useRef<string>(typeof window === "undefined" ? "local" : loadOrCreatePlayerId());
  const transportRef = useRef<MultiplayerTransport | null>(null);
  const peersRef = useRef<Record<string, RemotePeer>>({});
  const worldIdRef = useRef<string>(worldId);
  const onlineEnabledRef = useRef<boolean>(onlineEnabled);
  const seenPacketsRef = useRef<Set<string>>(new Set());
  const contributorsRef = useRef<Record<string, Set<string>>>({});
  const creditedKillsRef = useRef<Set<string>>(new Set());
  /** The monsters as the friends know them. */
  const toldRef = useRef<GameState["monsters"]>([]);
  /** What this player struck down a moment ago, by uid. */
  const felledRef = useRef<Map<string, number>>(new Map());
  /** The player whose card is open. */
  const [peerCard, setPeerCard] = useState<string | null>(null);
  /** On a computer: the bag with what is worn, and the panel of the voice. */
  const [packOpen, setPackOpen] = useKept("voice-rpg-pack-open", false);
  const [voiceOpen, setVoiceOpen] = useKept("voice-rpg-voice-open", false);
  const pendingSpeechRef = useRef<Record<string, { text: string; until: number }>>({});
  const localSpeechRef = useRef<{ text: string; until: number; x: number; y: number } | null>(null);
  const packetSeqRef = useRef<number>(1);
  const partyRef = useRef<PartyState>(emptyPartyState());
  const tradeRef = useRef<TradeSession | null>(null);
  const tauntsRef = useRef<ActiveTaunt[]>([]);
  /** Group dungeon: who bothers each monster, who taunted last, and where its messages go. */
  const threatRef = useRef<Threat>({});
  const tauntedByRef = useRef<{ id: string; until: number } | null>(null);
  const crawlInboxRef = useRef<(packet: CrawlPacket) => void>(() => {});
  const [openDoor, setOpenDoor] = useState<OpenDoor | null>(null);
  const openDoorRef = useRef<OpenDoor | null>(null);
  openDoorRef.current = openDoor;
  const lastTauntAtRef = useRef<number>(0);
  const completedTradesRef = useRef<Set<string>>(new Set());
  const cancelTradeTimerRef = useRef<number | null>(null);
  partyRef.current = party;
  tradeRef.current = trade;

  return {
    silenceTimerRef,
    restartTimerRef,
    counterTimerRef,
    monsterActionTimerRef,
    autoWalkTimerRef,
    autoAttackTimerRef,
    goneRef,
    killsRef,
    blowsRef,
    spoilsRef,
    turnsRef,
    claimsRef,
    sharedInboxRef,
    ttsFallbackRef,
    recognitionRef,
    gameRef,
    game,
    langRef,
    lang,
    setMicNote,
    showMapRef,
    showMap,
    bagOpenRef,
    bagOpen,
    hudMinimizedRef,
    hudMinimized,
    voiceMinimizedRef,
    voiceMinimized,
    lastSavedRef,
    heldMonstersRef,
    setGame,
    peersRef,
    worldIdRef,
    worldId,
    onlineEnabledRef,
    onlineEnabled,
    peers,
    setNowMs,
    runActionRef,
    sfxEnabled,
    musicEnabled,
    listening,
    ttsEnabled,
    speakGenRef,
    speakingRef,
    fxRef,
    fxIdRef,
    flashRef,
    packetSeqRef,
    playerIdRef,
    transportRef,
    cancelTradeTimerRef,
    tradeRef,
    setTrade,
    completedTradesRef,
    combatFxRef,
    setLevelUpBanner,
    setPulsedStats,
    setMmoStatus,
    setPeers,
    seenPacketsRef,
    pendingSpeechRef,
    setChatMessages,
    setChatOpen,
    localSpeechRef,
    contributorsRef,
    creditedKillsRef,
    toldRef,
    felledRef,
    peerCard,
    packOpen,
    setPackOpen,
    voiceOpen,
    setVoiceOpen,
    setPeerCard,
    partyRef,
    setParty,
    tauntsRef,
    threatRef,
    tauntedByRef,
    crawlInboxRef,
    openDoor,
    openDoorRef,
    setOpenDoor,
    setIncomingTrade,
    mmoStatus,
    chatMessages,
    party,
    trade,
    autoWalkRef,
    aidReadyAtRef,
    lastTauntAtRef,
    incomingTrade,
    setShowAccount,
    setShowHunt,
    showCrawls,
    setShowCrawls,
    setJourneyTab,
    setSkillsTab,
    skillsFocus,
    setSkillsFocus,
    setJourneyNotice,
    setTalkNotice,
    setTalkTo,
    openTalkRef,
    setMusicEnabledState,
    setSkillsNotice,
    setShowMap,
    setAccountDraft,
    setProfileDraft,
    setVoiceMinimized,
    setHudMinimized,
    setBagOpen,
    setHudContainer,
    parseAndExecuteCommandRef,
    setLastHeard,
    setVoiceStatus,
    latestFullTranscriptRef,
    speechCursorRef,
    latestTailRef,
    setListening,
    setInterimHeard,
    userStoppedMicRef,
    handsFreeRef,
    setHandsFree,
    needsMicTapRef,
    setNeedsMicTap,
    diagnosticOpenRef,
    pausedForSpeechRef,
    quietRestartTriedRef,
    startGameMicRef,
    needsMicTap,
    canvasRef,
    hudContainer,
    exploreStepsRef,
    showMenu,
    setShowMenu,
    setLang,
    setTtsEnabled,
    setSfxEnabledState,
    setOnlineEnabled,
    setWorldDraft,
    setShowWorldPicker,
    setShowOnlineList,
    setInviteToast,
    inviteToast,
    showOnlineList,
    chatOpen,
    chatDraft,
    setChatDraft,
    levelUpBanner,
    handsFree,
    cmdText,
    setCmdText,
    interimHeard,
    voiceStatus,
    lastHeard,
    micNote,
    nowMs,
    hudSelection,
    setHudSelection,
    pulsedStats,
    activeTab,
    setActiveTab,
    aimed,
    setAimed,
    journeyTab,
    journeyNotice,
    talkTo,
    talkNotice,
    showWorldPicker,
    worldDraft,
    setWorldId,
    skillsTab,
    skillsNotice,
    showHunt,
    showAccount,
    accountDraft,
    profileDraft,
    showCreateForm,
    setShowCreateForm,
    newProfileName,
    setNewProfileName,
    newProfileBranch,
    setNewProfileVoc,
    setNewProfileBranch,
    newProfileVoc,
    setExportedSaveCode,
    setSaveCodeDraft,
    exportedSaveCode,
    saveCodeDraft,
    starterName,
    setStarterError,
    setStarterName,
    starterError,
    starterBranch,
    setStarterBranch,
  };
}

export type State = ReturnType<typeof useGameState>;
