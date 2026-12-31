import { openWear } from "../player/pieces";
import type { WearSlot } from "../battle/pieces";
import { armInHand } from "../combat/shieldArm";
import { TraitsTab } from "./TraitsTab";
import { awakeLeft } from "../player/awaken";
import { traitsLeft, type Traits } from "../player/traits";
import { aidRange } from "../combat/coop";
import { partySpell } from "../content/partySpells";
import { POWER_WORDS } from "../voice/powerWords";
import { useEffect } from "react";
import { levelRoad, skillWorth } from "../player/growth";
import { NextLevel } from "./NextLevel";
import { GrowthRoad } from "./GrowthRoad";
import { ArtBook } from "./ArtBook";
import { SpecialBook } from "./SpecialBook";
import { stillTaught } from "../player/spells";
import { MasteryBoard } from "./MasteryBoard";
import { openPerks } from "../player/mastery";
import { carriedWeight, maxCap } from "../player/capacity";
import { goldFromStacks } from "../player/coins";
import { ITEMS } from "../content/data";
import { ItemIcon } from "../art/icons";
import { PixelText } from "../art/pixelSvg";
import { SKILL_IDS, SKILL_LABELS, skillProgressPct, triesForNextSkill, armSkill } from "../player/skills";
import { blockChance } from "../battle/might";
import { SkillIcon, SpellIcon } from "../art/spellIcons";
import { spellBlurb, spellBook, type SpellBookEntry } from "../player/skillTree";
import { healPowerBonus, spellPowerBonus } from "../combat/stats";
import type { Lang, MasteryId, PlayerState, SkillId, SpellDef } from "../types";
import { spellHitDamage } from "../combat/vocations";

export type SkillsTab = "skills" | "traits" | "mastery" | "spells";

function training(player: PlayerState, skill: SkillId, pt: boolean): string {
  const { level, tries } = player.skills[skill];
  const left = Math.max(1, triesForNextSkill(player.vocation, skill, level) - tries);
  if (skill === "magic") return pt ? `Gaste mais ${left} de mana em magias` : `Spend ${left} more mana on spells`;
  if (skill === "shielding") { const block = Math.round(blockChance(player, false) * 100); return pt ? `Faltam ${left} golpes no escudo. Bloqueia ${block}%. Em guarda (G) treina 3x` : `${left} more blows on the shield. Blocks ${block}%. On guard (G) it learns 3x`; }
  return pt ? `Acerte mais ${left} golpes` : `Land ${left} more hits`;
}

function effect(player: PlayerState, spell: SpellDef, pt: boolean): string {
  const aid = partySpell(spell.id);
  if (aid && spell.maxVal > 0) {
    const [low, high] = aidRange(player, aid);
    return pt ? `Cura ${low}–${high}` : `Heals ${low}–${high}`;
  }
  if (spell.kind === "heal") {
    const bonus = healPowerBonus(player);
    return pt ? `Cura ${spell.minVal + bonus}–${spell.maxVal + bonus}` : `Heals ${spell.minVal + bonus}–${spell.maxVal + bonus}`;
  }
  if (spell.light) return pt ? `Luz por ${spell.light.minutes} minutos` : `Light for ${spell.light.minutes} minutes`;
  if (spell.kind !== "damage" || spell.effect === "blind") return "";
  const bonus = spellPowerBonus(player, armInHand(player));
  const low = spellHitDamage(spell, spell.minVal, bonus);
  const high = spellHitDamage(spell, spell.maxVal, bonus);
  const range = low === high ? `${low}` : `${low}–${high}`;
  return pt ? `Dano ${range}` : `Damage ${range}`;
}

export function SkillsWindow({
  tab,
  lang,
  player,
  inVillage,
  notice,
  onTab,
  onClose,
  onLearn,
  fighting,
  onArts, onSpecial, onEvolve, onRead,
  onPerk, onWear, onTraits, onAwaken,
  focus,
}: {
  focus?: string | null;
  tab: SkillsTab;
  lang: Lang;
  player: PlayerState;
  inVillage: boolean;
  notice: string;
  onTab: (tab: SkillsTab) => void;
  onClose: () => void;
  onLearn: (spell: SpellDef) => void;
  fighting: boolean;
  onArts: (picks: (number | undefined)[]) => void;
  onEvolve: (kind: "wolf" | "bear") => void;
  onRead: (item: string) => void;
  onSpecial: (id: string, how: "buy" | "wear" | "write") => void;
  onTraits: (traits: Traits) => void;
  onAwaken: (level: number, pick: number) => void;
  onWear: (slot: WearSlot, what: "power" | "gift", pick: number) => void;
  onPerk: (id: MasteryId, tier: number, pick: 0 | 1) => void;
}) {
  const pt = lang === "pt";
  const gold = goldFromStacks(player.inventory);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const skills = () => {
    const weaponSkill = armSkill(player);
    const inUse = SKILL_IDS.filter(
      (id) => id === weaponSkill || id === "magic" || (id === "shielding" && player.equipment.shield),
    );
    const row = (id: SkillId, active: boolean) => {
      const pct = skillProgressPct(player, id);
      return (
        <div key={id} className="skill-row" data-testid={`skill-${id}`}>
          <div className="skill-label">
            <span>
              <SkillIcon skillId={id} />
              {SKILL_LABELS[id][lang]}
            </span>
            <strong>{player.skills[id].level}</strong>
          </div>
          <div className="skill-label" data-testid={`worth-${id}`}><small className="growth-now">{skillWorth(player, id, lang).now}</small></div>
          <NextLevel player={player} what={id} lang={lang} />
          <div className="bar-track">
            <div className={`bar-fill ${id === "magic" ? "bar-mp" : "bar-skill"}`} style={{ width: `${pct}%` }} />
          </div>
          {active ? (
            <div className="skill-label">
              <small>{training(player, id, pt)}</small>
              <small>{pct}%</small>
            </div>
          ) : null}
        </div>
      );
    };
    return (
      <>
        <div className="skill-row is-active">
          <div className="skill-label">
            <strong>{pt ? "Nível" : "Level"} {player.level}</strong>
            <small>
              {pt ? `Faltam ${player.nextXp - player.xp} XP para o ${player.level + 1}` : `${player.nextXp - player.xp} XP to ${player.level + 1}`}
            </small>
          </div>
          <div className="bar-track">
            <div className="bar-fill bar-xp" style={{ width: `${(player.xp / Math.max(1, player.nextXp)) * 100}%` }} />
          </div>
        </div>
        <span className="growth-now"><b>{pt ? "Cada nível" : "Each level"}</b> {levelRoad(player, lang).each}</span>
        <NextLevel player={player} what="level" lang={lang} />
        <h3 className="skill-section">{pt ? "Magias da sua trilha" : "Spells of your trail"}</h3>
        <GrowthRoad steps={levelRoad(player, lang).steps} level={player.level} lang={lang} />
        <div className="skill-totals">
          <div><small>HP</small>{player.hp}/{player.maxHp}</div>
          <div><small>MP</small>{player.mana}/{player.maxMana}</div>
          <div><small>{pt ? "Peso" : "Weight"}</small>{carriedWeight(player)}</div>
          <div><small>{pt ? "Máximo" : "Capacity"}</small>{maxCap(player)}</div>
        </div>
        <h3 className="skill-section">{pt ? "Treinando agora" : "Training now"}</h3>
        <p className="muted">{pt ? "Para subir sem lutar, vá até o capitão, no píer, e pegue o barco para a Área de Treino." : "To rise without fighting, go to the captain at the pier and take the boat to the Training Yard."}</p>
        {inUse.map((id) => row(id, true))}
        <h3 className="skill-section">{pt ? "Exigem outro equipamento" : "Need other gear"}</h3>
        {SKILL_IDS.filter((id) => !inUse.includes(id)).map((id) => row(id, false))}
      </>
    );
  };

  const action = (entry: SpellBookEntry) => {
    if (entry.status === "need_level") return <span className="spell-note">{pt ? "Nível" : "Level"} {entry.requiredLevel}</span>;
    if (entry.status === "need_gold") {
      return <span className="spell-note">{pt ? `Faltam ${entry.goldCost - gold}g` : `Need ${entry.goldCost - gold}g more`}</span>;
    }
    return (
      <button
        type="button"
        className="btn btn-primary btn-compact"
        data-testid={`learn-${entry.spell.id}`}
        disabled={!inVillage}
        onClick={() => onLearn(entry.spell)}
      >
        {inVillage ? (pt ? "Aprender" : "Learn") : pt ? "Só na cidade" : "City only"}
        <small>{entry.goldCost}g</small>
      </button>
    );
  };

  const spells = () => {
    const book = spellBook(player).filter((entry) => stillTaught(entry.spell.id));
    const known = book.filter((entry) => entry.status === "learned");
    const next = book.filter((entry) => entry.status !== "learned");
    const row = (entry: SpellBookEntry) => {
      const { spell } = entry;
      const locked = entry.status !== "learned";
      return (
        <div key={spell.id} className={`journey-row${locked ? " is-locked" : ""}`} data-testid={`spell-${spell.id}`}>
          <SpellIcon spellId={spell.id} size={32} unknown={locked} />
          <div className="journey-copy">
            <strong>{pt ? spell.namePt : spell.name}</strong>
            {POWER_WORDS[spell.id] ? <span className="spell-words">{pt ? "Diga" : "Say"}: “{POWER_WORDS[spell.id]}”</span> : null}
            <span className="spell-note">
              {[`${spell.manaCost} MP`, effect(player, spell, pt)].filter(Boolean).join(" · ")}
            </span>
            <span className="spell-note">{spellBlurb(spell)[lang]}</span>
          </div>
          {locked ? action(entry) : null}
        </div>
      );
    };
    return (
      <>
        <ArtBook player={player} lang={lang} fighting={fighting} inVillage={inVillage} onRead={onRead} onSpecial={onSpecial} onPick={onArts} onEvolve={onEvolve} />
        <SpecialBook onRead={onRead} player={player} lang={lang} fighting={fighting} inVillage={inVillage} onSpecial={onSpecial} />
        <h3 className="skill-section">{pt ? "Outras magias" : "Other spells"}</h3>
        {known.map(row)}
        {next.map(row)}
      </>
    );
  };

  return (
    <div className="map-overlay">
      <div className="map-modal journey-modal" data-testid="skills-window">
        <div className="map-head">
          <PixelText text={tab === "traits" ? (pt ? "Atributos" : "Attributes") : tab === "mastery" ? (pt ? "Maestrias" : "Masteries") : tab === "skills" ? (pt ? "Habilidades" : "Skills") : pt ? "Magias" : "Spells"} />
          <span className="journey-gold">
            <ItemIcon item={ITEMS.gold_coin} qty={5} size={20} /> {gold}g
          </span>
          <button type="button" className="btn btn-compact" onClick={onClose}>
            {pt ? "Fechar" : "Close"}
          </button>
        </div>
        <div className="journey-tabs">
          <button type="button" className={tab === "skills" ? "btn btn-primary" : "btn"} onClick={() => onTab("skills")}>
            {pt ? "Habilidades" : "Skills"}
          </button>
          <button type="button" className={tab === "traits" ? "btn btn-primary" : "btn"} data-testid="tab-traits" onClick={() => onTab("traits")}>
            {pt ? "Atributos" : "Attributes"}{traitsLeft(player) + awakeLeft(player) > 0 ? <span className="tab-count">{traitsLeft(player) + awakeLeft(player)}</span> : null}
          </button>
          <button type="button" className={tab === "mastery" ? "btn btn-primary" : "btn"} data-testid="tab-mastery" onClick={() => onTab("mastery")}>
            {pt ? "Maestrias" : "Masteries"}
            {openPerks(player) + openWear(player) > 0 ? <b className="tab-count">{openPerks(player) + openWear(player)}</b> : null}
          </button>
          <button type="button" className={tab === "spells" ? "btn btn-primary" : "btn"} onClick={() => onTab("spells")}>
            {pt ? "Magias" : "Spells"}
          </button>
        </div>
        {notice ? <div className="journey-notice">{notice}</div> : null}
        <div className="journey-list">{tab === "skills" ? skills() : tab === "traits" ? <TraitsTab player={player} lang={lang} fighting={fighting} onSet={onTraits} onAwaken={onAwaken} /> : tab === "mastery" ? <MasteryBoard onWear={onWear} key={focus ?? ""} focus={focus} player={player} lang={lang} onPick={onPerk} /> : spells()}</div>
      </div>
    </div>
  );
}
