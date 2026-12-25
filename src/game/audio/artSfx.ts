import { isGrand, type Art } from "../battle/arts";
import { getNoiseBuffer, noiseBurst, tone, withAudio } from "./sfx";

/** Air that rushes from one pitch to another: wind, fire, a blade, a wave. */
function sweep(ctx: AudioContext, dest: AudioNode, start: number, seconds: number, peak: number, from: number, to: number, type: BiquadFilterType = "bandpass", q = 1.2): void {
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = getNoiseBuffer(ctx);
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + seconds * 0.22);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  src.connect(filter); filter.connect(gain); gain.connect(dest);
  src.start(start); src.stop(start + seconds + 0.02);
}
/** A deep blow that shakes the floor. */
const boom = (ctx: AudioContext, dest: AudioNode, at: number, power: number, low = 38): void => { tone(ctx, dest, "sine", low * 3.4, at, 0.42 * power, 0.55, low); noiseBurst(ctx, dest, at, 0.3 * power, 0.3, 160, "lowpass"); };

type Play = (ctx: AudioContext, dest: AudioNode, now: number, art: Art, key: number, power: number) => void;
/** `key` shifts the pitch, so two spells of the same matter never sound the same. */
const ELEMENTS: Record<Art["element"], Play> = {
  physical: (ctx, dest, now, art, key, power) => {
    if (art.branch === "hunter") {
      tone(ctx, dest, "triangle", 210 * key, now, 0.12, 0.34, 85); noiseBurst(ctx, dest, now, 0.04, 0.3, 2600);
      sweep(ctx, dest, now + 0.03, 0.26 * power, 0.26, 3400 * key, 900);
      if (art.shape === "cone" || art.shape === "chain" || art.shape === "rain") for (let i = 1; i < 4; i += 1) { tone(ctx, dest, "triangle", (190 + i * 22) * key, now + i * 0.06, 0.09, 0.22, 80); sweep(ctx, dest, now + i * 0.06, 0.2, 0.16, 3000, 1100); }
      return;
    }
    sweep(ctx, dest, now, 0.2 * power, 0.5, 700 * key, 4200 * key, "bandpass", 1.6);
    tone(ctx, dest, "square", 1900 * key, now + 0.09, 0.07, 0.07, 1250); tone(ctx, dest, "triangle", 2650 * key, now + 0.1, 0.2, 0.08, 2300);
    if (art.branch !== "assassin") boom(ctx, dest, now + 0.1, 0.5 * power, 52 * key);
    else tone(ctx, dest, "triangle", 3300 * key, now + 0.05, 0.12, 0.09, 2500);
  },
  fire: (ctx, dest, now, _art, key, power) => { sweep(ctx, dest, now, 0.5 * power, 0.55, 260 * key, 1500 * key, "lowpass", 0.8); for (let i = 0; i < 7; i += 1) noiseBurst(ctx, dest, now + 0.08 + i * 0.055 * power, 0.02, 0.2, 1400 + ((i * 733) % 1800)); tone(ctx, dest, "sawtooth", 95 * key, now, 0.34 * power, 0.16, 48); },
  ice: (ctx, dest, now, _art, key, power) => { for (const [i, f] of [1870, 2490, 3140, 2790, 3730].entries()) tone(ctx, dest, "triangle", f * key, now + i * 0.035, 0.24 * power, 0.12, f * key * 0.97); sweep(ctx, dest, now, 0.4 * power, 0.22, 5200, 2100, "highpass", 0.6); noiseBurst(ctx, dest, now + 0.16, 0.06, 0.26, 4200, "highpass"); },
  energy: (ctx, dest, now, _art, key, power) => { for (let i = 0; i < 6; i += 1) { noiseBurst(ctx, dest, now + i * 0.03, 0.03, 0.34, 1700 + ((i * 1117) % 3600), "bandpass"); tone(ctx, dest, "sawtooth", (320 + ((i * 419) % 900)) * key, now + i * 0.03, 0.03, 0.15, 160); } boom(ctx, dest, now + 0.12, 0.75 * power, 44); },
  earth: (ctx, dest, now, art, key, power) => {
    if (art.branch === "curse" || art.branch === "assassin") { for (let i = 0; i < 5; i += 1) tone(ctx, dest, "sine", (170 + ((i * 97) % 210)) * key, now + i * 0.06, 0.09, 0.26, 460 * key); sweep(ctx, dest, now, 0.42 * power, 0.26, 1900, 480); return; }
    sweep(ctx, dest, now, 0.36 * power, 0.34, 420 * key, 1700 * key); for (let i = 0; i < 5; i += 1) noiseBurst(ctx, dest, now + 0.05 + i * 0.05, 0.035, 0.24, 700 + ((i * 577) % 1100)); tone(ctx, dest, "triangle", 120 * key, now, 0.24 * power, 0.3, 70);
  },
  holy: (ctx, dest, now, _art, key, power) => { for (const [i, f] of [523, 659, 784, 1047, 1568].entries()) { tone(ctx, dest, "sine", f * key, now + i * 0.04, 0.42 * power, 0.14); tone(ctx, dest, "triangle", f * key * 2.01, now + i * 0.04, 0.2 * power, 0.035); } sweep(ctx, dest, now, 0.5 * power, 0.13, 2400, 6800, "highpass", 0.5); },
  death: (ctx, dest, now, _art, key, power) => { tone(ctx, dest, "sawtooth", 155 * key, now, 0.6 * power, 0.17, 62); tone(ctx, dest, "sawtooth", 164 * key, now, 0.6 * power, 0.15, 58); tone(ctx, dest, "sine", 620 * key, now + 0.05, 0.5 * power, 0.12, 290); sweep(ctx, dest, now, 0.6 * power, 0.28, 1300, 260, "bandpass", 3); },
};

/** The sound of a spell: its matter, its size and what it does. */
export function playArtSfx(art: Art): void {
  withAudio((ctx, dest, now) => {
    // Twenty-four spells of a calling, each at a pitch of its own.
    const key = 0.8 + ((art.slot * 3 + art.pick * 5) % 11) * 0.045;
    const power = isGrand(art) ? 1.9 : art.shape === "one" ? 0.85 : 1.15;
    if (art.shape === "back" || art.shape === "rush" || art.fx.hide) sweep(ctx, dest, now, 0.24, 0.45, 500, 3600);
    if (art.shape === "ally") { const wolf = art.fx.pet === "wolf"; tone(ctx, dest, "sawtooth", wolf ? 310 : 118, now, 0.28, 0.2, wolf ? 560 : 82); tone(ctx, dest, "triangle", wolf ? 560 : 92, now + 0.26, 0.4, 0.2, wolf ? 330 : 60); }
    if (art.shape === "self") {
      if (art.fx.heal || art.fx.regen) { for (const [i, f] of [440, 554, 659, 880].entries()) tone(ctx, dest, "sine", f * key, now + i * 0.07, 0.34, 0.2); sweep(ctx, dest, now, 0.6, 0.1, 1800, 5200, "highpass", 0.5); }
      if (art.fx.shield || art.fx.reflect || art.fx.undying) { tone(ctx, dest, "triangle", 196 * key, now, 0.6, 0.32); tone(ctx, dest, "triangle", 294 * key, now, 0.6, 0.22); tone(ctx, dest, "square", 1180 * key, now + 0.02, 0.3, 0.05, 1120); }
      if (art.fx.rage || art.fx.haste || art.fx.next) { for (let i = 0; i < 3; i += 1) tone(ctx, dest, "sawtooth", (147 + i * 49) * key, now + i * 0.07, 0.2, 0.2, (220 + i * 73) * key); boom(ctx, dest, now + 0.05, 0.5, 48); }
      return;
    }
    ELEMENTS[art.element](ctx, dest, now, art, key, power);
    if (art.fx.pull) tone(ctx, dest, "sine", 90, now, 0.7, 0.4, 34);
    if (isGrand(art)) { boom(ctx, dest, now + (art.fx.late ?? 0.2), 1.7, 32); sweep(ctx, dest, now + (art.fx.late ?? 0.2), 1.1, 0.3, 900, 90, "lowpass", 0.7); }
  });
}

/** A blow at a tree, a vein or a plant; the last one brings it down. */
export function playWorkSfx(trade: string, strike = false, last = false): void {
  withAudio((ctx, dest, now) => {
    const shift = 0.92 + Math.random() * 0.16;
    if (trade === "woodcutting") {
      noiseBurst(ctx, dest, now, 0.05, 0.5, 900 * shift, "bandpass"); tone(ctx, dest, "triangle", 230 * shift, now, 0.11, 0.5, 105); tone(ctx, dest, "sine", 125 * shift, now, 0.14, 0.4, 72);
      if (last) { for (let i = 0; i < 6; i += 1) noiseBurst(ctx, dest, now + 0.12 + i * (0.12 - i * 0.012), 0.03, 0.34, 1300 - i * 90); sweep(ctx, dest, now + 0.45, 0.5, 0.36, 2400, 420); boom(ctx, dest, now + 0.85, 1.3, 40); }
    } else if (trade === "mining") {
      tone(ctx, dest, "square", 2050 * shift, now, 0.05, 0.1, 1700); tone(ctx, dest, "triangle", 2900 * shift, now, 0.26, 0.17, 2820 * shift); tone(ctx, dest, "triangle", 4120 * shift, now, 0.18, 0.08); noiseBurst(ctx, dest, now, 0.05, 0.42, 1900, "bandpass");
      if (last) { boom(ctx, dest, now + 0.1, 0.9, 50); for (let i = 0; i < 7; i += 1) noiseBurst(ctx, dest, now + 0.15 + i * 0.06, 0.05, 0.24, 500 + ((i * 331) % 900)); }
    } else { sweep(ctx, dest, now, 0.16, 0.36, 1500 * shift, 3800); noiseBurst(ctx, dest, now + 0.1, 0.03, 0.3, 2600); if (last) sweep(ctx, dest, now + 0.12, 0.3, 0.26, 3200, 1100); }
    if (strike) for (const [i, f] of [1047, 1319, 1568].entries()) tone(ctx, dest, "sine", f, now + 0.04 + i * 0.05, 0.22, 0.2);
  });
}
