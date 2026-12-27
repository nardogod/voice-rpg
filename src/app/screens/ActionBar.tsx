import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArtIcon, SkillIcon, SpellIcon } from "../../game/art/spellIcons";
import { ItemIcon } from "../../game/art/icons";
import { unlockAudio } from "../../game/audio/sfx";
import { textOf, HEAL_SLOT, OPENS, PLACES, PRICE, giftOf, giftText, type Art } from "../../game/battle/arts";
import { BREATH } from "../../game/battle/engine";
import { shapeName } from "../../game/battle/look";
import { blockChance } from "../../game/battle/might";
import { artPoints, battleOf, guarding, rankOf } from "../../game/battle/state";
import { TAUNT_MANA_COST } from "../../game/combat/coop";
import { RECALL_ID, recallMana, recallMinutes, recallPrice } from "../../game/combat/escape";
import { ITEMS, LIGHT_SPELLS } from "../../game/content/data";
import { PARTY_SPELLS } from "../../game/content/partySpells";
import { inventoryQty, quickPotion } from "../../game/helpers";
import { ROW, TAKEN } from "../../game/player/barPlan";
import { artOf, barHand, barOf, bindKey, flipRows, keyLabel, keyName, moveTo, takeOff } from "../../game/player/hotbar";
import { activeLight, minutesLeft } from "../../game/player/light";
import { POWER_WORDS, wordsFor } from "../../game/voice/powerWords";
import type { BarPlan } from "../../game/types";
import { mouseSpot } from "../pointer";
import type { App } from "../useGame";

const POTION_WAIT = 2000;
const KINDS = { strike: { pt: "Ataque", en: "Attack" }, heal: { pt: "Cura", en: "Heal" }, guard: { pt: "Defesa", en: "Defence" }, boost: { pt: "Reforço", en: "Boost" } } as const;
const sortOf = ({ fx, power }: Art): keyof typeof KINDS => (fx.guard || fx.aegis || fx.shield || fx.reflect || fx.undying ? "guard" : fx.bless || fx.regen || fx.flow || (fx.heal && power === 0) ? "heal" : power === 0 ? "boost" : "strike");
interface Face {
  name: string; icon: ReactNode; note?: string; hint: string[];
  /** How much of the wait is left, from 0 to 1, and in seconds. */
  share?: number; rest?: number;
  dim?: boolean; on?: boolean; wanted?: boolean; rare?: boolean; shut?: boolean; art?: string;
  /** What sort of help or harm it is: the colour of its edge. */ kind?: "strike" | "heal" | "guard" | "boost"; about?: string; count?: boolean;
  use: (byKey: boolean) => void;
}

/** The two rows of buttons of the computer. The player says what goes where, and which key it has. */
export function ActionBar({ app }: { app: App }) {
  const { game, lang, runAction, drink, castPartySpell, castExetaRes, inFight } = app;
  const pt = lang === "pt";
  const { player } = game;
  const { slots, keys, out } = barOf(player);
  const [editing, setEditing] = useState(false);
  const [held, setHeld] = useState<number | string | null>(null);
  const [binding, setBinding] = useState(false);
  const [note, setNote] = useState("");
  const [over, setOver] = useState<number | null>(null);
  const [, tick] = useState(0);
  const now = Date.now();
  const { ready, breath, wanted, sip } = battleOf(game);
  const points = artPoints(player).left;

  const running = breath > now || sip > now || Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 100);
    return () => window.clearInterval(timer);
  }, [running]);

  const faceOf = (entry: string): Face | null => {
    const [kind, id] = entry.split(":");
    if (kind === "art" || kind === "rare") {
      const art = artOf(player, entry);
      if (!art) return { name: `${pt ? "Nível" : "Level"} ${OPENS[PLACES[Number(id)]]}`, icon: null, hint: [pt ? "Uma magia da sua trilha abre aqui." : "A spell of your trail opens here."], shut: true, use: () => undefined };
      const cost = Math.max(1, Math.round(player.maxMana * PRICE[art.slot]));
      const wait = Math.max(0, (ready[art.id] ?? 0) - now);
      const gift = giftOf(art, player.branch, rankOf(player, art.id));
      const pause = art.slot !== HEAL_SLOT && art.shape !== "self" ? Math.max(0, breath - now) : 0;
      return {
        name: art.name, icon: <ArtIcon id={art.id} size={40} />, note: `${cost} MP`, art: art.id, rare: kind === "rare", dim: player.mana < cost, wanted: wanted === art.id,
        share: Math.max(wait / (art.wait * 1000), pause > wait ? pause / BREATH : 0), rest: wait,
        kind: sortOf(art), about: `${KINDS[sortOf(art)][lang]} · ${shapeName(art, lang)}`,
        hint: [textOf(art, lang), ...(gift ? [giftText(gift, lang)] : []), `${cost} MP · ${pt ? "espera" : "wait"} ${art.wait} s${kind === "art" ? ` · ${pt ? "grau" : "rank"} ${rankOf(player, art.id)}` : ""}`],
        use: (byKey) => { unlockAudio(); runAction({ type: "art", id: art.id, ...(byKey ? { at: mouseSpot() } : {}) }); },
      };
    }
    if (kind === "tool") {
      const potion = id === "hp" ? "healHp" : id === "mp" ? "healMana" : null;
      if (potion) {
        const { item, qty } = quickPotion(player, potion);
        const left = Math.max(0, sip - now);
        return { name: potion === "healHp" ? (pt ? "Vida" : "Health") : "Mana", icon: <ItemIcon item={item} size={36} />, note: String(qty), count: true, dim: qty === 0, share: left / POTION_WAIT, hint: [pt ? item.namePt : item.name, `${pt ? "Você tem" : "You have"} ${qty}`], use: () => drink(potion) };
      }
      if (id === "torch") {
        const light = activeLight(player, now);
        const qty = inventoryQty(player.inventory, "torch");
        const lit = light?.kind === "torch";
        return { name: pt ? "Tocha" : "Torch", icon: <ItemIcon item={ITEMS.torch} size={36} />, note: lit ? `${minutesLeft(light, now)}m` : String(qty), count: true, on: lit, dim: !lit && qty === 0, hint: [pt ? "Ilumina cavernas e a noite." : "Lights caves and the night."], use: () => runAction({ type: "use_item", itemQuery: "torch" }) };
      }
      if (id === "chase") return { name: pt ? "Seguir" : "Follow", icon: <ItemIcon item={ITEMS.leather_boots} size={36} />, on: !player.progress.stand, note: player.progress.stand ? (pt ? "parado" : "standing") : pt ? "ligado" : "on", hint: [pt ? "Anda atrás do alvo, ou luta parado." : "Walks after the target, or stands and fights."], use: () => runAction({ type: "chase_mode" }) };
      if (id === "guard") {
        const up = guarding(player);
        const block = Math.round(blockChance(player, true) * 100);
        return { name: pt ? "Guarda" : "Guard", icon: <ItemIcon item={player.equipment.shield ?? ITEMS.wooden_shield} size={36} />, on: up, dim: !player.equipment.shield, note: up ? (pt ? "ligada" : "on") : pt ? "baixa" : "off", hint: [pt ? `Bloqueia ${block}% dos golpes, sofre 20% menos e bate 40% menos. Treina escudo 3 vezes mais rápido.` : `Blocks ${block}% of blows, takes 20% less, hits 40% softer. The shield is learned 3 times faster.`], use: () => runAction({ type: "guard_mode" }) };
      }
      return { name: app.activeMonster ? (pt ? "Outro alvo" : "Next target") : pt ? "Atacar" : "Attack", icon: player.equipment.weapon ? <ItemIcon item={player.equipment.weapon} size={36} /> : <SkillIcon skillId="sword" size={36} />, hint: [pt ? "Ataca o mais perto. De novo, troca de alvo." : "Attacks the nearest. Again, it changes target.", pt ? "Tab também faz isso." : "Tab does it too."], use: () => { unlockAudio(); runAction({ type: "aim", next: Boolean(app.activeMonster) }); } };
    }
    if (id === RECALL_ID) {
      const minutes = recallMinutes(player, now);
      return { name: POWER_WORDS.recall, icon: <SpellIcon spellId={RECALL_ID} size={36} />, note: minutes > 0 ? `${minutes} min` : `${recallPrice(player)}g`, dim: inFight || minutes > 0 || player.mana < recallMana(player), hint: [pt ? "Leva você para a cidade. Não funciona em luta." : "Takes you to the city. Not in a fight.", pt ? `Mana toda, ${recallPrice(player)} ouro` : `All mana, ${recallPrice(player)} gold`], use: () => runAction({ type: "recall" }) };
    }
    if (id === "exeta_res") return { name: "Exeta Res", icon: <SpellIcon spellId={id} size={36} />, note: `${TAUNT_MANA_COST} MP`, dim: player.mana < TAUNT_MANA_COST, hint: [pt ? "Chama os monstros para você." : "Calls the monsters to you."], use: () => castExetaRes() };
    const aid = PARTY_SPELLS.find(({ spell }) => spell.id === id)?.spell;
    if (aid) return { name: POWER_WORDS[id], icon: <SpellIcon spellId={id} size={36} />, note: `${aid.manaCost} MP`, dim: player.mana < aid.manaCost, hint: [pt ? "Ajuda quem está no seu grupo." : "Helps those in your group."], use: () => castPartySpell(id) };
    const lamp = LIGHT_SPELLS.find(({ spell }) => spell.id === id)?.spell;
    if (!lamp) return null;
    const light = activeLight(player, now);
    const left = light?.kind === "spell" && light.radius === lamp.light?.radius ? minutesLeft(light, now) : 0;
    return { name: wordsFor(lamp, pt), icon: <SpellIcon spellId={id} size={36} />, note: left ? `${left} min` : `${lamp.manaCost} MP`, on: left > 0, dim: player.mana < lamp.manaCost, hint: [pt ? "Ilumina em volta de você." : "Lights the ground around you."], use: () => { unlockAudio(); runAction({ type: "spell", spell: lamp }); } };
  };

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
      <div className="bar-rows">{slots.map(slotButton)}</div>
      <div className="bar-end">
        <button type="button" className="btn btn-compact" data-testid="art-book" title={pt ? "Trilha de magias (K)" : "Trail of spells (K)"} onClick={() => app.openSkills("spells")}>
          <SpellIcon spellId="inner_well" size={22} /><span>{pt ? "Magias" : "Spells"}</span>{points > 0 ? <b>{points}</b> : null}
        </button>
        <button type="button" className={`btn btn-compact${editing ? " is-active" : ""}`} data-testid="bar-edit" title={pt ? "Mudar a ordem e as teclas" : "Change the order and the keys"} onClick={() => (editing ? stop() : setEditing(true))}>
          <span>{editing ? (pt ? "Pronto" : "Done") : pt ? "Organizar" : "Arrange"}</span>{!editing && out.length > 0 ? <b title={pt ? "Fora da barra" : "Off the bar"}>+{out.length}</b> : null}
        </button>
      </div>
    </div>
  );
}
