import { canCastExetaRes, canCastExuraSio, TAUNT_MANA_COST } from "../../game/combat/coop";
import { RECALL_ID, recallMana, recallMinutes, recallPrice } from "../../game/combat/escape";
import { GoalCard } from "../../game/ui/Journey";
import { PARTY_SPELLS } from "../../game/content/partySpells";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { nextGoal } from "../../game/player/progress";
import { unlockAudio } from "../../game/audio/sfx";
import { SpellBar } from "../../game/ui/SpellBar";
import { hasLearnedSpell } from "../../game/player/spells";
import { combatEffectBadges } from "../../game/combat/vocations";
import { useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** Spells, the next goal and what is active in the fight. */
export function SpellPanel({ app }: { app: App }) {
  const { game, lang, branch, activeMonster, runAction, castPartySpell, castExetaRes, openJourney } = app;
  const wide = useWide();
  const recallCost = lang === "pt" ? `Mana toda, ${recallPrice(game.player)} ouro` : `All mana, ${recallPrice(game.player)} gold`;

  return (
    <>
      <SpellBar
        game={game}
        branch={branch}
        lang={lang}
        partySpells={[
          { id: RECALL_ID, name: POWER_WORDS.recall, manaCost: recallMana(game.player), dim: Boolean(activeMonster) || recallMinutes(game.player, Date.now()) > 0, note: recallMinutes(game.player, Date.now()) > 0 ? `${recallMinutes(game.player, Date.now())} min` : wide ? `${recallPrice(game.player)}g` : recallCost, hint: recallCost, tool: true, cast: () => runAction({ type: "recall" }) },
          ...(canCastExuraSio(game.player)
            ? PARTY_SPELLS.filter((entry) => hasLearnedSpell(game.player, entry.spell.id) && (!entry.branch || entry.branch === game.player.branch)).map(({ spell }) => ({
                id: spell.id, name: POWER_WORDS[spell.id], manaCost: spell.manaCost, cast: () => { castPartySpell(spell.id); },
              }))
            : []),
          ...(canCastExetaRes(game.player) && hasLearnedSpell(game.player, "exeta_res") ? [{ id: "exeta_res", name: "Exeta Res", manaCost: TAUNT_MANA_COST, cast: () => castExetaRes() }] : []),
        ]}
        onCast={(spell) => {
          unlockAudio();
          runAction({ type: "spell", spell });
        }}
      />
      {wide ? null : <GoalCard goal={nextGoal(game.player, game.quests, lang)} lang={lang} onOpen={openJourney} />}
      {activeMonster && combatEffectBadges(game, lang).length > 0 ? (
        <div className="effect-badges">
          {combatEffectBadges(game, lang).map((badge) => (
            <span key={badge} className="effect-badge">
              {badge}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
}
