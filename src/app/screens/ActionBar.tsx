import { useEffect, useRef, useState } from "react";
import { SpellIcon } from "../../game/art/spellIcons";
import { ROW, TAKEN } from "../../game/player/barPlan";
import { barHand, barOf, bindKey, flipRows, keyLabel, keyName, moveTo, takeOff } from "../../game/player/hotbar";
import type { BarPlan } from "../../game/types";
import type { App } from "../useGame";
import { useFaces } from "./barFaces";
import { ItemIcon } from "../../game/art/icons";
import { WEAR_KEYS, WEAR_SLOTS } from "../../game/battle/pieces";
import { SLOT_NAMES, openPiece as waits, openWear } from "../../game/player/pieces";

/** The two rows of buttons of the computer. The player says what goes where, and which key it has. */
export function ActionBar({ app }: { app: App }) {
  const { game, lang, runAction } = app;
  const pt = lang === "pt";
  const { player } = game;
  const { slots, keys, out } = barOf(player);
  const [editing, setEditing] = useState(false);
  const [held, setHeld] = useState<number | string | null>(null);
  const [binding, setBinding] = useState(false);
  const [note, setNote] = useState("");
  const [over, setOver] = useState<number | null>(null);
  const [piece, setPiece] = useState<number | null>(null);
  const { faceOf } = useFaces(app);

  /** The page of one spell, in the window of all of them. */
  const openArt = (id: string) => {
    app.openSkills("spells");
    window.setTimeout(() => { const card = document.querySelector(`[data-testid="spell-${id}"]`); card?.scrollIntoView({ block: "center" }); card?.classList.add("is-shown"); }, 90);
  };
  const save = (bar: BarPlan | null) => { runAction({ type: "set_bar", bar }); setNote(""); };
  const stop = () => { setEditing(false); setHeld(null); setBinding(false); setNote(""); };
  const drop = (to: number) => {
    setBinding(false);
    if (held === null) { setHeld(to); return; }
    if (held !== to) save(moveTo(player, held, to));
    setHeld(null);
  };

  // The keyboard comes here: the slot is the same whether it is clicked or pressed.
  const press = useRef<(slot: number, byKey: boolean) => void>(() => undefined);
  press.current = (slot, byKey) => { if (!editing && slots[slot]) faceOf(slots[slot]!)?.use(byKey); };
  useEffect(() => {
    const hand = (slot: number, byKey: boolean) => press.current(slot, byKey);
    barHand.press = hand;
    return () => { if (barHand.press === hand) barHand.press = null; };
  }, []);

  const listen = useRef<(event: KeyboardEvent) => void>(() => undefined);
  listen.current = (event) => {
    if (event.key === "Escape") { event.stopImmediatePropagation(); if (binding) setBinding(false); else stop(); return; }
    if (!binding || typeof held !== "number") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const key = event.ctrlKey || event.altKey || event.metaKey ? null : keyName(event);
    if (!key) return;
    const bar = bindKey(player, held, key);
    if (!bar) { const what = TAKEN[key.replace("shift+", "")][lang]; setNote(pt ? `${keyLabel(key)} já serve para ${what}. Escolha outra.` : `${keyLabel(key)} is for ${what}. Pick another.`); return; }
    save(bar);
    setBinding(false);
  };
  useEffect(() => {
    if (!editing) return;
    const onKey = (event: KeyboardEvent) => listen.current(event);
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [editing]);

  const picked = typeof held === "number" ? held : null;
  const shown = !editing && over !== null && slots[over] ? faceOf(slots[over]!) : null;
  /** The wheel of masteries, at one piece. */
  const openPiece = (id: string) => { app.setSkillsFocus(id); app.openSkills("mastery"); };
  const pieceShown = !editing && piece !== null ? faceOf(`wear:${piece}`) : null;
  const draggable = (from: number | string) => ({
    draggable: editing,
    onDragStart: (event: React.DragEvent) => { event.dataTransfer.setData("text/plain", String(from)); event.dataTransfer.effectAllowed = "move"; setHeld(from); setBinding(false); },
    onDragEnd: () => setHeld(null),
  });
  const slotButton = (entry: string | null, slot: number) => {
    const face = entry ? faceOf(entry) : null;
    const share = Math.min(1, face?.share ?? 0);
    return (
      <button key={slot} type="button" data-testid={`slot-${slot}`} {...(entry ? draggable(slot) : {})}
        className={`bar-slot${!face ? " is-empty" : ""}${face?.shut ? " is-shut" : ""}${face?.dim ? " is-dry" : ""}${face?.on ? " is-on" : ""}${face?.wanted ? " is-wanted" : ""}${face?.rare ? " is-rare" : ""}${face?.kind ? ` is-${face.kind}` : ""}${face?.count ? " has-count" : ""}${picked === slot ? " is-held" : ""}`}
        aria-label={`${keyLabel(keys[slot])}: ${face?.name ?? (pt ? "vazio" : "empty")}`}
        onClick={() => (editing ? drop(slot) : face?.use(false))}
        onContextMenu={(event) => { event.preventDefault(); if (face?.art && !editing) return openArt(face.art); setEditing(true); setHeld(slot); setBinding(false); }}
        onDragOver={(event) => { if (editing) event.preventDefault(); }}
        onDrop={(event) => { event.preventDefault(); if (editing) drop(slot); }}
        onPointerEnter={() => { setOver(slot); if (face?.art) app.setAimed(face.art); }}
        onPointerLeave={() => { setOver((at) => (at === slot ? null : at)); app.setAimed(null); }}>
        <kbd>{binding && picked === slot ? "?" : keyLabel(keys[slot])}</kbd>
        {face?.icon ? <span className="art-face">{face.icon}{share > 0 ? <i style={{ height: `${share * 100}%` }} /> : null}{(face.rest ?? 0) > 950 ? <b>{Math.ceil(face.rest! / 1000)}</b> : null}</span> : null}
        {face ? <span className="bar-words"><strong>{face.name}</strong>{face.note ? <small>{face.note}</small> : null}</span> : null}
      </button>
    );
  };

  return (
    <div className={`action-bar${editing ? " is-editing" : ""}`} data-testid="action-bar">
      {editing ? (
        <div className="bar-desk" data-testid="bar-desk">
          <div className="bar-desk-head">
            <strong>{pt ? "Organizar a barra" : "Arrange the bar"}</strong>
            <span>{note || (binding ? (pt ? "Aperte a tecla nova. Shift + tecla também vale." : "Press the new key. Shift + key works too.") : held !== null ? (pt ? "Agora clique no espaço para onde vai." : "Now click the slot it goes to.") : pt ? "Arraste, ou clique em um botão e depois no lugar novo." : "Drag, or click a button and then its new place.")}</span>
            <button type="button" className="btn btn-primary btn-compact" data-testid="bar-done" onClick={stop}>{pt ? "Pronto" : "Done"}</button>
          </div>
          <div className="bar-desk-tools">
            <button type="button" className={`btn btn-compact${binding ? " is-active" : ""}`} data-testid="bar-bind" disabled={picked === null} onClick={() => { setBinding((on) => !on); setNote(""); }}>{picked === null ? (pt ? "Trocar a tecla" : "Change the key") : pt ? `Trocar a tecla ${keyLabel(keys[picked])}` : `Change key ${keyLabel(keys[picked])}`}</button>
            <button type="button" className="btn btn-compact" data-testid="bar-off" disabled={picked === null || !slots[picked]} onClick={() => { if (picked !== null) save(takeOff(player, picked)); setHeld(null); }}>{pt ? "Tirar da barra" : "Take off the bar"}</button>
            <button type="button" className="btn btn-compact" data-testid="bar-flip" onClick={() => { save(flipRows(player)); setHeld(null); }}>{pt ? "Trocar as fileiras" : "Swap the rows"}</button>
            <button type="button" className="btn btn-compact" data-testid="bar-reset" onClick={() => { save(null); setHeld(null); }}>{pt ? "Voltar ao padrão" : "Back to the usual"}</button>
          </div>
          <div className="bar-tray" data-testid="bar-tray" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); if (picked !== null && slots[picked]) save(takeOff(player, picked)); setHeld(null); }}>
            {out.length === 0 ? <span className="muted">{pt ? "Fora da barra: nada. Solte aqui o que não usa." : "Off the bar: nothing. Drop here what you do not use."}</span> : out.map((entry) => {
              const face = faceOf(entry);
              return face ? <button key={entry} type="button" className={`bar-slot${held === entry ? " is-held" : ""}`} {...draggable(entry)} onClick={() => { setHeld(entry); setBinding(false); }}>{face.icon ? <span className="art-face">{face.icon}</span> : null}<span className="bar-words"><strong>{face.name}</strong></span></button> : null;
            })}
          </div>
        </div>
      ) : null}
      {shown && over !== null ? (
        <div className="bar-tip" role="tooltip" style={{ left: `${(((over % ROW) + 0.5) / ROW) * 100}%` }}>
          <div className="tip-head">{shown.icon ? <span className="art-face">{shown.icon}</span> : null}<span><strong>{shown.name} <kbd>{keyLabel(keys[over])}</kbd></strong>{shown.about ? <em>{shown.about}</em> : null}</span></div>
          {shown.hint.map((line) => <span key={line}>{line}</span>)}
          {shown.art ? <small>{pt ? "Botão direito: ver no menu de magias" : "Right click: see it in the window of spells"}</small> : null}
        </div>
      ) : null}
      {pieceShown && piece !== null ? (
        <div className="bar-tip" role="tooltip" style={{ left: "88%" }}>
          <div className="tip-head"><span className="art-face">{pieceShown.icon}</span><span><strong>{pieceShown.name} <kbd>{WEAR_KEYS[piece]}</kbd></strong><em>{SLOT_NAMES[WEAR_SLOTS[piece]][lang]} · {pieceShown.about}</em></span></div>
          {pieceShown.hint.map((line) => <span key={line}>{line}</span>)}
        </div>
      ) : null}
      <div className="bar-rows">{slots.map(slotButton)}</div>
      <div className="bar-wear" data-testid="bar-wear">
        {WEAR_SLOTS.map((id, i) => {
          const face = faceOf(`wear:${i}`);
          const share = Math.min(1, face?.share ?? 0);
          const worn = player.equipment[id];
          return (
            <button key={id} type="button" data-testid={`wear-${id}`} className={`bar-slot is-piece${face ? "" : " is-empty"}${face?.dim ? " is-dry" : ""}${face?.wanted ? " is-wanted" : ""}${face?.kind ? ` is-${face.kind}` : ""}`}
              aria-label={`${WEAR_KEYS[i]}: ${face?.name ?? SLOT_NAMES[id][lang]}`} onClick={() => (face ? face.use(false) : openPiece(id))} onContextMenu={(event) => { event.preventDefault(); openPiece(id); }}
              onPointerEnter={() => { setPiece(i); if (face?.art) app.setAimed(face.art); }} onPointerLeave={() => { setPiece(null); app.setAimed(null); }}>
              <kbd>{keys.includes(WEAR_KEYS[i].toLowerCase()) ? "" : WEAR_KEYS[i]}</kbd>
              {face?.icon ? <span className="art-face">{face.icon}{share > 0 ? <i style={{ height: `${share * 100}%` }} /> : null}{(face.rest ?? 0) > 950 ? <b>{Math.ceil(face.rest! / 1000)}</b> : null}</span> : null}
              {worn ? <span className="piece-worn"><ItemIcon item={worn} size={18} /></span> : null}
            </button>
          );
        })}
        <button type="button" className="btn btn-compact" data-testid="bar-pieces" onClick={() => openPiece(WEAR_SLOTS.find((id) => waits(player, id)) ?? "head")}>{pt ? "Peças" : "Pieces"}{openWear(player) > 0 ? <b>{openWear(player)}</b> : null}</button>
      </div>
      <div className="bar-end">
        <button type="button" className="btn btn-compact" data-testid="art-book" title={pt ? "Trilha de magias (K)" : "Trail of spells (K)"} onClick={() => app.openSkills("spells")}>
          <SpellIcon spellId="inner_well" size={22} /><span>{pt ? "Magias" : "Spells"}</span>
        </button>
        <button type="button" className={`btn btn-compact${editing ? " is-active" : ""}`} data-testid="bar-edit" title={pt ? "Mudar a ordem e as teclas" : "Change the order and the keys"} onClick={() => (editing ? stop() : setEditing(true))}>
          <span>{editing ? (pt ? "Pronto" : "Done") : pt ? "Organizar" : "Arrange"}</span>{!editing && out.length > 0 ? <b title={pt ? "Fora da barra" : "Off the bar"}>+{out.length}</b> : null}
        </button>
      </div>
    </div>
  );
}
