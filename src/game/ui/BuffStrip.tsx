import { manaBase } from "../player/traits";
import { useState } from "react";
import { SpellIcon } from "../art/spellIcons";
import { FORMS } from "../battle/arts";
import { inTheDark, nightHunt } from "../player/night";
import { SURGES } from "../content/surges";
import { keepOf } from "../battle/engine";
import { battleOf } from "../battle/state";
import type { GameState, Lang } from "../types";

export interface Buff { id: string; icon: string; pt: string; en: string; left: string; bad?: boolean }

const seconds = (until: number, now: number) => { const left = Math.ceil((until - now) / 1000); return left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : String(left); };
type Row = [id: string, until: number | undefined, icon: string, pt: string, en: string, bad?: boolean];
const rows = (list: Row[], now: number): Buff[] => list.flatMap(([id, until, icon, pt, en, bad]) => (until && until > now ? [{ id, icon, pt, en, left: seconds(until, now), bad }] : []));

/** Everything working on the character right now, with the seconds left. */
export function buffsOf(game: GameState, now = Date.now()): Buff[] {
  const { buffs: b, curses: c, dot, form, veil, blade } = battleOf(game);
  const cost = (keep: number) => Math.max(1, Math.round(manaBase(game.player) * keepOf(game.player, keep)));
  const light = game.player.light;
  return [
    ...rows([
      ["surge", b.surge, SURGES[game.player.branch].icon, SURGES[game.player.branch].name.pt, SURGES[game.player.branch].name.en],
      ["form", form && form.until < now + 9e8 ? form.until : undefined, "grove_beast", form ? `Forma: ${FORMS[form.id].names.pt}` : "", form ? `Form: ${FORMS[form.id].names.en}` : ""],
      ["might", b.might, "glory", "Força: 20% mais dano", "Strength: 20% more damage"], ["aegis", b.aegis, "bastion", "Defesa: 20% menos dano", "Defence: 20% less damage"], ["flow", b.flow, "renew", "A vida volta aos poucos", "Health keeps coming back"],
      ["shield", b.shield, "guard", "Proteção", "Guard"], ["reflect", b.reflect, "mirror_wall", "Devolve dano", "Reflects damage"], ["rage", b.rage, "battle_cry", "Dano maior", "More damage"],
      ["haste", b.haste, "quick_hands", "Mais rápido", "Faster"], ["undying", b.undying, "last_breath", "Não morre", "Cannot die"], ["regen", b.regen, "renew", "Regeneração", "Regeneration"],
      ["dodge", b.dodge, "quick_hands", "Esquiva", "Dodging"], ["hide", b.hide, "vanish", "Escondido", "Hidden"], ["unseen", b.unseen, "vanish", "Invisível: pode atacar sem aparecer", "Invisible: attack without being seen"], ["next", b.next, "steady_aim", "Próximo golpe forte", "Next blow is heavy"],
    ], now),
    ...(form?.keep ? [{ id: "shape", icon: "grove_beast", pt: `${FORMS[form.id].names.pt}: gasta ${cost(form.keep)} de mana por segundo. Acaba quando a mana acabar`, en: `${FORMS[form.id].names.en}: takes ${cost(form.keep)} mana a second. It ends when the mana does`, left: `-${cost(form.keep)}` }] : []),
    ...(veil ? [{ id: "veil", icon: "ward", pt: `Escudo de Mana: ainda segura ${veil} ${veil === 1 ? "golpe" : "golpes"}`, en: `Mana Shield: still stops ${veil} ${veil === 1 ? "blow" : "blows"}`, left: String(veil) }] : []),
    ...(blade && blade.n > 0 ? [{ id: "blade", icon: "holy_strike", pt: `Lâmina encantada: ${blade.n} golpes`, en: `Enchanted blade: ${blade.n} blows`, left: String(blade.n) }] : []),
    ...(inTheDark(game.player, now) ? [{ id: "dark", icon: "blind", pt: "No escuro: você bate 30% menos e sofre 25% mais. Acenda uma tocha ou use Utevo Lux", en: "In the dark: you hit 30% less and take 25% more. Light a torch or cast Utevo Lux", left: "!", bad: true }] : []),
    ...(nightHunt(game.player, now) ? [{ id: "night", icon: "vanish", pt: "Noite: monstros 20% mais fortes, e valem 35% mais XP", en: "Night: monsters 20% stronger, and worth 35% more XP", left: "XP+" }] : []),
    ...(light && light.until > now ? [{ id: "light", icon: "utevo_lux", pt: "Luz", en: "Light", left: `${Math.ceil((light.until - now) / 60_000)}m` }] : []),
    ...rows([
      ["dot", dot?.until, "poison", "Ferido", "Wounded", true], ["root", c.root, "shackles", "Preso", "Caught", true], ["slow", c.slow, "frostbite", "Lento", "Slowed", true],
      ["sap", c.sap, "hex", "Dano menor", "Less damage", true], ["mute", c.mute, "unravel", "Sem magia", "No spells", true],
    ], now),
  ];
}

/** And on the monster. Here what hurts it is the good news. */
export function foeBuffsOf(game: GameState, now = Date.now()): Buff[] {
  const mind = game.activeMonsterUid ? battleOf(game).foes[game.activeMonsterUid] : undefined;
  if (!mind) return [];
  const charged = mind.dot && mind.dot.until > now && mind.doses ? [{ id: "charges", icon: "poison", pt: `${mind.doses} cargas`, en: `${mind.doses} charges`, left: `×${mind.doses}` }] : [];
  return [...charged, ...rows([
    ["dot", charged.length > 0 ? undefined : mind.dot?.until, "bleed", "Ferida aberta", "Open wound"], ["stun", mind.stun, "blind", "Atordoado", "Stunned"], ["root", mind.root, "snare", "Preso", "Rooted"], ["slow", mind.slow, "frostbite", "Lento", "Slowed"],
    ["weak", mind.weak, "hex", "Bate mais fraco", "Hits softer"], ["mark", mind.mark, "prey_mark", "Sofre mais dano", "Takes more damage"], ["blind", mind.blind, "blind", "Cego", "Blind"], ["fear", mind.fear, "vanish", "Com medo", "Afraid"], ["taunt", mind.taunt, "exeta_res", "Provocado", "Taunted"],
  ], now)];
}

/** Over the corners of the map: the character's on the left, the monster's on the right. A tap shows the names. */
export function BuffStrip({ game, lang }: { game: GameState; lang: Lang }) {
  const [named, setNamed] = useState(false);
  const side = (list: Buff[], who: "me" | "foe", label: string) =>
    list.length === 0 ? null : (
      <button type="button" className={`buff-side is-${who}`} aria-label={label} data-testid={`buffs-${who}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => setNamed(!named)}>
        {list.map((buff) => (
          <span key={buff.id} className={`buff${buff.bad ? " is-bad" : ""}`} title={buff[lang]}>
            <SpellIcon spellId={buff.icon} size={22} />
            {named ? <em>{buff[lang]}</em> : null}
            <b>{buff.left}</b>
          </span>
        ))}
      </button>
    );
  return (
    <div className={`buff-strip${named ? " is-named" : ""}`}>
      {side(buffsOf(game), "me", lang === "pt" ? "Efeitos em você" : "Effects on you")}
      {side(foeBuffsOf(game), "foe", lang === "pt" ? "Efeitos no monstro" : "Effects on the monster")}
    </div>
  );
}
