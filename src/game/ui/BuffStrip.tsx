import { useState } from "react";
import { SpellIcon } from "../art/spellIcons";
import type { GameState, Lang } from "../types";

export interface Buff { id: string; icon: string; pt: string; en: string; left: string; bad?: boolean }

/** Everything working on the character right now, with the turns, hits or minutes left. */
export function buffsOf(game: GameState, now = Date.now()): Buff[] {
  const { effects: e, player } = game;
  const list: (Buff | false)[] = [
    player.shieldTurns > 0 && { id: "shield", icon: "guard", pt: "Proteção", en: "Guard", left: `${player.shieldTurns}` },
    e.rageTicks > 0 && { id: "rage", icon: "battle_cry", pt: "Dano maior", en: "More damage", left: `${e.rageTicks}` },
    e.focus > 0 && { id: "focus", icon: "steady_aim", pt: "Próximo golpe forte", en: "Next blow is heavy", left: "1" },
    e.hasteTicks > 0 && { id: "haste", icon: "quick_hands", pt: "Mais ações", en: "More actions", left: `${e.hasteTicks}` },
    e.regenTicks > 0 && { id: "regen", icon: "renew", pt: "Regeneração", en: "Regeneration", left: `${e.regenTicks}` },
    e.mirrorTicks > 0 && { id: "mirror", icon: "mirror_wall", pt: "Devolve dano", en: "Reflects damage", left: `${e.mirrorTicks}` },
    e.undyingTicks > 0 && { id: "undying", icon: "final_oath", pt: "Não morre", en: "Cannot die", left: `${e.undyingTicks}` },
    // The Prism counts the player's turn and the monster's.
    e.prismTicks > 0 && { id: "prism", icon: "prism", pt: "Prisma", en: "Prism", left: `${Math.ceil(e.prismTicks / 2)}` },
    e.allyTicks > 0 && { id: "ally", icon: "bound_shade", pt: "Aliado", en: "Ally", left: `${e.allyTicks}` },
    Boolean(player.light && player.light.until > now) && { id: "light", icon: "utevo_lux", pt: "Luz", en: "Light", left: `${Math.ceil(((player.light?.until ?? now) - now) / 60_000)}m` },
    e.venomTicks > 0 && { id: "venom", icon: "poison", pt: "Envenenado", en: "Poisoned", left: `${e.venomTicks}`, bad: true },
    e.webTicks > 0 && { id: "web", icon: "shackles", pt: "Preso", en: "Caught", left: `${e.webTicks}`, bad: true },
    e.slowTicks > 0 && { id: "slow", icon: "frostbite", pt: "Uma ação a menos", en: "One action less", left: `${e.slowTicks}`, bad: true },
    e.sapTicks > 0 && { id: "sap", icon: "hex", pt: "Dano menor", en: "Less damage", left: `${e.sapTicks}`, bad: true },
    e.muteTicks > 0 && { id: "mute", icon: "unravel", pt: "Sem magia", en: "No spells", left: `${e.muteTicks}`, bad: true },
  ];
  return list.filter((entry): entry is Buff => Boolean(entry));
}

/** And on the monster. Here what hurts it is the good news. */
export function foeBuffsOf(game: GameState): Buff[] {
  if (!game.activeMonsterUid) return [];
  const { effects: e } = game;
  const list: (Buff | false)[] = [
    e.curseStacks > 0 && { id: "curse", icon: "plague", pt: `Maldição x${e.curseStacks}`, en: `Curse x${e.curseStacks}`, left: `${e.curseTicks}` },
    e.poisonTicks > 0 && { id: "poison", icon: "envenom", pt: "Veneno", en: "Poison", left: `${e.poisonTicks}` },
    e.bleedTicks > 0 && { id: "bleed", icon: "bleed", pt: "Sangrando", en: "Bleeding", left: `${e.bleedTicks}` },
    e.burnTicks > 0 && { id: "burn", icon: "fireball", pt: "Queimando", en: "Burning", left: `${e.burnTicks}` },
    e.blindTicks > 0 && { id: "blind", icon: "blind", pt: "Cego ou atordoado", en: "Blind or stunned", left: `${e.blindTicks}` },
    e.snareTicks > 0 && { id: "snare", icon: "snare", pt: "Preso", en: "Snared", left: `${e.snareTicks}` },
    e.weakTicks > 0 && { id: "weak", icon: "frostbite", pt: "Bate mais fraco", en: "Hits softer", left: `${e.weakTicks}` },
    e.markTicks > 0 && { id: "mark", icon: "prey_mark", pt: "Sofre mais dano", en: "Takes more damage", left: `${e.markTicks}` },
    e.foeRage > 0 && { id: "fury", icon: "frenzy", pt: "Furioso", en: "Furious", left: "!", bad: true },
    e.minionTicks > 0 && { id: "minions", icon: "blood_price", pt: "Servos", en: "Servants", left: `${e.minionTicks}`, bad: true },
  ];
  return list.filter((entry): entry is Buff => Boolean(entry));
}

/** Over the corners of the map: the character's on the left, the monster's on the right. A tap shows the names. */
export function BuffStrip({ game, lang }: { game: GameState; lang: Lang }) {
  const [named, setNamed] = useState(false);
  const side = (rows: Buff[], who: "me" | "foe", label: string) =>
    rows.length === 0 ? null : (
      <button type="button" className={`buff-side is-${who}`} aria-label={label} data-testid={`buffs-${who}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => setNamed(!named)}>
        {rows.map((buff) => (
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
