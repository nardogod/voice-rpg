import { HuntPanel } from "../../game/ui/HuntPanel";
import { TAUNT } from "../../game/battle/engine";
import { canCastExetaRes, canCastExuraSio } from "../../game/combat/coop";
import { RECALL_ID, recallMana, recallMinutes, recallPrice } from "../../game/combat/escape";
import { GoalCard } from "../../game/ui/Journey";
import { PARTY_SPELLS } from "../../game/content/partySpells";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { unlockAudio } from "../../game/audio/sfx";
import { ArtBar } from "../../game/ui/ArtBar";
import { SpellBar } from "../../game/ui/SpellBar";
import { hasLearnedSpell, stillTaught } from "../../game/player/spells";
import { useWide } from "../hooks/useWide";
import type { App } from "../useGame";

/** Spells and the next goal. What is active in the fight shows over the map (BuffStrip). */
export function SpellPanel({ app }: { app: App }) {
  const { game, lang, runAction, castPartySpell, openJourney } = app;
  const wide = useWide();
  const recallCost = lang === "pt" ? `Mana toda, ${recallPrice(game.player)} ouro` : `All mana, ${recallPrice(game.player)} gold`;

  return (
    <>
      <ArtBar
        game={game}
        lang={lang}
        onAim={app.setAimed}
        onChase={() => runAction({ type: "chase_mode" })}
        onGuard={() => runAction({ type: "guard_mode" })}
        onBook={() => app.openSkills("spells")}
        onCast={(id) => {
          unlockAudio();
          runAction({ type: "art", id });
        }}
      />
      <SpellBar
        game={game}
        lang={lang}
        partySpells={[
          { id: RECALL_ID, name: POWER_WORDS.recall, manaCost: recallMana(game.player), dim: app.inFight || recallMinutes(game.player, Date.now()) > 0, note: recallMinutes(game.player, Date.now()) > 0 ? `${recallMinutes(game.player, Date.now())} min` : wide ? `${recallPrice(game.player)}g` : recallCost, hint: recallCost, tool: true, cast: () => runAction({ type: "recall" }) },
          ...(canCastExuraSio(game.player)
            ? PARTY_SPELLS.filter((entry) => stillTaught(entry.spell.id) && hasLearnedSpell(game.player, entry.spell.id) && (!entry.branch || entry.branch === game.player.branch)).map(({ spell }) => ({
                id: spell.id, name: POWER_WORDS[spell.id], manaCost: spell.manaCost, cast: () => { castPartySpell(spell.id); },
              }))
            : []),
          ...(canCastExetaRes(game.player) && hasLearnedSpell(game.player, "exeta_res") ? [{ id: "exeta_res", name: "Exeta Res", manaCost: TAUNT.mana, cast: () => runAction({ type: "exeta_res" }) }] : []),
        ]}
        onCast={(spell) => {
          unlockAudio();
          runAction({ type: "spell", spell });
        }}
      />
      {wide ? null : <GoalCard player={game.player} quests={game.quests} lang={lang} onOpen={openJourney} onUse={(itemQuery) => runAction({ type: "use_item", itemQuery })} onFollow={(quest) => runAction({ type: "follow", quest, quiet: true })} />}
      {wide ? null : <HuntPanel player={game.player} lang={lang} />}
    </>
  );
}
