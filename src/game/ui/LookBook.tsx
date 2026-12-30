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
      <div className="look-row">{SKINS.map((skin) => { const gear = gearOf(skin, girl); return card(skin.id, ((girl && skin.hers) || skin.names)[lang], <Likeness who={{ gear, body: bodyOf(skin, girl, tone), cape: 0, costume: skin.id }} old={() => skinSprite(skin.id, girl, "south", "idle", bodyOf(skin, girl, tone).skin) ?? characterSprite(gear, "south", "idle", 0, bodyOf(skin, girl, tone))} className="monster-portrait" width={104} height={104} />); })}</div>
      <div className="log-title">{pt ? "MONTARIAS" : "MOUNTS"}</div>
      <div className="look-row">{MOUNTS.map((mount) => card(mount.id, mount.names[lang], <MonsterPicture id={mount.beast} size={72} />))}</div>
    </div>
  );
}
