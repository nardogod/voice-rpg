import { useState } from "react";
import { SkillIcon, SpellIcon } from "../../game/art/spellIcons";
import { canCastExuraSio } from "../../game/combat/coop";
import { choose, useChosen } from "../../game/online/chosen";
import { partyViewsFromWorld } from "../../game/online/party";
import { POWER_WORDS } from "../../game/voice/powerWords";
import type { App } from "../useGame";

/** The friends of the party, small and out of the way at the left edge of the world. A healer clicks one to heal them. */
export function PartyFrames({ app }: { app: App }) {
  const { game, lang, peers, party, playerIdRef, castPartySpell, leaveCurrentParty } = app;
  const { friend, follow } = useChosen();
  const [leaving, setLeaving] = useState(false);
  if (party.memberIds.length < 2) return null;
  const pt = lang === "pt";
  const healer = canCastExuraSio(game.player);
  const mates = partyViewsFromWorld(playerIdRef.current, game.player, game.profileName, party, peers).filter((member) => member.id !== playerIdRef.current);
  return (
    <div className="party-frames" data-testid="party-hud">
      {mates.map((member) => {
        const life = Math.max(0, Math.min(100, (member.hp / Math.max(1, member.maxHp)) * 100));
        return (
          <div key={member.id} className={`party-frame${friend === member.id ? " is-chosen" : ""}`}>
            <button type="button" className="party-pick" data-testid={`party-member-${member.id}`} title={pt ? "Escolher este amigo (C)" : "Choose this friend (C)"} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); choose({ friend: friend === member.id ? null : member.id }); }}>
              <SkillIcon skillId={member.vocation === "knight" ? "shielding" : member.vocation === "archer" ? "distance" : "magic"} />
              <span className="party-frame-name">{follow === member.id ? "» " : ""}{member.name}</span>
              <span className={`party-frame-life${life < 35 ? " is-low" : ""}`}><i style={{ width: `${life}%` }} /><b>{Math.max(0, member.hp)}/{member.maxHp}</b></span>
            </button>
            {healer ? <button type="button" className="party-heal" data-testid={`party-sio-${member.id}`} title={pt ? `${POWER_WORDS.exura_sio}: curar ${member.name}` : `${POWER_WORDS.exura_sio}: heal ${member.name}`} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); castPartySpell("exura_sio", member.name); }}><SpellIcon spellId="exura_sio" size={18} /></button> : null}
          </div>
        );
      })}
      <button type="button" className="party-leave" data-testid="party-leave" onPointerDown={(event) => event.stopPropagation()} onBlur={() => setLeaving(false)} onClick={(event) => { event.stopPropagation(); if (leaving) leaveCurrentParty(); setLeaving(!leaving); }}>
        {leaving ? (pt ? "Sair mesmo?" : "Really leave?") : pt ? "Sair do grupo" : "Leave party"}
      </button>
    </div>
  );
}
