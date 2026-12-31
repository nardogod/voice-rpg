import { partOfZone, realmOfZone, type RealmId } from "../content/realms";
import { musicOutput } from "./sfx";
import { TRACKS, parseChords, parseMelody, type Track, type TrackId, type Voice } from "./tracks";
import type { ZoneId } from "../types";

/**
 * Quiet background music, played live from the notes in tracks.ts. Each region has its tune; when
 * the player crosses into another one, the old tune fades while the new one starts. Nothing is
 * downloaded, and a stopped or muted player costs nothing.
 */
const VOLUME = 0.095;
const LISTENING = 0.35;
const FADE_S = 1.8;
const AHEAD_S = 0.45;
const TICK_MS = 160;
const STORE_KEY = "voice-rpg-music";

interface Song {
  track: Track;
  bars: ReturnType<typeof parseMelody>;
  chords: number[][];
}
const songs = new Map<TrackId, Song>();
export function songOf(id: TrackId): Song {
  let song = songs.get(id);
  if (!song) {
    const track: Track = TRACKS[id];
    song = { track, bars: parseMelody(track.melody), chords: parseChords(track.chords) };
    songs.set(id, song);
  }
  return song;
}

const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** One note. Plucked voices ring and die away; blown and bowed ones swell and hold. */
export function playNote(ctx: BaseAudioContext, dest: AudioNode, voice: Voice, midi: number, at: number, seconds: number, level: number): void {
  const plucked = voice === "harp" || voice === "lute" || voice === "bell";
  const length = plucked ? Math.max(seconds, voice === "bell" ? 1.8 : 1.1) : seconds;
  const gain = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = { flute: 2600, harp: 2400, lute: 1700, reed: 1500, bell: 5200, strings: 1300, horn: 1050 }[voice];
  const attack = plucked ? 0.006 : voice === "strings" ? 0.16 : 0.05;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(level, at + attack);
  if (plucked) gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  else {
    gain.gain.setValueAtTime(level * 0.82, Math.max(at + attack, at + length * 0.7));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length + 0.09);
  }
  tone.connect(gain).connect(dest);
  const parts: [type: OscillatorType, ratio: number, share: number, cents: number][] =
    voice === "flute" ? [["triangle", 1, 0.8, 0], ["sine", 2, 0.16, 0]]
    : voice === "harp" ? [["triangle", 1, 0.75, 0], ["sine", 2, 0.25, 3]]
    : voice === "lute" ? [["sawtooth", 1, 0.32, 0], ["triangle", 1, 0.5, 5]]
    : voice === "bell" ? [["sine", 1, 0.7, 0], ["sine", 2.76, 0.16, 0], ["sine", 5.4, 0.05, 0]]
    : voice === "reed" ? [["square", 1, 0.3, 0], ["triangle", 1, 0.4, 4]]
    : voice === "strings" ? [["sawtooth", 1, 0.28, -6], ["sawtooth", 1, 0.28, 6]]
    : [["sawtooth", 1, 0.42, 0], ["triangle", 1, 0.4, 0]];
  const vibrato = voice === "flute" || voice === "reed" || voice === "strings";
  let wave: OscillatorNode | null = null;
  let depth: GainNode | null = null;
  if (vibrato && seconds > 0.45) {
    wave = ctx.createOscillator();
    depth = ctx.createGain();
    wave.frequency.value = 5;
    depth.gain.setValueAtTime(0, at);
    depth.gain.linearRampToValueAtTime(9, at + Math.min(0.5, seconds * 0.6));
    wave.connect(depth);
    wave.start(at);
    wave.stop(at + length + 0.12);
  }
  for (const [type, ratio, share, cents] of parts) {
    const osc = ctx.createOscillator();
    const mixer = ctx.createGain();
    osc.type = type;
    osc.frequency.value = hertz(midi) * ratio;
    osc.detune.value = cents;
    depth?.connect(osc.detune);
    mixer.gain.value = share;
    osc.connect(mixer).connect(tone);
    osc.start(at);
    osc.stop(at + length + 0.12);
  }
}

function playThump(ctx: BaseAudioContext, dest: AudioNode, at: number, pitch: number, level: number): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.setValueAtTime(pitch, at);
  osc.frequency.exponentialRampToValueAtTime(pitch * 0.45, at + 0.16);
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
  osc.connect(gain).connect(dest);
  osc.start(at);
  osc.stop(at + 0.26);
}

/** Drum hits as [beat, pitch, level] for one bar. */
function drumBar(track: Track): [number, number, number][] {
  const half = track.meter / 2;
  switch (track.drum) {
    case "soft": return [[0, 95, 0.5], [track.meter === 3 ? 2 : half, 150, 0.22]];
    case "march": return [[0, 85, 0.8], [1, 170, 0.25], [2, 85, 0.6], [3, 170, 0.25], [3.5, 170, 0.2]];
    case "sand": return [[0, 100, 0.7], [0.75, 210, 0.3], [1.5, 210, 0.3], [2, 100, 0.55], [3, 210, 0.35]];
    case "war": return [[0, 70, 1], [1.5, 70, 0.6], [2, 95, 0.7], [3, 70, 0.8], [3.5, 95, 0.4]];
    case "heart": return [[0, 60, 0.6], [0.5, 55, 0.4]];
    default: return [];
  }
}

/** Queues one bar of a song and returns how long it lasts. */
export function playBar(ctx: BaseAudioContext, dest: AudioNode, id: TrackId, index: number, at: number): number {
  const { track, bars, chords } = songOf(id);
  const beat = 60 / track.bpm;
  const bar = index % bars.length;
  // The tune sits out every third time round, so it does not wear thin.
  const resting = Math.floor(index / bars.length) % 3 === 2 && bar < bars.length / 2;
  let when = at;
  for (const note of bars[bar]) {
    if (note.midi !== null && !resting) playNote(ctx, dest, track.lead, note.midi, when, note.beats * beat * 0.96, track.lead === "horn" || track.lead === "reed" ? 0.4 : 0.5);
    when += note.beats * beat;
  }
  const chord = chords[bar];
  [...track.pattern].forEach((step, i) => {
    if (step !== ".") playNote(ctx, dest, track.backing, chord[Number(step)] + (track.backing === "bell" || track.backing === "harp" ? 12 : 0), at + i * beat * 0.5, beat * 0.5, i === 0 ? 0.26 : 0.19);
  });
  playNote(ctx, dest, "horn", chord[0] - 12, at, track.meter * beat * 0.9, 0.3);
  if (track.pad) for (const tone of chord.slice(0, 3)) playNote(ctx, dest, "strings", tone + 12, at, track.meter * beat, 0.075);
  for (const [beats, pitch, level] of drumBar(track)) playThump(ctx, dest, at + beats * beat, pitch, level * 0.55);
  return track.meter * beat;
}

// ---------------------------------------------------------------- the player

interface Deck { id: TrackId; gain: GainNode; next: number; bar: number }

let enabled = true;
let wanted: TrackId | null = null;
let deck: Deck | null = null;
let output: { ctx: AudioContext; mix: GainNode } | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let quiet = false;
/** Where each tune stopped, so coming back does not start it over. */
const resumeAt = new Map<TrackId, number>();

function openOutput() {
  if (output) return output;
  const target = musicOutput();
  if (!target) return null;
  const { ctx, destination } = target;
  const mix = ctx.createGain();
  mix.gain.value = quiet ? VOLUME * LISTENING : VOLUME;
  // A soft echo gives the notes a room to sound in.
  const echo = ctx.createDelay(1);
  const again = ctx.createGain();
  const wet = ctx.createGain();
  const dull = ctx.createBiquadFilter();
  echo.delayTime.value = 0.29;
  again.gain.value = 0.34;
  wet.gain.value = 0.3;
  dull.type = "lowpass";
  dull.frequency.value = 1500;
  mix.connect(destination);
  mix.connect(echo).connect(dull).connect(again).connect(echo);
  dull.connect(wet).connect(destination);
  output = { ctx, mix };
  return output;
}

function leave(old: Deck, ctx: AudioContext): void {
  resumeAt.set(old.id, old.bar);
  old.gain.gain.cancelScheduledValues(ctx.currentTime);
  old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 4);
  setTimeout(() => old.gain.disconnect(), FADE_S * 1500);
}

function tick(): void {
  try {
    const out = openOutput();
    if (!out || out.ctx.state !== "running") return;
    const { ctx, mix } = out;
    const target = enabled ? wanted : null;
    if (deck && deck.id !== target) {
      leave(deck, ctx);
      deck = null;
    }
    if (!target) return;
    if (!deck) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_S);
      gain.connect(mix);
      // Phrases are four bars long: pick up at the start of one.
      deck = { id: target, gain, next: ctx.currentTime + 0.1, bar: Math.floor((resumeAt.get(target) ?? 0) / 4) * 4 };
    }
    // A sleeping tab wakes up late: carry on from now instead of rushing through what was missed.
    if (deck.next < ctx.currentTime - 0.05) deck.next = ctx.currentTime + 0.1;
    while (deck.next < ctx.currentTime + AHEAD_S) {
      deck.next += playBar(ctx, deck.gain, deck.id, deck.bar, deck.next);
      deck.bar += 1;
    }
  } catch {
    // Without Web Audio the game simply stays silent.
  }
}

const hidden = () => typeof document !== "undefined" && document.hidden;

function wake(): void {
  const active = enabled && wanted !== null && !hidden();
  if (active && timer === null) {
    timer = setInterval(tick, TICK_MS);
    tick();
  } else if (!active && timer !== null) {
    clearInterval(timer);
    timer = null;
    if (deck && output) leave(deck, output.ctx);
    deck = null;
  }
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", wake);

/** Newer lands borrow the song of the one they are most like. */
const BORROWED = { farms: "meadows", lake: "meadows", hills: "forest", canyon: "desert", oasis: "mirage", icelake: "glacier", crater: "ashlands", wreck: "reef", sewers: "caves", deepmine: "mine", barrow: "crypt", icecave: "glacier", hive: "forest", cistern: "ruins", veins: "ashlands", trench: "reef", homeport: "lastport", yard: "greyport", thunder: "havoc", amber: "garden", homestead: "turned_vale", ribs: "citadel", brink: "turned_broken", quarry: "mine", furnace: "ashlands", greenhouse: "garden", roots: "turned_vale", den: "forest", foundry: "ashlands", chapel: "glacier", hold: "reef", hothouse: "garden", clocks: "belfry", observatory: "citadel", belly: "sanctum", caravan: "desert", supper: "turned_vale", necropolis: "desert", tomb: "pyramid", undertomb: "crypt", queens: "sanctum", scarabs: "ruins" } as const satisfies Partial<Record<ZoneId, TrackId>>;
/** The song of each realm: the port, the lands and the hall. */
const REALM_SONGS: Record<RealmId, [port: TrackId, lands: TrackId, hall: TrackId]> = { draft: ["lastport", "glacier", "crypt"], body: ["mirage", "swamp", "sanctum"], works: ["greyport", "belfry", "mine"], upper: ["lastport", "reef", "garden"], spore: ["meadows", "forest", "turned_vale"], court: ["greyport", "ashlands", "citadel"], hush: ["turned_broken", "turned_eclipse", "sanctum"], school: ["mirage", "garden", "ruins"] };
export const trackFor = (zone: ZoneId, boss: boolean): TrackId => (boss ? "boss" : realmOfZone(zone) ? REALM_SONGS[realmOfZone(zone)!.id][partOfZone(zone) === "port" ? 0 : partOfZone(zone) === "hall" ? 2 : 1] : zone in BORROWED ? BORROWED[zone as keyof typeof BORROWED] : (zone as TrackId));

export function playMusic(id: TrackId | null): void {
  if (wanted === id) return;
  wanted = id;
  if (timer !== null) tick();
  wake();
}

export function setMusicEnabled(on: boolean): void {
  enabled = on;
  wake();
}

/** Turned down while the microphone listens, so commands are still understood. */
export function setMusicQuiet(on: boolean): void {
  quiet = on;
  if (output) output.mix.gain.setTargetAtTime(on ? VOLUME * LISTENING : VOLUME, output.ctx.currentTime, 0.3);
}

export function loadMusicPreference(): boolean {
  try {
    return localStorage.getItem(STORE_KEY) !== "0";
  } catch {
    return true;
  }
}

export function saveMusicPreference(on: boolean): void {
  try {
    localStorage.setItem(STORE_KEY, on ? "1" : "0");
  } catch {
    // Private windows may refuse to store it.
  }
}
