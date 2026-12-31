import { manaBase } from "../../game/player/traits";
import { surgeErrand } from "../../game/adventure/story";
import { inHand } from "../../game/combat/shieldArm";
import { missingArm } from "../../game/battle/ways";
import { BEASTS } from "../../game/content/twins";
import { BEST_FOR } from "../../game/battle/beastArts";
import { trailArts } from "../../game/battle/arts";
import { trailOf } from "../../game/battle/state";
import { useEffect, useState, type ReactNode } from "react";
import { ArtIcon, SkillIcon, SpellIcon } from "../../game/art/spellIcons";
import { ItemIcon } from "../../game/art/icons";
import { unlockAudio } from "../../game/audio/sfx";
import { textOf, HEAL_SLOT, OPENS, PLACES, PRICE, giftOf, giftText, type Art } from "../../game/battle/arts";
import { BREATH, VEIL_EACH, VEIL_MOST, veilHits, VEIL_REST } from "../../game/battle/engine";
import { SURGES, SURGE_FORCE, SURGE_SECONDS, surgeDegree } from "../../game/content/surges";
import { shapeName } from "../../game/battle/look";
import { blockChance } from "../../game/battle/might";
import { battleOf, lasts, guarding, rankOf, wearArts } from "../../game/battle/state";
import { TAUNT } from "../../game/battle/engine";
import { RECALL_ID, recallMana, recallMinutes, recallPrice } from "../../game/combat/escape";
import { ITEMS, LIGHT_SPELLS } from "../../game/content/data";
import { PARTY_SPELLS } from "../../game/content/partySpells";
import { inventoryQty, potionWait, quickPotion } from "../../game/helpers";
import { callingLevel } from "../../game/player/calling";
import { artOf, stavesAtHand } from "../../game/player/hotbar";
import { activeLight, minutesLeft } from "../../game/player/light";
import { POWER_WORDS, wordsFor } from "../../game/voice/powerWords";
import { mouseSpot } from "../pointer";
import type { App } from "../useGame";

const KINDS = { strike: { pt: "Ataque", en: "Attack" }, heal: { pt: "Cura", en: "Heal" }, guard: { pt: "Defesa", en: "Defence" }, boost: { pt: "Reforço", en: "Boost" } } as const;
const sortOf = ({ fx, power }: Art): keyof typeof KINDS => (fx.guard || fx.dodge || fx.aegis || fx.shield || fx.reflect || fx.undying ? "guard" : fx.bless || fx.regen || fx.flow || fx.feast || (fx.heal && power === 0) ? "heal" : power === 0 ? "boost" : "strike");
export interface Face {
  name: string; icon: ReactNode; note?: string; hint: string[];
  /** How much of the wait is left, from 0 to 1, and in seconds. */
  share?: number; rest?: number;
  dim?: boolean; on?: boolean; wanted?: boolean; rare?: boolean; shut?: boolean; art?: string;
  /** What sort of help or harm it is: the colour of its edge. */ kind?: "strike" | "heal" | "guard" | "boost"; about?: string; count?: boolean;
  use: (byKey: boolean) => void;
}

/** What each entry of the bar looks like now and what it does, for the rows of the computer and the arc of the phone. */
export function useFaces(app: App) {
  const { game, lang, runAction, drink, castPartySpell, inFight } = app;
  const pt = lang === "pt";
  const { player } = game;
  const [, tick] = useState(0);
  const now = Date.now();
  const { ready, breath, wanted, sip } = battleOf(game);

  const running = lasts(battleOf(game).buffs.surge, now) || (battleOf(game).veilRest ?? 0) > now || breath > now || sip > now || Object.values(ready).some((at) => at > now);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => tick((n) => n + 1), 100);
    return () => window.clearInterval(timer);
  }, [running]);
  const faceOf = (entry: string): Face | null => {
    const [kind, id] = entry.split(":");
    if (kind === "art" || kind === "rare" || kind === "wear") {
      const art = kind === "wear" ? wearArts(player)[Number(id)] ?? null : artOf(player, entry);
      if (!art && kind === "wear") return null;
      const due = kind === "art" ? trailArts(player.branch, trailOf(player))[Number(id)] : undefined;
      if (!art && player.shape) return { name: "", icon: null, hint: [pt ? "Esta fera não tem magia aqui." : "This beast has no spell here."], shut: true, use: () => undefined };
      if (!art && due && callingLevel(player) >= OPENS[PLACES[Number(id)]]) return { name: pt ? "Criar" : "Make", icon: null, hint: [due.name, pt ? "A maestria você já tem. Faça o livro desta magia com Tomás, na Oficina, e use-o." : "You have the mastery already. Have the book of this spell made by Tomás, at the Workshop, and use it."], shut: true, use: () => app.openSkills("spells") };
      if (!art) return { name: `${pt ? "Maestria" : "Mastery"} ${OPENS[PLACES[Number(id)]]}`, icon: null, hint: [pt ? "Uma magia da sua trilha abre aqui." : "A spell of your trail opens here."], shut: true, use: () => undefined };
      const cost = Math.max(1, Math.round(manaBase(player) * PRICE[art.slot]));
      const wait = Math.max(0, (ready[art.id] ?? 0) - now);
      const arm = missingArm(player, art);
      const gift = giftOf(art, player.branch, rankOf(player, art.id));
      const pause = art.slot !== HEAL_SLOT && art.shape !== "self" ? Math.max(0, breath - now) : 0;
      return {
        name: art.name, icon: <ArtIcon id={art.id} size={40} two={Boolean(art.second)} />, note: `${cost} MP`, art: art.id, rare: kind === "rare", dim: player.mana < cost || arm !== null, wanted: wanted === art.id,
        share: Math.max(wait / (art.wait * 1000), pause > wait ? pause / BREATH : 0), rest: wait,
        kind: sortOf(art), about: `${KINDS[sortOf(art)][lang]} · ${shapeName(art, lang)}`,
        hint: [...(arm ? [`${pt ? "Sem a arma certa: pede" : "Wrong weapon: asks for"} ${arm[lang]}.`] : []), textOf(art, lang), ...(gift ? [giftText(gift, lang)] : []), `${cost} MP · ${pt ? "espera" : "wait"} ${art.wait} s${kind === "art" ? ` · ${pt ? "grau" : "rank"} ${rankOf(player, art.id)}` : ""}`],
        use: (byKey) => { unlockAudio(); runAction({ type: "art", id: art.id, ...(byKey ? { at: mouseSpot() } : {}) }); },
      };
    }
    if (kind === "staff") {
      const staff = stavesAtHand(player).find(({ beast }) => beast === id);
      if (!staff) return null;
      return { name: BEASTS[staff.beast!][lang], icon: <ItemIcon item={staff} size={36} />, dim: Boolean(player.shape), note: pt ? "cajado" : "staff", hint: [`${pt ? staff.namePt : staff.name}: ${BEST_FOR[staff.beast!]![lang]}.`, pt ? "Troca o cajado da mão. A próxima Lupus vira esta fera." : "Changes the staff in hand. The next Lupus is this beast."], use: () => runAction({ type: "equip_item", itemQuery: staff.name }) };
    }
    if (kind === "tool") {
      const potion = id === "hp" ? "healHp" : id === "mp" ? "healMana" : null;
      if (potion) {
        const { item, qty } = quickPotion(player, potion);
        const left = Math.max(0, sip - now);
        return { name: potion === "healHp" ? (pt ? "Vida" : "Health") : "Mana", icon: <ItemIcon item={item} size={36} />, note: String(qty), count: true, dim: qty === 0, share: left / (battleOf(game).sipWait ?? 4000), hint: [pt ? item.namePt : item.name, ...(potion === "healMana" ? [player.progress.autoMana === false ? (pt ? "Uso automático desligado (Menu)" : "Automatic use is off (Menu)") : pt ? "Na luta, abaixo da metade da mana, você bebe sozinho." : "In a fight, below half of your mana, you drink by yourself."] : []), `${pt ? "Você tem" : "You have"} ${qty} · ${pt ? "espera" : "wait"} ${(potionWait(item) / 1000).toLocaleString(pt ? "pt-BR" : "en")} s`], use: () => drink(potion) };
      }
      if (id === "torch") {
        const light = activeLight(player, now);
        const qty = inventoryQty(player.inventory, "torch");
        const lit = light?.kind === "torch";
        return { name: pt ? "Tocha" : "Torch", icon: <ItemIcon item={ITEMS.torch} size={36} />, note: lit ? `${minutesLeft(light, now)}m` : String(qty), count: true, on: lit, dim: !lit && qty === 0, hint: [pt ? "Ilumina cavernas e a noite." : "Lights caves and the night."], use: () => runAction({ type: "use_item", itemQuery: "torch" }) };
      }
      if (id === "chase") return { name: pt ? "Seguir" : "Follow", icon: <ItemIcon item={ITEMS.leather_boots} size={36} />, on: !player.progress.stand, note: player.progress.stand ? (pt ? "parado" : "standing") : pt ? "ligado" : "on", hint: [pt ? "Anda atrás do alvo, ou luta parado." : "Walks after the target, or stands and fights."], use: () => runAction({ type: "chase_mode" }) };
      if (id === "veil") {
        const rest = Math.max(0, (battleOf(game).veilRest ?? 0) - now);
        const left = Number(battleOf(game).veil ?? 0);
        return { name: pt ? "Escudo de Mana" : "Mana Shield", icon: <SpellIcon spellId="ward" size={36} />, kind: "guard", on: left > 0, note: left > 0 ? String(left) : "", count: left > 0, share: rest / VEIL_REST, rest,
          hint: [pt ? `Só o mago da Maldição tem. Os próximos ${veilHits(player.level)} golpes não machucam você, por mais fortes que sejam.` : `The Curse mage alone has it. The next ${veilHits(player.level)} blows do not hurt you, however strong.`, pt ? `Cresce 1 golpe a cada ${VEIL_EACH} níveis, até ${VEIL_MOST}.` : `Grows by 1 blow every ${VEIL_EACH} levels, up to ${VEIL_MOST}.`, pt ? "Não gasta mana. Veneno e fogo que já estão em você passam por ele." : "It costs no mana. Poison and fire already in you go through it.", `${pt ? "Espera" : "Wait"}: ${VEIL_REST / 1000} s`], use: () => { unlockAudio(); runAction({ type: "veil" }); } };
      }
      if (id === "surge") {
        const { name, does, icon } = SURGES[player.branch];
        const degree = surgeDegree(player.branch, player.progress.story);
        const { sp = 0, buffs } = battleOf(game);
        const left = Math.max(0, (buffs.surge ?? 0) - now);
        return { name: name[lang], icon: <SpellIcon spellId={icon} size={36} />, rare: true, on: left > 0, wanted: degree > 0 ? sp >= 100 : surgeErrand(player)?.status !== "active" && surgeErrand(player) !== null, dim: (sp < 100 && left === 0), share: degree === 0 || left > 0 ? 0 : 1 - sp / 100, note: left > 0 ? `${Math.ceil(left / 1000)} s` : degree === 0 ? (pt ? "missão" : "quest") : `${Math.floor(sp)}%`,
          hint: degree === 0 ? [pt ? "O estado máximo da sua classe. Ildra, ao lado da fonte na praça da Vila, dá a missão no nível 10. Toque aqui e os pontos no chão levam você." : "The great state of your calling. Ildra, by the fountain in the square of the Village, gives the quest at level 10. Tap here and the dots on the ground take you."]
            : [pt ? `Por ${SURGE_SECONDS[degree]} s você bate ${Math.round(SURGE_FORCE[degree] * 100)}% mais forte e ${does.pt}.` : `For ${SURGE_SECONDS[degree]} s you hit ${Math.round(SURGE_FORCE[degree] * 100)}% harder, and it ${does.en}.`, pt ? `Grau ${degree} de 3. Lutar enche a barra. Vencer monstros com ele ligado abre a próxima missão.` : `Degree ${degree} of 3. Fighting fills the gauge. Beating monsters while it is on opens the next quest.`],
          use: () => { unlockAudio(); runAction({ type: "surge" }); } };
      }
      if (id === "guard") {
        const up = guarding(player);
        const block = Math.round(blockChance(player, true) * 100);
        return { name: pt ? "Guarda" : "Guard", icon: <ItemIcon item={player.equipment.shield ?? ITEMS.wooden_shield} size={36} />, on: up, dim: !player.equipment.shield, note: up ? (pt ? "ligada" : "on") : pt ? "baixa" : "off", hint: [pt ? `Bloqueia ${block}% dos golpes, sofre 20% menos e bate 40% menos. Treina escudo 3 vezes mais rápido.` : `Blocks ${block}% of blows, takes 20% less, hits 40% softer. The shield is learned 3 times faster.`], use: () => runAction({ type: "guard_mode" }) };
      }
      return { name: app.activeMonster ? (pt ? "Outro alvo" : "Next target") : pt ? "Atacar" : "Attack", icon: inHand(player) ? <ItemIcon item={inHand(player)!} size={36} /> : <SkillIcon skillId="sword" size={36} />, hint: [pt ? "Ataca o mais perto. De novo, troca de alvo." : "Attacks the nearest. Again, it changes target.", pt ? "Tab também faz isso." : "Tab does it too."], use: () => { unlockAudio(); runAction({ type: "aim", next: Boolean(app.activeMonster) }); } };
    }
    if (id === RECALL_ID) {
      const minutes = recallMinutes(player, now);
      return { name: POWER_WORDS.recall, icon: <SpellIcon spellId={RECALL_ID} size={36} />, note: minutes > 0 ? `${minutes} min` : `${recallPrice(player)}g`, dim: inFight || minutes > 0 || player.mana < recallMana(player), hint: [pt ? "Leva você para a cidade. Não funciona em luta." : "Takes you to the city. Not in a fight.", pt ? `Mana toda, ${recallPrice(player)} ouro` : `All mana, ${recallPrice(player)} gold`], use: () => runAction({ type: "recall" }) };
    }
    if (id === TAUNT.id) {
      const rest = Math.max(0, (ready[TAUNT.id] ?? 0) - now);
      return { name: "Exeta Res", icon: <SpellIcon spellId={id} size={36} />, kind: "guard", note: `${TAUNT.mana} MP`, dim: player.mana < TAUNT.mana, share: rest / TAUNT.rest, rest, hint: [pt ? `Os monstros a até ${TAUNT.reach} passos vêm lutar com você, de perto, por ${TAUNT.hold / 1000} s: arqueiro larga a distância e ninguém ataca seus amigos.` : `Monsters within ${TAUNT.reach} steps come and fight you, up close, for ${TAUNT.hold / 1000} s: archers give up their distance and nobody attacks your friends.`, `${TAUNT.mana} MP · ${pt ? "espera" : "wait"} ${TAUNT.rest / 1000} s`], use: () => { unlockAudio(); runAction({ type: "exeta_res" }); } };
    }
    const aid = PARTY_SPELLS.find(({ spell }) => spell.id === id)?.spell;
    if (aid) return { name: POWER_WORDS[id], icon: <SpellIcon spellId={id} size={36} />, note: `${aid.manaCost} MP`, dim: player.mana < aid.manaCost, hint: [pt ? "Ajuda quem está no seu grupo." : "Helps those in your group."], use: () => castPartySpell(id) };
    const lamp = LIGHT_SPELLS.find(({ spell }) => spell.id === id)?.spell;
    if (!lamp) return null;
    const light = activeLight(player, now);
    const left = light?.kind === "spell" && light.radius === lamp.light?.radius ? minutesLeft(light, now) : 0;
    return { name: wordsFor(lamp, pt), icon: <SpellIcon spellId={id} size={36} />, note: left ? `${left} min` : `${lamp.manaCost} MP`, on: left > 0, dim: player.mana < lamp.manaCost, hint: [pt ? "Ilumina em volta de você." : "Lights the ground around you."], use: () => { unlockAudio(); runAction({ type: "spell", spell: lamp }); } };
  };

  return { faceOf };
}
