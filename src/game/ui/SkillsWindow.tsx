import { BRANCHES } from "../content/data";
import { ownedMaterial } from "../player/materials";
import { FORMS, PATHS, PATH_DUST, PATH_IDS, PATH_LEVEL } from "../combat/paths";
import { aidRange } from "../combat/coop";
import { partySpell } from "../content/partySpells";
import { POWER_WORDS } from "../voice/powerWords";
import { useEffect } from "react";
import { MasteryBoard } from "./MasteryBoard";
import { openPerks } from "../player/mastery";
import { carriedWeight, maxCap } from "../player/capacity";
import { goldFromStacks } from "../player/coins";
import { isInstant } from "../combat/combat";
import { ITEMS } from "../content/data";
import { ItemIcon } from "../art/icons";
import { PixelText } from "../art/pixelSvg";
import { SKILL_IDS, SKILL_LABELS, skillProgressPct, triesForNextSkill, weaponSkillId } from "../player/skills";
import { SkillIcon, SpellIcon } from "../art/spellIcons";
import { spellBlurb, spellBook, type SpellBookEntry } from "../player/skillTree";
import { healPowerBonus, spellPowerBonus } from "../combat/stats";
import type { Lang, MasteryId, PathId, PlayerState, SkillId, SpellDef } from "../types";
import { spellHitDamage } from "../combat/vocations";

export type SkillsTab = "skills" | "mastery" | "spells";

function training(player: PlayerState, skill: SkillId, pt: boolean): string {
  const { level, tries } = player.skills[skill];
  const left = Math.max(1, triesForNextSkill(player.vocation, skill, level) - tries);
  if (skill === "magic") return pt ? `Gaste mais ${left} de mana em magias` : `Spend ${left} more mana on spells`;
  if (skill === "shielding") return pt ? `Receba mais ${left} ataques com escudo` : `Take ${left} more attacks with a shield`;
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
  const bonus = spellPowerBonus(player, player.equipment.weapon);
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
  onPath,
  onPerk,
}: {
  tab: SkillsTab;
  lang: Lang;
  player: PlayerState;
  inVillage: boolean;
  notice: string;
  onTab: (tab: SkillsTab) => void;
  onClose: () => void;
  onLearn: (spell: SpellDef) => void;
  onPath: (path: PathId) => void;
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
    const weaponSkill = weaponSkillId(player.equipment.weapon);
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
        <div className="skill-totals">
          <div><small>HP</small>{player.hp}/{player.maxHp}</div>
          <div><small>MP</small>{player.mana}/{player.maxMana}</div>
          <div><small>{pt ? "Peso" : "Weight"}</small>{carriedWeight(player)}</div>
          <div><small>{pt ? "Máximo" : "Capacity"}</small>{maxCap(player)}</div>
        </div>
        <h3 className="skill-section">{pt ? "Treinando agora" : "Training now"}</h3>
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
    const book = spellBook(player);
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
              {[`${spell.manaCost} MP`, effect(player, spell, pt), isInstant(spell) && (pt ? "Não gasta ação" : "Takes no action"), spell.cooldown && (pt ? `Recarga: ${spell.cooldown} turnos` : `Wait: ${spell.cooldown} turns`)].filter(Boolean).join(" · ")}
            </span>
            <span className="spell-note">{spellBlurb(spell)[lang]}</span>
          </div>
          {locked ? action(entry) : null}
        </div>
      );
    };
    const paths = player.branch === "elemental" && player.level >= PATH_LEVEL ? (
      <>
        <h3 className="skill-section">{player.progress.path ? (pt ? `Seu caminho: ${PATHS[player.progress.path].pt}` : `Your path: ${PATHS[player.progress.path].en}`) : pt ? "Escolha o seu caminho" : "Choose your path"}</h3>
        {player.progress.path ? null : <p className="muted">{pt ? "O caminho muda todas as suas magias de ataque e o escudo. O que você já aprendeu vai junto." : "The path changes all your attack spells and the shield. What you already learned comes along."}</p>}
        {PATH_IDS.map((id) => (
          <div key={id} className="journey-row is-slim" data-testid={`path-${id}`}>
            <SpellIcon spellId={PATHS[id].spells[0]} size={32} />
            <div className="journey-copy">
              <strong>{PATHS[id][lang]}</strong>
              <span className="spell-note">{PATHS[id].gift[lang]}</span>
              <span className="path-spells" data-testid={`path-spells-${id}`}>
                {[...Object.values(FORMS).map((forms) => forms[id]), ...PATHS[id].spells].map((spellId) => {
                  const spell = BRANCHES.elemental.spells.find((entry) => entry.id === spellId)!;
                  return <span key={spellId} title={`${pt ? spell.namePt : spell.name} · ${pt ? "Nível" : "Level"} ${spell.level ?? 2}`}><SpellIcon spellId={spellId} size={24} /></span>;
                })}
              </span>
            </div>
            {player.progress.path === id ? (
              <span className="spell-note">{pt ? "Escolhido" : "Chosen"}</span>
            ) : (
              <button type="button" className="btn btn-primary btn-compact" disabled={!inVillage || (Boolean(player.progress.path) && (ownedMaterial(player, "dust")) < PATH_DUST)} onClick={() => onPath(id)}>
                {!inVillage ? (pt ? "Só na cidade" : "City only") : player.progress.path ? (pt ? "Trocar" : "Change") : pt ? "Seguir" : "Walk"}
                <small>{player.progress.path ? `${ownedMaterial(player, "dust")}/${PATH_DUST} ${pt ? "poeira" : "dust"}` : pt ? "Grátis" : "Free"}</small>
              </button>
            )}
          </div>
        ))}
      </>
    ) : null;
    return (
      <>
        {paths}
        <h3 className="skill-section">{pt ? "Suas magias" : "Your spells"}</h3>
        {known.map(row)}
        <h3 className="skill-section">{pt ? "Para aprender com o Mestre de Magias" : "To learn from the Spell Trainer"}</h3>
        {next.length > 0 ? next.map(row) : <p className="muted">{pt ? "Você já sabe todas as magias da sua vocação." : "You know every spell of your vocation."}</p>}
      </>
    );
  };

  return (
    <div className="map-overlay">
      <div className="map-modal journey-modal" data-testid="skills-window">
        <div className="map-head">
          <PixelText text={tab === "mastery" ? (pt ? "Maestrias" : "Masteries") : tab === "skills" ? (pt ? "Habilidades" : "Skills") : pt ? "Magias" : "Spells"} />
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
          <button type="button" className={tab === "mastery" ? "btn btn-primary" : "btn"} data-testid="tab-mastery" onClick={() => onTab("mastery")}>
            {pt ? "Maestrias" : "Masteries"}
            {openPerks(player) > 0 ? <b className="tab-count">{openPerks(player)}</b> : null}
          </button>
          <button type="button" className={tab === "spells" ? "btn btn-primary" : "btn"} onClick={() => onTab("spells")}>
            {pt ? "Magias" : "Spells"}
          </button>
        </div>
        {notice ? <div className="journey-notice">{notice}</div> : null}
        <div className="journey-list">{tab === "skills" ? skills() : tab === "mastery" ? <MasteryBoard player={player} lang={lang} onPick={onPerk} /> : spells()}</div>
      </div>
    </div>
  );
}
