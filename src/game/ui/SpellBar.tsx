import { LIGHT_SPELLS } from "../content/data";
import { activeLight, minutesLeft } from "../player/light";
import { wordsFor } from "../voice/powerWords";
import { hasLearnedSpell } from "../player/spells";
import { areaText } from "../content/areas";
import { SpellIcon } from "../art/spellIcons";
import type { GameState, Lang, SpellDef } from "../types";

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

/** What is not for the bar of the fight: help for friends, the way home and the lights. Only learned spells show up. */
export function SpellBar({
  game,
  lang,
  partySpells,
  onCast,
}: {
  game: GameState;
  lang: Lang;
  partySpells: PartySpell[];
  onCast: (spell: SpellDef) => void;
}) {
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
  const slots: (PartySpell & { key: string; left?: number })[] = [...partySpells.map((spell) => ({ ...spell, key: "" })), ...lights];
  if (slots.length === 0) return null;
  return (
    <div className={"spell-bar"} data-testid="spell-bar">
      {slots.map((slot) => {
        const dim = game.player.mana < slot.manaCost || slot.dim;
        return (
          <button key={slot.id} type="button" className={`btn${dim ? " is-dim" : ""}${slot.tool ? " is-tool" : ""}${slot.wide ? " is-area" : ""}`} data-testid={`cast-${slot.id}`} title={[slot.name, slot.hint === slot.name ? "" : slot.hint, `${slot.manaCost} MP`, areaText(slot.id)?.[lang] ?? ""].filter(Boolean).join(" · ")} onClick={slot.cast}>
            {slot.key ? <kbd>{slot.key.toUpperCase()}</kbd> : null}
            <span className="spell-art">
              <SpellIcon spellId={slot.id} size={32} />
            </span>
            <span className="spell-name">{slot.name}</span>
            <small>{slot.note ? slot.note : slot.left ? `${slot.left} min` : <>{slot.manaCost}<i> MP</i></>}</small>
          </button>
        );
      })}
    </div>
  );
}
