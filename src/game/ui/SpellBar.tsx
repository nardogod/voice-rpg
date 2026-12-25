import { LIGHT_SPELLS } from "../content/data";
import { activeLight, minutesLeft } from "../player/light";
import { wordsFor } from "../voice/powerWords";
import { hasLearnedSpell } from "../player/spells";
import { AREAS, areaText } from "../content/areas";
import { SpellIcon } from "../art/spellIcons";
import type { GameState, Lang, SpellDef } from "../types";
import { bookOf } from "../combat/paths";
import { cooldownLeft } from "../combat/vocations";

/** Keyboard keys in spell order, enough for the longest list. 1, 2 and 5 to 8 belong to the quick buttons. */
export const SPELL_KEYS = ["3", "4", "q", "e", "r", "t", "f", "g", "z", "x", "c", "v", "9", "0", "h", "n", "y", "u", "o", "p"];
/** With more spells than this the computer bar stacks them in two rows, in the same height. */
const ONE_ROW = 8;

export interface PartySpell {
  id: string;
  name: string;
  manaCost: number;
  dim?: boolean;
  note?: string;
  hint?: string;
  /** Not for the fight: on a computer it sits with the potions, small. */
  tool?: boolean;
  /** Reaches more than one monster. */
  wide?: boolean;
  cast: () => void;
}

/** Only learned spells show up. The bar sits under the controls, so learning never moves them. */
export function SpellBar({
  game,
  lang,
  partySpells,
  onCast,
  onAim,
}: {
  game: GameState;
  lang: Lang;
  partySpells: PartySpell[];
  onCast: (spell: SpellDef) => void;
  /** The mouse rests on a spell: the map shows whom it would reach. */
  onAim: (spellId: string | null) => void;
}) {
  const known = bookOf(game.player).flatMap((spell, index) =>
    hasLearnedSpell(game.player, spell.id)
      ? [{ id: spell.id, name: wordsFor(spell, lang === "pt"), hint: lang === "pt" ? spell.namePt : spell.name, manaCost: spell.manaCost, key: SPELL_KEYS[index], wide: spell.id in AREAS, cast: () => onCast(spell) }]
      : [],
  );
  const light = activeLight(game.player, Date.now());
  const lights = LIGHT_SPELLS.filter(({ spell }) => hasLearnedSpell(game.player, spell.id)).map(({ spell }) => ({
    id: spell.id,
    name: wordsFor(spell, lang === "pt"),
    hint: spell.name,
    manaCost: spell.manaCost,
    key: "",
    tool: true,
    left: light?.kind === "spell" && light.radius === spell.light?.radius ? minutesLeft(light, Date.now()) : 0,
    cast: () => onCast(spell),
  }));
  const slots: (PartySpell & { key: string; left?: number })[] = [...known, ...partySpells.map((spell) => ({ ...spell, key: "" })), ...lights];
  if (slots.length === 0) return null;
  const packed = slots.filter((slot) => !slot.tool).length > ONE_ROW;
  return (
    <div className={`spell-bar${packed ? " is-packed" : ""}`} data-testid="spell-bar">
      {slots.map((slot) => {
        const wait = cooldownLeft(game.effects, slot.id);
        const dim = wait > 0 || game.player.mana < slot.manaCost || slot.dim;
        return (
          <button key={slot.id} type="button" className={`btn${dim ? " is-dim" : ""}${slot.tool ? " is-tool" : ""}${slot.wide ? " is-area" : ""}`} data-testid={`cast-${slot.id}`} title={[slot.name, slot.hint === slot.name ? "" : slot.hint, `${slot.manaCost} MP`, areaText(slot.id)?.[lang] ?? ""].filter(Boolean).join(" · ")} onClick={slot.cast} onPointerEnter={(e) => e.pointerType === "mouse" && onAim(slot.wide ? slot.id : null)} onPointerLeave={() => onAim(null)}>
            {slot.key ? <kbd>{slot.key.toUpperCase()}</kbd> : null}
            <span className="spell-art">
              <SpellIcon spellId={slot.id} size={32} />
              {wait > 0 ? <b>{wait}</b> : null}
            </span>
            <span className="spell-name">{slot.name}</span>
            <small>{slot.note ? slot.note : slot.left ? `${slot.left} min` : <>{slot.manaCost}<i> MP</i></>}</small>
          </button>
        );
      })}
    </div>
  );
}
