import { ITEMS } from "../../game/content/data";
import { inventoryQty, quickPotion } from "../../game/helpers";
import { ItemIcon } from "../../game/art/icons";
import { minutesLeft } from "../../game/player/light";
import { unlockAudio } from "../../game/audio/sfx";
import { SkillIcon } from "../../game/art/spellIcons";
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
          title={lang === "pt" ? "Atacar o mais perto" : "Attack the nearest"}
          onClick={() => {
            unlockAudio();
            runAction({ type: "aim", next: Boolean(activeMonster) });
          }}
        >
          <kbd>Tab</kbd>
          {game.player.equipment.weapon ? <ItemIcon item={game.player.equipment.weapon} size={24} /> : <SkillIcon skillId="sword" size={24} />}
          <span>{activeMonster ? (lang === "pt" ? "Outro alvo" : "Next target") : lang === "pt" ? "Atacar" : "Attack"}</span>
        </button>
        <button
          type="button"
          className="btn is-tool"
          title={lang === "pt" ? "Poção HP" : "HP Potion"}
          onClick={() => drink("healHp")}
        >
          <kbd>Q</kbd>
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
          <kbd>E</kbd>
          <ItemIcon item={quickPotion(game.player, "healMana").item} size={24} />
          <span>
            {lang === "pt" ? "Poção MP" : "MP Potion"}
            <small>x{quickPotion(game.player, "healMana").qty}</small>
          </span>
        </button>
        <button type="button" className="btn is-tool" title={lang === "pt" ? "Fugir" : "Flee"} onClick={() => runAction({ type: "flee" })}>
          <kbd>R</kbd>
          <ItemIcon item={ITEMS.leather_boots} size={24} />
          <span>
            {lang === "pt" ? "Fugir" : "Flee"}
          </span>
        </button>
        <button type="button" className="btn is-tool" title={lang === "pt" ? "Tocha" : "Torch"} data-testid="light-torch" onClick={() => runAction({ type: "use_item", itemQuery: "torch" })}>
          <kbd>T</kbd>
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
