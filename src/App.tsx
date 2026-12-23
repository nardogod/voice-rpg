import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { markElement } from "./game/elementFx";
import { elementTips, spellElement } from "./game/elements";
import { createHeldWalk } from "./game/heldWalk";
import type { DamageElement } from "./game/types";
import { flushSync } from "react-dom";
import {
  BRANCHES,
  INITIAL_SPAWNS,
  ITEMS,
  MAP_H,
  npcAt,
  type NpcId,
  MAP_W,
  MONSTERS,
  SCREENS,
  TILE_GRID,
  VIEW_H,
  VIEW_W,
  TILE_PX,
  VOCATIONS,
} from "./game/data";
import {
  canReach,
  canSpendAction,
  isInstant,
  findKiteStep,
  spendAction,
  startCombatTurn,
  actionsPerTurn,
  targetFromAfar,
} from "./game/combat";
import { canCarry, overweightMessage, tryAddGold, tryAddItem } from "./game/capacity";
import { COMBAT_FX_MS, LEVEL_UP_FX_MS, spellFxKind, weaponFxKind } from "./game/fx";
import { CRAWL, dropRun, enterCrawl, isCrawlMonster, leaveInTime, openChest, quitCrawl, recordCrawlKill, sealCrawl, secondsLeft } from "./game/crawl";
import { CrawlBar } from "./game/CrawlBar";
import { RECALL_ID, castRecall, fleeChance, recallMana, recallMinutes, recallPrice } from "./game/escape";
import { goldFromStacks, spendGoldValue } from "./game/coins";
import { applyDeathPenalty, formatDeathReport, statsForLevel } from "./game/death";
import { loadMusicPreference, playMusic, saveMusicPreference, setMusicEnabled, setMusicQuiet, trackFor } from "./game/music";
import { applyQuestAction, blockedBy, canStepOn, findNpc, npcNear, pickUpAt, talkEntries } from "./game/story";
import { TalkWindow } from "./game/TalkWindow";
import { PARTY_SPELLS, partySpell } from "./game/partySpells";
import { POWER_WORDS, hasLongerPower } from "./game/powerWords";
import {
  combatStats,
  formatLevelUpSummary,
  healPowerBonus,
  levelUpDelta,
  spellPowerBonus,
} from "./game/stats";
import { nearbyGravestone, recoverGravestone } from "./game/gravestone";
import { equipBlock } from "./game/weapons";
import { DungeonWindow, HuntReportCard } from "./game/DungeonWindow";
import { claimHunt, dungeonById, formatHuntClock, huntIsOver, huntRemainingMs, startHunt } from "./game/dungeons";
import {
  createCharacterProfile,
  createNamedCharacter,
  listProfiles,
  playSavedProfile,
  renameAccount,
  renameProfile,
  rosterScreenMode,
  switchCharacterProfile,
} from "./game/profiles";
import {
  depositAllToDepot,
  depositCoinsToDepot,
  depositToDepot,
  withdrawCoinsFromDepot,
  withdrawFromDepot,
} from "./game/depot";
import { ItemIcon } from "./game/icons";
import { GoalCard, JourneyModal } from "./game/Journey";
import { applyJourneyAction, nextGoal, recordKill, threatColor, withBestiaryBonus } from "./game/progress";
import { buildArrowIcon } from "./game/pixelIcons";
import { inventoryQty } from "./game/helpers";
import { TitleScene } from "./game/TitleScene";
import { activeLight, lightMessage, lightUp, minutesLeft, skyName } from "./game/light";
import { CharacterPortrait, PixSvg, PixelText } from "./game/pixelSvg";
import { SkillIcon, SpellIcon } from "./game/spellIcons";
import { SkillsWindow, type SkillsTab } from "./game/SkillsWindow";
import { executeMonsterAction,
  type MonsterActionResult, foeIntent, MONSTER_ACTION_GAP_MS } from "./game/monsterTurn";
import { WorldMap } from "./game/WorldMap";
import { SPELL_KEYS, SpellBar } from "./game/SpellBar";
import { spellBlurb } from "./game/skillTree";
import { WANDER_TICK_MS, restMonsters, wanderMonsters } from "./game/wander";
import { TibiaHud, type HudContainer, type HudSelection } from "./game/TibiaHud";
import {
  addInventoryItem,
  applyEquip,
  applyUnequip,
  createInitialState,
  quickPotion,
  equipmentAttackBonus,
  findInBag,
  findOwnedItemByQuery,
  getZoneAt,
  getZoneName,
  ownedEntries,
  sameScreen,
  isNearTile,
  isWalkable,
  normalizeText,
  randInt,
  removeInventoryItem,
  slotForItem,
  createStarterEquipment,
} from "./game/helpers";
import { describeParsedOutcome, getVoiceOptions } from "./game/options";
import { parseCommand, parseNumberedOption } from "./game/parser";
import {
  loadHudMinimized,
  loadVoiceMinimized,
  saveGameProgress,
  saveHudMinimized,
  saveVoiceMinimized,
} from "./game/storage";
import {
  EMPTY_EFFECTS,
  basicAttackDamage,
  basicHit,
  dazeAfterHit,
  combatEffectBadges,
  cooldownLeft,
  decayControlEffects,
  drainedHealth,
  madnessHeal,
  DETONATE_NEEDS,
  lacksCurses,
  layCurse,
  effectsAfterFight,
  effectsAtStart,
  sharedLight,
  effectsAfterCast,
  shieldHits,
  spellHit,
  strongestSpell,
  switchClass,
  tickCombatEffects,
} from "./game/vocations";
import { renderWorld } from "./game/render";
import {
  PRESENCE_HEARTBEAT_MS,
  SPEECH_BUBBLE_MS,
  TRADE_PROTOCOL,
  applyRemoteMonsterHit,
  applySharedXp,
  createMqttTransport,
  inviteUrlForWorld,
  loadOnlinePreference,
  loadOrCreatePlayerId,
  normalizeWorldSlug,
  presenceFromPlayer,
  pruneStalePeers,
  readWorldFromSearch,
  saveOnlinePreference,
  shouldAwardSharedXp,
  type ChatPacket,
  type ConnectionStatus,
  type MultiplayerTransport,
  type RemotePeer,
} from "./game/multiplayer";
import { exportCurrentSaveCode, importSaveCode } from "./game/saveCode";
import {
  applyHealToPlayer,
  applyTaunt,
  canCastExetaRes,
  canCastExuraSio,
  shouldSkipCounterattack,
  TAUNT_MANA_COST,
  TAUNT_RADIUS,
  TAUNT_TURNS,
  tauntAggroPoint,
  tickTaunts,
  tryCastExetaRes,
  lightTarget,
  planAid,
  receiveAid,
  type ActiveTaunt,
} from "./game/coop";
import {
  acceptPartyInvite,
  applyPartyRoster,
  declinePartyInvite,
  emptyPartyState,
  findMemberByName,
  inviteToParty,
  leaveParty,
  nearbyPartyCount,
  partyViewsFromWorld,
  partyXpWithBonus,
  receivePartyInvite,
  type PartyState,
} from "./game/party";
import {
  trainMagic,
  trainWeaponSkill,
} from "./game/skills";
import {
  EXTRA_TRAINER_SPELLS,
  hasLearnedSpell,
  trainerCatalogFor,
  listTrainerLines,
  tryLearnSpell,
  unlearnedSpellMessage,
} from "./game/spells";
import { STARTER_SPELL } from "./game/data";
import { OVERHEAL_FADE_IDLE, fadeOverheal, healOver } from "./game/overheal";
import { MAX_LEVEL, TEST_ALLOW_VOCATION_SWITCH } from "./game/config";
import {
  addOfferStack,
  bothConfirmed,
  confirmLocal,
  confirmRemote,
  executeTradeSwap,
  openTrade,
  pendingTrade,
  setLocalOffer,
  setRemoteOffer,
  type TradeSession,
} from "./game/trade";
import {
  playAttackSfx,
  playBattleStartSfx,
  playBlockedSfx,
  playDeathSfx,
  playEnemyHitSfx,
  playHealSfx,
  playLevelUpSfx,
  playSkillUpSfx,
  playSpellSfx,
  playStepSfx,
  playUiSfx,
  playVictorySfx,
  resumeAudioContext,
  setSfxEnabled,
  unlockAudio,
} from "./game/sfx";
import type {
  Direction,
  FloatingFx,
  GameAction,
  GameState,
  InventoryEntry,
  ItemDef,
  JourneyTab,
  Lang,
  LogEntry,
  MapMonster,
  PlayerState,
  QuestState,
  SpellFlash,
  BranchId,
  CombatFx,
  CombatFxKind,
  VocationDef,
  VocationId,
} from "./game/types";
import {
  buildContinuousTranscript,
  createContinuousSpeechCursor,
  SPEECH_GUESSES,
  getSpeechRecognitionCtor,
  speechErrorMessage,
  type SpeechRecognitionLike,
} from "./speech";
import { VoiceDiagnostic } from "./VoiceDiagnostic";

const TRADE_CANCEL_TIMEOUT_MS = 10000;

function tradeLockedMessage(lang: Lang): string {
  return lang === "pt"
    ? "Troca confirmada: aguarde o amigo ou diga \"cancelar troca\"."
    : "Trade confirmed: wait for your friend or say \"cancel trade\".";
}

function itemBonusLabel(item: ItemDef): string {
  if (item.kind === "weapon") {
    const bits = [`${item.minDmg}–${item.maxDmg} dmg`];
    if (item.attack) bits.push(`Atk ${item.attack}`);
    if (item.defense) bits.push(`Def ${item.defense}`);
    if (item.element && item.element !== "physical") bits.push(item.element);
    if (item.range) bits.push(`R${item.range}`);
    if (item.spellBonus) bits.push(`+${item.spellBonus} spell`);
    return bits.join(" · ");
  }
  if (item.kind === "ring") {
    return `+${item.atkBonus ?? 0} ATK / +${item.defBonus ?? 0} DEF`;
  }
  if (item.kind === "consumable") {
    if (item.light) return `${item.light.minutes} min`;
    return item.healHp ? `+${item.healHp} HP` : `+${item.healMana} MP`;
  }
  return `+${item.defBonus ?? 0} DEF`;
}

/** Out of combat, health and mana come back every few seconds. */
const REST_TICKS = 4;
const ARROW = buildArrowIcon();

const WALK_KEYS: Record<string, Direction> = {
  arrowup: "north",
  w: "north",
  arrowdown: "south",
  s: "south",
  arrowleft: "west",
  a: "west",
  arrowright: "east",
  d: "east",
};

/** Hit splats follow the element, dark enough for the white number. */
const SPLAT_COLORS: Record<Exclude<DamageElement, "physical">, string> = {
  fire: "#ea580c",
  ice: "#0284c7",
  energy: "#7c3aed",
  earth: "#4d7c0f",
  holy: "#b7791f",
  death: "#9d2f7a",
};

function extraActionMessage(lang: Lang): string {
  return lang === "pt" ? "REGRA BLOQUEADA: A terceira ação do Caçador é só para andar ou atacar." : "RULE BLOCKED: The Hunter's third action can only walk or attack.";
}

function webbedMessage(lang: Lang): string {
  return lang === "pt" ? "Você está preso na teia! Ataque ou use magia neste turno." : "You are caught in a web! Attack or cast this turn.";
}

export default function App() {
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
  const [activeTab, setActiveTab] = useState<"inventory" | "quests">("inventory");
  const [showMap, setShowMap] = useState<boolean>(false);
  const [bagOpen, setBagOpen] = useState<boolean>(true);
  const [hudMinimized, setHudMinimized] = useState<boolean>(() => loadHudMinimized());
  const [voiceMinimized, setVoiceMinimized] = useState<boolean>(() => loadVoiceMinimized());
  const [hudContainer, setHudContainer] = useState<HudContainer>("bag");
  const [hudSelection, setHudSelection] = useState<HudSelection | null>(null);
  const [showAccount, setShowAccount] = useState<boolean>(false);
  const [showHunt, setShowHunt] = useState<boolean>(false);
  const [skillsTab, setSkillsTab] = useState<SkillsTab | null>(null);
  const [skillsNotice, setSkillsNotice] = useState("");
  const [journeyTab, setJourneyTab] = useState<JourneyTab | null>(null);
  const [journeyNotice, setJourneyNotice] = useState<string>("");
  const [talkTo, setTalkTo] = useState<NpcId | null>(null);
  const [talkNotice, setTalkNotice] = useState("");
  const [musicEnabled, setMusicEnabledState] = useState<boolean>(loadMusicPreference);
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [starterName, setStarterName] = useState<string>("");
  const [starterError, setStarterError] = useState<string>("");
  const [starterBranch, setStarterBranch] = useState<BranchId>("guardian");
  const [showVocSwitch, setShowVocSwitch] = useState<boolean>(false);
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
  const respawnTimersRef = useRef<number[]>([]);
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
  const pendingSpeechRef = useRef<Record<string, { text: string; until: number }>>({});
  const localSpeechRef = useRef<{ text: string; until: number; x: number; y: number } | null>(null);
  const packetSeqRef = useRef<number>(1);
  const partyRef = useRef<PartyState>(emptyPartyState());
  const tradeRef = useRef<TradeSession | null>(null);
  const tauntsRef = useRef<ActiveTaunt[]>([]);
  const lastTauntAtRef = useRef<number>(0);
  const completedTradesRef = useRef<Set<string>>(new Set());
  const cancelTradeTimerRef = useRef<number | null>(null);
  partyRef.current = party;
  tradeRef.current = trade;

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (counterTimerRef.current !== null) {
        window.clearTimeout(counterTimerRef.current);
      }
      if (monsterActionTimerRef.current !== null) {
        window.clearTimeout(monsterActionTimerRef.current);
      }
      if (autoWalkTimerRef.current !== null) {
        window.clearTimeout(autoWalkTimerRef.current);
      }
      if (autoAttackTimerRef.current !== null) {
        window.clearTimeout(autoAttackTimerRef.current);
      }
      for (const timerId of respawnTimersRef.current) {
        window.clearTimeout(timerId);
      }
      respawnTimersRef.current = [];
      if (silenceTimerRef.current !== null) {
        window.clearTimeout(silenceTimerRef.current);
      }
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      if (ttsFallbackRef.current !== null) {
        window.clearTimeout(ttsFallbackRef.current);
      }
      recognitionRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    langRef.current = lang;
    setMicNote("");
  }, [lang]);

  useEffect(() => {
    showMapRef.current = showMap;
  }, [showMap]);

  useEffect(() => {
    bagOpenRef.current = bagOpen;
  }, [bagOpen]);

  useEffect(() => {
    hudMinimizedRef.current = hudMinimized;
    saveHudMinimized(hudMinimized);
  }, [hudMinimized]);

  useEffect(() => {
    voiceMinimizedRef.current = voiceMinimized;
    saveVoiceMinimized(voiceMinimized);
  }, [voiceMinimized]);

  useEffect(() => {
    // Monsters stroll all the time and are not part of the save.
    const { monsters: _monsters, ...saved } = game;
    const last = lastSavedRef.current;
    if (last && (Object.keys(saved) as (keyof typeof saved)[]).every((key) => last[key] === saved[key])) return;
    lastSavedRef.current = game;
    saveGameProgress(game);
  }, [game]);

  useEffect(() => {
    if (!game.started) return;
    let ticks = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      ticks += 1;
      const now = Date.now();
      for (const [uid, until] of heldMonstersRef.current) if (until < now) heldMonstersRef.current.delete(uid);
      setGame((prev) => {
        const held = new Set(heldMonstersRef.current.keys());
        if (prev.activeMonsterUid) held.add(prev.activeMonsterUid);
        const others = Object.values(peersRef.current);
        const rested = ticks % REST_TICKS === 0 ? restMonsters(prev.monsters, held) : prev.monsters;
        const monsters = wanderMonsters(rested, { now, player: prev.player, others, held });
        const { player } = prev;
        const resting = ticks % REST_TICKS === 0 && !prev.activeMonsterUid && !player.dead && (player.hp < player.maxHp || player.mana < player.maxMana);
        if (monsters === prev.monsters && !resting) return prev;
        const next: GameState = {
          ...prev,
          monsters,
          player: resting
            ? {
                ...player,
                hp: Math.min(player.maxHp, player.hp + 1 + Math.floor(player.level / 4)),
                mana: Math.min(player.maxMana, player.mana + 1 + Math.floor(player.level / 4)),
              }
            : player,
        };
        gameRef.current = next;
        return next;
      });
    }, WANDER_TICK_MS);
    return () => window.clearInterval(timer);
  }, [game.started]);

  useEffect(() => {
    worldIdRef.current = worldId;
  }, [worldId]);

  useEffect(() => {
    onlineEnabledRef.current = onlineEnabled;
    saveOnlinePreference(onlineEnabled);
  }, [onlineEnabled]);

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  // The dungeon door: a countdown on the screen, and then it shuts.
  const doorOpen = Boolean(game.player.run && !game.player.run.sealed);
  useEffect(() => {
    if (!doorOpen) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      if (secondsLeft(gameRef.current.player, Date.now()) === 0) runActionRef.current({ type: "crawl_seal" });
    }, 250);
    return () => window.clearInterval(timer);
  }, [doorOpen]);

  // Grey life drains by itself while nobody is fighting; in a fight it drains by rounds.
  const fading = Boolean(game.player.overheal) && !game.activeMonsterUid;
  useEffect(() => {
    if (!fading) return;
    const timer = window.setInterval(() => {
      setGame((prev) => {
        if (prev.activeMonsterUid || !prev.player.overheal) return prev;
        const next = { ...prev, player: fadeOverheal(prev.player, OVERHEAL_FADE_IDLE) };
        gameRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fading]);

  useEffect(() => {
    if (!game.hunt) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [game.hunt]);

  useEffect(() => {
    setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  const facingBoss = Boolean(MONSTERS[game.monsters.find((monster) => monster.uid === game.activeMonsterUid)?.templateId ?? ""]?.boss);
  const musicTrack = game.started ? trackFor(getZoneAt(game.player.x, game.player.y), facingBoss) : "village";
  useEffect(() => playMusic(musicTrack), [musicTrack]);
  useEffect(() => setMusicEnabled(musicEnabled), [musicEnabled]);
  useEffect(() => setMusicQuiet(listening), [listening]);
  useEffect(() => () => playMusic(null), []);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("touchstart", unlock, { passive: true });
    window.addEventListener("click", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
      window.removeEventListener("click", unlock);
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      // iOS Safari switches the audio session for speechSynthesis and kills webkitSpeechRecognition.
      // Keep the narrator off while hands-free listening is active unless the player turns it on.
      if (!ttsEnabled) return;
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
      try {
        const speakGen = ++speakGenRef.current;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = langRef.current === "pt" ? "pt-BR" : "en-US";
        utter.rate = 1.06;
        utter.volume = 1;

        const finishSpeech = () => {
          if (speakGen !== speakGenRef.current) return;
          if (ttsFallbackRef.current !== null) {
            window.clearTimeout(ttsFallbackRef.current);
            ttsFallbackRef.current = null;
          }
          speakingRef.current = false;
        };

        utter.onstart = () => {
          speakingRef.current = true;
        };
        utter.onend = finishSpeech;
        utter.onerror = finishSpeech;
        ttsFallbackRef.current = window.setTimeout(
          finishSpeech,
          Math.max(1400, text.length * 90),
        );
        window.speechSynthesis.speak(utter);
        resumeAudioContext();
      } catch {
        speakingRef.current = false;
      }
    },
    [ttsEnabled],
  );

  const pushFx = useCallback((x: number, y: number, text: string, color: string) => {
    fxRef.current.push({
      id: fxIdRef.current++,
      x,
      y,
      text,
      color,
      bornAt: Date.now(),
      durationMs: 1150,
    });
  }, []);

  const pushFlash = useCallback((x: number, y: number, color: string) => {
    flashRef.current.push({
      id: fxIdRef.current++,
      x,
      y,
      color,
      bornAt: Date.now(),
      durationMs: 360,
    });
  }, []);

  const nextPacketId = useCallback(() => {
    packetSeqRef.current += 1;
    return `${playerIdRef.current}-${Date.now()}-${packetSeqRef.current}`;
  }, []);

  const publishMmo = useCallback((message: Parameters<MultiplayerTransport["publish"]>[0]): boolean => {
    if (!onlineEnabledRef.current) return false;
    return transportRef.current?.publish(message) ?? false;
  }, []);

  const closeTrade = useCallback(() => {
    if (cancelTradeTimerRef.current !== null) {
      window.clearTimeout(cancelTradeTimerRef.current);
      cancelTradeTimerRef.current = null;
    }
    tradeRef.current = null;
    setTrade(null);
  }, []);

  const publishPresence = useCallback(() => {
    const state = gameRef.current;
    if (!state.started) return;
    publishMmo(
      // Friends see somebody in a dungeon waiting at its door.
      presenceFromPlayer(state.player.run ? { ...state.player, ...CRAWL.outside } : state.player, {
        id: playerIdRef.current,
        name: state.profileName,
      }),
    );
  }, [publishMmo]);

  const pushGameLog = useCallback((kind: LogEntry["kind"], text: string) => {
    setGame((prev) => {
      const next: GameState = {
        ...prev,
        logs: [{ id: prev.nextLogId, kind, text }, ...prev.logs].slice(0, 40),
        nextLogId: prev.nextLogId + 1,
      };
      gameRef.current = next;
      return next;
    });
  }, []);

  const finishTradeIfReady = useCallback(
    (session: TradeSession) => {
      if (!bothConfirmed(session) || completedTradesRef.current.has(session.tradeId)) return;
      const result = executeTradeSwap(gameRef.current.player, session.myOffer, session.theirOffer);
      if (!result.ok) {
        publishMmo({
          type: "trade_cancel",
          packetId: nextPacketId(),
          id: playerIdRef.current,
          tradeId: session.tradeId,
          updatedAt: Date.now(),
        });
        closeTrade();
        const msg =
          langRef.current === "pt"
            ? "Troca cancelada: Cap ou itens insuficientes. Nada foi perdido."
            : "Trade cancelled: not enough Cap or items. Nothing was lost.";
        pushGameLog("blocked", msg);
        speak(msg);
        return;
      }
      completedTradesRef.current.add(session.tradeId);
      const next: GameState = {
        ...gameRef.current,
        player: result.player,
        logs: [
          {
            id: gameRef.current.nextLogId,
            kind: "loot" as const,
            text:
              langRef.current === "pt"
                ? `Troca concluída com ${session.partnerName}.`
                : `Trade completed with ${session.partnerName}.`,
          },
          ...gameRef.current.logs,
        ].slice(0, 40),
        nextLogId: gameRef.current.nextLogId + 1,
      };
      gameRef.current = next;
      setGame(next);
      closeTrade();
      speak(langRef.current === "pt" ? `Troca concluída com ${session.partnerName}.` : `Trade completed with ${session.partnerName}.`);
    },
    [closeTrade, nextPacketId, publishMmo, pushGameLog, speak],
  );

  const pushCombatFx = useCallback(
    (kind: CombatFxKind, fromX: number, fromY: number, toX: number, toY: number, durationMs = COMBAT_FX_MS) => {
      combatFxRef.current.push({
        id: fxIdRef.current++,
        kind,
        fromX,
        fromY,
        toX,
        toY,
        bornAt: Date.now(),
        durationMs,
      });
      publishMmo({
        type: "fx",
        packetId: nextPacketId(),
        id: nextPacketId(),
        attackerId: playerIdRef.current,
        fromX,
        fromY,
        toX,
        toY,
        kind,
        damage: 0,
        updatedAt: Date.now(),
      });
    },
    [nextPacketId, publishMmo],
  );

  const presentLevelUp = useCallback(
    (player: PlayerState, fromLevel: number, toLevel: number, curLang: Lang) => {
      if (toLevel <= fromLevel) return;
      const delta = levelUpDelta(player, fromLevel, toLevel);
      const summary = formatLevelUpSummary(delta, curLang);
      setLevelUpBanner(summary);
      setPulsedStats({
        atk: delta.atk > 0,
        def: delta.def > 0,
        mag: delta.mag > 0,
        arq: delta.arq > 0,
      });
      window.setTimeout(() => {
        setPulsedStats({ atk: false, def: false, mag: false, arq: false });
      }, 1200);
      window.setTimeout(() => setLevelUpBanner(""), 4200);
      pushFx(player.x, player.y, "LEVEL UP!", "#fbbf24");
      pushCombatFx("level_up", player.x, player.y, player.x, player.y, LEVEL_UP_FX_MS);
      playLevelUpSfx();
    },
    [pushCombatFx, pushFx],
  );

  useEffect(() => {
    if (!game.started || !onlineEnabled) {
      transportRef.current?.disconnect();
      transportRef.current = null;
      setMmoStatus("offline");
      setPeers({});
      peersRef.current = {};
      return;
    }

    const transport = createMqttTransport(playerIdRef.current);
    transportRef.current = transport;
    transport.onStatus((status) => setMmoStatus(status));
    transport.onMessage((message) => {
      if (seenPacketsRef.current.has(message.packetId)) return;
      seenPacketsRef.current.add(message.packetId);
      if (seenPacketsRef.current.size > 400) {
        seenPacketsRef.current = new Set([...seenPacketsRef.current].slice(-200));
      }

      if (message.type === "presence") {
        if (message.id === playerIdRef.current) return;
        const pending = pendingSpeechRef.current[message.id];
        setPeers((prev) => {
          const current = prev[message.id];
          const next = {
            ...prev,
            [message.id]: {
              ...current,
              ...message,
              speech: pending && pending.until > Date.now() ? pending.text : current?.speech,
              speechUntil: pending && pending.until > Date.now() ? pending.until : current?.speechUntil,
            },
          };
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "leave") {
        if (message.id === playerIdRef.current) return;
        setPeers((prev) => {
          const next = { ...prev };
          delete next[message.id];
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "chat") {
        setChatMessages((prev) => [...prev.slice(-39), message]);
        setChatOpen(true);
        if (message.id === playerIdRef.current) {
          localSpeechRef.current = {
            text: message.text,
            until: Date.now() + SPEECH_BUBBLE_MS,
            x: message.x,
            y: message.y,
          };
          return;
        }
        const speechUntil = Date.now() + SPEECH_BUBBLE_MS;
        pendingSpeechRef.current[message.id] = { text: message.text, until: speechUntil };
        setPeers((prev) => {
          const current = prev[message.id];
          if (!current) return prev;
          const next = {
            ...prev,
            [message.id]: {
              ...current,
              speech: message.text,
              speechUntil,
              x: message.x,
              y: message.y,
            },
          };
          peersRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "fx") {
        if (message.attackerId === playerIdRef.current) return;
        combatFxRef.current.push({
          id: fxIdRef.current++,
          kind: message.kind,
          fromX: message.fromX,
          fromY: message.fromY,
          toX: message.toX,
          toY: message.toY,
          bornAt: Date.now(),
          durationMs: message.kind === "level_up" ? 1400 : 420,
        });
        if (message.damage > 0) {
          fxRef.current.push({
            id: fxIdRef.current++,
            x: message.toX,
            y: message.toY,
            text: `-${message.damage}`,
            color: "#f87171",
            bornAt: Date.now(),
            durationMs: 1150,
          });
        }
        return;
      }

      if (message.type === "monster_hit") {
        if (message.attackerId === playerIdRef.current) return;
        const bucket = contributorsRef.current[message.uid] ?? new Set<string>();
        bucket.add(message.attackerId);
        contributorsRef.current[message.uid] = bucket;
        heldMonstersRef.current.set(message.uid, Date.now() + 8000);
        setGame((prev) => {
          const next = { ...prev, monsters: applyRemoteMonsterHit(prev.monsters, message) };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "monster_kill") {
        // Respawned monsters reuse their uid, so only the packet id identifies a kill.
        if (creditedKillsRef.current.has(message.packetId)) return;
        creditedKillsRef.current.add(message.packetId);
        const local = gameRef.current;
        const award = shouldAwardSharedXp({
          localId: playerIdRef.current,
          localX: local.player.x,
          localY: local.player.y,
          monsterX: message.x,
          monsterY: message.y,
          killerId: message.killerId,
          contributors: [...message.contributors, ...(contributorsRef.current[message.uid] ?? [])],
        });
        delete contributorsRef.current[message.uid];
        setGame((prev) => {
          let player = prev.player;
          let logs = prev.logs;
          let nextLogId = prev.nextLogId;
          if (award && message.killerId !== playerIdRef.current) {
            const partyMembers = partyRef.current.memberIds
              .filter((id) => id !== playerIdRef.current)
              .map((id) => peersRef.current[id])
              .filter((peer): peer is RemotePeer => Boolean(peer));
            const partyCount = nearbyPartyCount(
              { id: playerIdRef.current, x: prev.player.x, y: prev.player.y },
              partyMembers,
              { x: message.x, y: message.y },
            );
            const sharedXp = partyXpWithBonus(
              message.xp,
              partyRef.current.memberIds.length >= 2 ? Math.max(partyCount, 2) : partyCount,
            );
            const shared = applySharedXp(player, sharedXp);
            player = shared.player;
            const text =
              langRef.current === "pt"
                ? `XP compartilhado: +${sharedXp} XP pela caçada em grupo.`
                : `Shared XP: +${sharedXp} XP from the group hunt.`;
            const lootLog: LogEntry = { id: nextLogId, kind: "loot", text };
            logs = [lootLog, ...logs].slice(0, 40);
            nextLogId += 1;
            if (shared.leveledUp) {
              presentLevelUp(player, shared.fromLevel, shared.toLevel, langRef.current);
            }
          }
          const next: GameState = {
            ...prev,
            player,
            monsters: prev.monsters.filter((monster) => monster.uid !== message.uid),
            activeMonsterUid: prev.activeMonsterUid === message.uid ? null : prev.activeMonsterUid,
            combatTurn: prev.activeMonsterUid === message.uid ? null : prev.combatTurn,
            logs,
            nextLogId,
          };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "monster_respawn") {
        setGame((prev) => {
          if (prev.monsters.some((monster) => monster.uid === message.uid)) return prev;
          const next: GameState = {
            ...prev,
            monsters: [
              ...prev.monsters,
              {
                uid: message.uid,
                templateId: message.templateId,
                x: message.x,
                y: message.y,
                hp: message.hp,
                maxHp: message.maxHp,
              },
            ],
          };
          gameRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_invite") {
        if (message.toId !== playerIdRef.current) return;
        setParty((prev) => {
          const next = receivePartyInvite(prev, { fromId: message.id, fromName: message.fromName, toId: message.toId }, playerIdRef.current);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_accept") {
        if (message.id !== playerIdRef.current && message.toId !== playerIdRef.current && !message.memberIds.includes(playerIdRef.current)) {
          return;
        }
        setParty(() => {
          const next = applyPartyRoster(message.memberIds, playerIdRef.current);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_decline") {
        if (message.toId !== playerIdRef.current) return;
        setParty((prev) => {
          const next = declinePartyInvite(prev);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_leave") {
        setParty((prev) => {
          const next = leaveParty(prev, message.id, playerIdRef.current);
          partyRef.current = next;
          return next;
        });
        return;
      }

      if (message.type === "party_heal") {
        const local = gameRef.current;
        pushCombatFx("heal_sparkles", message.x, message.y, message.x, message.y);
        if (message.targetId === playerIdRef.current) {
          setGame((prev) => {
            if (prev.player.dead) return prev;
            const applied = applyHealToPlayer(prev.player, message.amount);
            const text =
              langRef.current === "pt"
                ? `${message.healerName} curou você: +${applied.healed} HP (${applied.player.hp}/${applied.player.maxHp}).`
                : `${message.healerName} healed you: +${applied.healed} HP (${applied.player.hp}/${applied.player.maxHp}).`;
            const next: GameState = {
              ...prev,
              player: applied.player,
              logs: [{ id: prev.nextLogId, kind: "loot" as const, text }, ...prev.logs].slice(0, 40),
              nextLogId: prev.nextLogId + 1,
            };
            gameRef.current = next;
            return next;
          });
          pushFx(local.player.x, local.player.y, `+${message.amount}`, "#16a34a");
          playHealSfx();
        } else {
          const peer = peersRef.current[message.targetId];
          pushFx(peer?.x ?? message.x, peer?.y ?? message.y, `+${message.amount}`, "#16a34a");
        }
        return;
      }

      if (message.type === "party_aid") {
        pushCombatFx(message.aid === "ward" ? "shield_wave" : message.aid === "bless" ? "level_up" : "heal_sparkles", message.x, message.y, message.x, message.y);
        if (message.targetId !== playerIdRef.current || !partyRef.current.memberIds.includes(message.id)) return;
        const pt = langRef.current === "pt";
        const said = {
          ward: pt ? "protegeu você: metade do dano por 3 turnos." : "shields you: half damage for 3 turns.",
          bless: pt ? "abençoou você: +50% de dano por 3 turnos." : "blesses you: +50% damage for 3 turns.",
          cleanse: pt ? "tirou o veneno e a teia de você." : "clears poison and web from you.",
          regen: pt ? "deixou você se curando por 3 turnos." : "leaves you healing for 3 turns.",
          prism: pt ? `cobriu você com o Prisma: ${message.amount}% a menos de magia por 10 turnos.` : `covered you with a Prism: ${message.amount}% less magic for 10 turns.`,
          revive: pt ? "levantou você! O XP perdido voltou, e seus itens estão na lápide." : "raised you! Your lost XP is back, and your items are in the gravestone.",
        }[message.aid];
        const state = gameRef.current;
        const got = receiveAid(state.player, state.effects, message.aid, message.amount, state.deathReport);
        if (!got.ok) return;
        const next: GameState = {
          ...state,
          player: got.player,
          effects: got.effects,
          deathReport: message.aid === "revive" ? null : state.deathReport,
          logs: [{ id: state.nextLogId, kind: "loot" as const, text: `${message.healerName} ${said}` }, ...state.logs].slice(0, 40),
          nextLogId: state.nextLogId + 1,
        };
        gameRef.current = next;
        setGame(next);
        if (got.healed > 0) pushFx(got.player.x, got.player.y, `+${got.healed}`, "#16a34a");
        playHealSfx();
        speak(`${message.healerName} ${said}`);
        return;
      }

      if (message.type === "taunt") {
        if (message.id === playerIdRef.current) return;
        tauntsRef.current = applyTaunt(tauntsRef.current, {
          guardianId: message.id,
          x: message.x,
          y: message.y,
          turnsLeft: message.turns,
          radius: message.radius,
        });
        pushCombatFx("shield_wave", message.x, message.y, message.x, message.y, 700);
        pushFx(message.x, message.y, "EXETA RES", "#f5c542");
        return;
      }

      if (message.type === "trade_request") {
        if (message.toId !== playerIdRef.current) return;
        setIncomingTrade({ tradeId: message.tradeId, fromId: message.id, fromName: message.fromName });
        return;
      }

      if (message.type === "trade_accept") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        if (current.status !== "pending") return;
        const next = { ...current, status: "open" as const };
        tradeRef.current = next;
        setTrade(next);
        setIncomingTrade(null);
        return;
      }

      if (message.type === "trade_decline" || message.type === "trade_cancel") {
        const current = tradeRef.current;
        if (current && current.tradeId === message.tradeId && message.id === current.partnerId) {
          // Answer, so a partner who cancelled after confirming knows it did not complete here.
          if (!current.cancelling) {
            publishMmo({
              type: "trade_cancel",
              packetId: nextPacketId(),
              id: playerIdRef.current,
              tradeId: current.tradeId,
              updatedAt: Date.now(),
            });
          }
          closeTrade();
        }
        setIncomingTrade((prev) => (prev?.tradeId === message.tradeId && prev.fromId === message.id ? null : prev));
        return;
      }

      if (message.type === "trade_offer") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        const next = setRemoteOffer(current, { stacks: message.stacks }, message.rev);
        tradeRef.current = next;
        setTrade(next);
        return;
      }

      if (message.type === "trade_confirm") {
        const current = tradeRef.current;
        if (!current || current.tradeId !== message.tradeId || message.id !== current.partnerId) return;
        const next = confirmRemote(current, message.senderRev, message.receiverRev);
        tradeRef.current = next;
        setTrade(next);
        finishTradeIfReady(next);
      }
    });

    let cancelled = false;
    const connect = async () => {
      try {
        await transport.connect(worldId);
        if (cancelled) return;
        publishPresence();
      } catch {
        if (!cancelled) setMmoStatus("offline");
      }
    };
    void connect();

    const heartbeat = window.setInterval(() => {
      publishPresence();
      setPeers((prev) => {
        const next = pruneStalePeers(prev);
        peersRef.current = next;
        return next;
      });
    }, PRESENCE_HEARTBEAT_MS);

    const leave = () => {
      transport.publish({
        type: "leave",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        updatedAt: Date.now(),
      });
    };
    window.addEventListener("beforeunload", leave);
    window.addEventListener("pagehide", leave);

    return () => {
      cancelled = true;
      window.clearInterval(heartbeat);
      window.removeEventListener("beforeunload", leave);
      window.removeEventListener("pagehide", leave);
      leave();
      transport.disconnect();
      if (transportRef.current === transport) transportRef.current = null;
    };
  }, [game.started, onlineEnabled, worldId, presentLevelUp, publishPresence, finishTradeIfReady, closeTrade]);

  useEffect(() => {
    if (!game.started || !onlineEnabled || mmoStatus !== "online") return;
    publishPresence();
  }, [
    game.started,
    onlineEnabled,
    mmoStatus,
    game.player.x,
    game.player.y,
    game.player.facing,
    game.player.hp,
    game.player.maxHp,
    game.player.level,
    game.player.vocation,
    game.player.branch,
    game.player.equipment,
    game.player.light,
    game.profileName,
    publishPresence,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const snapshot = {
      status: mmoStatus,
      worldId,
      onlineCount: 1 + Object.keys(peers).length,
      peers: Object.values(peers).map((peer) => ({ id: peer.id, name: peer.name, x: peer.x, y: peer.y, hp: peer.hp })),
      chat: chatMessages.map((entry) => ({ name: entry.name, text: entry.text })),
      player: {
        x: game.player.x,
        y: game.player.y,
        name: game.profileName,
        hp: game.player.hp,
        maxHp: game.player.maxHp,
        gold: game.player.gold,
        inventory: game.player.inventory.map((entry) => ({ id: entry.item.id, qty: entry.qty })),
      },
      party: party.memberIds,
      pendingParty: party.pendingInvite,
      trade: trade
        ? {
            status: trade.status,
            myConfirmed: trade.myConfirmed,
            theirConfirmed: trade.theirConfirmed,
            myOffer: trade.myOffer.stacks,
            theirOffer: trade.theirOffer.stacks,
          }
        : null,
      wound: (amount: number) => {
        setGame((prev) => {
          const next = { ...prev, player: { ...prev.player, hp: Math.max(1, prev.player.hp - Math.max(1, amount)) } };
          gameRef.current = next;
          return next;
        });
      },
    };
    (window as Window & { __voiceRpgMmo?: typeof snapshot }).__voiceRpgMmo = snapshot;
  }, [mmoStatus, worldId, peers, chatMessages, game.player, game.profileName, party, trade]);

  const handleVictory = (
    player: PlayerState,
    monster: MapMonster,
    monsters: MapMonster[],
    quests: QuestState[],
    curLang: Lang,
  ): {
    player: PlayerState;
    monsters: MapMonster[];
    quests: QuestState[];
    lootLines: string[];
    leveledUp: boolean;
    fromLevel: number;
    toLevel: number;
  } => {
    const tpl = MONSTERS[monster.templateId];
    const goldGain = randInt(tpl.minGold, tpl.maxGold);
    const startLevel = player.level;
    const partyMembers = partyRef.current.memberIds
      .filter((id) => id !== playerIdRef.current)
      .map((id) => peersRef.current[id])
      .filter((peer): peer is RemotePeer => Boolean(peer));
    const partyCount = nearbyPartyCount(
      { id: playerIdRef.current, x: player.x, y: player.y },
      partyMembers,
      monster,
    );
    const xpGain = partyXpWithBonus(tpl.xp, partyRef.current.memberIds.length >= 2 ? Math.max(partyCount, 2) : partyCount);
    const journey = recordKill(player, tpl.id, curLang, !player.run);
    player = journey.player;
    let nextXp = player.xp + xpGain + journey.xp;
    let nextLevel = player.level;
    let nextXpCap = player.nextXp;
    let nextMaxHp = player.maxHp;
    let nextMaxMana = player.maxMana;
    let nextHp = player.hp;
    let nextMana = player.mana;
    /** In a dungeon the loot waits in the chest. */
    const inRun = player.run !== undefined;
    const forChest: ItemDef[] = [];
    let nextGoldGain = (inRun ? 0 : goldGain) + journey.gold;
    let nextInv = [...player.inventory];
    const lootLines: string[] = [];

    const mName = curLang === "pt" ? tpl.namePt : tpl.name;
    lootLines.push(
      curLang === "pt"
        ? `${mName} derrotado! +${xpGain} XP, +${goldGain} ouro.`
        : `${mName} defeated! +${xpGain} XP, +${goldGain} gold.`,
    );

    for (const drop of tpl.drops) {
      if (Math.random() <= drop.chance) {
        const item = ITEMS[drop.itemId];
        if (inRun) {
          forChest.push(item);
          continue;
        }
        const loot = tryAddItem({ ...player, inventory: nextInv }, item, 1, curLang);
        nextInv = loot.player.inventory;
        const iName = curLang === "pt" ? item.namePt : item.name;
        if (loot.taken > 0) {
          lootLines.push(curLang === "pt" ? `Loot obtido: ${iName}!` : `Loot drop: ${iName}!`);
        }
        if (loot.note) lootLines.push(loot.note);
      }
    }

    lootLines.push(...journey.lines);
    if (inRun) {
      const counted = recordCrawlKill(player, monster, goldGain, forChest, curLang);
      player = counted.player;
      lootLines.push(...counted.lines);
    }

    const nextQuests = quests.map((q: QuestState) => {
      if (q.completed || !q.targetIds.includes(tpl.id)) return q;
      const np = q.progress + 1;
      if (np >= q.required) {
        nextGoldGain += q.rewardGold;
        nextXp += q.rewardXp;
        lootLines.push(
          curLang === "pt"
            ? `Missão concluída: ${q.titlePt} (+${q.rewardGold}g, +${q.rewardXp} XP)!`
            : `Quest complete: ${q.title} (+${q.rewardGold}g, +${q.rewardXp} XP)!`,
        );
        return { ...q, progress: np, completed: true };
      }
      return { ...q, progress: np };
    });

    while (nextXp >= nextXpCap && nextLevel < MAX_LEVEL) {
      nextXp -= nextXpCap;
      nextLevel += 1;
      const pools = statsForLevel({ ...player, level: nextLevel }, nextLevel);
      nextXpCap = pools.nextXp;
      nextMaxHp = pools.maxHp;
      nextMaxMana = pools.maxMana;
      nextHp = Math.min(nextMaxHp, nextHp + Math.ceil(nextMaxHp * 0.5));
      nextMana = Math.min(nextMaxMana, nextMana + Math.ceil(nextMaxMana * 0.5));
      lootLines.push(formatLevelUpSummary(levelUpDelta(player, nextLevel - 1, nextLevel), curLang));
    }

    nextHp = Math.min(nextMaxHp, nextHp + 4);
    nextMana = Math.min(nextMaxMana, nextMana + 4);

    const origSpawn = INITIAL_SPAWNS.find(
      (s) => monster.uid === s.uid || monster.uid.startsWith(`${s.uid}_`),
    );
    const nextMonsters = monsters.filter((m: MapMonster) => m.uid !== monster.uid);
    pushFx(
      monster.x,
      monster.y,
      curLang === "pt" ? `VITÓRIA! +${tpl.xp}XP +${goldGain}G` : `VICTORY! +${tpl.xp}XP +${goldGain}G`,
      "#fbbf24",
    );
    if (origSpawn) {
      scheduleMonsterRespawn(origSpawn, tpl.boss ? 180000 : undefined);
    }

    const goldLoot = tryAddGold({ ...player, inventory: nextInv, level: nextLevel }, nextGoldGain, curLang);
    if (goldLoot.note) lootLines.push(goldLoot.note);
    const paidPlayer = goldLoot.player;

    return {
      player: {
        ...paidPlayer,
        level: nextLevel,
        xp: nextLevel >= MAX_LEVEL ? Math.min(nextXp, nextXpCap) : nextXp,
        nextXp: nextXpCap,
        hp: nextHp,
        maxHp: nextMaxHp,
        mana: nextMana,
        maxMana: nextMaxMana,
      },
      monsters: nextMonsters,
      quests: nextQuests,
      lootLines,
      leveledUp: nextLevel > startLevel,
      fromLevel: startLevel,
      toLevel: nextLevel,
    };
  };

  const clearCombatTimers = () => {
    if (counterTimerRef.current !== null) {
      window.clearTimeout(counterTimerRef.current);
      counterTimerRef.current = null;
    }
    if (monsterActionTimerRef.current !== null) {
      window.clearTimeout(monsterActionTimerRef.current);
      monsterActionTimerRef.current = null;
    }
  };

  const scheduleMonsterRespawn = (
    spawn: { uid: string; templateId: string; x: number; y: number },
    delayMs = 20000,
  ) => {
    const timerId = window.setTimeout(() => {
      respawnTimersRef.current = respawnTimersRef.current.filter((id) => id !== timerId);
      const state = gameRef.current;
      const dist = Math.abs(state.player.x - spawn.x) + Math.abs(state.player.y - spawn.y);
      const occupied = state.monsters.some((monster) => monster.x === spawn.x && monster.y === spawn.y);
      if (dist < 3 || occupied || !isWalkable(TILE_GRID[spawn.y][spawn.x])) {
        scheduleMonsterRespawn(spawn, 4000);
        return;
      }
      const tpl = MONSTERS[spawn.templateId];
      setGame((prev: GameState) => {
        if (prev.monsters.some((monster) => monster.uid === spawn.uid || (monster.x === spawn.x && monster.y === spawn.y))) {
          gameRef.current = prev;
          return prev;
        }
        const next: GameState = {
          ...prev,
          monsters: [
            ...prev.monsters,
            {
              uid: spawn.uid,
              templateId: spawn.templateId,
              x: spawn.x,
              y: spawn.y,
              hp: tpl.maxHp,
              maxHp: tpl.maxHp,
            },
          ],
        };
        gameRef.current = next;
        publishMmo({
          type: "monster_respawn",
          packetId: nextPacketId(),
          id: nextPacketId(),
          uid: spawn.uid,
          templateId: spawn.templateId,
          x: spawn.x,
          y: spawn.y,
          hp: tpl.maxHp,
          maxHp: tpl.maxHp,
          updatedAt: Date.now(),
        });
        return next;
      });
    }, delayMs);
    respawnTimersRef.current.push(timerId);
  };

  /** Tells the room about damage and kills since `monstersBefore`, whatever caused them. */
  const publishMonsterChanges = useCallback(
    (monstersBefore: MapMonster[]) => {
      const afterMonsters = gameRef.current.monsters;
      for (const before of monstersBefore) {
        // A dungeon belongs to whoever is in it.
        if (isCrawlMonster(before.uid)) continue;
        const after = afterMonsters.find((monster) => monster.uid === before.uid);
        if (!after) {
          const contributors = [...(contributorsRef.current[before.uid] ?? []), playerIdRef.current];
          contributorsRef.current[before.uid] = new Set(contributors);
          const killId = nextPacketId();
          creditedKillsRef.current.add(killId);
          publishMmo({
            type: "monster_kill",
            packetId: killId,
            id: killId,
            killerId: playerIdRef.current,
            uid: before.uid,
            contributors,
            xp: MONSTERS[before.templateId]?.xp ?? 0,
            x: before.x,
            y: before.y,
            updatedAt: Date.now(),
          });
          delete contributorsRef.current[before.uid];
          continue;
        }
        if (after.hp < before.hp) {
          const damage = before.hp - after.hp;
          const bucket = contributorsRef.current[before.uid] ?? new Set<string>();
          bucket.add(playerIdRef.current);
          contributorsRef.current[before.uid] = bucket;
          publishMmo({
            type: "monster_hit",
            packetId: nextPacketId(),
            id: nextPacketId(),
            attackerId: playerIdRef.current,
            uid: before.uid,
            damage,
            hp: after.hp,
            x: after.x,
            y: after.y,
            updatedAt: Date.now(),
          });
        }
      }
    },
    [nextPacketId, publishMmo],
  );

  const scheduleCounterattack = useCallback(
    (monsterUid: string, curLang: Lang) => {
      if (counterTimerRef.current !== null) {
        window.clearTimeout(counterTimerRef.current);
      }
      /** Shows what a thorn shield gave back and, when it was the last blow, collects the victory. */
      const settleThorns = (state: GameState, result: MonsterActionResult): { state: GameState; note: string } => {
        if (!result.thorns && !result.cursed) return { state, note: "" };
        const { monster } = result;
        if (result.cursed) {
          pushFx(monster.x, monster.y, `-${result.cursed}`, SPLAT_COLORS.death);
          pushCombatFx("sigil", monster.x, monster.y, monster.x, monster.y);
          markElement(monster.uid, "death");
        }
        if (result.thorns) pushFx(monster.x, monster.y, `-${result.thorns}`, SPLAT_COLORS.earth);
        if (result.thorns) {
          pushCombatFx("poison_bubbles", monster.x, monster.y, monster.x, monster.y);
          markElement(monster.uid, "earth");
        }
        if (monster.hp > 0) return { state, note: "" };
        const victory = handleVictory(state.player, monster, state.monsters, state.quests, curLang);
        let { logs, nextLogId } = state;
        for (const text of victory.lootLines) logs = [{ id: nextLogId++, kind: "loot" as const, text }, ...logs].slice(0, 30);
        playVictorySfx(victory.leveledUp);
        if (victory.leveledUp) presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
        return {
          state: {
            ...state,
            player: victory.player,
            monsters: victory.monsters,
            quests: victory.quests,
            activeMonsterUid: null,
            combatTurn: null,
            effects: effectsAfterFight(state.effects),
            logs,
            nextLogId,
          },
          note: victory.lootLines.join(" "),
        };
      };
      counterTimerRef.current = window.setTimeout(() => {
        counterTimerRef.current = null;
        let counterVoice = "";
        const monstersBefore = gameRef.current.monsters;
        flushSync(() => {
          setGame((prev: GameState) => {
            if (prev.player.dead || prev.activeMonsterUid !== monsterUid) {
              gameRef.current = prev;
              return prev;
            }
            const ticked = tickCombatEffects(prev, curLang);
            if (ticked.state.player.hp > prev.player.hp) {
              pushCombatFx(
                "regen_sparkles",
                ticked.state.player.x,
                ticked.state.player.y,
                ticked.state.player.x,
                ticked.state.player.y,
              );
            }
            const tickingMonster = prev.monsters.find((m: MapMonster) => m.uid === monsterUid);
            if (tickingMonster && prev.effects.poisonTicks > 0) {
              pushCombatFx("poison_bubbles", tickingMonster.x, tickingMonster.y, tickingMonster.x, tickingMonster.y);
            }
            if (tickingMonster && prev.effects.bleedTicks > 0) {
              pushCombatFx("bleed_slash", prev.player.x, prev.player.y, tickingMonster.x, tickingMonster.y);
            }
            let working = ticked.state;
            let nextLogId = working.nextLogId;
            let nextLogs: LogEntry[] = working.logs;
            for (const note of ticked.notes) {
              const entry: LogEntry = { id: nextLogId++, kind: "combat", text: note };
              nextLogs = [entry, ...nextLogs].slice(0, 30);
            }
            working = { ...working, logs: nextLogs, nextLogId };
            const monster = working.monsters.find((m: MapMonster) => m.uid === monsterUid);
            if (!monster || monster.hp <= 0) {
              if (monster && monster.hp <= 0) {
                const victory = handleVictory(
                  working.player,
                  monster,
                  working.monsters,
                  working.quests,
                  curLang,
                );
                let lootLogs: LogEntry[] = nextLogs;
                for (const line of victory.lootLines) {
                  const entry: LogEntry = { id: nextLogId++, kind: "loot", text: line };
                  lootLogs = [entry, ...lootLogs].slice(0, 30);
                }
                counterVoice = [...ticked.notes, ...victory.lootLines].join(" ");
                playVictorySfx(victory.leveledUp);
                if (victory.leveledUp) {
                  presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
                }
                const next: GameState = {
                  ...working,
                  player: victory.player,
                  monsters: victory.monsters,
                  quests: victory.quests,
                  activeMonsterUid: null,
                  combatTurn: null,
                  effects: effectsAfterFight(working.effects),
                  logs: lootLogs,
                  nextLogId,
                };
                gameRef.current = next;
                return next;
              }
              gameRef.current = working;
              return working;
            }
            const autoAttack = Boolean(working.combatTurn?.autoAttack);
            const runBeat = (actionIndex: number, beatState: GameState, notes: string[]) => {
              const live = beatState.monsters.find((m: MapMonster) => m.uid === monsterUid);
              if (!live) return beatState;
              const guardianPeer = tauntsRef.current[0] ? peersRef.current[tauntsRef.current[0].guardianId] : null;
              const aggro = tauntAggroPoint(
                beatState.player,
                playerIdRef.current,
                live,
                tauntsRef.current,
                guardianPeer,
              );
              const skipTaunt = shouldSkipCounterattack(playerIdRef.current, live, tauntsRef.current);
              const result = executeMonsterAction({
                player: beatState.player,
                monster: live,
                monsters: beatState.monsters,
                actionIndex,
                effects: beatState.effects,
                skipTaunt,
                aggro,
                lang: curLang,
                rollAtk: randInt,
              });
              if (result.dmg > 0) {
                pushFx(result.player.x, result.player.y, `-${result.dmg}`, "#dc2626");
                pushFlash(result.player.x, result.player.y, "#dc2626");
              }
              let deadState: GameState = {
                ...beatState,
                player: result.player,
                monsters: result.monsters.length > 0 ? result.monsters : beatState.monsters,
              };
              let deathNote = "";
              if (result.player.dead) {
                const penalty = applyDeathPenalty(deadState);
                deadState = penalty.state;
                deathNote = formatDeathReport(penalty.report, curLang);
              }
              const finished = result.player.dead || actionIndex >= 1;
              if (result.player.dead) {
                tauntsRef.current = tickTaunts(tauntsRef.current);
              }
              let logs = beatState.logs;
              let logId = beatState.nextLogId;
              logs = [{ id: logId++, kind: "combat" as const, text: result.text }, ...logs].slice(0, 30);
              if (deathNote) logs = [{ id: logId++, kind: "narrator" as const, text: deathNote }, ...logs].slice(0, 30);
              const nextEffects = finished ? decayControlEffects(result.effects) : result.effects;
              const next: GameState = {
                ...deadState,
                activeMonsterUid: result.player.dead ? null : beatState.activeMonsterUid,
                combatTurn: result.player.dead
                  ? null
                  : finished
                    ? startCombatTurn(autoAttack, beatState.player, nextEffects.slowTicks > 0)
                    : { ...(beatState.combatTurn ?? startCombatTurn(autoAttack, beatState.player)), actionsLeft: 0, waitingCounter: true },
                effects: result.player.dead ? EMPTY_EFFECTS : nextEffects,
                logs,
                nextLogId: logId,
              };
              const settled = settleThorns(next, result);
              counterVoice = [...notes, result.text, deathNote, settled.note].filter(Boolean).join(" ");
              return settled.state;
            };
            const afterFirst = runBeat(0, working, ticked.notes);
            gameRef.current = afterFirst;
            return afterFirst;
          });
        });
        // Poison and bleed tick here, outside runAction.
        publishMonsterChanges(monstersBefore);
        if (counterVoice) {
          playEnemyHitSfx();
          if (gameRef.current.player.dead) {
            playDeathSfx();
          }
          speak(counterVoice);
        }
        const continueAuto = () => {
          const turn = gameRef.current.combatTurn;
          if (
            turn?.autoAttack &&
            gameRef.current.activeMonsterUid &&
            !gameRef.current.player.dead
          ) {
            if (autoAttackTimerRef.current !== null) {
              window.clearTimeout(autoAttackTimerRef.current);
            }
            autoAttackTimerRef.current = window.setTimeout(() => {
              autoAttackTimerRef.current = null;
              if (!gameRef.current.combatTurn?.autoAttack || !gameRef.current.activeMonsterUid) return;
              runActionRef.current({ type: "attack" });
              if (
                gameRef.current.combatTurn?.autoAttack &&
                (gameRef.current.combatTurn.actionsLeft ?? 0) > 0 &&
                gameRef.current.activeMonsterUid
              ) {
                runActionRef.current({ type: "attack" });
              }
            }, 80);
          }
        };
        if (gameRef.current.player.dead || !gameRef.current.activeMonsterUid) {
          continueAuto();
          return;
        }
        monsterActionTimerRef.current = window.setTimeout(() => {
          monsterActionTimerRef.current = null;
          let secondVoice = "";
          const beforeSecond = gameRef.current.monsters;
          flushSync(() => {
            setGame((prev: GameState) => {
              if (prev.player.dead || prev.activeMonsterUid !== monsterUid) {
                gameRef.current = prev;
                return prev;
              }
              const live = prev.monsters.find((m: MapMonster) => m.uid === monsterUid);
              if (!live || live.hp <= 0) {
                gameRef.current = prev;
                return prev;
              }
              const guardianPeer = tauntsRef.current[0] ? peersRef.current[tauntsRef.current[0].guardianId] : null;
              const aggro = tauntAggroPoint(prev.player, playerIdRef.current, live, tauntsRef.current, guardianPeer);
              const skipTaunt = shouldSkipCounterattack(playerIdRef.current, live, tauntsRef.current);
              const result = executeMonsterAction({
                player: prev.player,
                monster: live,
                monsters: prev.monsters,
                actionIndex: 1,
                effects: prev.effects,
                skipTaunt,
                aggro,
                lang: curLang,
                rollAtk: randInt,
              });
              if (result.dmg > 0) {
                pushFx(result.player.x, result.player.y, `-${result.dmg}`, "#dc2626");
                pushFlash(result.player.x, result.player.y, "#dc2626");
              }
              let deadState: GameState = {
                ...prev,
                player: result.player,
                monsters: result.monsters.length > 0 ? result.monsters : prev.monsters,
              };
              let deathNote = "";
              if (result.player.dead) {
                const penalty = applyDeathPenalty(deadState);
                deadState = penalty.state;
                deathNote = formatDeathReport(penalty.report, curLang);
              }
              tauntsRef.current = tickTaunts(tauntsRef.current);
              let logs = prev.logs;
              let logId = prev.nextLogId;
              logs = [{ id: logId++, kind: "combat" as const, text: result.text }, ...logs].slice(0, 30);
              if (deathNote) logs = [{ id: logId++, kind: "narrator" as const, text: deathNote }, ...logs].slice(0, 30);
              const next: GameState = {
                ...deadState,
                activeMonsterUid: result.player.dead ? null : prev.activeMonsterUid,
                combatTurn: result.player.dead ? null : startCombatTurn(Boolean(prev.combatTurn?.autoAttack), prev.player, result.effects.slowTicks > 1),
                effects: result.player.dead ? EMPTY_EFFECTS : decayControlEffects(result.effects),
                logs,
                nextLogId: logId,
              };
              const settled = settleThorns(next, result);
              secondVoice = [result.text, deathNote, settled.note].filter(Boolean).join(" ");
              gameRef.current = settled.state;
              return settled.state;
            });
          });
          publishMonsterChanges(beforeSecond);
          if (secondVoice) {
            playEnemyHitSfx();
            if (gameRef.current.player.dead) playDeathSfx();
            speak(secondVoice);
          }
          continueAuto();
        }, MONSTER_ACTION_GAP_MS);
      }, 1300);
    },
    [publishMonsterChanges, pushCombatFx, speak],
  );

  const runAction = useCallback(
    (action: GameAction): string => {
      const curLang = langRef.current;
      if (tradeRef.current?.myConfirmed) return tradeLockedMessage(curLang);
      let spokenSummary = "";
      let bumped: NpcId | null = null;
      const prevMonsterUid = gameRef.current.activeMonsterUid;
      const monstersBefore = gameRef.current.monsters.map((monster) => ({ ...monster }));
      const sfxQueue: Array<() => void> = [];
      const queueSfx = (fn: () => void) => {
        sfxQueue.push(fn);
      };

      flushSync(() => {
      setGame((prev: GameState) => {
        sfxQueue.length = 0;
        const next = ((prev: GameState): GameState => {
        let logId = prev.nextLogId;
        const addLog = (logs: LogEntry[], kind: LogEntry["kind"], text: string): LogEntry[] =>
          [{ id: logId++, kind, text }, ...logs].slice(0, 30);

        if (action.type === "class_switch") {
          const result = switchClass(prev, action.vocation, action.branch, curLang);
          spokenSummary = result.message;
          queueSfx(result.ok ? playUiSfx : playBlockedSfx);
          return {
            ...result.state,
            logs: addLog(prev.logs, result.ok ? "system" : "blocked", result.message),
            nextLogId: logId,
          };
        }

        if (action.type === "blocked") {
          pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "BLOQ" : "0", "#475569");
          spokenSummary = action.reason;
          queueSfx(playBlockedSfx);
          return {
            ...prev,
            logs: addLog(prev.logs, "blocked", action.reason),
            nextLogId: logId,
          };
        }

        if (action.type === "respawn") {
          if (counterTimerRef.current !== null) {
            window.clearTimeout(counterTimerRef.current);
            counterTimerRef.current = null;
          }
          const respawned: PlayerState = {
            ...prev.player,
            hp: prev.player.maxHp,
            mana: prev.player.maxMana,
            x: 4,
            y: 8,
            facing: "east",
            dead: false,
            shieldTurns: 0,
          };
          const reportText = prev.deathReport ? ` ${formatDeathReport(prev.deathReport, curLang)}` : "";
          const msg =
            (curLang === "pt"
              ? "Você renasceu na Fonte da Vila Segura com vida e mana cheias."
              : "You respawned at the Safe Village Fountain with full HP and Mana.") + reportText;
          spokenSummary = msg;
          pushFx(4, 8, "RESPAWN", "#2ecc71");
          queueSfx(playHealSfx);
          return {
            ...prev,
            player: respawned,
            activeMonsterUid: null,
            combatTurn: null,
            effects: EMPTY_EFFECTS,
            logs: addLog(prev.logs, "narrator", msg),
            nextLogId: logId,
          };
        }

        if (prev.player.dead) {
          const msg =
            curLang === "pt"
              ? 'REGRA BLOQUEADA: Você está morto. Clique ou diga "reviver" para voltar à Fonte da Vila.'
              : 'RULE BLOCKED: You are dead. Tap or say "respawn" to return to the Village Fountain.';
          spokenSummary = msg;
          queueSfx(playBlockedSfx);
          return {
            ...prev,
            logs: addLog(prev.logs, "blocked", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "recover_gravestone") {
          const recovered = recoverGravestone(prev, curLang);
          spokenSummary = recovered.message;
          queueSfx(recovered.ok ? playUiSfx : playBlockedSfx);
          return {
            ...recovered.state,
            logs: addLog(prev.logs, recovered.ok ? "loot" : "blocked", recovered.message),
            nextLogId: logId,
          };
        }

        if (prev.hunt) {
          const msg =
            curLang === "pt"
              ? "REGRA BLOQUEADA: Seu personagem está em uma masmorra AFK. Diga voltar da masmorra."
              : "RULE BLOCKED: Your character is in an AFK dungeon. Say leave dungeon.";
          spokenSummary = msg;
          queueSfx(playBlockedSfx);
          return {
            ...prev,
            logs: addLog(prev.logs, "blocked", msg),
            nextLogId: logId,
          };
        }

        let activeMonster = prev.activeMonsterUid
          ? (prev.monsters.find((m: MapMonster) => m.uid === prev.activeMonsterUid) ?? null)
          : null;
        const opens = action.type === "attack" || action.type === "auto_attack" || (action.type === "spell" && action.spell.kind === "damage" && hasLearnedSpell(prev.player, action.spell.id));
        const spotted = !activeMonster && opens ? targetFromAfar(prev.player, prev.monsters) : null;
        if (spotted) {
          const tpl = MONSTERS[spotted.templateId];
          const line = curLang === "pt" ? `De longe, você mira em ${tpl.namePt}, nível ${tpl.level}.` : `From afar, you aim at the level ${tpl.level} ${tpl.name}.`;
          activeMonster = spotted;
          prev = { ...prev, activeMonsterUid: spotted.uid, combatTurn: startCombatTurn(action.type === "auto_attack", prev.player), effects: effectsAtStart(prev.effects) };
          prev = { ...prev, logs: addLog(prev.logs, "combat", line), nextLogId: logId };
        }

        if (action.type === "stop_auto") {
          const msg =
            curLang === "pt" ? "Ações automáticas interrompidas." : "Automatic actions stopped.";
          spokenSummary = msg;
          return {
            ...prev,
            combatTurn: prev.combatTurn ? { ...prev.combatTurn, autoAttack: false } : null,
            logs: addLog(prev.logs, "system", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "end_turn") {
          if (!activeMonster) {
            const msg = curLang === "pt" ? "Você não está em combate." : "You are not in combat.";
            spokenSummary = msg;
            return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: logId };
          }
          const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
          if (turn.waitingCounter) {
            const msg =
              curLang === "pt" ? "Aguarde o contra-ataque do monstro." : "Wait for the monster counterattack.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          scheduleCounterattack(activeMonster.uid, curLang);
          const msg = curLang === "pt" ? "Você encerrou o turno." : "You ended your turn.";
          spokenSummary = msg;
          return {
            ...prev,
            combatTurn: { ...turn, actionsLeft: 0, waitingCounter: true },
            logs: addLog(prev.logs, "combat", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "auto_attack") {
          if (!activeMonster) {
            const msg =
              curLang === "pt"
                ? "Nenhum inimigo em combate. Ande até um monstro para lutar."
                : "No enemy in combat. Move next to a monster to fight.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: logId };
          }
          prev = {
            ...prev,
            combatTurn: { ...(prev.combatTurn ?? startCombatTurn(false, prev.player)), autoAttack: true },
          };
        }

        if (action.type === "kaitar") {
          if (!activeMonster) {
            const msg = curLang === "pt" ? "Kaitar só funciona em combate." : "Kite only works in combat.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
          if (prev.effects.webTicks > 0) {
            const msg = webbedMessage(curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          if (turn.waitingCounter || turn.actionsLeft < 2 || turn.walked) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: Kaitar precisa de um passo e um ataque livres no turno."
                : "RULE BLOCKED: Kite needs a step and an attack left in the turn.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          const step = findKiteStep(prev.player, activeMonster, prev.monsters);
          if (!step) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: Não há SQM livre para kaitar."
                : "RULE BLOCKED: No free tile to kite onto.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          const movedPlayer: PlayerState = {
            ...prev.player,
            x: step.x,
            y: step.y,
            facing: step.dir,
          };
          queueSfx(playStepSfx);
          const spell = strongestSpell(prev.player, prev.effects);
          const useSpell =
            !canReach(movedPlayer, activeMonster) &&
            spell !== null;
          let nextMonsterHp = activeMonster.hp;
          let nextMana = movedPlayer.mana;
          let nextEffects = prev.effects;
          let hitText = "";
          let trainedPlayer = movedPlayer;
          if (canReach(movedPlayer, activeMonster)) {
            const weapon = movedPlayer.equippedWeapon;
            const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, basicHit(prev.effects, basicAttackDamage(
              movedPlayer,
              randInt(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3),
              movedPlayer.level - 1,
              equipmentAttackBonus(movedPlayer),
            ), weapon?.element, activeMonster.templateId));
            const trained = trainWeaponSkill(movedPlayer, curLang);
            trainedPlayer = { ...trained.player, hp: Math.min(trained.player.maxHp, trained.player.hp + madnessHeal(trained.player, dmg)) };
            if (trained.advanced) queueSfx(playSkillUpSfx);
            nextMonsterHp = Math.max(0, activeMonster.hp - dmg);
            nextEffects = layCurse(dazeAfterHit(prev.effects, movedPlayer, activeMonster.templateId), movedPlayer);
            const wName = weapon
              ? curLang === "pt"
                ? weapon.namePt
                : weapon.name
              : curLang === "pt"
                ? "mãos"
                : "fists";
            hitText =
              (curLang === "pt"
                ? `Kaitou e atacou com ${wName} causando ${dmg} de dano.`
                : `Kited and hit with ${wName} for ${dmg} damage.`) +
              (trained.messages.length > 0 ? ` ${trained.messages.join(" ")}` : "");
            pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, "#dc2626");
            pushCombatFx(
              weaponFxKind(movedPlayer.equippedWeapon, movedPlayer.branch),
              movedPlayer.x,
              movedPlayer.y,
              activeMonster.x,
              activeMonster.y,
            );
            markElement(activeMonster.uid, weapon?.element ?? "physical");
            queueSfx(playAttackSfx);
          } else if (useSpell && spell) {
            nextMana -= spell.manaCost;
            const trained = trainMagic({ ...movedPlayer, mana: nextMana }, spell.manaCost, curLang);
            trainedPlayer = trained.player;
            if (trained.advanced) queueSfx(playSkillUpSfx);
            const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, spellHit(
              prev.effects,
              spell,
              activeMonster,
              randInt(spell.minVal, spell.maxVal),
              spellPowerBonus(movedPlayer, movedPlayer.equippedWeapon),
              movedPlayer,
            ));
            nextMonsterHp = Math.max(0, activeMonster.hp - dmg);
            nextEffects = effectsAfterCast(prev.effects, spell, prev.player, activeMonster.templateId);
            trainedPlayer = { ...trainedPlayer, hp: Math.min(trainedPlayer.maxHp, trainedPlayer.hp + drainedHealth(spell, dmg, trainedPlayer) + madnessHeal(trainedPlayer, dmg)) };
            hitText =
              (curLang === "pt"
                ? `Kaitou e lançou ${spell.namePt} causando ${dmg} de dano.`
                : `Kited and cast ${spell.name} for ${dmg} damage.`) +
              (trained.messages.length > 0 ? ` ${trained.messages.join(" ")}` : "");
            pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, spell.fxColor);
            pushCombatFx(spellFxKind(spell), movedPlayer.x, movedPlayer.y, activeMonster.x, activeMonster.y);
            markElement(activeMonster.uid, spellElement(spell));
            queueSfx(() => playSpellSfx(spell.kind));
          } else {
            hitText =
              curLang === "pt"
                ? "Kaitou, mas o ataque não alcançou o monstro."
                : "Kited, but the attack could not reach the monster.";
          }
          spokenSummary = hitText;
          const nextTurn = spendAction(spendAction(turn, "walk"), useSpell ? "spell" : "attack");
          if (nextMonsterHp === 0) {
            const victory = handleVictory(
              { ...trainedPlayer, mana: nextMana },
              activeMonster,
              prev.monsters,
              prev.quests,
              curLang,
            );
            clearCombatTimers();
            queueSfx(() => playVictorySfx(victory.leveledUp));
            if (victory.leveledUp) {
              presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
            }
            return {
              ...prev,
              player: victory.player,
              monsters: victory.monsters,
              quests: victory.quests,
              activeMonsterUid: null,
              combatTurn: null,
              effects: effectsAfterFight(prev.effects),
              logs: addLog(addLog(prev.logs, "combat", hitText), "loot", victory.lootLines.join(" ")),
              nextLogId: logId,
            };
          }
          scheduleCounterattack(activeMonster.uid, curLang);
          return {
            ...prev,
            player: { ...trainedPlayer, mana: nextMana },
            monsters: prev.monsters.map((m: MapMonster) =>
              m.uid === activeMonster.uid ? { ...m, hp: nextMonsterHp } : m,
            ),
            combatTurn: nextTurn,
            effects: nextEffects,
            logs: addLog(prev.logs, "combat", hitText),
            nextLogId: logId,
          };
        }

        if (action.type === "move") {
          if (activeMonster) {
            const turn = prev.combatTurn ?? startCombatTurn(false, prev.player);
            if (prev.effects.webTicks > 0) {
              const msg = webbedMessage(curLang);
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
            }
            const gate = canSpendAction(turn, "walk");
            if (!gate.ok) {
              const msg =
                curLang === "pt"
                  ? gate.reason === "waiting"
                    ? "Aguarde o contra-ataque do monstro."
                    : "REGRA BLOQUEADA: Você já andou neste turno."
                  : gate.reason === "waiting"
                    ? "Wait for the monster counterattack."
                    : "RULE BLOCKED: You already walked this turn.";
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
            }
            const dx = action.dir === "east" ? 1 : action.dir === "west" ? -1 : 0;
            const dy = action.dir === "south" ? 1 : action.dir === "north" ? -1 : 0;
            const nx = prev.player.x + dx;
            const ny = prev.player.y + dy;
            if (
              nx < 0 ||
              nx >= MAP_W ||
              ny < 0 ||
              ny >= MAP_H ||
              !isWalkable(TILE_GRID[ny][nx]) ||
              prev.monsters.some((m: MapMonster) => m.x === nx && m.y === ny)
            ) {
              const msg =
                curLang === "pt"
                  ? "Caminho bloqueado por uma parede ou obstáculo."
                  : "Blocked by a wall or obstacle.";
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
            }
            const nextTurn = spendAction(turn, "walk");
            queueSfx(playStepSfx);
            if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);
            const msg =
              curLang === "pt"
                ? `Você andou 1 SQM em combate. Ações restantes: ${nextTurn.actionsLeft}.`
                : `You walked 1 SQM in combat. Actions left: ${nextTurn.actionsLeft}.`;
            spokenSummary = msg;
            return {
              ...prev,
              player: { ...prev.player, x: nx, y: ny, facing: action.dir },
              combatTurn: nextTurn,
              logs: addLog(prev.logs, "combat", msg),
              nextLogId: logId,
            };
          }

          let cx = prev.player.x;
          let cy = prev.player.y;
          let moved = 0;
          let engaged: MapMonster | null = null;
          let hitWall = false;
          let barrier: string | null = null;
          let doorway: string | null = null;
          let walker = prev.player;
          const found: string[] = [];
          bumped = null;
          const dx = action.dir === "east" ? 1 : action.dir === "west" ? -1 : 0;
          const dy = action.dir === "south" ? 1 : action.dir === "north" ? -1 : 0;

          for (let i = 0; i < Math.min(action.steps, 18); i++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (!canStepOn(walker, nx, ny)) {
              hitWall = true;
              doorway = TILE_GRID[ny]?.[nx] === "chest" || (TILE_GRID[ny]?.[nx] === "crawl_door" && prev.player.run !== undefined) ? TILE_GRID[ny][nx] : null;
              bumped = npcAt(nx, ny)?.id ?? null;
              barrier = blockedBy(walker, nx, ny, curLang);
              break;
            }
            const mon = prev.monsters.find((m: MapMonster) => m.x === nx && m.y === ny);
            if (mon) {
              engaged = mon;
              break;
            }
            cx = nx;
            cy = ny;
            moved++;
            const picked = pickUpAt(walker, cx, cy, curLang);
            if (picked) {
              walker = picked.player;
              found.push(picked.line);
              pushFx(cx, cy, "+1", "#7be08a");
              queueSfx(playSkillUpSfx);
            }
            const adj = prev.monsters.find(
              (m: MapMonster) => Math.abs(m.x - cx) + Math.abs(m.y - cy) === 1,
            );
            if (adj) {
              engaged = adj;
              break;
            }
          }

          const nextPlayer: PlayerState = {
            ...walker,
            x: cx,
            y: cy,
            facing: action.dir,
          };

          if (moved > 0) {
            queueSfx(playStepSfx);
          }
          if (TILE_GRID[cy][cx] === "fountain") {
            nextPlayer.hp = nextPlayer.maxHp;
            nextPlayer.mana = nextPlayer.maxMana;
            pushFx(cx, cy, "FULL HP/MP", "#2ecc71");
            queueSfx(playHealSfx);
          } else if (moved > 0) {
            exploreStepsRef.current += moved;
            while (exploreStepsRef.current >= 3) {
              exploreStepsRef.current -= 3;
              nextPlayer.hp = Math.min(nextPlayer.maxHp, nextPlayer.hp + 1);
              nextPlayer.mana = Math.min(nextPlayer.maxMana, nextPlayer.mana + 1);
            }
          }

          if (doorway) {
            const here = { ...prev, player: nextPlayer };
            const left = doorway === "chest" ? openChest(here, curLang) : leaveInTime(here, curLang);
            if (left?.ok) {
              spokenSummary = left.message;
              queueSfx(doorway === "chest" ? () => playVictorySfx(false) : playStepSfx);
              return { ...left.state, logs: addLog(prev.logs, "loot", left.message), nextLogId: logId };
            }
          }

          const zone = getZoneAt(cx, cy);
          const zName = getZoneName(zone, curLang);
          let msg = "";

          if (engaged) {
            const tpl = MONSTERS[engaged.templateId];
            const mName = curLang === "pt" ? tpl.namePt : tpl.name;
            const stepNotePt = moved > 0 ? `Após ${moved} passo(s), você ` : "Você ";
            const stepNoteEn = moved > 0 ? `After ${moved} step(s), a ` : "Encounter! A ";
            msg =
              curLang === "pt"
                ? `${stepNotePt}entrou em combate com ${mName}, nível ${tpl.level} (HP ${engaged.hp}/${engaged.maxHp}) em ${zName}!`
                : `${stepNoteEn}level ${tpl.level} ${mName} (HP ${engaged.hp}/${engaged.maxHp}) blocks your path in ${zName}!`;
            spokenSummary = msg;
            return {
              ...prev,
              player: nextPlayer,
              activeMonsterUid: engaged.uid,
              combatTurn: startCombatTurn(false, prev.player),
              effects: effectsAtStart(prev.effects),
              logs: addLog(prev.logs, "combat", msg),
              nextLogId: logId,
            };
          }

          if (barrier) {
            msg = barrier;
          } else if (moved === 0 && hitWall) {
            msg =
              curLang === "pt"
                ? "Caminho bloqueado por uma parede ou obstáculo."
                : "Blocked by a wall or obstacle.";
          } else if (hitWall) {
            msg =
              curLang === "pt"
                ? `Você andou ${moved} passo(s) para ${action.dir === "north" ? "o norte" : action.dir === "south" ? "o sul" : action.dir === "east" ? "o leste" : "o oeste"} (${zName}) e parou em um obstáculo.`
                : `Moved ${moved} step(s) ${action.dir} in ${zName} and stopped at an obstacle.`;
          } else {
            msg =
              curLang === "pt"
                ? `Você andou ${moved} passo(s) para ${action.dir === "north" ? "o norte" : action.dir === "south" ? "o sul" : action.dir === "east" ? "o leste" : "o oeste"} (${zName}).`
                : `Moved ${moved} step(s) ${action.dir} in ${zName}.`;
          }
          const screen = SCREENS.find((entry) => entry.id === zone);
          if (screen && !sameScreen(prev.player.x, prev.player.y, cx, cy)) {
            msg =
              curLang === "pt"
                ? `${screen.namePt}. Nível sugerido: ${screen.level}.`
                : `${screen.name}. Suggested level: ${screen.level}.`;
          }
          if (found.length > 0) {
            msg = found.join(" ");
            spokenSummary = msg;
            return { ...prev, player: nextPlayer, logs: addLog(prev.logs, "loot", msg), nextLogId: logId };
          }
          if (bumped) return { ...prev, player: nextPlayer };
          if (action.quiet && sameScreen(prev.player.x, prev.player.y, cx, cy)) return { ...prev, player: nextPlayer };
          spokenSummary = msg;
          return {
            ...prev,
            player: nextPlayer,
            logs: addLog(prev.logs, "narrator", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "rest") {
          if (!isNearTile(prev.player.x, prev.player.y, "fountain")) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: Você precisa estar perto da Fonte da Vila Segura para descansar."
                : "RULE BLOCKED: You must be next to the Safe Village Fountain to rest.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          pushFx(prev.player.x, prev.player.y, "FULL REST", "#2ecc71");
          const msg =
            curLang === "pt"
              ? "A água da Fonte restaurou 100% da sua Vida e Mana!"
              : "The Village Fountain restored your HP and Mana to full!";
          spokenSummary = msg;
          queueSfx(playHealSfx);
          return {
            ...prev,
            player: { ...prev.player, hp: prev.player.maxHp, mana: prev.player.maxMana },
            logs: addLog(prev.logs, "loot", msg),
            nextLogId: logId,
          };
        }

        if (
          action.type === "contract_take" ||
          action.type === "contract_drop" ||
          action.type === "forge" ||
          action.type === "craft" ||
          action.type === "shop_buy" ||
          action.type === "shop_sell"
        ) {
          const inTown = getZoneAt(prev.player.x, prev.player.y) === "village";
          const result =
            inTown || action.type === "contract_drop"
              ? applyJourneyAction(prev.player, action, curLang)
              : {
                  ok: false,
                  player: prev.player,
                  message:
                    curLang === "pt" ? "REGRA BLOQUEADA: Volte para a Vila Segura." : "RULE BLOCKED: Return to Safe Village.",
                };
          spokenSummary = result.message;
          queueSfx(result.ok ? (action.type === "forge" || action.type === "craft" ? playSkillUpSfx : playUiSfx) : playBlockedSfx);
          return {
            ...prev,
            player: result.player,
            logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
            nextLogId: logId,
          };
        }

        if (action.type === "quest_accept" || action.type === "quest_deliver") {
          const result = applyQuestAction(prev.player, action, curLang);
          spokenSummary = result.message;
          queueSfx(result.ok ? (action.type === "quest_deliver" ? () => playVictorySfx(false) : playUiSfx) : playBlockedSfx);
          if (result.player.level > prev.player.level) presentLevelUp(result.player, prev.player.level, result.player.level, curLang);
          return {
            ...prev,
            player: result.player,
            logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
            nextLogId: logId,
          };
        }

        if (action.type === "buy") {
          if (
            !isNearTile(prev.player.x, prev.player.y, "merchant") &&
            getZoneAt(prev.player.x, prev.player.y) !== "village"
          ) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: Volte para a Vila Segura para comprar do Mercador."
                : "RULE BLOCKED: Return to Safe Village to buy from the Merchant.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const item = ITEMS[action.itemId];
          const carriedGold = goldFromStacks(prev.player.inventory);
          if (carriedGold < item.value) {
            const msg =
              curLang === "pt"
                ? `REGRA BLOQUEADA: Ouro insuficiente (${carriedGold}g). ${item.namePt} custa ${item.value}g.`
                : `RULE BLOCKED: Not enough gold (${carriedGold}g). ${item.name} costs ${item.value}g.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const paid = spendGoldValue(prev.player, item.value);
          if (!paid) {
            const msg =
              curLang === "pt"
                ? `REGRA BLOQUEADA: Ouro insuficiente (${carriedGold}g). ${item.namePt} custa ${item.value}g.`
                : `RULE BLOCKED: Not enough gold (${carriedGold}g). ${item.name} costs ${item.value}g.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          if (!canCarry(paid, item, 1)) {
            const msg = overweightMessage(item, 1, paid, curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const nextInv = addInventoryItem(paid.inventory, item);
          const iName = curLang === "pt" ? item.namePt : item.name;
          const msg =
            curLang === "pt"
              ? `Comprou ${iName} por ${item.value}g (restam ${paid.gold}g).`
              : `Bought ${iName} for ${item.value}g (${paid.gold}g left).`;
          spokenSummary = msg;
          return {
            ...prev,
            player: {
              ...paid,
              inventory: nextInv,
            },
            logs: addLog(prev.logs, "loot", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "equip_item") {
          const { entry: found, worn } = findInBag(prev.player, action.itemQuery);
          if (!found) {
            const msg = worn
              ? curLang === "pt"
                ? `${worn.namePt} já está equipado.`
                : `${worn.name} is already equipped.`
              : curLang === "pt"
                ? `REGRA BLOQUEADA: Você não possui "${action.itemQuery}" no inventário.`
                : `RULE BLOCKED: You don't own "${action.itemQuery}" in your inventory.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          if (found.item.kind === "shield" && prev.player.branch === "berserker") {
            const msg =
              curLang === "pt" ? "Berserker não pode usar escudo!" : "Berserker cannot use a shield!";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const blocked = equipBlock(prev.player, found.item, curLang);
          if (blocked) {
            const msg = blocked;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const slot = slotForItem(found.item);
          if (!slot) {
            const msg =
              curLang === "pt"
                ? "Esse item é consumível, não equipável."
                : "That item is a consumable, not equippable.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const iName = curLang === "pt" ? found.item.namePt : found.item.name;
          const bonusBits: string[] = [];
          if (found.item.minDmg !== undefined && found.item.maxDmg !== undefined) {
            bonusBits.push(
              curLang === "pt"
                ? `${found.item.minDmg}–${found.item.maxDmg} dano`
                : `${found.item.minDmg}–${found.item.maxDmg} dmg`,
            );
          }
          if (found.item.atkBonus) bonusBits.push(`+${found.item.atkBonus} ATK`);
          if (found.item.defBonus) bonusBits.push(`+${found.item.defBonus} DEF`);
          if (found.item.spellBonus) bonusBits.push(`+${found.item.spellBonus} spell`);
          const bonusText = bonusBits.length > 0 ? ` (${bonusBits.join(", ")})` : "";
          const msg =
            curLang === "pt" ? `Equipou ${iName}${bonusText}.` : `Equipped ${iName}${bonusText}.`;
          spokenSummary = msg;
          queueSfx(playUiSfx);
          return {
            ...prev,
            player: applyEquip(prev.player, found.item),
            logs: addLog(prev.logs, "system", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "unequip_item") {
          const current =
            action.slot === "ring"
              ? prev.player.equippedRing
              : prev.player.equipment[action.slot];
          if (!current) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: Esse espaço já está vazio."
                : "RULE BLOCKED: That slot is already empty.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          const iName = curLang === "pt" ? current.namePt : current.name;
          const msg = curLang === "pt" ? `Desequipou ${iName}.` : `Unequipped ${iName}.`;
          spokenSummary = msg;
          queueSfx(playUiSfx);
          return {
            ...prev,
            player: applyUnequip(prev.player, action.slot),
            logs: addLog(prev.logs, "system", msg),
            nextLogId: logId,
          };
        }

        if (
          action.type === "depot_deposit" ||
          action.type === "depot_withdraw" ||
          action.type === "depot_deposit_coins" ||
          action.type === "depot_withdraw_coins" ||
          action.type === "depot_deposit_all"
        ) {
          const result =
            action.type === "depot_deposit"
              ? depositToDepot(
                  prev,
                  action.itemQuery,
                  action.qty ?? findOwnedItemByQuery(prev.player.inventory, action.itemQuery)?.qty ?? 1,
                  curLang,
                )
              : action.type === "depot_withdraw"
                ? withdrawFromDepot(
                    prev,
                    action.itemQuery,
                    action.qty ?? findOwnedItemByQuery(prev.depot, action.itemQuery)?.qty ?? 1,
                    curLang,
                  )
                : action.type === "depot_deposit_coins"
                  ? depositCoinsToDepot(prev, curLang)
                  : action.type === "depot_withdraw_coins"
                    ? withdrawCoinsFromDepot(prev, curLang)
                    : depositAllToDepot(prev, curLang);
          spokenSummary = result.message;
          queueSfx(result.ok ? playUiSfx : playBlockedSfx);
          return {
            ...result.state,
            logs: addLog(prev.logs, result.ok ? "loot" : "blocked", result.message),
            nextLogId: logId,
          };
        }

        if (action.type === "use_item") {
          const found = findOwnedItemByQuery(prev.player.inventory, action.itemQuery);
          if (!found) {
            const msg =
              curLang === "pt"
                ? `REGRA BLOQUEADA: Você não possui "${action.itemQuery}" no inventário. Nenhuma ação executada.`
                : `RULE BLOCKED: You don't own "${action.itemQuery}" in your inventory. No action taken.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }
          if (activeMonster && canSpendAction(prev.combatTurn, "other").reason === "basic") {
            const msg = extraActionMessage(curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          if (found.item.kind !== "consumable") {
            const iName = curLang === "pt" ? found.item.namePt : found.item.name;
            const msg =
              curLang === "pt"
                ? `${iName} é um equipamento. Diga "equipar ${iName}" para usar.`
                : `${iName} is equipment. Say "equip ${iName}" to wear it.`;
            spokenSummary = msg;
            return {
              ...prev,
              logs: addLog(prev.logs, "system", msg),
              nextLogId: logId,
            };
          }
          if (found.item.light) {
            const lit = lightUp(prev.player, found.item.light, "torch", Date.now());
            const msg = lightMessage(curLang === "pt" ? found.item.namePt : found.item.name, null, found.item.light.minutes, Boolean(lit), curLang);
            spokenSummary = msg;
            queueSfx(lit ? playUiSfx : playBlockedSfx);
            return {
              ...prev,
              player: lit ? { ...lit, inventory: removeInventoryItem(lit.inventory, found.item.id) } : prev.player,
              logs: addLog(prev.logs, lit ? "system" : "blocked", msg),
              nextLogId: logId,
            };
          }
          const nextInv = removeInventoryItem(prev.player.inventory, found.item.id);
          const nextHp = Math.min(prev.player.maxHp, prev.player.hp + (found.item.healHp ?? 0));
          const nextMana = Math.min(prev.player.maxMana, prev.player.mana + (found.item.healMana ?? 0));
          const nextPlayer: PlayerState = {
            ...prev.player,
            hp: nextHp,
            mana: nextMana,
            inventory: nextInv,
          };
          const iName = curLang === "pt" ? found.item.namePt : found.item.name;
          if (found.item.healHp) {
            pushFx(prev.player.x, prev.player.y, `+${found.item.healHp}`, "#16a34a");
            pushCombatFx("heal_sparkles", prev.player.x, prev.player.y, prev.player.x, prev.player.y);
          }
          if (found.item.healMana) {
            pushFx(prev.player.x, prev.player.y, `+${found.item.healMana} MP`, "#0284c7");
          }
          const logs = addLog(
            prev.logs,
            "loot",
            curLang === "pt"
              ? `Usou ${iName} (HP ${nextHp}/${prev.player.maxHp}, MP ${nextMana}/${prev.player.maxMana}).`
              : `Used ${iName} (HP ${nextHp}/${prev.player.maxHp}, MP ${nextMana}/${prev.player.maxMana}).`,
          );
          spokenSummary = logs[0].text;
          queueSfx(playHealSfx);
          if (activeMonster) {
            const turn = spendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), "other");
            if (turn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);
            return {
              ...prev,
              player: nextPlayer,
              combatTurn: { ...turn, autoAttack: false },
              logs,
              nextLogId: logId,
            };
          }
          return {
            ...prev,
            player: nextPlayer,
            logs,
            nextLogId: logId,
          };
        }

        if (action.type === "crawl_enter" || action.type === "crawl_seal" || action.type === "crawl_quit") {
          const result = action.type === "crawl_enter" ? enterCrawl(prev, curLang) : action.type === "crawl_seal" ? sealCrawl(prev, curLang) : quitCrawl(prev, curLang);
          if (!result.message) return prev;
          spokenSummary = result.message;
          queueSfx(result.ok ? playUiSfx : playBlockedSfx);
          return { ...result.state, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message), nextLogId: logId };
        }

        if (action.type === "recall") {
          const result = castRecall(prev.player, prev.activeMonsterUid !== null, Date.now(), curLang);
          spokenSummary = result.message;
          queueSfx(result.ok ? playHealSfx : playBlockedSfx);
          if (result.ok) {
            pushFx(4, 8, POWER_WORDS.recall, "#9fd0ff");
            pushFlash(4, 8, "#9fd0ff");
          }
          const lost = result.ok && prev.player.run ? (curLang === "pt" ? " A chave e o que estava no baú ficaram na masmorra." : " The key and the chest stay in the dungeon.") : "";
          spokenSummary = result.message + lost;
          // Leaving the dungeon first, so its monsters go with it; then the village.
          const { x, y, facing } = result.player;
          const out = result.ok ? dropRun({ ...prev, player: result.player }) : prev;
          return { ...out, player: { ...out.player, x, y, facing }, logs: addLog(prev.logs, result.ok ? "narrator" : "blocked", result.message + lost), nextLogId: logId };
        }

        if (action.type === "flee") {
          if (!activeMonster) {
            const msg = curLang === "pt" ? "Você não está em combate." : "You are not in combat.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: logId };
          }
          if (prev.effects.webTicks > 0) {
            const msg = webbedMessage(curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          if (prev.player.run && MONSTERS[activeMonster.templateId].boss) {
            const msg = curLang === "pt" ? "REGRA BLOQUEADA: A sala do chefe está fechada. Daqui ninguém foge." : "RULE BLOCKED: The boss chamber is shut. Nobody flees from here.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          const escaped = Math.random() * 100 < fleeChance(prev.player, activeMonster.templateId, prev.effects);
          if (escaped) {
            const msg =
              curLang === "pt"
                ? "Você escapou do combate com sucesso!"
                : "You successfully fled from combat!";
            spokenSummary = msg;
            return {
              ...prev,
              activeMonsterUid: null,
              combatTurn: null,
              effects: EMPTY_EFFECTS,
              logs: addLog(prev.logs, "narrator", msg),
              nextLogId: logId,
            };
          }
          const triedEffects = { ...prev.effects, fleeTries: prev.effects.fleeTries + 1 };
          const msg = curLang === "pt" ? "Fuga falhou! A próxima tentativa é mais fácil." : "Flee failed! The next try is easier.";
          spokenSummary = msg;
          scheduleCounterattack(activeMonster.uid, curLang);
          return {
            ...prev,
            effects: triedEffects,
            combatTurn: {
              ...(prev.combatTurn ?? startCombatTurn(false, prev.player)),
              actionsLeft: 0,
              waitingCounter: true,
              autoAttack: false,
            },
            logs: addLog(prev.logs, "combat", msg),
            nextLogId: logId,
          };
        }

        if (action.type === "attack" || action.type === "auto_attack") {
          if (action.type === "attack" && action.namedItem) {
            const owned = findOwnedItemByQuery(ownedEntries(prev.player), action.namedItem);
            if (!owned || owned.item.kind !== "weapon") {
              const eqName = prev.player.equippedWeapon
                ? curLang === "pt"
                  ? prev.player.equippedWeapon.namePt
                  : prev.player.equippedWeapon.name
                : curLang === "pt"
                  ? "mãos"
                  : "fists";
              const targetX = activeMonster ? activeMonster.x : prev.player.x;
              const targetY = activeMonster ? activeMonster.y : prev.player.y;
              pushFx(targetX, targetY, curLang === "pt" ? "BLOQ" : "0", "#475569");
              const msg =
                curLang === "pt"
                  ? `REGRA BLOQUEADA: Você não possui "${action.namedItem}". Arma equipada: ${eqName}. 0 de dano causado.`
                  : `RULE BLOCKED: You don't own "${action.namedItem}". Equipped: ${eqName}. 0 damage dealt.`;
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return {
                ...prev,
                logs: addLog(prev.logs, "blocked", msg),
                nextLogId: logId,
              };
            }
          }

          if (!activeMonster) {
            const msg =
              curLang === "pt"
                ? "Nenhum inimigo em combate. Ande até um monstro para lutar."
                : "No enemy in combat. Move next to a monster to fight.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: logId };
          }

          const turn = prev.combatTurn ?? startCombatTurn(action.type === "auto_attack", prev.player);
          const gate = canSpendAction(turn, "attack");
          if (!gate.ok) {
            const msg =
              curLang === "pt"
                ? "Aguarde o contra-ataque do monstro."
                : "Wait for the monster counterattack.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }
          if (!canReach(prev.player, activeMonster)) {
            const msg =
              curLang === "pt"
                ? "REGRA BLOQUEADA: O monstro está fora do alcance da arma."
                : "RULE BLOCKED: The monster is out of weapon range.";
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }

          const weapon = prev.player.equippedWeapon;
          const levelBonus = prev.player.level - 1;
          const gearAtk = equipmentAttackBonus(prev.player);
          const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, basicHit(prev.effects, basicAttackDamage(
            prev.player,
            randInt(weapon?.minDmg ?? 1, weapon?.maxDmg ?? 3),
            levelBonus,
            gearAtk,
          ), weapon?.element, activeMonster.templateId));
          const trainedAttack = trainWeaponSkill(prev.player, curLang);
          const stolen = Math.min(prev.player.maxHp - prev.player.hp, madnessHeal(prev.player, dmg));
          if (stolen > 0) {
            trainedAttack.player = { ...trainedAttack.player, hp: trainedAttack.player.hp + stolen };
            pushFx(prev.player.x, prev.player.y, `+${stolen}`, "#16a34a");
          }
          if (trainedAttack.advanced) queueSfx(playSkillUpSfx);
          const nextMhp = Math.max(0, activeMonster.hp - dmg);
          const tpl = MONSTERS[activeMonster.templateId];
          const mName = curLang === "pt" ? tpl.namePt : tpl.name;
          const wName = weapon
            ? curLang === "pt"
              ? weapon.namePt
              : weapon.name
            : curLang === "pt"
              ? "mãos"
              : "fists";

          pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, "#dc2626");
          pushFlash(activeMonster.x, activeMonster.y, "#ffffff");
          const struck = dazeAfterHit(prev.effects, prev.player, activeMonster.templateId);
          const effects = layCurse(struck, prev.player);
          pushCombatFx(
            weaponFxKind(weapon, prev.player.branch),
            prev.player.x,
            prev.player.y,
            activeMonster.x,
            activeMonster.y,
          );
          markElement(activeMonster.uid, weapon?.element ?? "physical");
          queueSfx(playAttackSfx);

          let logs = addLog(
            prev.logs,
            "combat",
            curLang === "pt"
              ? `Você atacou ${mName} com ${wName} causando ${dmg} de dano (HP ${nextMhp}/${activeMonster.maxHp}).`
              : `You hit ${mName} with ${wName} for ${dmg} damage (HP ${nextMhp}/${activeMonster.maxHp}).`,
          );
          for (const line of trainedAttack.messages) {
            logs = addLog(logs, "system", line);
          }
          const dazed = nextMhp > 0 && struck !== prev.effects;
          if (dazed) logs = addLog(logs, "combat", `${mName}: ${foeIntent(effects, curLang)}.`);

          if (nextMhp === 0) {
            const victory = handleVictory(
              trainedAttack.player,
              activeMonster,
              prev.monsters,
              prev.quests,
              curLang,
            );
            for (const line of victory.lootLines) {
              logs = addLog(logs, "loot", line);
            }
            spokenSummary = victory.lootLines.join(" ");
            clearCombatTimers();
            queueSfx(() => playVictorySfx(victory.leveledUp));
            if (victory.leveledUp) {
              presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
            }
            return {
              ...prev,
              player: victory.player,
              monsters: victory.monsters,
              quests: victory.quests,
              activeMonsterUid: null,
              combatTurn: null,
              effects: effectsAfterFight(prev.effects),
              logs,
              nextLogId: logId,
            };
          }

          const updatedMonsters = prev.monsters.map((m: MapMonster) =>
            m.uid === activeMonster.uid ? { ...m, hp: nextMhp } : m,
          );
          spokenSummary =
            (curLang === "pt" ? `${dmg} de dano em ${mName}.` : `${dmg} damage to ${mName}.`) +
            (dazed ? ` ${foeIntent(effects, curLang)}.` : "");
          const nextTurn = spendAction(
            { ...turn, autoAttack: turn.autoAttack || action.type === "auto_attack" },
            "attack",
          );
          if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);

          return {
            ...prev,
            player: trainedAttack.player,
            monsters: updatedMonsters,
            combatTurn: nextTurn,
            effects,
            logs,
            nextLogId: logId,
          };
        }

        if (action.type === "spell") {
          const sp = action.spell;
          const spName = curLang === "pt" ? sp.namePt : sp.name;

          if (!hasLearnedSpell(prev.player, sp.id)) {
            const msg = unlearnedSpellMessage(sp, prev.player, curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }

          if (prev.player.mana < sp.manaCost) {
            pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "SEM MANA!" : "NO MANA!", "#0284c7");
            const msg =
              curLang === "pt"
                ? `SEM MANA! ${spName} precisa de ${sp.manaCost} MP, você tem ${prev.player.mana} MP.`
                : `NO MANA! ${spName} needs ${sp.manaCost} MP, you have ${prev.player.mana} MP.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return {
              ...prev,
              logs: addLog(prev.logs, "blocked", msg),
              nextLogId: logId,
            };
          }

          if (activeMonster) {
            const gate = canSpendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), isInstant(sp) ? "attack" : "spell");
            const wait = cooldownLeft(prev.effects, sp.id);
            if (gate.ok && wait === 0 && lacksCurses(prev.player, prev.effects, sp)) {
              const msg = curLang === "pt" ? `REGRA BLOQUEADA: ${spName} precisa de ${DETONATE_NEEDS} maldições. Ataque com a varinha primeiro.` : `RULE BLOCKED: ${spName} needs ${DETONATE_NEEDS} curses. Strike with the wand first.`;
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
            }
            if (!gate.ok || wait > 0) {
              const pt = curLang === "pt";
              const msg = gate.ok
                ? pt
                  ? `${spName} ainda não está pronta. Espere ${wait} turno(s).`
                  : `${spName} is not ready. Wait ${wait} turn(s).`
                : gate.reason === "basic"
                  ? extraActionMessage(curLang)
                : gate.reason === "spelled"
                  ? pt
                    ? "REGRA BLOQUEADA: Você já lançou uma magia neste turno."
                    : "RULE BLOCKED: You already cast a spell this turn."
                  : pt
                    ? "Aguarde o contra-ataque do monstro."
                    : "Wait for the monster counterattack.";
              spokenSummary = msg;
              queueSfx(playBlockedSfx);
              return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
            }
          }

          if ((sp.kind === "damage" || (sp.kind === "buff" && sp.effect !== "prism")) && !activeMonster) {
            pushFx(prev.player.x, prev.player.y, curLang === "pt" ? "SEM ALVO!" : "NO TARGET!", "#0284c7");
            const msg =
              curLang === "pt"
                ? `SEM ALVO! Nenhum alvo para ${spName}. Encontre um monstro primeiro.`
                : `NO TARGET! No target for ${spName}. Engage a monster first.`;
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "system", msg), nextLogId: logId };
          }

          const lit = sp.light ? lightUp(prev.player, sp.light, "spell", Date.now()) : prev.player;
          if (!lit) {
            const msg = lightMessage(spName, sp, 0, false, curLang);
            spokenSummary = msg;
            queueSfx(playBlockedSfx);
            return { ...prev, logs: addLog(prev.logs, "blocked", msg), nextLogId: logId };
          }

          const spentPlayer: PlayerState = {
            ...lit,
            mana: prev.player.mana - sp.manaCost,
          };
          const trainedMagic = trainMagic(spentPlayer, sp.manaCost, curLang);
          const nextPlayer: PlayerState = trainedMagic.player;
          if (trainedMagic.advanced) queueSfx(playSkillUpSfx);
          let logs = prev.logs;
          for (const line of trainedMagic.messages) {
            logs = addLog(logs, "system", line);
          }
          queueSfx(() => playSpellSfx(sp.kind));
          if (POWER_WORDS[sp.id]) pushFx(prev.player.x, prev.player.y - 1, POWER_WORDS[sp.id], "#ffb03a");

          if (sp.light) {
            pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y);
            const msg = lightMessage(spName, sp, sp.light.minutes, true, curLang);
            spokenSummary = msg;
            return { ...prev, player: nextPlayer, logs: addLog(logs, "system", msg), nextLogId: logId };
          }

          if (sp.kind === "heal") {
            const healAmt = randInt(sp.minVal, sp.maxVal) + healPowerBonus(prev.player);
            const over = healOver(nextPlayer, healAmt);
            nextPlayer.hp = over.player.hp;
            nextPlayer.overheal = over.player.overheal;
            const extra = over.grey > 0 ? (curLang === "pt" ? ` Sobrecura: +${over.grey} de vida cinza.` : ` Overheal: +${over.grey} grey life.`) : "";
            pushFx(nextPlayer.x, nextPlayer.y, `+${healAmt}`, "#16a34a");
            pushFlash(nextPlayer.x, nextPlayer.y, "#16a34a");
            pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y);
            const healMsg =
              curLang === "pt"
                ? `Você lançou ${spName} (-${sp.manaCost} MP) e curou ${over.healed} HP (${nextPlayer.hp}/${nextPlayer.maxHp}).${extra}`
                : `Cast ${spName} (-${sp.manaCost} MP) and healed ${over.healed} HP (${nextPlayer.hp}/${nextPlayer.maxHp}).${extra}`;
            logs = addLog(logs, "loot", healMsg);
            spokenSummary = healMsg;
            if (activeMonster) {
              const turn = spendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), "spell");
              if (turn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);
              return {
                ...prev,
                player: nextPlayer,
                combatTurn: { ...turn, autoAttack: false },
                effects: effectsAfterCast(prev.effects, sp),
                logs,
                nextLogId: logId,
              };
            }
            return {
              ...prev,
              player: nextPlayer,
              logs,
              nextLogId: logId,
            };
          }

          if (sp.kind === "shield" || sp.kind === "buff") {
            const shield = sp.kind === "shield";
            const color = shield ? "#0284c7" : "#d97706";
            if (shield) nextPlayer.shieldTurns = shieldHits(sp);
            pushFx(nextPlayer.x, nextPlayer.y, shield ? "SHIELD" : curLang === "pt" ? "FÚRIA!" : "RAGE!", color);
            pushFlash(nextPlayer.x, nextPlayer.y, color);
            pushCombatFx(spellFxKind(sp), nextPlayer.x, nextPlayer.y, nextPlayer.x, nextPlayer.y);
            const what = shield
              ? curLang === "pt"
                ? `-50% dano recebido por ${sp.turns ?? 1} turno(s).`
                : `-50% incoming damage for ${sp.turns ?? 1} turn(s).`
              : spellBlurb(sp)[curLang];
            const shMsg = curLang === "pt" ? `Você ativou ${spName} (-${sp.manaCost} MP): ${what}` : `Activated ${spName} (-${sp.manaCost} MP): ${what}`;
            logs = addLog(logs, "system", shMsg);
            spokenSummary = shMsg;
            if (activeMonster) {
              return { ...prev, player: nextPlayer, effects: effectsAfterCast(prev.effects, sp, prev.player, activeMonster.templateId), logs, nextLogId: logId };
            }
            return {
              ...prev,
              player: nextPlayer,
              effects: sp.effect === "prism" ? effectsAfterCast(prev.effects, sp, prev.player) : prev.effects,
              logs,
              nextLogId: logId,
            };
          }

          if (activeMonster) {
            const spellBonus = spellPowerBonus(prev.player, prev.player.equippedWeapon);
            const dmg = withBestiaryBonus(prev.player, activeMonster.templateId, spellHit(prev.effects, sp, activeMonster, randInt(sp.minVal, sp.maxVal), spellBonus, prev.player));
            const nextMhp = Math.max(0, activeMonster.hp - dmg);
            const nextEffects = effectsAfterCast(prev.effects, sp, prev.player, activeMonster.templateId);
            const drained = Math.min(nextPlayer.maxHp - nextPlayer.hp, drainedHealth(sp, dmg, nextPlayer) + madnessHeal(nextPlayer, dmg));
            if (drained > 0) {
              nextPlayer.hp += drained;
              pushFx(nextPlayer.x, nextPlayer.y, `+${drained}`, "#16a34a");
            }
            const light = sharedLight(nextPlayer, sp, dmg);
            if (light > 0) {
              const friend = lightTarget(nextPlayer, playerIdRef.current, partyViewsFromWorld(playerIdRef.current, nextPlayer, prev.profileName, partyRef.current, peersRef.current));
              if (friend) {
                pushFx(friend.x, friend.y, `+${light}`, "#16a34a");
                queueSfx(() => publishMmo({ type: "party_heal", packetId: nextPacketId(), id: playerIdRef.current, healerName: prev.profileName, targetId: friend.id, amount: light, x: friend.x, y: friend.y, updatedAt: Date.now() }));
              } else if (nextPlayer.hp < nextPlayer.maxHp) {
                const gained = Math.min(nextPlayer.maxHp - nextPlayer.hp, light);
                nextPlayer.hp += gained;
                pushFx(nextPlayer.x, nextPlayer.y, `+${gained}`, "#16a34a");
              }
            }
            const tpl = MONSTERS[activeMonster.templateId];
            const mName = curLang === "pt" ? tpl.namePt : tpl.name;
            const element = spellElement(sp);
            const splatColor = element === "physical" ? "#ea580c" : SPLAT_COLORS[element];

            pushFx(activeMonster.x, activeMonster.y, `-${dmg}`, splatColor);
            pushFlash(activeMonster.x, activeMonster.y, splatColor);
            pushCombatFx(spellFxKind(sp), prev.player.x, prev.player.y, activeMonster.x, activeMonster.y);
            markElement(activeMonster.uid, spellElement(sp));

            logs = addLog(
              logs,
              "combat",
              curLang === "pt"
                ? `${spName} (-${sp.manaCost} MP) acertou ${mName} com ${dmg} de dano (HP ${nextMhp}/${activeMonster.maxHp})!`
                : `${spName} (-${sp.manaCost} MP) hit ${mName} for ${dmg} damage (HP ${nextMhp}/${activeMonster.maxHp})!`,
            );

            if (nextMhp === 0) {
              const victory = handleVictory(
                nextPlayer,
                activeMonster,
                prev.monsters,
                prev.quests,
                curLang,
              );
              for (const line of victory.lootLines) {
                logs = addLog(logs, "loot", line);
              }
              spokenSummary = victory.lootLines.join(" ");
              clearCombatTimers();
              queueSfx(() => playVictorySfx(victory.leveledUp));
              if (victory.leveledUp) {
                presentLevelUp(victory.player, victory.fromLevel, victory.toLevel, curLang);
              }
              return {
                ...prev,
                player: victory.player,
                monsters: victory.monsters,
                quests: victory.quests,
                activeMonsterUid: null,
                combatTurn: null,
                effects: effectsAfterFight(prev.effects),
                logs,
                nextLogId: logId,
              };
            }

            const updatedMonsters = prev.monsters.map((m: MapMonster) =>
              m.uid === activeMonster.uid ? { ...m, hp: nextMhp } : m,
            );
            spokenSummary =
              curLang === "pt" ? `${spName} causou ${dmg} em ${mName}.` : `${spName} dealt ${dmg} to ${mName}.`;
            const nextTurn = spendAction(prev.combatTurn ?? startCombatTurn(false, prev.player), "spell");
            if (nextTurn.waitingCounter) scheduleCounterattack(activeMonster.uid, curLang);

            return {
              ...prev,
              player: nextPlayer,
              monsters: updatedMonsters,
              combatTurn: { ...nextTurn, autoAttack: false },
              effects: nextEffects,
              logs,
              nextLogId: logId,
            };
          }
        }

        return prev;
        })(prev);
        gameRef.current = next;
        return next;
      });
      });

      for (const play of sfxQueue) {
        play();
      }
      if (!prevMonsterUid && gameRef.current.activeMonsterUid) {
        playBattleStartSfx();
        setTalkTo(null);
      }
      if (bumped && !gameRef.current.activeMonsterUid) {
        const text = openTalkRef.current(bumped);
        const npc = findNpc(bumped);
        if (!spokenSummary) return text || (curLang === "pt" ? npc?.namePt : npc?.name) || bumped;
      }

      if (spokenSummary) {
        speak(spokenSummary);
      }

      publishMonsterChanges(monstersBefore);

      const turn = gameRef.current.combatTurn;
      if (
        (action.type === "auto_attack" || action.type === "attack") &&
        turn?.autoAttack &&
        turn.actionsLeft > 0 &&
        !turn.waitingCounter &&
        gameRef.current.activeMonsterUid
      ) {
        if (autoAttackTimerRef.current !== null) {
          window.clearTimeout(autoAttackTimerRef.current);
        }
        autoAttackTimerRef.current = window.setTimeout(() => {
          autoAttackTimerRef.current = null;
          if (gameRef.current.combatTurn?.autoAttack && gameRef.current.activeMonsterUid) {
            runActionRef.current({ type: "attack" });
          }
        }, 60);
      }
      return spokenSummary;
    },
    [pushFx, pushFlash, pushCombatFx, presentLevelUp, scheduleCounterattack, speak, publishMonsterChanges],
  );

  const sendWorldChat = useCallback(
    (raw: string): string => {
      const text = raw.trim().slice(0, 140);
      const curLang = langRef.current;
      if (!text) {
        return curLang === "pt" ? "Digite uma mensagem para o chat." : "Type a chat message.";
      }
      if (!onlineEnabledRef.current || mmoStatus !== "online") {
        const msg =
          curLang === "pt"
            ? "Chat mundial indisponível enquanto estiver offline."
            : "World chat is unavailable while offline.";
        speak(msg);
        return msg;
      }
      const player = gameRef.current.player;
      const packet: ChatPacket = {
        type: "chat",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        name: gameRef.current.profileName,
        text,
        x: player.x,
        y: player.y,
        updatedAt: Date.now(),
      };
      seenPacketsRef.current.add(packet.packetId);
      setChatMessages((prev) => [...prev.slice(-39), packet]);
      setChatOpen(true);
      localSpeechRef.current = {
        text: packet.text,
        until: Date.now() + SPEECH_BUBBLE_MS,
        x: packet.x,
        y: packet.y,
      };
      publishMmo(packet);
      return curLang === "pt" ? `Você disse: ${text}` : `You said: ${text}`;
    },
    [mmoStatus, nextPacketId, publishMmo, speak],
  );

  runActionRef.current = runAction;

  const [heldWalk] = useState(() =>
    createHeldWalk((dir, repeat) => {
      if (repeat && document.querySelector(".map-overlay")) return false;
      runActionRef.current({ type: "move", dir, steps: 1, quiet: repeat });
      // A fight takes over the controls: from there on, one press is one step.
      return !gameRef.current.activeMonsterUid && !gameRef.current.player.dead;
    }),
  );
  const walkButton = (dir: Direction, pt: string, en: string) => (
    <button
      type="button"
      className="btn"
      aria-label={lang === "pt" ? pt : en}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        unlockAudio();
        heldWalk.press(dir);
      }}
      onPointerUp={() => heldWalk.release(dir)}
      onPointerLeave={() => heldWalk.release(dir)}
      onPointerCancel={() => heldWalk.release(dir)}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // Pointers already walked; this is the keyboard or a screen reader.
        if (e.detail === 0) runAction({ type: "move", dir, steps: 1 });
      }}
    >
      <PixSvg pix={ARROW} className={`dpad-arrow is-${dir}`} />
    </button>
  );

  const drink = useCallback(
    (restores: "healHp" | "healMana") => runAction({ type: "use_item", itemQuery: quickPotion(gameRef.current.player, restores).item.name }),
    [runAction],
  );

  const onlinePeers = useCallback(() => Object.values(peersRef.current), []);

  const invitePartyByName = useCallback(
    (name: string): string => {
      const curLang = langRef.current;
      const peer = findMemberByName(onlinePeers(), name);
      if (!peer) {
        const msg = curLang === "pt" ? `Nenhum jogador online chamado ${name}.` : `No online player named ${name}.`;
        speak(msg);
        return msg;
      }
      const invited = inviteToParty(
        partyRef.current,
        { fromId: playerIdRef.current, fromName: gameRef.current.profileName, toId: peer.id },
        onlinePeers().map((entry) => entry.id),
      );
      if (!invited.ok) {
        const msg = curLang === "pt" ? "Não foi possível convidar para o grupo." : "Could not invite that player to the party.";
        speak(msg);
        return msg;
      }
      partyRef.current = invited.party;
      setParty(invited.party);
      publishMmo({
        type: "party_invite",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        fromName: gameRef.current.profileName,
        toId: peer.id,
        updatedAt: Date.now(),
      });
      const msg = curLang === "pt" ? `Convite de grupo enviado para ${peer.name}.` : `Party invite sent to ${peer.name}.`;
      speak(msg);
      return msg;
    },
    [nextPacketId, onlinePeers, publishMmo, speak],
  );

  const acceptParty = useCallback((): string => {
    const curLang = langRef.current;
    const invite = partyRef.current.pendingInvite;
    if (!invite) {
      const msg = curLang === "pt" ? "Nenhum convite de grupo pendente." : "No pending party invite.";
      speak(msg);
      return msg;
    }
    const accepted = acceptPartyInvite(partyRef.current, playerIdRef.current);
    partyRef.current = accepted.party;
    setParty(accepted.party);
    publishMmo({
      type: "party_accept",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      toId: invite.fromId,
      memberIds: accepted.memberIds,
      updatedAt: Date.now(),
    });
    const msg = curLang === "pt" ? `Você entrou no grupo de ${invite.fromName}.` : `You joined ${invite.fromName}'s party.`;
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  const declineParty = useCallback((): string => {
    const invite = partyRef.current.pendingInvite;
    const next = declinePartyInvite(partyRef.current);
    partyRef.current = next;
    setParty(next);
    if (invite) {
      publishMmo({
        type: "party_decline",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        toId: invite.fromId,
        updatedAt: Date.now(),
      });
    }
    const msg = langRef.current === "pt" ? "Convite de grupo recusado." : "Party invite declined.";
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  const leaveCurrentParty = useCallback((): string => {
    publishMmo({
      type: "party_leave",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      updatedAt: Date.now(),
    });
    const next = emptyPartyState();
    partyRef.current = next;
    setParty(next);
    const msg = langRef.current === "pt" ? "Você saiu do grupo." : "You left the party.";
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, speak]);

  /** Party spells: who they reach is worked out in coop.ts; here they are paid for, sent and shown. */
  const castPartySpell = useCallback(
    (spellId = "exura_sio", name?: string): string => {
      const curLang = langRef.current;
      const pt = curLang === "pt";
      const def = partySpell(spellId)!;
      const spName = pt ? def.spell.namePt : def.spell.name;
      const state = gameRef.current;
      const refuse = (msg: string) => {
        speak(msg);
        pushGameLog("blocked", msg);
        playBlockedSfx();
        return msg;
      };
      if (state.player.dead) return refuse(pt ? "Você está caído e não pode lançar magias." : "You are down and cannot cast.");
      if (state.hunt) return refuse(pt ? "Você está em uma masmorra AFK. Volte primeiro." : "You are in an AFK dungeon. Come back first.");
      if (!hasLearnedSpell(state.player, spellId)) return refuse(unlearnedSpellMessage(def.spell, state.player, curLang));
      const now = Date.now();
      const readyAt = aidReadyAtRef.current[spellId] ?? 0;
      const turn = state.activeMonsterUid ? (state.combatTurn ?? startCombatTurn(false, state.player)) : null;
      const gate = canSpendAction(turn, "spell");
      if (!gate.ok) {
        return refuse(gate.reason === "spelled"
          ? pt ? "Você já lançou uma magia neste turno." : "You already cast a spell this turn."
          : pt ? "Aguarde o contra-ataque do monstro." : "Wait for the monster counterattack.");
      }
      const members = partyViewsFromWorld(playerIdRef.current, state.player, state.profileName, partyRef.current, peersRef.current);
      const plan = planAid(state.player, playerIdRef.current, state.profileName, members, def, now, readyAt, name, Math.random());
      if (!plan.ok) {
        const seconds = Math.ceil((readyAt - now) / 1000);
        return refuse({
          vocation: pt ? `REGRA BLOQUEADA: ${spName} é de outro tipo de Curandeiro.` : `RULE BLOCKED: ${spName} belongs to another kind of Healer.`,
          mana: pt ? `SEM MANA! ${spName} precisa de ${def.spell.manaCost} MP.` : `NO MANA! ${spName} needs ${def.spell.manaCost} MP.`,
          wait: pt ? `${spName} ainda não está pronta. Espere ${seconds}s.` : `${spName} is not ready. Wait ${seconds}s.`,
          target: pt ? "Nenhum membro do grupo próximo." : "No party member nearby.",
          fallen: pt ? "Ninguém do grupo está caído por perto." : "Nobody in the party has fallen nearby.",
        }[plan.reason]);
      }
      aidReadyAtRef.current[spellId] = now + def.waitMs;
      const trained = trainMagic(plan.player, def.spell.manaCost, curLang);
      if (trained.advanced) playSkillUpSfx();
      let { player } = trained;
      let { effects } = state;
      pushFx(player.x, player.y - 1, POWER_WORDS[spellId], "#ffb03a");
      const fxKind = def.aid === "ward" ? "shield_wave" : def.aid === "bless" ? "level_up" : def.aid === "regen" ? "regen_sparkles" : "heal_sparkles";
      const label = { heal: `+${plan.amount}`, cleanse: `+${plan.amount}`, regen: `+${plan.amount}`, ward: pt ? "PROTEGIDO" : "PROTECTED", bless: pt ? "ABENÇOADO" : "BLESSED", revive: pt ? "DE PÉ!" : "RISE!", prism: `PRISMA ${plan.amount}%` }[def.aid];
      for (const target of plan.targets) {
        pushCombatFx(fxKind, player.x, player.y, target.x, target.y);
        pushFx(target.x, target.y, label, "#16a34a");
        if (target.id === playerIdRef.current) {
          const mine = receiveAid(player, effects, def.aid, plan.amount);
          player = mine.player;
          effects = mine.effects;
          continue;
        }
        const packet = { packetId: nextPacketId(), id: playerIdRef.current, healerName: state.profileName, targetId: target.id, x: target.x, y: target.y, updatedAt: now };
        publishMmo(def.aid === "heal" ? { type: "party_heal", ...packet, amount: Math.max(1, plan.amount) } : { type: "party_aid", ...packet, aid: def.aid, amount: plan.amount });
      }
      const spent = turn ? spendAction(turn, "spell") : null;
      const next: GameState = { ...state, player, effects, combatTurn: spent ? { ...spent, autoAttack: false } : state.combatTurn };
      gameRef.current = next;
      setGame(next);
      for (const line of trained.messages) pushGameLog("system", line);
      if (spent?.waitingCounter && state.activeMonsterUid) scheduleCounterattack(state.activeMonsterUid, curLang);
      playHealSfx();
      const who = plan.targets.map((target) => (target.id === playerIdRef.current ? (pt ? "você" : "you") : target.name)).join(", ");
      const msg = `${spName} → ${who}: ${label} (-${def.spell.manaCost} MP).`;
      pushGameLog("loot", msg);
      speak(pt ? `${spName} em ${who}.` : `${spName} on ${who}.`);
      return msg;
    },
    [nextPacketId, publishMmo, pushCombatFx, pushFx, pushGameLog, scheduleCounterattack, speak],
  );

  /** Giving up costs the key and the loot, so it has to be said twice. */
  const quitAskedRef = useRef(0);
  const askToQuitCrawl = useCallback((): string => {
    const { player, activeMonsterUid } = gameRef.current;
    const costly = player.run?.sealed && player.run.alive.length > 0 && !activeMonsterUid;
    if (costly && Date.now() - quitAskedRef.current > 15_000) {
      quitAskedRef.current = Date.now();
      const msg = langRef.current === "pt" ? "Desistir perde a chave e tudo o que está no baú. Repita para confirmar." : "Giving up loses the key and everything in the chest. Repeat to confirm.";
      speak(msg);
      pushGameLog("system", msg);
      return msg;
    }
    quitAskedRef.current = 0;
    return runActionRef.current({ type: "crawl_quit" });
  }, [pushGameLog, speak]);

  const castExetaRes = useCallback((): string => {
    const curLang = langRef.current;
    if (!hasLearnedSpell(gameRef.current.player, "exeta_res")) {
      const tauntSpell = EXTRA_TRAINER_SPELLS.find((entry) => entry.spell.id === "exeta_res")!.spell;
      const msg = unlearnedSpellMessage(tauntSpell, gameRef.current.player, curLang);
      speak(msg);
      pushGameLog("blocked", msg);
      return msg;
    }
    const result = tryCastExetaRes(gameRef.current.player, Date.now(), lastTauntAtRef.current);
    if (!result.ok) {
      const msg =
        result.reason === "vocation"
          ? curLang === "pt"
            ? "REGRA BLOQUEADA: Exeta Res é exclusiva do Guardião."
            : "RULE BLOCKED: Exeta Res is Guardian-only."
          : result.reason === "cooldown"
            ? curLang === "pt"
              ? "Exeta Res ainda está em recarga."
              : "Exeta Res is still on cooldown."
            : curLang === "pt"
              ? `SEM MANA! Exeta Res precisa de ${TAUNT_MANA_COST} MP.`
              : `NO MANA! Exeta Res needs ${TAUNT_MANA_COST} MP.`;
      speak(msg);
      pushGameLog("blocked", msg);
      return msg;
    }
    lastTauntAtRef.current = Date.now();
    const trainedTaunt = trainMagic(result.player, TAUNT_MANA_COST, curLang);
    if (trainedTaunt.advanced) playSkillUpSfx();
    const next: GameState = { ...gameRef.current, player: trainedTaunt.player };
    gameRef.current = next;
    setGame(next);
    if (trainedTaunt.messages.length > 0) {
      for (const line of trainedTaunt.messages) pushGameLog("system", line);
    }
    tauntsRef.current = applyTaunt(tauntsRef.current, {
      guardianId: playerIdRef.current,
      x: result.player.x,
      y: result.player.y,
      turnsLeft: TAUNT_TURNS,
      radius: TAUNT_RADIUS,
    });
    publishMmo({
      type: "taunt",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      x: result.player.x,
      y: result.player.y,
      radius: TAUNT_RADIUS,
      turns: TAUNT_TURNS,
      updatedAt: Date.now(),
    });
    pushCombatFx("shield_wave", result.player.x, result.player.y, result.player.x, result.player.y, 700);
    pushFx(result.player.x, result.player.y, "EXETA RES", "#f5c542");
    const msg =
      curLang === "pt"
        ? `Você provocou os monstros próximos com Exeta Res (-${TAUNT_MANA_COST} MP).`
        : `You taunted nearby monsters with Exeta Res (-${TAUNT_MANA_COST} MP).`;
    pushGameLog("combat", msg);
    speak(msg);
    return msg;
  }, [nextPacketId, publishMmo, pushCombatFx, pushFx, pushGameLog, speak]);

  const requestTrade = useCallback(
    (name: string): string => {
      const curLang = langRef.current;
      const peer = findMemberByName(onlinePeers(), name);
      if (!peer) {
        const msg = curLang === "pt" ? `Nenhum jogador online chamado ${name}.` : `No online player named ${name}.`;
        speak(msg);
        return msg;
      }
      if (tradeRef.current) {
        const msg = curLang === "pt" ? "Cancele a troca atual primeiro." : "Cancel the current trade first.";
        speak(msg);
        return msg;
      }
      const tradeId = nextPacketId();
      const session = pendingTrade(tradeId, peer.id, peer.name);
      tradeRef.current = session;
      setTrade(session);
      publishMmo({
        type: "trade_request",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        fromName: gameRef.current.profileName,
        toId: peer.id,
        tradeId,
        protocol: TRADE_PROTOCOL,
        updatedAt: Date.now(),
      });
      const msg = curLang === "pt" ? `Pedido de troca enviado para ${peer.name}.` : `Trade request sent to ${peer.name}.`;
      speak(msg);
      return msg;
    },
    [nextPacketId, onlinePeers, publishMmo, speak],
  );

  const acceptTrade = useCallback((): string => {
    const incoming = incomingTrade;
    if (!incoming) {
      const msg = langRef.current === "pt" ? "Nenhum pedido de troca pendente." : "No pending trade request.";
      speak(msg);
      return msg;
    }
    if (tradeRef.current) {
      const msg = langRef.current === "pt" ? "Cancele a troca atual primeiro." : "Cancel the current trade first.";
      speak(msg);
      return msg;
    }
    const session = openTrade(incoming.tradeId, incoming.fromId, incoming.fromName);
    tradeRef.current = session;
    setTrade(session);
    setIncomingTrade(null);
    publishMmo({
      type: "trade_accept",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      toId: incoming.fromId,
      tradeId: incoming.tradeId,
      protocol: TRADE_PROTOCOL,
      updatedAt: Date.now(),
    });
    const msg = langRef.current === "pt" ? `Troca aberta com ${incoming.fromName}.` : `Trade opened with ${incoming.fromName}.`;
    speak(msg);
    return msg;
  }, [incomingTrade, nextPacketId, publishMmo, speak]);

  const cancelCurrentTrade = useCallback((): string => {
    const current = tradeRef.current;
    if (current) {
      publishMmo({
        type: "trade_cancel",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        tradeId: current.tradeId,
        updatedAt: Date.now(),
      });
      if (current.myConfirmed) {
        // The partner may have completed on our confirm. Their confirm or cancel settles it.
        if (!current.cancelling) {
          const next = { ...current, cancelling: true };
          tradeRef.current = next;
          setTrade(next);
          cancelTradeTimerRef.current = window.setTimeout(() => {
            cancelTradeTimerRef.current = null;
            if (tradeRef.current?.tradeId !== current.tradeId) return;
            closeTrade();
            const msg =
              langRef.current === "pt"
                ? `${current.partnerName} não respondeu. Troca encerrada.`
                : `${current.partnerName} did not answer. Trade closed.`;
            pushGameLog("system", msg);
            speak(msg);
          }, TRADE_CANCEL_TIMEOUT_MS);
        }
        const msg =
          langRef.current === "pt"
            ? `Cancelando a troca com ${current.partnerName}...`
            : `Cancelling the trade with ${current.partnerName}...`;
        speak(msg);
        return msg;
      }
    } else if (incomingTrade) {
      publishMmo({
        type: "trade_decline",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        toId: incomingTrade.fromId,
        tradeId: incomingTrade.tradeId,
        updatedAt: Date.now(),
      });
    }
    closeTrade();
    setIncomingTrade(null);
    const msg = langRef.current === "pt" ? "Troca cancelada. Nenhum item foi perdido." : "Trade cancelled. No items were lost.";
    speak(msg);
    return msg;
  }, [closeTrade, incomingTrade, nextPacketId, publishMmo, pushGameLog, speak]);

  const stopAutoWalk = useCallback(() => {
    autoWalkRef.current = null;
    if (autoWalkTimerRef.current !== null) {
      window.clearTimeout(autoWalkTimerRef.current);
      autoWalkTimerRef.current = null;
    }
  }, []);

  const updateLocalTradeOffer = useCallback(
    (itemId: string, delta: number) => {
      const current = tradeRef.current;
      if (!current || current.status !== "open") return;
      const owned = gameRef.current.player.inventory.find((entry) => entry.item.id === itemId)?.qty ?? 0;
      const nextOffer = addOfferStack(current.myOffer, itemId, delta, owned);
      const next = setLocalOffer(current, nextOffer);
      if (next === current) return;
      tradeRef.current = next;
      setTrade(next);
      publishMmo({
        type: "trade_offer",
        packetId: nextPacketId(),
        id: playerIdRef.current,
        tradeId: current.tradeId,
        stacks: next.myOffer.stacks,
        rev: next.myRev,
        updatedAt: Date.now(),
      });
    },
    [nextPacketId, publishMmo],
  );

  const confirmCurrentTrade = useCallback((): string => {
    const current = tradeRef.current;
    if (!current || current.status !== "open") {
      const msg = langRef.current === "pt" ? "Nenhuma troca aberta." : "No open trade.";
      speak(msg);
      return msg;
    }
    if (current.cancelling) {
      return langRef.current === "pt" ? "A troca está sendo cancelada." : "The trade is being cancelled.";
    }
    if (current.myConfirmed) {
      return langRef.current === "pt" ? "Você já confirmou a troca." : "You already confirmed the trade.";
    }
    const reject = (pt: string, en: string): string => {
      const msg = langRef.current === "pt" ? pt : en;
      pushGameLog("blocked", msg);
      speak(msg);
      return msg;
    };
    const state = gameRef.current;
    if (state.player.dead || state.activeMonsterUid || state.hunt) {
      return reject(
        "Termine o combate ou a caça antes de confirmar a troca.",
        "Finish the fight or hunt before confirming the trade.",
      );
    }
    if (!executeTradeSwap(state.player, current.myOffer, current.theirOffer).ok) {
      return reject("Cap ou itens insuficientes para esta troca.", "Not enough Cap or items for this trade.");
    }
    const sent = publishMmo({
      type: "trade_confirm",
      packetId: nextPacketId(),
      id: playerIdRef.current,
      tradeId: current.tradeId,
      senderRev: current.myRev,
      receiverRev: current.theirRev,
      updatedAt: Date.now(),
    });
    if (!sent) {
      return reject("Sem conexão. Confirme de novo quando voltar.", "Offline. Confirm again once reconnected.");
    }
    const next = confirmLocal(current);
    tradeRef.current = next;
    setTrade(next);
    // Inventory stays locked until the trade settles, so close panels that can change it.
    stopAutoWalk();
    setShowAccount(false);
    setShowHunt(false);
    setJourneyTab(null);
    setSkillsTab(null);
    finishTradeIfReady(next);
    const msg = langRef.current === "pt" ? "Você confirmou a troca." : "You confirmed the trade.";
    speak(msg);
    return msg;
  }, [finishTradeIfReady, nextPacketId, publishMmo, pushGameLog, speak, stopAutoWalk]);

  const scheduleAutoWalkStep = useCallback(() => {
    if (autoWalkTimerRef.current !== null) {
      window.clearTimeout(autoWalkTimerRef.current);
    }
    autoWalkTimerRef.current = window.setTimeout(() => {
      autoWalkTimerRef.current = null;
      const walk = autoWalkRef.current;
      if (!walk) return;
      const before = gameRef.current;
      runActionRef.current({ type: "move", dir: walk.dir, steps: 1 });
      const after = gameRef.current;
      const moved = after.player.x !== before.player.x || after.player.y !== before.player.y;
      if (!moved || after.player.dead || after.activeMonsterUid) {
        stopAutoWalk();
        return;
      }
      if (walk.remaining !== null) {
        walk.remaining -= 1;
        if (walk.remaining <= 0) {
          stopAutoWalk();
          return;
        }
      }
      scheduleAutoWalkStep();
    }, 280);
  }, [stopAutoWalk]);

  const openJourney = useCallback((tab: JourneyTab) => {
    setJourneyNotice("");
    setJourneyTab(tab);
  }, []);
  /** Opens the talk and says the most pressing thing the person has to say. */
  const openTalk = (id: NpcId): string => {
    setTalkNotice("");
    setTalkTo(id);
    const text = talkEntries(gameRef.current.player, id, langRef.current)[0]?.text ?? "";
    playUiSfx();
    if (text) speak(text);
    return text;
  };
  openTalkRef.current = openTalk;
  const closeTalk = useCallback(() => setTalkTo(null), []);
  const switchMusic = useCallback((on: boolean) => {
    unlockAudio();
    setMusicEnabledState(on);
    saveMusicPreference(on);
  }, []);
  const closeJourney = useCallback(() => setJourneyTab(null), []);
  const openSkills = useCallback((tab: SkillsTab, notice = "") => {
    setSkillsNotice(notice);
    setSkillsTab(tab);
  }, []);
  const closeSkills = useCallback(() => setSkillsTab(null), []);

  const parseAndExecuteCommand = useCallback(
    (rawInput: string): string => {
      const state = gameRef.current;
      const parsed = parseCommand(rawInput, {
        lang: langRef.current,
        vocation: state.player.vocation,
        branch: state.player.branch,
        inventory: ownedEntries(state.player),
        inCombat: Boolean(state.activeMonsterUid),
        mapOpen: showMapRef.current,
        bagOpen: bagOpenRef.current,
        hudMinimized: hudMinimizedRef.current,
        nearFountain: isNearTile(state.player.x, state.player.y, "fountain"),
        nearMerchant: isNearTile(state.player.x, state.player.y, "merchant"),
        inVillage: getZoneAt(state.player.x, state.player.y) === "village",
      });
      if (!parsed) {
        return langRef.current === "pt" ? "Comando vazio" : "Empty command";
      }
      const curLang = langRef.current;
      if (tradeRef.current?.myConfirmed && !parsed.type.startsWith("trade_") && parsed.type !== "world_chat") {
        const msg = tradeLockedMessage(curLang);
        speak(msg);
        return msg;
      }
      if (parsed.type !== "auto_walk") {
        stopAutoWalk();
      }
      if (parsed.type === "stop_auto") {
        stopAutoWalk();
        if (autoAttackTimerRef.current !== null) {
          window.clearTimeout(autoAttackTimerRef.current);
          autoAttackTimerRef.current = null;
        }
        return runAction({ type: "stop_auto" });
      }
      if (parsed.type === "auto_walk") {
        stopAutoWalk();
        autoWalkRef.current = { dir: parsed.dir, remaining: parsed.steps };
        const before = gameRef.current;
        const outcome = runAction({ type: "move", dir: parsed.dir, steps: 1 });
        const after = gameRef.current;
        const moved = after.player.x !== before.player.x || after.player.y !== before.player.y;
        if (!moved || after.player.dead || after.activeMonsterUid) {
          stopAutoWalk();
          return outcome;
        }
        if (autoWalkRef.current?.remaining !== null && autoWalkRef.current) {
          autoWalkRef.current.remaining -= 1;
          if ((autoWalkRef.current.remaining ?? 0) <= 0) {
            stopAutoWalk();
            return outcome;
          }
        }
        scheduleAutoWalkStep();
        return (
          outcome ||
          (curLang === "pt"
            ? `Correndo para ${parsed.dir === "north" ? "o norte" : parsed.dir === "south" ? "o sul" : parsed.dir === "east" ? "o leste" : "o oeste"}. Diga "para" para parar.`
            : `Running ${parsed.dir}. Say "stop" to halt.`)
        );
      }
      if (parsed.type === "map_close") {
        showMapRef.current = false;
        setShowMap(false);
        const msg = curLang === "pt" ? "Mapa fechado." : "Map closed.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "map_open") {
        showMapRef.current = true;
        setShowMap(true);
        const msg = curLang === "pt" ? "Mapa do mundo aberto." : "World map opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "world_chat") {
        return sendWorldChat(parsed.message);
      }
      if (parsed.type === "party_invite") return invitePartyByName(parsed.name);
      if (parsed.type === "party_accept") return acceptParty();
      if (parsed.type === "party_decline") return declineParty();
      if (parsed.type === "party_leave") return leaveCurrentParty();
      if (parsed.type === "exura_sio") return castPartySpell(parsed.spellId, parsed.name);
      if (parsed.type === "exeta_res") return castExetaRes();
      if (parsed.type === "crawl_quit") return askToQuitCrawl();
      if (parsed.type === "trade_request") return requestTrade(parsed.name);
      if (parsed.type === "trade_accept") return acceptTrade();
      if (parsed.type === "trade_decline" || parsed.type === "trade_cancel") return cancelCurrentTrade();
      if (parsed.type === "trade_confirm") return confirmCurrentTrade();
      if (parsed.type === "music_set") {
        switchMusic(parsed.on);
        return curLang === "pt" ? `Música ${parsed.on ? "ligada" : "desligada"}.` : `Music ${parsed.on ? "on" : "off"}.`;
      }
      if (parsed.type === "npc_talk" || parsed.type === "quest_next") {
        const { player, activeMonsterUid } = gameRef.current;
        const near = npcNear(player.x, player.y);
        const asked = parsed.type === "npc_talk" && parsed.query ? findNpc(parsed.query) : near;
        const pt = curLang === "pt";
        if (activeMonsterUid || !near || !asked || Math.max(Math.abs(asked.x - player.x), Math.abs(asked.y - player.y)) > 1) {
          const who = asked ? (pt ? asked.namePt : asked.name) : pt ? "alguém" : "somebody";
          const msg = pt ? `Chegue perto de ${who} para conversar.` : `Walk up to ${who} to talk.`;
          speak(msg);
          return msg;
        }
        if (parsed.type === "npc_talk") return openTalkRef.current(asked.id) || (pt ? asked.namePt : asked.name);
        const entry = talkEntries(player, asked.id, curLang).find((row) => row.status !== "active");
        if (!entry) return openTalkRef.current(asked.id) || (pt ? asked.namePt : asked.name);
        const outcome = runAction({ type: entry.status === "ready" ? "quest_deliver" : "quest_accept", questId: entry.quest.id });
        setTalkTo(asked.id);
        setTalkNotice(outcome);
        return outcome;
      }
      if (parsed.type === "journey_open") {
        openJourney(parsed.tab);
        const goal = nextGoal(gameRef.current.player, gameRef.current.quests, curLang);
        speak(goal.title);
        return goal.title;
      }
      if (parsed.type === "spell_trainer_open") {
        if (getZoneAt(gameRef.current.player.x, gameRef.current.player.y) !== "village") {
          const msg =
            curLang === "pt"
              ? "O Mestre de Magias só ensina na Vila Segura."
              : "The Spell Trainer only teaches in Safe Village.";
          speak(msg);
          return msg;
        }
        openSkills("spells");
        const lines = listTrainerLines(gameRef.current.player, curLang);
        const msg =
          (curLang === "pt" ? "Mestre de Magias: " : "Spell Trainer: ") + lines.join(" · ");
        speak(msg);
        return msg;
      }
      if (parsed.type === "learn_spell") {
        const result = tryLearnSpell(gameRef.current, parsed.query, curLang);
        gameRef.current = result.state;
        setGame(result.state);
        if (result.ok) openSkills("spells", result.message);
        speak(result.message);
        return result.message;
      }
      if (parsed.type === "skills_open") {
        openSkills("skills");
        const msg = curLang === "pt" ? "Habilidades abertas." : "Skills opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "account_open") {
        setShowAccount(true);
        setAccountDraft(gameRef.current.accountName);
        setProfileDraft(gameRef.current.profileName);
        const msg = curLang === "pt" ? "Conta e personagens abertos." : "Account and characters opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hunt_open") {
        setShowHunt(true);
        const msg = curLang === "pt" ? "Mapa das masmorras aberto." : "Dungeon map opened.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hunt_claim") {
        const claimed = claimHunt(gameRef.current, curLang);
        gameRef.current = claimed.state;
        setGame(claimed.state);
        setShowHunt(true);
        speak(claimed.message);
        return claimed.message;
      }
      if (parsed.type === "voice_minimize") {
        voiceMinimizedRef.current = true;
        setVoiceMinimized(true);
        const msg = curLang === "pt" ? "Painel de voz minimizado." : "Voice panel minimized.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "voice_expand") {
        voiceMinimizedRef.current = false;
        setVoiceMinimized(false);
        const msg = curLang === "pt" ? "Painel de voz expandido." : "Voice panel expanded.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hud_minimize" || parsed.type === "bag_close") {
        hudMinimizedRef.current = true;
        setHudMinimized(true);
        const msg = curLang === "pt" ? "Painel de itens minimizado." : "Item panel minimized.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "hud_expand" || parsed.type === "bag_open") {
        hudMinimizedRef.current = false;
        setHudMinimized(false);
        bagOpenRef.current = true;
        setBagOpen(true);
        setHudContainer("bag");
        const msg = curLang === "pt" ? "Painel de itens expandido." : "Item panel expanded.";
        speak(msg);
        return msg;
      }
      if (parsed.type === "bag_toggle") {
        if (hudMinimizedRef.current) {
          hudMinimizedRef.current = false;
          setHudMinimized(false);
          bagOpenRef.current = true;
          setBagOpen(true);
          setHudContainer("bag");
          const msg = curLang === "pt" ? "Painel de itens expandido." : "Item panel expanded.";
          speak(msg);
          return msg;
        }
        const nextOpen = !bagOpenRef.current;
        bagOpenRef.current = nextOpen;
        setBagOpen(nextOpen);
        if (nextOpen) setHudContainer("bag");
        const msg = nextOpen
          ? curLang === "pt"
            ? "Bolsa aberta."
            : "Bag opened."
          : curLang === "pt"
            ? "Bolsa fechada."
            : "Bag closed.";
        speak(msg);
        return msg;
      }
      const revealDepot = () => {
        hudMinimizedRef.current = false;
        setHudMinimized(false);
        setHudContainer("depot");
        setBagOpen(true);
        bagOpenRef.current = true;
      };
      if (parsed.type === "depot_open") {
        if (getZoneAt(state.player.x, state.player.y) !== "village") {
          const blocked = runAction({
            type: "blocked",
            reason:
              curLang === "pt"
                ? "REGRA BLOQUEADA: O Depot só pode ser usado dentro da cidade (Vila Segura)."
                : "RULE BLOCKED: The Depot can only be used inside the city (Safe Village).",
          });
          return blocked;
        }
        revealDepot();
        const msg = curLang === "pt" ? "Depot da cidade aberto." : "City Depot opened.";
        speak(msg);
        return msg;
      }
      if (
        parsed.type === "depot_deposit" ||
        parsed.type === "depot_withdraw" ||
        parsed.type === "depot_deposit_coins" ||
        parsed.type === "depot_withdraw_coins" ||
        parsed.type === "depot_deposit_all"
      ) {
        const outcome = runAction(parsed);
        if (getZoneAt(gameRef.current.player.x, gameRef.current.player.y) === "village" && !/BLOQUEAD|BLOCKED/i.test(outcome)) {
          revealDepot();
        }
        return outcome;
      }
      const outcome = runAction(parsed);
      if (outcome) return outcome;
      if (parsed.type === "blocked") return parsed.reason;
      playBlockedSfx();
      return curLang === "pt" ? "Comando não reconhecido" : "Unrecognized command";
    },
    [
      runAction,
      scheduleAutoWalkStep,
      speak,
      stopAutoWalk,
      sendWorldChat,
      invitePartyByName,
      acceptParty,
      declineParty,
      leaveCurrentParty,
      castPartySpell,
      castExetaRes,
      askToQuitCrawl,
      requestTrade,
      acceptTrade,
      cancelCurrentTrade,
      confirmCurrentTrade,
    ],
  );

  parseAndExecuteCommandRef.current = parseAndExecuteCommand;

  const dispatchHeardCommand = useCallback((heard: string) => {
    const outcome = parseAndExecuteCommandRef.current(heard);
    setLastHeard(heard);
    setVoiceStatus(describeParsedOutcome(heard, outcome, langRef.current));
  }, []);

  const commandDebounceMs = useCallback((tail: string): number | null => {
    const state = gameRef.current;
    const ctx = {
      lang: langRef.current,
      vocation: state.player.vocation,
      branch: state.player.branch,
      inventory: ownedEntries(state.player),
      inCombat: Boolean(state.activeMonsterUid),
      mapOpen: showMapRef.current,
      bagOpen: bagOpenRef.current,
      hudMinimized: hudMinimizedRef.current,
      nearFountain: isNearTile(state.player.x, state.player.y, "fountain"),
      nearMerchant: isNearTile(state.player.x, state.player.y, "merchant"),
      inVillage: getZoneAt(state.player.x, state.player.y) === "village",
    };
    const parsed = parseCommand(tail, ctx);
    if (!parsed || parsed.type === "blocked") return null;
    // "Flama" may be the start of "Flama Gran": give whoever knows it time to finish.
    if (parsed.type === "spell") {
      const known = trainerCatalogFor(state.player).map((entry) => entry.spell).filter((spell) => hasLearnedSpell(state.player, spell.id));
      return hasLongerPower(known, parsed.spell.id) ? 800 : 350;
    }
    const norm = normalizeText(tail);
    const numbered = parseNumberedOption(norm);
    if (numbered && numbered.steps === 1 && !/\b(passos?|steps?)\b/.test(norm)) {
      return 350;
    }
    if (
      parsed.type === "attack" ||
      parsed.type === "flee" ||
      parsed.type === "recall" ||
      parsed.type === "crawl_enter" ||
      parsed.type === "use_item" ||
      parsed.type === "map_open" ||
      parsed.type === "map_close" ||
      parsed.type === "bag_open" ||
      parsed.type === "bag_close" ||
      parsed.type === "bag_toggle" ||
      parsed.type === "hud_minimize" ||
      parsed.type === "hud_expand" ||
      parsed.type === "voice_minimize" ||
      parsed.type === "voice_expand" ||
      parsed.type === "depot_open" ||
      parsed.type === "depot_deposit" ||
      parsed.type === "depot_withdraw" ||
      parsed.type === "depot_deposit_coins" ||
      parsed.type === "depot_withdraw_coins" ||
      parsed.type === "depot_deposit_all" ||
      parsed.type === "equip_item" ||
      parsed.type === "unequip_item" ||
      parsed.type === "recover_gravestone" ||
      parsed.type === "kaitar" ||
      parsed.type === "auto_attack" ||
      parsed.type === "stop_auto" ||
      parsed.type === "auto_walk" ||
      parsed.type === "end_turn"
    ) {
      return 350;
    }
    if (parsed.type === "exura_sio") return 800;
    if (parsed.type === "move") return 550;
    return 350;
  }, []);

  const consumeCurrentTail = useCallback(
    (mode: "execute" | "reject") => {
      const full = latestFullTranscriptRef.current;
      const tail = speechCursorRef.current.observe(full) || latestTailRef.current;
      if (!tail) return;
      speechCursorRef.current.consume(full);
      latestTailRef.current = "";
      if (mode === "execute") {
        dispatchHeardCommand(tail);
        return;
      }
      setLastHeard(tail);
      setVoiceStatus(
        langRef.current === "pt" ? `Não reconhecido: "${tail}"` : `Unrecognized: "${tail}"`,
      );
    },
    [dispatchHeardCommand],
  );

  const stopListening = useCallback(() => {
    clearSilenceTimer();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Recognition may already be idle
    }
    setListening(false);
    setInterimHeard("");
  }, [clearSilenceTimer]);

  const stopHandsFree = useCallback(() => {
    userStoppedMicRef.current = true;
    handsFreeRef.current = false;
    setHandsFree(false);
    needsMicTapRef.current = false;
    setNeedsMicTap(false);
    clearRestartTimer();
    stopListening();
  }, [clearRestartTimer, stopListening]);

  const pauseGameMicForDiagnostic = useCallback(() => {
    diagnosticOpenRef.current = true;
    clearSilenceTimer();
    clearRestartTimer();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Recognition may already be idle
    }
    setListening(false);
    setInterimHeard("");
  }, [clearRestartTimer, clearSilenceTimer]);

  // iOS Safari: start webkitSpeechRecognition synchronously inside the tap handler.
  // Do not await getUserMedia first — that loses the user-gesture and can contend for the mic.
  const startGameMic = useCallback(
    (fromUserGesture = false) => {
      if (!gameRef.current.started) return;
      if (diagnosticOpenRef.current || speakingRef.current) return;

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setMicNote(
          langRef.current === "pt"
            ? "Este navegador não suporta reconhecimento de voz. Use o campo de comando ou o ditado do teclado."
            : "This browser does not support speech recognition. Use the command box or keyboard dictation.",
        );
        return;
      }

      userStoppedMicRef.current = false;
      handsFreeRef.current = true;
      setHandsFree(true);
      needsMicTapRef.current = false;
      setNeedsMicTap(false);
      pausedForSpeechRef.current = false;
      if (fromUserGesture) {
        quietRestartTriedRef.current = false;
      }
      speechCursorRef.current.reset();
      latestFullTranscriptRef.current = "";
      latestTailRef.current = "";

      try {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        try {
          recognitionRef.current?.abort();
        } catch {
          // Previous session may already be idle
        }
        const rec = new Ctor();
        rec.lang = langRef.current === "pt" ? "pt-BR" : "en-US";
        rec.interimResults = true;
        rec.continuous = true;
        rec.maxAlternatives = SPEECH_GUESSES;
        clearSilenceTimer();

        const scheduleTailDecision = (latestIsFinal: boolean) => {
          const tail = latestTailRef.current;
          if (!tail) return;
          clearSilenceTimer();
          const actionableDelay = commandDebounceMs(tail);
          if (latestIsFinal && actionableDelay !== null) {
            consumeCurrentTail("execute");
            return;
          }
          const delay = actionableDelay ?? 1100;
          silenceTimerRef.current = window.setTimeout(() => {
            silenceTimerRef.current = null;
            const currentTail = speechCursorRef.current.observe(latestFullTranscriptRef.current);
            latestTailRef.current = currentTail;
            if (!currentTail) return;
            if (commandDebounceMs(currentTail) !== null) {
              consumeCurrentTail("execute");
            } else {
              consumeCurrentTail("reject");
            }
          }, delay);
        };

        rec.onstart = () => {
          setListening(true);
          setMicNote("");
          needsMicTapRef.current = false;
          setNeedsMicTap(false);
        };

        rec.onresult = (e) => {
          const { full, latestIsFinal } = buildContinuousTranscript(e);
          if (!full) return;
          latestFullTranscriptRef.current = full;
          const tail = speechCursorRef.current.observe(full);
          latestTailRef.current = tail;
          setInterimHeard(tail || full);
          if (tail) setLastHeard(tail);
          scheduleTailDecision(latestIsFinal);
        };

        rec.onerror = (e) => {
          clearSilenceTimer();
          const permissionBlocked =
            e.error === "not-allowed" ||
            e.error === "service-not-allowed" ||
            e.error === "NotAllowedError";
          if (permissionBlocked || e.error === "audio-capture") {
            clearRestartTimer();
            setListening(false);
            setInterimHeard("");
            const message = speechErrorMessage(e.error, langRef.current);
            if (!fromUserGesture && handsFreeRef.current) {
              needsMicTapRef.current = true;
              setNeedsMicTap(true);
              setMicNote(
                langRef.current === "pt"
                  ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
                  : "Safari paused the microphone — tap once to continue",
              );
              return;
            }
            handsFreeRef.current = false;
            setHandsFree(false);
            needsMicTapRef.current = false;
            setNeedsMicTap(false);
            if (message) setMicNote(message);
            return;
          }
          if (e.error === "aborted" || e.error === "no-speech") {
            return;
          }
          const message = speechErrorMessage(e.error, langRef.current);
          if (message) setMicNote(message);
        };

        rec.onend = () => {
          resumeAudioContext();
          clearSilenceTimer();
          setListening(false);
          setInterimHeard("");
          if (
            !handsFreeRef.current ||
            needsMicTapRef.current ||
            userStoppedMicRef.current ||
            diagnosticOpenRef.current
          ) {
            return;
          }
          if (!quietRestartTriedRef.current) {
            quietRestartTriedRef.current = true;
            startGameMicRef.current(false);
            return;
          }
          needsMicTapRef.current = true;
          setNeedsMicTap(true);
          setMicNote(
            langRef.current === "pt"
              ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
              : "Safari paused the microphone — tap once to continue",
          );
        };

        recognitionRef.current = rec;
        setMicNote("");
        setInterimHeard("");
        setListening(true);
        rec.start();
        resumeAudioContext();
      } catch (err) {
        setListening(false);
        const name = err instanceof Error ? err.name : "";
        if (name === "InvalidStateError" && recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // ignore
          }
        }
        if (!fromUserGesture && handsFreeRef.current) {
          needsMicTapRef.current = true;
          setNeedsMicTap(true);
          setMicNote(
            langRef.current === "pt"
              ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
              : "Safari paused the microphone — tap once to continue",
          );
          return;
        }
        handsFreeRef.current = false;
        setHandsFree(false);
        setMicNote(
          langRef.current === "pt"
            ? "Não foi possível iniciar o microfone. Toque em Ativar Voz de novo."
            : "Could not start the microphone. Tap Start Hands-Free Voice again.",
        );
      }
    },
    [clearSilenceTimer, commandDebounceMs, consumeCurrentTail],
  );

  startGameMicRef.current = startGameMic;

  const resumeMicFromDiagnostic = useCallback(
    (micAuthorized: boolean) => {
      diagnosticOpenRef.current = false;
      if ((micAuthorized || handsFreeRef.current) && !needsMicTapRef.current) {
        startGameMic(true);
      }
    },
    [startGameMic],
  );

  const toggleMic = useCallback(() => {
    unlockAudio();
    if (needsMicTap) {
      startGameMic(true);
      return;
    }
    if (handsFreeRef.current || listening) {
      stopHandsFree();
      return;
    }
    startGameMic(true);
  }, [listening, needsMicTap, startGameMic, stopHandsFree]);

  useEffect(() => {
    if (!game.started) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector(".journey-overlay")) return;
      const dir = WALK_KEYS[e.key.toLowerCase()];
      if (dir) {
        e.preventDefault();
        if (!e.repeat) heldWalk.press(dir);
      } else if (!e.repeat && !document.querySelector(".map-overlay")) {
        const { player } = gameRef.current;
        const spell = BRANCHES[player.branch].spells[SPELL_KEYS.indexOf(e.key.toLowerCase())];
        if (spell) {
          if (hasLearnedSpell(player, spell.id)) runAction({ type: "spell", spell });
          return;
        }
        const hotkeys: Record<string, () => void> = {
          "1": () => runAction({ type: "attack" }),
          "2": () => runAction({ type: "spell", spell: STARTER_SPELL }),
          "5": () => drink("healHp"),
          "6": () => drink("healMana"),
          "7": () => runAction({ type: "flee" }),
          "8": () => runAction({ type: "use_item", itemQuery: "torch" }),
          j: () => openJourney("story"),
          l: () => {
            const npc = npcNear(player.x, player.y);
            if (npc) openTalkRef.current(npc.id);
          },
          b: () => openJourney("bestiary"),
          m: () => setShowMap(true),
          k: () => openSkills("skills"),
        };
        hotkeys[e.key.toLowerCase()]?.();
      }
    };
    const onKeyUp = (e: globalThis.KeyboardEvent) => {
      const dir = WALK_KEYS[e.key.toLowerCase()];
      if (dir) heldWalk.release(dir);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", heldWalk.stop);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", heldWalk.stop);
    };
  }, [game.started, heldWalk, openJourney, runAction]);
  useEffect(() => heldWalk.stop, [heldWalk]);

  useEffect(() => {
    if (!game.started) return;
    let rafId = 0;

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const next = renderWorld(
            ctx,
            gameRef.current,
            langRef.current,
            now,
            flashRef.current,
            fxRef.current,
            combatFxRef.current,
            Object.values(peersRef.current),
            localSpeechRef.current,
            partyRef.current.memberIds,
          );
          flashRef.current = next.flashes;
          fxRef.current = next.fxList;
          combatFxRef.current = next.combatFx;
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [game.started]);

  const intent = foeIntent(game.effects, lang);
  const voc = VOCATIONS[game.player.vocation];
  const branch = BRANCHES[game.player.branch];
  const activeMonster = game.activeMonsterUid
    ? (game.monsters.find((m: MapMonster) => m.uid === game.activeMonsterUid) ?? null)
    : null;
  const activeMonsterTpl = activeMonster ? MONSTERS[activeMonster.templateId] : null;
  const currentZone = getZoneAt(game.player.x, game.player.y);
  const inVillage = currentZone === "village";
  const light = activeLight(game.player, Date.now());

  useEffect(() => {
    if (!inVillage && hudContainer === "depot") {
      setHudContainer("bag");
    }
  }, [inVillage, hudContainer]);

  if (!game.started) {
    const vocList: VocationDef[] = [
      VOCATIONS.knight,
      VOCATIONS.mage,
      VOCATIONS.healer,
      VOCATIONS.archer,
    ];

    const enterGame = (fresh: GameState) => {
      unlockAudio();
      clearCombatTimers();
      for (const timerId of respawnTimersRef.current) {
        window.clearTimeout(timerId);
      }
      respawnTimersRef.current = [];
      exploreStepsRef.current = 0;
      gameRef.current = fresh;
      setGame(fresh);
      setBagOpen(true);
      bagOpenRef.current = true;
      setHudContainer("bag");
      setHudSelection(null);
      speak(fresh.logs[0]?.text ?? "");
    };

    const startNamed = (vocation: VocationId, branchId: BranchId) => {
      const result = createNamedCharacter(gameRef.current, {
        name: starterName,
        vocation,
        branch: branchId,
        lang,
      });
      if (!result.ok) {
        setStarterError(result.message);
        speak(result.message);
        return;
      }
      setStarterError("");
      setShowCreateForm(false);
      enterGame(result.state);
    };

    const profiles = listProfiles();
    const screenMode = rosterScreenMode(profiles.length, showCreateForm);

    return (
      <div className="app-shell">
        <div>
          <h1 className="title">
            <TitleScene tagline={lang === "pt" ? "Sua voz é a sua arma" : "Your voice is your weapon"} />
          </h1>
          <p className="caption">
            {TEST_ALLOW_VOCATION_SWITCH
              ? lang === "pt"
                ? "Escolha uma vocação e uma especialização. No Modo Teste, troque de vocação na Vila Segura."
                : "Pick a vocation and a specialization. In Test Mode, switch vocations inside Safe Village."
              : lang === "pt"
                ? "Escolha uma vocação e uma especialização. A vocação fica permanente. Para outra classe, crie outro personagem em Conta."
                : "Pick a vocation and a specialization. The vocation stays permanent. Create another character in Account to play another class."}
          </p>
        </div>
        <div className="row-end picker-tools">
          <VoiceDiagnostic
            lang={lang}
            onBeforeMicTest={pauseGameMicForDiagnostic}
            onCloseAndStartMic={resumeMicFromDiagnostic}
          />
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => setLang((l: Lang) => (l === "pt" ? "en" : "pt"))}
          >
            {lang === "pt" ? "Idioma: PT-BR" : "Language: EN"}
          </button>
        </div>

        {screenMode === "roster" ? (
          <div className="character-roster" data-testid="character-roster">
            {profiles.map((profile) => (
              <div key={profile.id} className="roster-card" data-testid={`roster-${profile.id}`}>
                <div>
                  <strong>{profile.name}</strong>
                  <div className="roster-badge">
                    {lang === "pt" ? VOCATIONS[profile.vocation].namePt : VOCATIONS[profile.vocation].name} ·{" "}
                    {lang === "pt" ? BRANCHES[profile.branch].namePt : BRANCHES[profile.branch].name}
                  </div>
                  <div className="faint">Nv.{profile.level}</div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid={`play-${profile.id}`}
                  onClick={() => {
                    const result = playSavedProfile(profile.id, lang);
                    if (result.ok && result.state) enterGame(result.state);
                  }}
                >
                  {lang === "pt" ? "Jogar" : "Play"}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-primary"
              data-testid="create-character-toggle"
              onClick={() => setShowCreateForm(true)}
            >
              {lang === "pt" ? "+ Criar Novo Personagem" : "+ Create New Character"}
            </button>
          </div>
        ) : (
          <div className="character-create" data-testid="character-create">
            <label className="account-field">
              {lang === "pt" ? "Nome do personagem" : "Character name"}
              <input
                className="cmd-input"
                data-testid="character-name-input"
                value={starterName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setStarterName(e.target.value);
                  setStarterError("");
                }}
                placeholder={lang === "pt" ? "Digite um nome" : "Enter a name"}
              />
            </label>
            {starterError ? (
              <div className="create-error" data-testid="character-name-error">
                {starterError}
              </div>
            ) : null}
            {profiles.length > 0 ? (
              <button type="button" className="btn" onClick={() => setShowCreateForm(false)}>
                {lang === "pt" ? "Voltar ao roster" : "Back to roster"}
              </button>
            ) : null}
            <div className="voc-grid">
              {vocList.map((v: VocationDef) => (
                <div key={v.id} className="voc-card">
                  <div>
                    <CharacterPortrait equipment={createStarterEquipment(v)} />
                    <div className="voc-name">
                      <PixelText text={lang === "pt" ? v.namePt : v.name} />
                    </div>
                    <div className="muted">
                      HP {v.maxHp} · MP {v.maxMana}
                    </div>
                    <div className="faint">{lang === "pt" ? v.summaryPt : v.summary}</div>
                  </div>
                  <div className="branch-list">
                    {v.branches.map((branchId) => {
                      const spec = BRANCHES[branchId];
                      return (
                        <button
                          key={branchId}
                          type="button"
                          className={`btn btn-primary btn-play branch-play${starterBranch === branchId ? " is-active" : ""}`}
                          data-testid={`start-${branchId}`}
                          onClick={() => {
                            setStarterBranch(branchId);
                            startNamed(v.id, branchId);
                          }}
                        >
                          <span>{lang === "pt" ? spec.namePt : spec.name}</span>
                          <span className="faint">
                            {lang === "pt" ? spec.starterWeapon.namePt : spec.starterWeapon.name}
                            {" · "}
                            {spec.spells
                              .slice(0, 2)
                              .map((s) => `${lang === "pt" ? s.namePt : s.name}`)
                              .join(" / ")}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const hpPct = Math.round((game.player.hp / game.player.maxHp) * 100);
  const mpPct = Math.round((game.player.mana / game.player.maxMana) * 100);
  const xpPct = Math.round((game.player.xp / game.player.nextXp) * 100);

  return (
    <div className={`app-shell game-shell${hudMinimized && voiceMinimized ? " app-shell-compact" : ""}`}>
      <div className="header-bar">
        <div className="header-info">
          <div className="header-title">
            {game.profileName} · {lang === "pt" ? voc.namePt : voc.name} · {lang === "pt" ? branch.namePt : branch.name} Lv.
            {game.player.level}
          </div>
          <div className="muted">
            {getZoneName(currentZone, lang)} · {skyName(Date.now(), lang)} ·{" "}
            {game.player.equippedWeapon
              ? lang === "pt"
                ? game.player.equippedWeapon.namePt
                : game.player.equippedWeapon.name
              : lang === "pt"
                ? "Mãos"
                : "Fists"}
            {game.player.equippedRing
              ? ` · ${lang === "pt" ? game.player.equippedRing.namePt : game.player.equippedRing.name}`
              : ""}
            {" · "}
            {goldFromStacks(game.player.inventory)}g
          </div>
        </div>

        <div className="header-actions">
          <button type="button" className="btn btn-compact" onClick={() => setShowMap((v) => !v)}>
            {lang === "pt" ? "Mapa" : "Map"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-chat-toggle"
            onClick={() => setChatOpen((value) => !value)}
          >
            Chat
          </button>
          <button
            type="button"
            className={`btn btn-compact${showMenu ? " is-active" : ""}`}
            data-testid="menu-toggle"
            aria-expanded={showMenu}
            onClick={() => setShowMenu((open) => !open)}
          >
            <span className={`status-dot is-${mmoStatus}`} />
            Menu
          </button>
        </div>
      </div>

      {showMenu ? (
        <div className="game-menu" data-testid="mmo-bar">
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              setAccountDraft(game.accountName);
              setProfileDraft(game.profileName);
              setShowAccount(true);
            }}
          >
            {lang === "pt" ? "Conta" : "Account"}
          </button>
          <button type="button" className="btn btn-compact" onClick={() => setShowHunt(true)}>
            {lang === "pt" ? "Masmorras AFK" : "AFK Dungeons"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => setLang((l: Lang) => (l === "pt" ? "en" : "pt"))}
          >
            {lang === "pt" ? "PT-BR" : "EN"}
          </button>
          <button type="button" className="btn btn-compact" onClick={() => setTtsEnabled((v) => !v)}>
            {ttsEnabled
              ? lang === "pt"
                ? "Narrador: ON"
                : "Narrator: ON"
              : lang === "pt"
                ? "Narrador: OFF"
                : "Narrator: OFF"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            onClick={() => {
              unlockAudio();
              setSfxEnabledState((v) => {
                const next = !v;
                setSfxEnabled(next);
                return next;
              });
            }}
          >
            {sfxEnabled ? "SFX: ON" : "SFX: OFF"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="music-toggle" onClick={() => switchMusic(!musicEnabled)}>
            {lang === "pt" ? "Música" : "Music"}: {musicEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            className="btn btn-compact mmo-status"
            data-testid="mmo-status"
            onClick={() => setOnlineEnabled((value) => !value)}
          >
            <span className={`status-dot is-${mmoStatus}`} />
            {mmoStatus === "online"
              ? "Online"
              : mmoStatus === "connecting"
                ? lang === "pt"
                  ? "Conectando..."
                  : "Connecting..."
                : "Offline"}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-world"
            onClick={() => {
              setWorldDraft(worldId);
              setShowWorldPicker(true);
            }}
          >
            {worldId}
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-online-count"
            onClick={() => setShowOnlineList((value) => !value)}
          >
            Online ({1 + Object.keys(peers).length})
          </button>
          <button
            type="button"
            className="btn btn-compact"
            data-testid="mmo-invite"
            onClick={async () => {
              const url = inviteUrlForWorld(worldId);
              try {
                await navigator.clipboard.writeText(url);
                setInviteToast(lang === "pt" ? "Convite copiado!" : "Invite copied!");
              } catch {
                setInviteToast(url);
              }
              window.setTimeout(() => setInviteToast(""), 2200);
            }}
          >
            {lang === "pt" ? "Convidar" : "Invite"}
          </button>
        </div>
      ) : null}
      {inviteToast ? <div className="mmo-toast">{inviteToast}</div> : null}
      {showOnlineList ? (
        <div className="mmo-drawer" data-testid="mmo-online-list">
          <div className="mmo-peer">
            {game.profileName} · {lang === "pt" ? voc.namePt : voc.name} · Lv.{game.player.level} · ({game.player.x}, {game.player.y})
          </div>
          {Object.values(peers).map((peer) => (
            <div key={peer.id} className="mmo-peer">
              <div>
                {peer.name} · {lang === "pt" ? VOCATIONS[peer.vocation].namePt : VOCATIONS[peer.vocation].name} · Lv.{peer.level} · ({peer.x}, {peer.y})
              </div>
              <div className="mmo-peer-actions">
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`party-invite-${peer.id}`}
                  onClick={() => invitePartyByName(peer.name)}
                >
                  {lang === "pt" ? "Grupo" : "Party"}
                </button>
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`trade-invite-${peer.id}`}
                  onClick={() => requestTrade(peer.name)}
                >
                  {lang === "pt" ? "Trocar" : "Trade"}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {party.pendingInvite && party.pendingInvite.toId === playerIdRef.current ? (
        <div className="party-toast" data-testid="party-invite-toast">
          <span>
            {lang === "pt"
              ? `${party.pendingInvite.fromName} convidou você para o grupo.`
              : `${party.pendingInvite.fromName} invited you to the party.`}
          </span>
          <button type="button" className="btn btn-compact" data-testid="party-accept" onClick={() => acceptParty()}>
            {lang === "pt" ? "Aceitar" : "Accept"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="party-decline" onClick={() => declineParty()}>
            {lang === "pt" ? "Recusar" : "Decline"}
          </button>
        </div>
      ) : null}
      {incomingTrade ? (
        <div className="party-toast" data-testid="trade-invite-toast">
          <span>
            {lang === "pt" ? `${incomingTrade.fromName} quer trocar com você.` : `${incomingTrade.fromName} wants to trade.`}
          </span>
          <button type="button" className="btn btn-compact" data-testid="trade-accept" onClick={() => acceptTrade()}>
            {lang === "pt" ? "Aceitar" : "Accept"}
          </button>
          <button type="button" className="btn btn-compact" data-testid="trade-decline" onClick={() => cancelCurrentTrade()}>
            {lang === "pt" ? "Recusar" : "Decline"}
          </button>
        </div>
      ) : null}
      {party.memberIds.length >= 2 ? (
        <div className="party-hud" data-testid="party-hud">
          {partyViewsFromWorld(playerIdRef.current, game.player, game.profileName, party, peers).map((member) => (
            <div key={member.id} className="party-member" data-testid={`party-member-${member.id}`}>
              <span>
                <SkillIcon skillId={member.vocation === "knight" ? "shielding" : member.vocation === "archer" ? "distance" : "magic"} />{" "}
                {member.name}
              </span>
              <div className="party-hp">
                <div className="party-hp-fill" style={{ width: `${Math.max(0, Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100))}%` }} />
              </div>
              {canCastExuraSio(game.player) && member.id !== playerIdRef.current ? (
                <button
                  type="button"
                  className="btn btn-compact"
                  data-testid={`party-sio-${member.id}`}
                  onClick={() => castPartySpell("exura_sio", member.name)}
                >
                  <SpellIcon spellId="exura_sio" size={16} /> {POWER_WORDS.exura_sio}
                </button>
              ) : null}
            </div>
          ))}
          <button type="button" className="btn btn-compact" data-testid="party-leave" onClick={() => leaveCurrentParty()}>
            {lang === "pt" ? "Sair do Grupo" : "Leave Party"}
          </button>
        </div>
      ) : null}
      {trade ? (
        <div className="map-overlay">
          <div className="map-modal trade-modal" data-testid="trade-modal">
            <div className="map-head">
              <PixelText text={lang === "pt" ? "Troca Segura" : "Safe Trade"} />
              <button type="button" className="btn btn-compact" data-testid="trade-cancel" disabled={trade.cancelling} onClick={() => cancelCurrentTrade()}>
                {trade.cancelling ? (lang === "pt" ? "Cancelando..." : "Cancelling...") : lang === "pt" ? "Cancelar" : "Cancel"}
              </button>
            </div>
            <div className="trade-cols">
              <div>
                <strong>{lang === "pt" ? "Sua oferta" : "Your offer"}</strong>
                {trade.myOffer.stacks.length === 0 ? <div className="faint">{lang === "pt" ? "Nada ainda." : "Nothing yet."}</div> : null}
                {trade.myOffer.stacks.map((stack) => (
                  <div key={stack.itemId} className="trade-line">
                    {(lang === "pt" ? ITEMS[stack.itemId]?.namePt : ITEMS[stack.itemId]?.name) ?? stack.itemId} x{stack.qty}
                  </div>
                ))}
                <div className="faint">{trade.myConfirmed ? (lang === "pt" ? "Você confirmou." : "You confirmed.") : lang === "pt" ? "Aguardando sua confirmação." : "Waiting for your confirm."}</div>
              </div>
              <div>
                <strong>{lang === "pt" ? "Oferta do amigo" : "Friend's offer"}</strong>
                {trade.theirOffer.stacks.length === 0 ? <div className="faint">{lang === "pt" ? "Nada ainda." : "Nothing yet."}</div> : null}
                {trade.theirOffer.stacks.map((stack) => (
                  <div key={stack.itemId} className="trade-line">
                    {(lang === "pt" ? ITEMS[stack.itemId]?.namePt : ITEMS[stack.itemId]?.name) ?? stack.itemId} x{stack.qty}
                  </div>
                ))}
                <div className="faint">{trade.theirConfirmed ? (lang === "pt" ? "Amigo confirmou." : "Friend confirmed.") : lang === "pt" ? "Aguardando o amigo." : "Waiting for friend."}</div>
              </div>
            </div>
            {trade.status === "open" ? (
              <div className="trade-bag">
                {game.player.inventory.map((entry) => (
                  <button
                    key={entry.item.id}
                    type="button"
                    className="btn btn-compact"
                    data-testid={`trade-add-${entry.item.id}`}
                    disabled={trade.myConfirmed || trade.cancelling}
                    onClick={() => updateLocalTradeOffer(entry.item.id, 1)}
                  >
                    + {lang === "pt" ? entry.item.namePt : entry.item.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="faint">{lang === "pt" ? "Aguardando o amigo aceitar..." : "Waiting for friend to accept..."}</div>
            )}
            <button
              type="button"
              className="btn btn-primary"
              data-testid="trade-confirm"
              disabled={trade.status !== "open" || trade.myConfirmed || trade.cancelling}
              onClick={() => confirmCurrentTrade()}
            >
              {lang === "pt" ? "Confirmar Troca" : "Confirm Trade"}
            </button>
          </div>
        </div>
      ) : null}
      {chatOpen ? (
        <div className="mmo-chat" data-testid="mmo-chat">
          <div className="mmo-chat-log" data-testid="mmo-chat-log">
            {chatMessages.length === 0 ? (
              <div className="faint">{lang === "pt" ? "Nenhuma mensagem ainda." : "No messages yet."}</div>
            ) : (
              chatMessages.map((entry) => (
                <div key={entry.id} className="mmo-chat-line">
                  <strong>{entry.name}:</strong> {entry.text}
                </div>
              ))
            )}
          </div>
          <div className="cmd-row">
            <input
              className="cmd-input"
              data-testid="mmo-chat-input"
              value={chatDraft}
              placeholder={lang === "pt" ? "chat olá amigos" : "chat hello friends"}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setChatDraft(e.target.value)}
              onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                if (e.key === "Enter") {
                  sendWorldChat(chatDraft);
                  setChatDraft("");
                }
              }}
            />
            <button
              type="button"
              className="btn btn-compact"
              data-testid="mmo-chat-send"
              onClick={() => {
                sendWorldChat(chatDraft);
                setChatDraft("");
              }}
            >
              {lang === "pt" ? "Enviar" : "Send"}
            </button>
          </div>
        </div>
      ) : null}

      <div className="game-columns">
      <div className="game-main">
      <div className="canvas-wrap">
        <div className="dir-label dir-n">Norte</div>
        <div className="dir-row">
          <div className="dir-label dir-w">Oeste</div>
          <canvas
            ref={canvasRef}
            className="world-canvas"
            width={VIEW_W * TILE_PX}
            height={VIEW_H * TILE_PX}
          />
          <div className="dir-label dir-e">Leste</div>
        </div>
        <div className="dir-label dir-s">Sul</div>
      </div>

      <div className="bars">
        <div>
          <div className="bar-label">
            <span>HP</span>
            <span>
              {game.player.hp}/{game.player.maxHp}
              {game.player.overheal ? <b className="grey-life" data-testid="grey-life"> +{game.player.overheal}</b> : null}
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill bar-hp" style={{ width: `${hpPct}%` }} />
            {game.player.overheal ? <div className="bar-grey" style={{ width: `${Math.min(100, (game.player.overheal / game.player.maxHp) * 100)}%` }} /> : null}
          </div>
        </div>
        <div>
          <div className="bar-label">
            <span>MP</span>
            <span>
              {game.player.mana}/{game.player.maxMana}
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill bar-mp" style={{ width: `${mpPct}%` }} />
          </div>
        </div>
        <div>
          <div className="bar-label">
            <span>XP</span>
            <span>
              {game.player.xp}/{game.player.nextXp}
            </span>
          </div>
          <div className="bar-track">
            <div className="bar-fill bar-xp" style={{ width: `${xpPct}%` }} />
          </div>
        </div>
      </div>

      <CrawlBar player={game.player} fighting={Boolean(activeMonster)} lang={lang} onEnter={() => runAction({ type: "crawl_enter" })} onQuit={askToQuitCrawl} />

      <div className={`situation-bar${activeMonster && !game.player.dead ? " combat-bar" : ""}`} data-testid="situation-bar">
        {game.player.dead ? (
          <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "respawn" })}>
            {lang === "pt" ? "Reviver na Fonte" : "Respawn at Fountain"}
          </button>
        ) : activeMonster && activeMonsterTpl ? (
          <>
            <strong>
              {lang === "pt" ? activeMonsterTpl.namePt : activeMonsterTpl.name}{" "}
              <span style={{ color: threatColor(activeMonsterTpl.level, game.player.level) }}>
                {lang === "pt" ? "Nv" : "Lv"} {activeMonsterTpl.level}
              </span>
            </strong>
            <span className="muted">
              HP {activeMonster.hp}/{activeMonster.maxHp} ·{" "}
              {intent ? (
                <strong className={game.effects.foeCharge > 0 ? "foe-heavy" : "foe-intent"}>{intent}</strong>
              ) : (
                elementTips(activeMonster.templateId, lang)
              )}
            </span>
            <strong className="combat-actions">
              {lang === "pt" ? "Ações" : "Actions"} {game.combatTurn?.actionsLeft ?? actionsPerTurn(game.player)}/{actionsPerTurn(game.player)}
              {game.combatTurn?.autoAttack ? " · AUTO" : ""}
            </strong>
          </>
        ) : nearbyGravestone(game) ? (
          <button type="button" className="btn btn-primary" onClick={() => runAction({ type: "recover_gravestone" })}>
            {lang === "pt" ? "Recuperar Lápide" : "Recover Gravestone"}
          </button>
        ) : npcNear(game.player.x, game.player.y) ? (
          <button type="button" className="btn btn-primary" data-testid="talk-button" onClick={() => openTalk(npcNear(game.player.x, game.player.y)!.id)}>
            {lang === "pt" ? `Falar com ${npcNear(game.player.x, game.player.y)!.namePt}` : `Talk to ${npcNear(game.player.x, game.player.y)!.name}`}
          </button>
        ) : (
          <span className="muted">
            {inVillage
              ? lang === "pt"
                ? "Vila Segura. Saia pelo leste para caçar."
                : "Safe Village. Leave by the east to hunt."
              : lang === "pt"
                ? "Ande até um monstro para lutar."
                : "Walk up to a monster to fight."}
          </span>
        )}
      </div>

      <div className="controls">
        <div className="dpad">
          <div />
          {walkButton("north", "Norte", "North")}
          <div />
          {walkButton("west", "Oeste", "West")}
          <div className="dpad-pos">
            {game.player.x},{game.player.y}
          </div>
          {walkButton("east", "Leste", "East")}
          <div />
          {walkButton("south", "Sul", "South")}
          <div />
        </div>

        <div className="quick-actions">
          <button
            type="button"
            className="btn"
            onClick={() => {
              unlockAudio();
              runAction({ type: "attack" });
            }}
          >
            <kbd>1</kbd>
            {game.player.equipment.weapon ? <ItemIcon item={game.player.equipment.weapon} size={24} /> : <SkillIcon skillId="sword" size={24} />}
            <span>{lang === "pt" ? "Atacar" : "Attack"}</span>
          </button>
          <button
            type="button"
            className="btn"
            data-testid="exura-starter"
            onClick={() => runAction({ type: "spell", spell: STARTER_SPELL })}
          >
            <kbd>2</kbd>
            <SpellIcon spellId="exura" size={24} />
            <span>
              {POWER_WORDS.exura}
              <small>{STARTER_SPELL.manaCost} MP</small>
            </span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => drink("healHp")}
          >
            <kbd>5</kbd>
            <ItemIcon item={quickPotion(game.player, "healHp").item} size={24} />
            <span>
              {lang === "pt" ? "Poção HP" : "HP Potion"}
              <small>x{quickPotion(game.player, "healHp").qty}</small>
            </span>
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => drink("healMana")}
          >
            <kbd>6</kbd>
            <ItemIcon item={quickPotion(game.player, "healMana").item} size={24} />
            <span>
              {lang === "pt" ? "Poção MP" : "MP Potion"}
              <small>x{quickPotion(game.player, "healMana").qty}</small>
            </span>
          </button>
          <button type="button" className="btn" onClick={() => runAction({ type: "flee" })}>
            <kbd>7</kbd>
            <ItemIcon item={ITEMS.leather_boots} size={24} />
            <span>
              {lang === "pt" ? "Fugir" : "Flee"}
              {activeMonster ? <small data-testid="flee-chance">{fleeChance(game.player, activeMonster.templateId, game.effects)}%</small> : null}
            </span>
          </button>
          <button type="button" className="btn" data-testid="light-torch" onClick={() => runAction({ type: "use_item", itemQuery: "torch" })}>
            <kbd>8</kbd>
            <ItemIcon item={ITEMS.torch} size={24} />
            <span>
              {lang === "pt" ? "Tocha" : "Torch"}
              <small>{light?.kind === "torch" ? `${minutesLeft(light, Date.now())} min` : `x${inventoryQty(game.player.inventory, "torch")}`}</small>
            </span>
          </button>
        </div>
      </div>

      <SpellBar
        game={game}
        branch={branch}
        lang={lang}
        partySpells={[
          { id: RECALL_ID, name: POWER_WORDS.recall, manaCost: recallMana(game.player), dim: Boolean(activeMonster) || recallMinutes(game.player, Date.now()) > 0, note: recallMinutes(game.player, Date.now()) > 0 ? `${recallMinutes(game.player, Date.now())} min` : lang === "pt" ? `Mana toda, ${recallPrice(game.player)} ouro` : `All mana, ${recallPrice(game.player)} gold`, cast: () => runAction({ type: "recall" }) },
          ...(canCastExuraSio(game.player)
            ? PARTY_SPELLS.filter((entry) => hasLearnedSpell(game.player, entry.spell.id) && (!entry.branch || entry.branch === game.player.branch)).map(({ spell }) => ({
                id: spell.id, name: POWER_WORDS[spell.id], manaCost: spell.manaCost, cast: () => { castPartySpell(spell.id); },
              }))
            : []),
          ...(canCastExetaRes(game.player) && hasLearnedSpell(game.player, "exeta_res") ? [{ id: "exeta_res", name: "Exeta Res", manaCost: TAUNT_MANA_COST, cast: () => castExetaRes() }] : []),
        ]}
        onCast={(spell) => {
          unlockAudio();
          runAction({ type: "spell", spell });
        }}
      />

      <GoalCard goal={nextGoal(game.player, game.quests, lang)} lang={lang} onOpen={openJourney} />

      {activeMonster && combatEffectBadges(game, lang).length > 0 ? (
        <div className="effect-badges">
          {combatEffectBadges(game, lang).map((badge) => (
            <span key={badge} className="effect-badge">
              {badge}
            </span>
          ))}
        </div>
      ) : null}

      {inVillage ? (
        <div className="village-actions">
          {(
            [
              ["story", "História", "Story"],
              ["contracts", "Contratos", "Contracts"],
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
      </div>

      <div className="game-side game-side-right">

      <div className={`panel voice-panel${voiceMinimized ? " voice-panel-min" : ""}`}>
        {voiceMinimized ? (
          <div className="voice-min-bar">
            <span className="voice-min-title">{lang === "pt" ? "Voz & Opções" : "Voice & Options"}</span>
            <button
              type="button"
              className={`voice-mic-pill${listening || handsFree ? " is-listening" : ""}`}
              onClick={toggleMic}
            >
              {listening || handsFree
                ? lang === "pt"
                  ? "Mic ON"
                  : "Mic ON"
                : "Mic"}
            </button>
            <button
              type="button"
              className="tibia-min-toggle"
              onClick={() => {
                voiceMinimizedRef.current = false;
                setVoiceMinimized(false);
              }}
            >
              {lang === "pt" ? "▸ Expandir" : "▸ Expand"}
            </button>
          </div>
        ) : (
          <div className="voice-panel-toolbar">
            <button
              type="button"
              className="tibia-min-toggle"
              onClick={() => {
                voiceMinimizedRef.current = true;
                setVoiceMinimized(true);
              }}
            >
              {lang === "pt" ? "▾ Minimizar" : "▾ Minimize"}
            </button>
          </div>
        )}
        <div className="voice-panel-body">
        <div className="btn-row">
          <button
            type="button"
            className={`btn btn-primary btn-listen${listening ? " is-listening" : ""}`}
            onClick={toggleMic}
          >
            {listening || handsFree
              ? lang === "pt"
                ? "Mãos Livres Ativo (toque para parar)"
                : "Hands-Free On (tap to stop)"
              : lang === "pt"
                ? "Ativar Voz (Mãos Livres)"
                : "Start Hands-Free Voice"}
          </button>

          <VoiceDiagnostic
            lang={lang}
            onBeforeMicTest={pauseGameMicForDiagnostic}
            onCloseAndStartMic={resumeMicFromDiagnostic}
          />

          <button
            type="button"
            className="btn btn-vorpal"
            onClick={() =>
              parseAndExecuteCommand(
                lang === "pt" ? "atacar com Espada Vorpal" : "attack with Vorpal Sword",
              )
            }
          >
            {lang === "pt" ? "Testar: Espada Vorpal" : "Test: Vorpal Sword"}
          </button>
        </div>

        <div className="cmd-row">
          <input
            className="cmd-input"
            type="text"
            value={cmdText}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setCmdText(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter" && cmdText.trim()) {
                unlockAudio();
                const heard = cmdText.trim();
                const outcome = parseAndExecuteCommand(heard);
                setVoiceStatus(describeParsedOutcome(heard, outcome, lang));
                setCmdText("");
              }
            }}
            placeholder={
              lang === "pt"
                ? 'Ex: "leste 3", "bola de fogo", "atacar com Espada Vorpal"'
                : 'e.g. "east 3", "fireball", "attack with Vorpal Sword"'
            }
          />
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (cmdText.trim()) {
                unlockAudio();
                const heard = cmdText.trim();
                const outcome = parseAndExecuteCommand(heard);
                setVoiceStatus(describeParsedOutcome(heard, outcome, lang));
                setCmdText("");
              }
            }}
          >
            {lang === "pt" ? "Enviar" : "Run"}
          </button>
        </div>

        {listening && (
          <div className="interim">
            {interimHeard
              ? `${lang === "pt" ? "Ouvindo:" : "Listening:"} "${interimHeard}"`
              : lang === "pt"
                ? "Ouvindo... fale um comando ou um número."
                : "Listening... speak a command or a number."}
          </div>
        )}
        {voiceStatus && <div className="heard">{voiceStatus}</div>}
        {!voiceStatus && !listening && lastHeard && (
          <div className="heard">
            {lang === "pt" ? "Voz reconhecida:" : "Heard:"} "{lastHeard}"
          </div>
        )}
        {(listening || handsFree) && (
          <div className="mic-note">
            {lang === "pt"
              ? "Mãos livres ativo — fale 1 a 6 ou um comando sem tocar na tela."
              : "Hands-free is on — say 1 to 6 or a command without touching the screen."}
          </div>
        )}
        {micNote && <div className="mic-note">{micNote}</div>}

        <div className="voice-options">
          <div className="log-title">
            {activeMonster
              ? lang === "pt"
                ? "OPÇÕES DE COMBATE — DIGA O NÚMERO"
                : "COMBAT OPTIONS — SAY THE NUMBER"
              : lang === "pt"
                ? "OPÇÕES — DIGA O NÚMERO OU A DIREÇÃO"
                : "OPTIONS — SAY THE NUMBER OR DIRECTION"}
          </div>
          {!activeMonster && inVillage ? (
            <div className="voice-hint">
              {lang === "pt"
                ? TEST_ALLOW_VOCATION_SWITCH
                  ? 'Vila: "abrir depot", "mestre de magias", "mudar para mago", "escolher berserker", "habilidades".'
                  : 'Vila: "abrir depot", "mestre de magias", "aprender bola de fogo", "habilidades".'
                : TEST_ALLOW_VOCATION_SWITCH
                  ? 'Village: "open depot", "spell trainer", "switch to mage", "choose berserker", "skills".'
                  : 'Village: "open depot", "spell trainer", "learn fireball", "skills".'}
            </div>
          ) : null}
          <div className="voice-option-grid">
            {getVoiceOptions({
              lang,
              vocation: game.player.vocation,
              branch: game.player.branch,
              learnedSpells: game.player.learnedSpells,
              inCombat: Boolean(activeMonster),
              mapOpen: showMap,
              nearFountain: isNearTile(game.player.x, game.player.y, "fountain"),
              nearMerchant: isNearTile(game.player.x, game.player.y, "merchant"),
              inVillage,
              bagOpen,
              hudMinimized,
            }).map((option) => (
              <button
                key={option.n}
                type="button"
                className="btn voice-option"
                onClick={() => {
                  unlockAudio();
                  const outcome = parseAndExecuteCommand(option.say);
                  setVoiceStatus(
                    describeParsedOutcome(option.say, outcome, lang),
                  );
                }}
              >
                <span className="voice-option-n">{option.n}</span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>
        </div>
        </div>

        {needsMicTap && (
          <button type="button" className="btn btn-primary mic-rearm" onClick={() => startGameMic(true)}>
            {lang === "pt"
              ? "Microfone pausado pelo Safari — toque 1 vez para continuar"
              : "Safari paused the microphone — tap once to continue"}
          </button>
        )}

        {game.hunt && (
          <div className="hunt-banner">
            <strong>{lang === "pt" ? "Masmorra AFK" : "AFK Dungeon"}</strong>
            <div>
              {lang === "pt" ? dungeonById(game.hunt.dungeon).namePt : dungeonById(game.hunt.dungeon).name} ·{" "}
              {huntIsOver(game.hunt, nowMs)
                ? lang === "pt"
                  ? "pronta para resgatar"
                  : "ready to claim"
                : formatHuntClock(huntRemainingMs(game.hunt, nowMs))}
            </div>
            <div className="hunt-bar">
              <div
                className="hunt-bar-fill"
                style={{
                  width: `${Math.min(
                    100,
                    ((nowMs - game.hunt.startedAt) / Math.max(1, game.hunt.endsAt - game.hunt.startedAt)) * 100,
                  )}%`,
                }}
              />
            </div>
          </div>
        )}
        <HuntReportCard game={game} lang={lang} />
        {game.deathReport && (
          <div className="death-report">
            <strong>{lang === "pt" ? "Relatório de morte" : "Death report"}</strong>
            <div>{formatDeathReport(game.deathReport, lang)}</div>
          </div>
        )}
      </div>

      <div className="panel">
        <div className="log-title">
          {lang === "pt" ? "NARRADOR & MOTOR DE REGRAS" : "NARRATOR & RULE ENGINE LOG"}
        </div>
        {game.logs.slice(0, 6).map((entry: LogEntry) => {
          const cls =
            entry.kind === "blocked"
              ? "log-line log-blocked"
              : entry.kind === "loot"
                ? "log-line log-loot"
                : entry.kind === "combat"
                  ? "log-line log-combat"
                  : "log-line log-other";
          return (
            <div key={entry.id} className={cls}>
              {entry.text}
            </div>
          );
        })}
      </div>

      </div>

      <div className="game-side game-side-left">
      <div className="panel gear-panel">
        <TibiaHud
          lang={lang}
          player={game.player}
          depot={game.depot}
          bagOpen={bagOpen}
          minimized={hudMinimized}
          container={hudContainer}
          inVillage={inVillage}
          selection={hudSelection}
          onSelect={setHudSelection}
          onToggleBag={() => {
            const nextOpen = !bagOpenRef.current;
            bagOpenRef.current = nextOpen;
            setBagOpen(nextOpen);
            if (!nextOpen) setHudContainer("bag");
          }}
          onOpenBag={() => {
            bagOpenRef.current = true;
            setBagOpen(true);
          }}
          onMinimize={() => {
            hudMinimizedRef.current = true;
            setHudMinimized(true);
          }}
          onExpand={() => {
            hudMinimizedRef.current = false;
            setHudMinimized(false);
          }}
          onShowBag={() => {
            setHudContainer("bag");
            bagOpenRef.current = true;
            setBagOpen(true);
          }}
          onShowDepot={() => {
            if (!inVillage) {
              runAction({
                type: "blocked",
                reason:
                  lang === "pt"
                    ? "REGRA BLOQUEADA: O Depot só pode ser usado dentro da cidade (Vila Segura)."
                    : "RULE BLOCKED: The Depot can only be used inside the city (Safe Village).",
              });
              return;
            }
            setHudContainer("depot");
            bagOpenRef.current = true;
            setBagOpen(true);
          }}
          onEquip={(item) => {
            runAction({ type: "equip_item", itemQuery: item.name });
            setHudSelection(null);
          }}
          onUnequip={(slot) => {
            runAction({ type: "unequip_item", slot });
            setHudSelection(null);
          }}
          onUse={(item) => runAction({ type: "use_item", itemQuery: item.name })}
          onForge={() => openJourney("forge")}
          onDeposit={(item) =>
            runAction({
              type: "depot_deposit",
              itemQuery: item.name,
              qty: item.kind === "coin" ? game.player.inventory.find((entry) => entry.item.id === item.id)?.qty ?? 1 : 1,
            })
          }
          onWithdraw={(item) =>
            runAction({
              type: "depot_withdraw",
              itemQuery: item.name,
              qty: item.kind === "coin" ? game.depot.find((entry) => entry.item.id === item.id)?.qty ?? 1 : 1,
            })
          }
        />
      </div>

      {(() => {
        const stats = combatStats(game.player);
        return (
          <div className="stat-pills" aria-label={lang === "pt" ? "Atributos de combate" : "Combat stats"}>
            <div className={`stat-pill${pulsedStats.atk ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="sword" size={16} /> ATK {stats.atk}</div>
            <div className={`stat-pill${pulsedStats.def ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="shielding" size={16} /> DEF {stats.def}</div>
            <div className={`stat-pill${pulsedStats.mag ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="magic" size={16} /> MAG {stats.mag}</div>
            <div className={`stat-pill${pulsedStats.arq ? " stat-pill-pulse" : ""}`}><SkillIcon skillId="distance" size={16} /> ARQ {stats.arq}</div>
          </div>
        );
      })()}

      <div className="skills-panel" data-testid="skills-panel">
        <button
          type="button"
          className="btn btn-compact skills-toggle"
          data-testid="skills-toggle"
          onClick={() => openSkills("skills")}
        >
          {lang === "pt" ? "Habilidades e Magias" : "Skills & Spells"}
        </button>
      </div>

      <div className="panel bag-panel">
        <div className="tabs">
          <button
            type="button"
            className={activeTab === "inventory" ? "btn btn-primary" : "btn"}
            onClick={() => setActiveTab("inventory")}
          >
            {lang === "pt" ? "Bolsa" : "Bag"} ({game.player.inventory.length})
          </button>
          <button
            type="button"
            className={activeTab === "quests" ? "btn btn-primary" : "btn"}
            onClick={() => setActiveTab("quests")}
          >
            {lang === "pt" ? "Missões" : "Quests"} (
            {game.quests.filter((q: QuestState) => q.completed).length}/{game.quests.length})
          </button>
        </div>

        {activeTab === "inventory" ? (
          <div className="inv-list">
            {game.player.inventory.map((entry: InventoryEntry) => {
              const incompatible =
                equipBlock(game.player, entry.item, lang) !== null;
              const label = lang === "pt" ? entry.item.namePt : entry.item.name;
              return (
                <div key={entry.item.id} className={`inv-row${incompatible ? " is-incompatible" : ""}`}>
                  <div className="inv-main">
                    <ItemIcon item={entry.item} qty={entry.qty} />
                    <span className="inv-name">
                      {label} {entry.qty > 1 ? `x${entry.qty}` : ""}
                    </span>
                    <span className="faint" style={{ marginLeft: 6 }}>
                      {itemBonusLabel(entry.item)}
                    </span>
                    {incompatible ? (
                      <span className="incompatible-tag">
                        {lang === "pt" ? "Incompatível" : "Incompatible"}
                      </span>
                    ) : null}
                  </div>
                  {entry.item.kind === "consumable" ? (
                    <button
                      type="button"
                      className="btn btn-compact"
                      onClick={() => runAction({ type: "use_item", itemQuery: entry.item.name })}
                    >
                      {lang === "pt" ? "Usar" : "Use"}
                    </button>
                  ) : slotForItem(entry.item) === null ? null : (
                    <button
                      type="button"
                      className="btn btn-compact"
                      onClick={() => runAction({ type: "equip_item", itemQuery: entry.item.name })}
                    >
                      {lang === "pt" ? "Equipar" : "Equip"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="quest-list">
            {game.quests.map((q: QuestState) => (
              <div key={q.id} className="quest-row">
                <span className={q.completed ? "quest-done" : undefined}>
                  {lang === "pt" ? q.titlePt : q.title}
                </span>
                <span className="muted">
                  {q.completed
                    ? lang === "pt"
                      ? "Concluída"
                      : "Done"
                    : `${q.progress}/${q.required} (+${q.rewardGold}g)`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      </div>
      </div>

      {journeyTab ? (
        <JourneyModal
          tab={journeyTab}
          lang={lang}
          player={game.player}
          quests={game.quests}
          inVillage={inVillage}
          notice={journeyNotice}
          onTab={openJourney}
          onClose={closeJourney}
          onAction={(action) => setJourneyNotice(runAction(action))}
        />
      ) : null}

      {talkTo ? (
        <TalkWindow
          npcId={talkTo}
          lang={lang}
          player={game.player}
          notice={talkNotice}
          onAction={(action) => setTalkNotice(runAction(action))}
          onClose={closeTalk}
        />
      ) : null}

      {showMap ? <WorldMap game={game} lang={lang} onClose={() => setShowMap(false)} /> : null}

      {showWorldPicker && (
        <div className="map-overlay">
          <div className="map-modal">
            <div className="map-head">
              <PixelText text={lang === "pt" ? "Mundo / Sala" : "World / Room"} />
              <button type="button" className="btn btn-compact" onClick={() => setShowWorldPicker(false)}>
                {lang === "pt" ? "Fechar" : "Close"}
              </button>
            </div>
            <label className="account-field">
              {lang === "pt" ? "Nome do mundo" : "World name"}
              <input
                className="cmd-input"
                data-testid="mmo-world-input"
                value={worldDraft}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setWorldDraft(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="mmo-world-join"
              onClick={() => {
                const next = normalizeWorldSlug(worldDraft);
                setWorldId(next);
                setShowWorldPicker(false);
                const url = new URL(window.location.href);
                url.searchParams.set("mundo", next);
                window.history.replaceState({}, "", url);
              }}
            >
              {lang === "pt" ? "Entrar neste mundo" : "Join this world"}
            </button>
          </div>
        </div>
      )}

      {showAccount && (
        <div className="map-overlay">
          <div className="map-modal account-modal">
            <div className="map-head">
              <PixelText text={lang === "pt" ? "Conta / Personagens" : "Account / Characters"} />
              <button type="button" className="btn btn-compact" onClick={() => setShowAccount(false)}>
                {lang === "pt" ? "Fechar" : "Close"}
              </button>
            </div>
            <label className="account-field">
              {lang === "pt" ? "Nome da conta" : "Account name"}
              <input
                className="cmd-input"
                value={accountDraft}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setAccountDraft(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const next = renameAccount(gameRef.current, accountDraft);
                gameRef.current = next;
                setGame(next);
              }}
            >
              {lang === "pt" ? "Salvar conta" : "Save account"}
            </button>
            <label className="account-field">
              {lang === "pt" ? "Nome do personagem ativo" : "Active character name"}
              <input
                className="cmd-input"
                value={profileDraft}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setProfileDraft(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="btn"
              onClick={() => {
                const next = renameProfile(gameRef.current, profileDraft);
                gameRef.current = next;
                setGame(next);
              }}
            >
              {lang === "pt" ? "Salvar personagem" : "Save character"}
            </button>
            <div className="character-roster" data-testid="account-roster">
              {listProfiles().map((profile) => (
                <div key={profile.id} className={`roster-card${profile.active ? " is-active" : ""}`}>
                  <div>
                    <strong>{profile.name}</strong>
                    <div className="roster-badge">
                      {lang === "pt" ? VOCATIONS[profile.vocation].namePt : VOCATIONS[profile.vocation].name} ·{" "}
                      {lang === "pt" ? BRANCHES[profile.branch].namePt : BRANCHES[profile.branch].name}
                    </div>
                    <div className="faint">Nv.{profile.level}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid={`select-${profile.id}`}
                    onClick={() => {
                      const result = switchCharacterProfile(gameRef.current, profile.id, lang);
                      gameRef.current = result.state;
                      setGame(result.state);
                      setProfileDraft(result.state.profileName);
                      speak(result.message);
                    }}
                  >
                    {lang === "pt" ? "Selecionar" : "Select"}
                  </button>
                </div>
              ))}
            </div>
            {!showCreateForm ? (
              <button
                type="button"
                className="btn btn-primary"
                data-testid="account-create-toggle"
                onClick={() => setShowCreateForm(true)}
              >
                {lang === "pt" ? "+ Criar Novo Personagem" : "+ Create New Character"}
              </button>
            ) : (
              <div className="account-create" data-testid="account-create-form">
                <strong>{lang === "pt" ? "Novo personagem" : "New character"}</strong>
                <input
                  className="cmd-input"
                  data-testid="account-name-input"
                  placeholder={lang === "pt" ? "Nome" : "Name"}
                  value={newProfileName}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setNewProfileName(e.target.value)}
                />
                <div className="account-picks" data-testid="create-branch-picks">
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
                      className={`btn btn-compact${newProfileBranch === branchId ? " is-active" : ""}`}
                      onClick={() => {
                        setNewProfileVoc(vocation);
                        setNewProfileBranch(branchId);
                      }}
                    >
                      {lang === "pt" ? VOCATIONS[vocation].namePt : VOCATIONS[vocation].name}{" "}
                      {lang === "pt" ? BRANCHES[branchId].namePt : BRANCHES[branchId].name}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="account-create-submit"
                  onClick={() => {
                    const result = createCharacterProfile(gameRef.current, {
                      name: newProfileName,
                      vocation: newProfileVoc,
                      branch: newProfileBranch,
                      lang,
                    });
                    if (!result.ok) {
                      speak(result.message);
                      return;
                    }
                    gameRef.current = result.state;
                    setGame(result.state);
                    setProfileDraft(result.state.profileName);
                    setNewProfileName("");
                    setShowCreateForm(false);
                    speak(result.message);
                  }}
                >
                  {lang === "pt" ? "Criar personagem" : "Create character"}
                </button>
                <button type="button" className="btn" onClick={() => setShowCreateForm(false)}>
                  {lang === "pt" ? "Cancelar" : "Cancel"}
                </button>
              </div>
            )}
            <div className="account-create">
              <strong>{lang === "pt" ? "Exportar / Importar Código de Save" : "Export / Import Save Code"}</strong>
              <button
                type="button"
                className="btn"
                data-testid="save-export"
                onClick={() => {
                  const code = exportCurrentSaveCode(gameRef.current);
                  setExportedSaveCode(code);
                  setSaveCodeDraft(code);
                }}
              >
                {lang === "pt" ? "Exportar código" : "Export code"}
              </button>
              {exportedSaveCode ? (
                <textarea className="save-code" readOnly value={exportedSaveCode} />
              ) : null}
              <textarea
                className="save-code"
                data-testid="save-import-input"
                placeholder={lang === "pt" ? "Cole o código de save aqui" : "Paste the save code here"}
                value={saveCodeDraft}
                onChange={(e) => setSaveCodeDraft(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-primary"
                data-testid="save-import"
                onClick={() => {
                  const result = importSaveCode(gameRef.current, saveCodeDraft, lang);
                  gameRef.current = result.state;
                  setGame(result.state);
                  setProfileDraft(result.state.profileName);
                  speak(result.message);
                }}
              >
                {lang === "pt" ? "Importar código" : "Import code"}
              </button>
            </div>
          </div>
        </div>
      )}

      {skillsTab ? (
        <SkillsWindow
          tab={skillsTab}
          lang={lang}
          player={game.player}
          inVillage={inVillage}
          notice={skillsNotice}
          onTab={openSkills}
          onClose={closeSkills}
          onLearn={(spell) => {
            const result = tryLearnSpell(gameRef.current, spell.id, lang);
            gameRef.current = result.state;
            setGame(result.state);
            setSkillsNotice(result.message);
            speak(result.message);
          }}
        />
      ) : null}

      {showHunt && (
        <DungeonWindow
          game={game}
          lang={lang}
          nowMs={nowMs}
          onClose={() => setShowHunt(false)}
          onStart={(id, style) => {
            const started = startHunt(gameRef.current, id, style, lang);
            gameRef.current = started.state;
            setGame(started.state);
            setNowMs(Date.now());
            speak(started.message);
          }}
          onClaim={() => {
            const claimed = claimHunt(gameRef.current, lang);
            gameRef.current = claimed.state;
            setGame(claimed.state);
            speak(claimed.message);
          }}
        />
      )}
    </div>
  );
}
