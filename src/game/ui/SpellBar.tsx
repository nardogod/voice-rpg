import { LIGHT_SPELLS } from "../content/data";
import { activeLight, minutesLeft } from "../player/light";
import { wordsFor } from "../voice/powerWords";
import { hasLearnedSpell } from "../player/spells";
import { SpellIcon } from "../art/spellIcons";
import type { BranchDef, GameState, Lang, SpellDef } from "../types";
import { cooldownLeft } from "../combat/vocations";

/** Keyboard keys in spell order. 1, 2 and 5 to 7 belong to attack, Exura, potions and flee. */
export const SPELL_KEYS = ["3", "4", "q", "e", "r", "t", "f", "g"];

export interface PartySpell {
  id: string;
  name: string;
  manaCost: number;
  dim?: boolean;
  note?: string;
  cast: () => void;
}

/** Only learned spells show up. The bar sits under the controls, so learning never moves them. */
export function SpellBar({
  game,
  branch,
  lang,
  partySpells,
  onCast,
}: {
  game: GameState;
  branch: BranchDef;
  lang: Lang;
  partySpells: PartySpell[];
  onCast: (spell: SpellDef) => void;
}) {
  const known = branch.spells.flatMap((spell, index) =>
    hasLearnedSpell(game.player, spell.id)
      ? [{ id: spell.id, name: wordsFor(spell, lang === "pt"), hint: lang === "pt" ? spell.namePt : spell.name, manaCost: spell.manaCost, key: SPELL_KEYS[index], cast: () => onCast(spell) }]
      : [],
  );
  const light = activeLight(game.player, Date.now());
  const lights = LIGHT_SPELLS.filter(({ spell }) => hasLearnedSpell(game.player, spell.id)).map(({ spell }) => ({
    id: spell.id,
    name: wordsFor(spell, lang === "pt"),
    hint: spell.name,
    manaCost: spell.manaCost,
    key: "",
    left: light?.kind === "spell" && light.radius === spell.light?.radius ? minutesLeft(light, Date.now()) : 0,
    cast: () => onCast(spell),
  }));
  const slots: (PartySpell & { key: string; left?: number; hint?: string })[] = [...known, ...partySpells.map((spell) => ({ ...spell, key: "" })), ...lights];
  if (slots.length === 0) return null;
  return (
    <div className="spell-bar" data-testid="spell-bar">
      {slots.map((slot) => {
        const wait = cooldownLeft(game.effects, slot.id);
        const dim = wait > 0 || game.player.mana < slot.manaCost || slot.dim;
        return (
          <button key={slot.id} type="button" className={`btn${dim ? " is-dim" : ""}`} data-testid={`cast-${slot.id}`} title={slot.hint ?? slot.name} onClick={slot.cast}>
            {slot.key ? <kbd>{slot.key.toUpperCase()}</kbd> : null}
            <span className="spell-art">
              <SpellIcon spellId={slot.id} size={32} />
              {wait > 0 ? <b>{wait}</b> : null}
            </span>
            <span className="spell-name">{slot.name}</span>
            <small>{slot.note ? slot.note : slot.left ? `${slot.left} min` : `${slot.manaCost} MP`}</small>
          </button>
        );
      })}
    </div>
  );
}
