import { useEffect, useRef, useState } from "react";
import { ARTS } from "../battle/arts";
import { MONSTERS, REGIONS } from "../content/data";
import { textPix } from "../art/pixelFont";
import { solid } from "../art/solid";
import type { Lang } from "../types";

/** The opening: the world as it looks in the game, one land after another, under the name of the game. */
const VIEWS = [
  { file: "city", name: { pt: "Vila Segura", en: "Safe Village" } },
  { file: "storm", name: { pt: "Estrada da Guerra", en: "War Road" } },
  { file: "wheat", name: { pt: "Campos de Trigo", en: "The Wheat Fields" } },
  { file: "lair", name: { pt: "Covil do Dragão", en: "Dragon's Lair" } },
  { file: "temple", name: { pt: "O Templo e o Canal", en: "The Temple and the Canal" } },
  { file: "oasis", name: { pt: "Oásis das Tendas", en: "The Oasis" } },
] as const;
const EACH_MS = 7000;
const FACTS = {
  lands: REGIONS.filter(({ id }) => !id.startsWith("dock")).length, spells: Object.keys(ARTS).length - 1,
  beasts: Object.keys(MONSTERS).filter((id) => !id.startsWith("echo_")).length,
};

export function TitleScene({ lang }: { lang: Lang }) {
  const pt = lang === "pt";
  const logo = useRef<HTMLCanvasElement>(null);
  const [at, setAt] = useState(0);
  // Each picture is fetched just before its turn.
  const [ready, setReady] = useState(1);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setAt((n) => (n + 1) % VIEWS.length), EACH_MS);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => setReady((n) => Math.max(n, Math.min(VIEWS.length, at + 2))), 1200); return () => window.clearTimeout(timer); }, [at]);

  useEffect(() => {
    const canvas = logo.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const name = textPix("VOICE RPG", "#ffb83e", "#3a1420").toCanvas();
    // The shaped drawing arrives a moment later than the flat one.
    const paint = () => {
      const picture = solid(name);
      [canvas.width, canvas.height] = [name.width * 12, name.height * 12];
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
    };
    paint();
    const timers = [250, 900, 2000].map((ms) => window.setTimeout(paint, ms));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <div className="title-scene" data-testid="title-scene">
      {VIEWS.slice(0, ready).map((view, i) => <img key={view.file} className={i === at ? "is-on" : ""} src={`${import.meta.env.BASE_URL}title/${view.file}.webp`} alt="" />)}
      <div className="title-front">
        <canvas ref={logo} role="img" aria-label="Voice RPG" />
        <p>{pt ? "Sua voz é a sua arma" : "Your voice is your weapon"}</p>
      </div>
      <span className="title-place" aria-hidden="true">{VIEWS[at].name[lang]}</span>
      <ul className="title-facts">
        <li><b>4</b> {pt ? "ilhas" : "isles"}</li>
        <li><b>{FACTS.lands}</b> {pt ? "regiões" : "lands"}</li>
        <li><b>8</b> {pt ? "classes" : "callings"}</li>
        <li><b>{FACTS.spells}</b> {pt ? "magias" : "spells"}</li>
        <li><b>{FACTS.beasts}</b> {pt ? "monstros" : "monsters"}</li>
      </ul>
    </div>
  );
}
