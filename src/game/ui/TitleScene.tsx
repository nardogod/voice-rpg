import { useEffect, useRef } from "react";
import { ITEMS } from "../content/data";
import { darker, hash, mix } from "../art/pixelArt";
import { textPix } from "../art/pixelFont";
import { characterSprite, monsterEyes } from "../art/sprites";
import { pineSprite, treeSprite } from "../art/props";
import { glow as blob } from "../art/glow";
import { DETAIL } from "../art/relief";
import { solid } from "../art/solid";
import type { EquipmentState } from "../types";

/** The opening picture: four heroes around a fire, and something looking back from the dark. */
const W = 288;
const H = 120;
const GROUND = 96;
/** A pixel of the figures, in pixels of this scene. */
const FIT = 0.8;
const FIRE = { x: 144, y: 98 };

const wear = (head: string, armor: string, legs: string, boots: string, weapon: string, shield?: string): EquipmentState => ({
  head: ITEMS[head] ?? null,
  armor: ITEMS[armor] ?? null,
  legs: ITEMS[legs] ?? null,
  boots: ITEMS[boots] ?? null,
  weapon: ITEMS[weapon],
  shield: shield ? ITEMS[shield] : null,
});

const HEROES = [
  { x: 92, look: wear("orc_helmet", "orc_armor", "orc_legs", "orc_boots", "orc_mace", "lord_shield"), facing: "east", body: { branch: "guardian" } },
  { x: 117, look: wear("silk_hat", "silk_robe", "silk_legs", "silk_boots", "widow_wand"), facing: "east", body: { branch: "elemental", girl: true } },
  { x: 171, look: wear("arcane_hat", "arcane_robe", "silk_legs", "silk_boots", "lord_rod"), facing: "west", body: { branch: "classic" } },
  { x: 196, look: wear("leather_helmet", "leather_armor", "leather_legs", "leather_boots", "hunter_bow"), facing: "west", body: { branch: "hunter", girl: true } },
] as const;

function backdrop(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const dot = (x: number, y: number, color: string, w = 1, h = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const sky = ["#120d2a", "#19133a", "#251a4c", "#38245c", "#553066", "#7c4068"];
  for (let y = 0; y < GROUND; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const step = (y / GROUND) * (sky.length - 1) + ((x + y) % 2 ? 0.25 : -0.25);
      dot(x, y, sky[Math.max(0, Math.min(sky.length - 1, Math.round(step)))]);
    }
  }
  for (let y = -11; y <= 11; y += 1) {
    for (let x = -11; x <= 11; x += 1) {
      const far = Math.hypot(x, y);
      if (far > 11) continue;
      const crater = Math.hypot(x + 3, y - 2) < 2.6 || Math.hypot(x - 4, y + 4) < 1.8 || Math.hypot(x - 3, y - 5) < 1.5;
      dot(262 + x, 20 + y, crater ? "#d9cfae" : x + y > 7 ? "#e3d8b4" : "#fff6d8");
    }
  }
  // Two ridges of mountains, the nearer one darker.
  for (const [base, height, tone, seed] of [[84, 34, "#3a2a5c", 5], [92, 24, "#261c42", 9]] as const) {
    for (let x = 0; x < W; x += 1) {
      const wave = Math.abs(((x + seed * 13) % 58) / 29 - 1) * 0.6 + Math.abs(((x + seed * 7) % 34) / 17 - 1) * 0.3 + hash(x >> 1, seed, 3) * 0.08;
      const top = Math.round(base - height * wave);
      dot(x, top, tone, 1, GROUND - top);
      dot(x, top, mix(tone, "#a77ab0", 0.4));
    }
  }
  for (let y = GROUND - 2; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const lit = Math.max(0, 1 - Math.hypot((x - FIRE.x) / 92, (y - FIRE.y - 4) / 24));
      const noise = hash(x, y, 12);
      if (y === GROUND - 2 && noise > 0.5) continue;
      dot(x, y, mix(noise > 0.8 ? "#2c4a3c" : noise > 0.35 ? "#1d3530" : "#16292a", noise > 0.6 ? "#e0a24e" : "#a8743a", lit * 0.75));
    }
  }
  return canvas;
}

export function TitleScene({ tagline }: { tagline: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    const back = backdrop();
    const logo = textPix("VOICE RPG", "#ffb83e", "#3a1420").toCanvas();
    const small = textPix(tagline, "#e8dcf5").toCanvas();
    const pine = pineSprite();
    const tree = treeSprite();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let raf = 0;
    /** The drawing with its volume, standing on a point. */
    const put = (sprite: HTMLCanvasElement, x: number, y: number) => ctx.drawImage(solid(sprite), x - (sprite.width * FIT) / 2, y - sprite.height * FIT, sprite.width * FIT, sprite.height * FIT);
    const look = (eyes: HTMLCanvasElement, x: number, y: number) => ctx.drawImage(eyes, x - (eyes.width * FIT) / 2, y - eyes.height * FIT, eyes.width * FIT, eyes.height * FIT);
    const paint = (now: number) => {
      ctx.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
      ctx.globalAlpha = 1;
      ctx.drawImage(solid(back, "ground"), 0, 0, W, H);
      for (let i = 0; i < 46; i += 1) {
        ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(now / 1400 + i * 1.7));
        ctx.fillStyle = i % 5 ? "#cfc4f0" : "#fff6d8";
        ctx.fillRect(Math.floor(hash(i, 1, 21) * W), Math.floor(hash(i, 2, 22) * 56), 1, 1);
      }
      ctx.globalAlpha = 1;
      for (const [x, y, kind] of [[70, 97, 1], [216, 96, 1], [42, 101, 0], [244, 102, 0], [14, 104, 1], [272, 105, 1], [-4, 112, 0]] as const) put(kind ? pine : tree, x, y);
      // Shade over the wood, so the fire is the one bright spot.
      ctx.globalCompositeOperation = "multiply";
      const dark = ctx.createRadialGradient(FIRE.x, FIRE.y, 14, FIRE.x, FIRE.y, 118);
      dark.addColorStop(0, "#ffffff");
      dark.addColorStop(0.45, "#c9a0a4");
      dark.addColorStop(1, "#40386e");
      ctx.fillStyle = dark;
      for (let y = 24; y < 60; y += 1) {
        ctx.globalAlpha = (y - 24) / 36;
        ctx.fillRect(0, y, W, 1);
      }
      ctx.globalAlpha = 1;
      ctx.fillRect(0, 60, W, H - 60);
      ctx.globalCompositeOperation = "source-over";
      const blink = Math.floor(now / 170) % 23;
      if (blink > 1) look(monsterEyes("orc_warlord", 0, false), 28, 112);
      if (blink !== 9) look(monsterEyes("wolf", 0, true), 232, 110);
      if (blink !== 15) look(monsterEyes("wolf", 0, false), 60, 112);

      HEROES.forEach((hero, i) => {
        const breath = Math.floor(now / 560 + i * 0.6) % 2 === 0 ? "idle" : "breathe";
        ctx.fillStyle = "rgba(8, 6, 18, 0.45)";
        ctx.fillRect(hero.x - 7, GROUND + 9 + (i % 3 ? 4 : 0), 14, 3);
        const sprite = characterSprite(hero.look, hero.facing, breath, 0, hero.body);
        put(sprite, hero.x, GROUND + 12 + (i % 3 ? 4 : 0));
      });

      ctx.fillStyle = "#4d311f";
      ctx.fillRect(FIRE.x - 7, FIRE.y + 9, 14, 3);
      ctx.fillStyle = "#7d5434";
      ctx.fillRect(FIRE.x - 5, FIRE.y + 7, 10, 3);
      ctx.globalCompositeOperation = "lighter";
      // The fire and its embers are light, like every flame in the game.
      for (let i = 0; i < 26; i += 1) {
        const t = (now / 760 + hash(i, 6, 33)) % 1;
        const x = FIRE.x + (hash(i, 7, 34) - 0.5) * 15 * (1 - t * 0.7) + Math.sin(t * 6 + i) * 1.4;
        blob(ctx, x, FIRE.y + 8 - t * 22, 6.5 - t * 4.5, t < 0.25 ? "#ffd866" : t < 0.6 ? "#ff8a2a" : "#d83a1a", (1 - t) * 0.75, 1.4);
      }
      for (let i = 0; i < 12; i += 1) {
        const t = (now / 2600 + hash(i, 4, 31)) % 1;
        blob(ctx, FIRE.x + (hash(i, 5, 32) - 0.5) * 16 + Math.sin(t * 7 + i) * 5, FIRE.y - t * 50, 1.6, t < 0.4 ? "#ffd04a" : "#ff7a3a", 1 - t);
      }
      ctx.globalCompositeOperation = "source-over";
      const glow = ctx.createRadialGradient(FIRE.x, FIRE.y + 2, 2, FIRE.x, FIRE.y + 2, 74 + Math.sin(now / 110) * 3);
      glow.addColorStop(0, "rgba(255, 170, 80, 0.42)");
      glow.addColorStop(1, "rgba(255, 120, 50, 0)");
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = glow;
      ctx.fillRect(0, 20, W, H - 20);
      ctx.globalCompositeOperation = "source-over";

      const scale = 4;
      const left = Math.round((W - logo.width * scale) / 2);
      const top = -4;
      ctx.drawImage(solid(logo), left, top, logo.width * scale, logo.height * scale);
      ctx.drawImage(small, Math.round((W - small.width) / 2), 46);
      // Someone who wants no motion still waits for the shaped pictures to arrive.
      if (!still || performance.now() - began < 1500) raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [tagline]);

  return <canvas ref={ref} width={W * DETAIL} height={H * DETAIL} className="title-scene" role="img" aria-label="Voice RPG" style={{ backgroundColor: darker("#19133a") }} />;
}
