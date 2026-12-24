import { ITEMS, STARTER_SPELL } from "../../game/content/data";
import { fleeChance } from "../../game/combat/escape";
import { inventoryQty, quickPotion } from "../../game/helpers";
import { ItemIcon } from "../../game/art/icons";
import { minutesLeft } from "../../game/player/light";
import { POWER_WORDS } from "../../game/voice/powerWords";
import { unlockAudio } from "../../game/audio/sfx";
import { SkillIcon, SpellIcon } from "../../game/art/spellIcons";
import type { App } from "../useGame";

/** Walking and the quick buttons. */
export function Controls({ app }: { app: App }) {
  const { walkButton, drink, game, lang, runAction, activeMonster, light } = app;

  return (
    <div className="controls">
      <div className="dpad">
        <div />
        {walkButton("north", "Norte", "North")}
        <div />
        {walkButton("west", "Oeste", "West")}
        <div className="dpad-pos">
          {game.player.x},{game.player.y}
        </div>
        {walkButton("east", "Leste", "East")}
        <div />
        {walkButton("south", "Sul", "South")}
        <div />
      </div>

      <div className="quick-actions">
        <button
          type="button"
          className="btn"
          title={lang === "pt" ? "Atacar" : "Attack"}
          onClick={() => {
            unlockAudio();
            runAction({ type: "attack" });
          }}
        >
          <kbd>1</kbd>
          {game.player.equipment.weapon ? <ItemIcon item={game.player.equipment.weapon} size={24} /> : <SkillIcon skillId="sword" size={24} />}
          <span>{lang === "pt" ? "Atacar" : "Attack"}</span>
        </button>
        <button
          type="button"
          className="btn"
          data-testid="exura-starter"
          title={`${POWER_WORDS.exura} · ${STARTER_SPELL.manaCost} MP`}
          onClick={() => runAction({ type: "spell", spell: STARTER_SPELL })}
        >
          <kbd>2</kbd>
          <SpellIcon spellId="exura" size={24} />
          <span>
            {POWER_WORDS.exura}
            <small>{STARTER_SPELL.manaCost} MP</small>
          </span>
        </button>
        <button
          type="button"
          className="btn is-tool"
          title={lang === "pt" ? "Poção HP" : "HP Potion"}
          onClick={() => drink("healHp")}
        >
          <kbd>5</kbd>
          <ItemIcon item={quickPotion(game.player, "healHp").item} size={24} />
          <span>
            {lang === "pt" ? "Poção HP" : "HP Potion"}
            <small>x{quickPotion(game.player, "healHp").qty}</small>
          </span>
        </button>
        <button
          type="button"
          className="btn is-tool"
          title={lang === "pt" ? "Poção MP" : "MP Potion"}
          onClick={() => drink("healMana")}
        >
          <kbd>6</kbd>
          <ItemIcon item={quickPotion(game.player, "healMana").item} size={24} />
          <span>
            {lang === "pt" ? "Poção MP" : "MP Potion"}
            <small>x{quickPotion(game.player, "healMana").qty}</small>
          </span>
        </button>
        <button type="button" className="btn is-tool" title={lang === "pt" ? "Fugir" : "Flee"} onClick={() => runAction({ type: "flee" })}>
          <kbd>7</kbd>
          <ItemIcon item={ITEMS.leather_boots} size={24} />
          <span>
            {lang === "pt" ? "Fugir" : "Flee"}
            {activeMonster ? <small data-testid="flee-chance">{fleeChance(game.player, activeMonster.templateId, game.effects)}%</small> : null}
          </span>
        </button>
        <button type="button" className="btn is-tool" title={lang === "pt" ? "Tocha" : "Torch"} data-testid="light-torch" onClick={() => runAction({ type: "use_item", itemQuery: "torch" })}>
          <kbd>8</kbd>
          <ItemIcon item={ITEMS.torch} size={24} />
          <span>
            {lang === "pt" ? "Tocha" : "Torch"}
            <small>{light?.kind === "torch" ? `${minutesLeft(light, Date.now())} min` : `x${inventoryQty(game.player.inventory, "torch")}`}</small>
          </span>
        </button>
      </div>
    </div>
  );
}
