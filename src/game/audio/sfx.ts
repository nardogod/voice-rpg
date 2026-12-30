type AudioContextCtor = typeof AudioContext;

type SpellKind = "damage" | "heal" | "shield" | "buff" | "light";

const MASTER_GAIN = 0.25;

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let sfxEnabled = true;
let unlocked = false;
let silentUnlockEl: HTMLAudioElement | null = null;

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAIA=";

export function promotePlaybackSession(): boolean {
  try {
    if (typeof navigator === "undefined") return false;
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (!session) return false;
    session.type = "playback";
    return session.type === "playback";
  } catch {
    return false;
  }
}

export function resumeAudioContext(): boolean {
  try {
    promotePlaybackSession();
    const ctx = ensureContext();
    if (!ctx) return false;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    return true;
  } catch {
    return false;
  }
}

function playSilentUnlockWav(): void {
  try {
    if (typeof Audio === "undefined") return;
    if (!silentUnlockEl) {
      silentUnlockEl = new Audio(SILENT_WAV);
      silentUnlockEl.setAttribute("playsinline", "true");
      silentUnlockEl.setAttribute("webkit-playsinline", "true");
      silentUnlockEl.preload = "auto";
      silentUnlockEl.volume = 0.01;
    }
    silentUnlockEl.currentTime = 0;
    void silentUnlockEl.play();
  } catch {
    // Silent WAV unlock is best-effort on browsers without HTMLAudio.
  }
}

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function ensureContext(): AudioContext | null {
  const Ctor = getAudioContextCtor();
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = MASTER_GAIN;
    masterGain.connect(audioCtx.destination);
  }
  return audioCtx;
}

/** The game has one audio context; the music plays through it on its own volume. */
export function musicOutput(): { ctx: AudioContext; destination: AudioNode } | null {
  const ctx = unlocked ? ensureContext() : null;
  return ctx ? { ctx, destination: ctx.destination } : null;
}

export function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.4));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function applyAdsr(
  gain: GainNode,
  start: number,
  peak: number,
  attack: number,
  decay: number,
  sustainLevel: number,
  sustain: number,
  release: number,
) {
  const g = gain.gain;
  const safePeak = Math.max(peak, 0.0001);
  const safeSustain = Math.max(peak * sustainLevel, 0.0001);
  g.cancelScheduledValues(start);
  g.setValueAtTime(0.0001, start);
  g.exponentialRampToValueAtTime(safePeak, start + Math.max(attack, 0.004));
  g.exponentialRampToValueAtTime(safeSustain, start + attack + Math.max(decay, 0.004));
  g.setValueAtTime(safeSustain, start + attack + decay + sustain);
  g.exponentialRampToValueAtTime(0.0001, start + attack + decay + sustain + Math.max(release, 0.008));
}

export function tone(
  ctx: AudioContext,
  dest: AudioNode,
  type: OscillatorType,
  freq: number,
  start: number,
  duration: number,
  peak: number,
  freqEnd?: number,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(freq, 20), start);
  if (freqEnd && freqEnd !== freq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqEnd, 20), start + duration);
  }
  const attack = Math.min(0.012, duration * 0.18);
  const release = Math.min(0.05, duration * 0.35);
  const decay = Math.min(0.04, duration * 0.25);
  const sustain = Math.max(0, duration - attack - decay - release);
  applyAdsr(gain, start, peak, attack, decay, 0.55, sustain, release);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

export function noiseBurst(
  ctx: AudioContext,
  dest: AudioNode,
  start: number,
  duration: number,
  peak: number,
  filterFreq: number,
  filterType: BiquadFilterType = "bandpass",
) {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = getNoiseBuffer(ctx);
  filter.type = filterType;
  filter.frequency.setValueAtTime(filterFreq, start);
  filter.Q.value = 0.9;
  applyAdsr(gain, start, peak, 0.004, 0.03, 0.35, Math.max(0.01, duration - 0.06), 0.03);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  src.start(start);
  src.stop(start + duration + 0.02);
}

export function withAudio(play: (ctx: AudioContext, dest: GainNode, now: number) => void) {
  try {
    if (!sfxEnabled) return;
    resumeAudioContext();
    const ctx = ensureContext();
    if (!ctx || !masterGain) return;
    play(ctx, masterGain, ctx.currentTime);
  } catch {
    // Headless browsers, autoplay locks, and Node must never throw.
  }
}

export function setSfxEnabled(enabled: boolean) {
  sfxEnabled = enabled;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function unlockAudio() {
  try {
    promotePlaybackSession();
    playSilentUnlockWav();
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    if (!unlocked) {
      const buffer = ctx.createBuffer(1, 1, ctx.sampleRate || 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      unlocked = true;
    }
  } catch {
    // iOS unlock must stay silent if Web Audio is unavailable.
  }
}

export function playBattleStartSfx() {
  withAudio((ctx, dest, now) => {
    const notes = [392, 523.25, 659.25, 783.99, 659.25, 880, 1046.5];
    notes.forEach((freq, i) => {
      tone(ctx, dest, "square", freq, now + i * 0.07, 0.08, 0.22);
    });
    tone(ctx, dest, "sawtooth", 196, now + 0.5, 0.14, 0.28, 98);
    tone(ctx, dest, "square", 523.25, now + 0.5, 0.14, 0.2);
    tone(ctx, dest, "square", 783.99, now + 0.5, 0.14, 0.16);
    noiseBurst(ctx, dest, now + 0.5, 0.08, 0.18, 1800, "highpass");
  });
}

export function playAttackSfx() {
  withAudio((ctx, dest, now) => {
    noiseBurst(ctx, dest, now, 0.09, 0.28, 2400, "bandpass");
    tone(ctx, dest, "sawtooth", 180, now + 0.03, 0.12, 0.32, 70);
    tone(ctx, dest, "triangle", 90, now + 0.04, 0.14, 0.26, 48);
  });
}

export function playSpellSfx(kind: SpellKind) {
  withAudio((ctx, dest, now) => {
    if (kind === "damage") {
      noiseBurst(ctx, dest, now, 0.18, 0.2, 900, "bandpass");
      tone(ctx, dest, "sawtooth", 220, now, 0.22, 0.18, 660);
      tone(ctx, dest, "square", 440, now + 0.08, 0.16, 0.14, 880);
      return;
    }
    tone(ctx, dest, "triangle", 523.25, now, 0.12, 0.2);
    tone(ctx, dest, "triangle", 659.25, now + 0.08, 0.12, 0.2);
    tone(ctx, dest, "sine", 783.99, now + 0.16, 0.16, 0.22);
    if (kind === "shield") {
      tone(ctx, dest, "square", 392, now + 0.04, 0.18, 0.1);
    }
  });
}

/** A roar from the chest, and the shield struck like a gong. */
export function playTauntSfx() {
  withAudio((ctx, dest, now) => {
    noiseBurst(ctx, dest, now, 0.42, 0.3, 520, "bandpass");
    tone(ctx, dest, "sawtooth", 130, now, 0.45, 0.34, 72);
    tone(ctx, dest, "sawtooth", 196, now + 0.02, 0.38, 0.2, 98);
    tone(ctx, dest, "triangle", 523.25, now + 0.12, 0.5, 0.16, 494);
    tone(ctx, dest, "square", 262, now + 0.12, 0.3, 0.08);
  });
}

export function playEnemyHitSfx() {
  withAudio((ctx, dest, now) => {
    noiseBurst(ctx, dest, now, 0.1, 0.26, 420, "lowpass");
    tone(ctx, dest, "sawtooth", 110, now, 0.16, 0.3, 55);
    tone(ctx, dest, "square", 73, now + 0.02, 0.14, 0.18, 40);
  });
}

export function playVictorySfx(leveledUp = false) {
  withAudio((ctx, dest, now) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      tone(ctx, dest, "square", freq, now + i * 0.09, 0.12, 0.22);
    });
    if (leveledUp) {
      playLevelUpFanfare(ctx, dest, now + 0.36);
    }
  });
}

function playLevelUpFanfare(ctx: AudioContext, dest: GainNode, now: number) {
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093];
  notes.forEach((freq, i) => {
    tone(ctx, dest, i % 2 === 0 ? "square" : "triangle", freq, now + i * 0.08, 0.14, 0.24);
  });
  tone(ctx, dest, "sawtooth", 196, now + 0.52, 0.22, 0.16, 392);
  tone(ctx, dest, "sine", 2093, now + 0.62, 0.28, 0.18);
}

export function playLevelUpSfx() {
  withAudio((ctx, dest, now) => {
    playLevelUpFanfare(ctx, dest, now);
  });
}

/** A rare find: a drop of glass that opens into a chord, longer and higher for the rarest. */
export function playWonderSfx(great: boolean) {
  withAudio((ctx, dest, now) => {
    const notes = great ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] : [659.25, 880, 1108.7];
    notes.forEach((note, i) => { tone(ctx, dest, "triangle", note, now + i * 0.075, 0.34, 0.2); tone(ctx, dest, "sine", note * 2, now + i * 0.075, 0.5, 0.07); });
    if (great) for (const note of [523.25, 783.99, 1046.5]) tone(ctx, dest, "sine", note, now + 0.5, 1.3, 0.12);
  });
}

export function playDeathSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "square", 392, now, 0.14, 0.22, 330);
    tone(ctx, dest, "square", 311, now + 0.14, 0.16, 0.2, 247);
    tone(ctx, dest, "sawtooth", 196, now + 0.3, 0.28, 0.24, 82);
  });
}

export function playHealSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "triangle", 349.23, now, 0.12, 0.2);
    tone(ctx, dest, "triangle", 440, now + 0.09, 0.12, 0.2);
    tone(ctx, dest, "sine", 523.25, now + 0.18, 0.18, 0.22);
  });
}

export function playBlockedSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "square", 140, now, 0.08, 0.2, 110);
    tone(ctx, dest, "sawtooth", 98, now + 0.07, 0.1, 0.16, 70);
  });
}

/** Steel on a shield. */
export function playShieldSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "triangle", 1250, now, 0.16, 0.16, 1080);
    tone(ctx, dest, "square", 2130, now, 0.07, 0.05, 1900);
    tone(ctx, dest, "sine", 190, now, 0.1, 0.28, 90);
  });
}

export function playStepSfx() {
  withAudio((ctx, dest, now) => {
    noiseBurst(ctx, dest, now, 0.035, 0.06, 700, "bandpass");
    tone(ctx, dest, "triangle", 180, now, 0.03, 0.05, 140);
  });
}

export function playUiSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "triangle", 660, now, 0.05, 0.1, 880);
    tone(ctx, dest, "sine", 990, now + 0.04, 0.06, 0.08);
  });
}

export function playSkillUpSfx() {
  withAudio((ctx, dest, now) => {
    tone(ctx, dest, "sine", 784, now, 0.08, 0.12, 988);
    tone(ctx, dest, "triangle", 1175, now + 0.07, 0.1, 0.1);
  });
}
