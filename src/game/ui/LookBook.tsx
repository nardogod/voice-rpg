import { useEffect, useState } from "react";
import { bodyOf, gearOf } from "../art/lookGear";
import { Likeness } from "../art/Likeness";
import { onSheet, skinSprite } from "../art/skinSheet";
import { characterSprite } from "../art/sprites";
import { MonsterPicture } from "../art/icons";
import { LOOKS_SHUT, MOUNTS, SKINS } from "../content/looks";
import type { Lang } from "../types";

/** The skins and the mounts of Jacinto: to be looked at. */
export function LookBook({ lang, girl: own, tone }: { lang: Lang; girl: boolean; tone?: number }) {
  const pt = lang === "pt";
  const [girl, setGirl] = useState(own);
  const [addons, setAddons] = useState<Record<1 | 2, boolean>>({ 1: true, 2: true });
  const [behind, setBehind] = useState(false);
  const part = (addons[1] ? 1 : 0) + (addons[2] ? 2 : 0);
  const [, setCame] = useState(0);
  useEffect(() => onSheet(() => setCame((n) => n + 1)), []);
  const card = (id: string, name: string, picture: React.ReactNode) => (
    <div key={id} className="look-card" data-testid={`look-${id}`} aria-disabled="true">
      {picture}
      <strong>{name}</strong>
      <small>{LOOKS_SHUT[lang]}</small>
    </div>
  );
  return (
    <div className="look-book" data-testid="look-book">
      <div className="look-who">
        <span className="log-title">SKINS</span>
        {[false, true].map((her) => <button key={String(her)} type="button" className={`btn btn-compact${girl === her ? " btn-primary" : ""}`} aria-pressed={girl === her} data-testid={`look-${her ? "her" : "him"}`} onClick={() => setGirl(her)}>{her ? (pt ? "Feminino" : "Female") : pt ? "Masculino" : "Male"}</button>)}
      </div>
      <div className="look-who">
        <span className="look-tale">{[pt ? "Só a roupa" : "Outfit alone", pt ? "Roupa + addon 1" : "Outfit + addon 1", pt ? "Roupa + addon 2" : "Outfit + addon 2", pt ? "Completa: roupa + 2 addons" : "Complete: outfit + 2 addons"][part]}</span>
        {([1, 2] as const).map((n) => <button key={n} type="button" className={`btn btn-compact${addons[n] ? " btn-primary" : ""}`} aria-pressed={addons[n]} data-testid={`look-addon-${n}`} onClick={() => setAddons({ ...addons, [n]: !addons[n] })}>Addon {n}</button>)}
        <button type="button" className="btn btn-compact" aria-pressed={behind} data-testid="look-turn" onClick={() => setBehind(!behind)}>{pt ? "Virar" : "Turn"}</button>
      </div>
      <div className="look-row">{SKINS.map((skin) => { const gear = gearOf(skin, girl); return card(skin.id, ((girl && skin.hers) || skin.names)[lang], <Likeness who={{ gear, body: bodyOf(skin, girl, tone), cape: 0, costume: part === 3 ? skin.id : `${skin.id}/${part}` }} face={behind ? Math.PI - 0.35 : undefined} old={() => skinSprite(skin.id, girl, behind ? "north" : "south", "idle", bodyOf(skin, girl, tone).skin, part) ?? characterSprite(gear, behind ? "north" : "south", "idle", 0, bodyOf(skin, girl, tone))} className="monster-portrait" width={104} height={104} />); })}</div>
      <div className="log-title">{pt ? "MONTARIAS" : "MOUNTS"}</div>
      <div className="look-row">{MOUNTS.map((mount) => card(mount.id, mount.names[lang], <MonsterPicture id={mount.beast} size={72} />))}</div>
    </div>
  );
}
