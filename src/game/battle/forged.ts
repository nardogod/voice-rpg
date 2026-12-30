import type { Art, ArtEffects, Shape } from "./arts";
import type { BranchId, DamageElement } from "../types";

/**
 * Spells outside the trails that belong to one calling alone: what each calling makes of the four words that Elias
 * sells, and the three it can only write by itself, with what it has gathered (player/scribe.ts).
 */
export const FORGED_SLOT = 11;
export const FORGED_LEVELS = [12, 20, 28] as const;
type Row = [name: string, shape: Shape, reach: number, power: number, wait: number, fx: ArtEffects, color: string, element: DamageElement, pt: string, en: string];
const ORDER: BranchId[] = ["guardian", "berserker", "assassin", "hunter", "elemental", "curse", "classic", "naturalist"];
const make = (id: string, branch: BranchId, slot: number, pick: number, [name, shape, reach, power, wait, fx, color, element, pt, en]: Row): Art => ({ id, branch, slot, pick, name, shape, reach, power, wait, fx, color, element, text: { pt, en } });

/** One row for each word, one spell for each calling. The Elementalist, who wrote them, casts them as they are. */
const SOLD: Record<string, Partial<Record<BranchId, Row>>> = {
  sold_twin: {
    guardian: ["Sentinela", "ally", 0, 0.24, 45, { pet: "quarry_golem", n: 1, last: 180 }, "#b8c4d8", "earth", "Um golem de pedra toma os golpes no seu lugar por 3 minutos, ou até cair.", "A golem of stone takes the blows in your place for 3 minutes, or until it falls."],
    berserker: ["Sósia", "ally", 0, 0.42, 45, { pet: "me", n: 1, last: 90 }, "#ff7a6a", "physical", "A sua raiva ganha corpo e bate com você por 1 minuto e meio.", "Your anger takes a body and strikes beside you for a minute and a half."],
    assassin: ["Silhuetas", "ally", 0, 0.2, 45, { pet: "me", n: 2, last: 60 }, "#8a6ad8", "death", "Duas sombras suas saem do chão e lutam por 1 minuto.", "Two shadows of yours rise from the ground and fight for 1 minute."],
    hunter: ["Alcateia", "ally", 0, 0.15, 45, { pet: "wolf", n: 3, last: 120 }, "#d8b070", "physical", "Três lobos caçam com você por 2 minutos.", "Three wolves hunt with you for 2 minutes."],
    curse: ["Lacaios", "ally", 0, 0.2, 45, { pet: "skeleton", n: 2, last: 120 }, "#b8d0a0", "death", "Dois ossos obedientes lutam por você por 2 minutos.", "Two obedient sets of bones fight for you for 2 minutes."],
    classic: ["Lanterna", "ally", 0, 0.28, 45, { pet: "living_lantern", n: 1, splash: 1, last: 180 }, "#ffe08a", "holy", "Uma lanterna acesa segue você por 3 minutos e queima quem estiver em volta do alvo.", "A lit lantern follows you for 3 minutes and burns whoever stands around the target."],
    naturalist: ["Alce", "ally", 0, 0.34, 45, { pet: "glass_stag", n: 1, last: 180 }, "#a8e8d0", "earth", "O alce de vidro do Jardim corre ao seu lado por 3 minutos.", "The glass elk of the Garden runs beside you for 3 minutes."],
  },
  sold_oasis: {
    guardian: ["Fortim", "zone", 3.2, 0.25, 60, { hold: 10, bless: 1.4, guard: 1, slow: 1 }, "#8fb4ff", "holy", "Muros de luz por 10 segundos: metade do dano, cura leve, e quem entra fica lento.", "Walls of light for 10 seconds: half the damage, a light heal, and whoever steps in is slowed."],
    berserker: ["Arena", "zone", 3.4, 0.5, 60, { hold: 8, follow: 1, drain: 1 }, "#e0344a", "physical", "O chão em volta de você bebe sangue por 8 segundos e devolve em vida.", "The ground around you drinks blood for 8 seconds and gives it back as health."],
    assassin: ["Neblina", "zone", 3.4, 0.2, 60, { hold: 8, guard: 1, blind: 0.8, slow: 1 }, "#6a5a9a", "death", "Névoa por 8 segundos: eles erram e andam devagar, e você sofre metade.", "Mist for 8 seconds: they miss and walk slowly, and you take half."],
    hunter: ["Trégua", "zone", 3.4, 0.2, 60, { hold: 9, bless: 1.8, slow: 1, root: 0.4 }, "#a8c870", "earth", "Um acampamento cercado por 9 segundos: cura você e agarra quem chega perto.", "A fenced camp for 9 seconds: heals you and grabs whoever comes near."],
    curse: ["Cemitério", "zone", 3.4, 0.5, 60, { hold: 8, aim: 1, drain: 1, weak: 1 }, "#7a5a8a", "death", "Mãos saem do chão no alvo por 8 segundos: ferem, enfraquecem e trazem a vida para você.", "Hands come out of the ground at the target for 8 seconds: they wound, weaken and bring you the health."],
    classic: ["Sacrário", "zone", 4, 0, 60, { hold: 9, bless: 2.8, guard: 1, glory: 1 }, "#fff0b0", "holy", "Chão sagrado por 9 segundos: cura muito, metade do dano, e o grupo bate mais forte.", "Holy ground for 9 seconds: heals a lot, half the damage, and the party hits harder."],
    naturalist: ["Clareira", "zone", 3.6, 0.2, 60, { hold: 10, bless: 2.2, root: 0.5 }, "#8ae06a", "earth", "Uma clareira nasce por 10 segundos: cura o grupo e prende quem invade.", "A clearing grows for 10 seconds: heals the party and holds whoever trespasses."],
  },
  sold_cronos: {
    guardian: ["Firmeza", "self", 0, 0, 90, { renew: 1, shield: 5 }, "#a8c8ff", "holy", "Você respira e recomeça: todas as magias prontas, e metade do dano por 5 segundos.", "You breathe and begin again: every spell ready, and half the damage for 5 seconds."],
    berserker: ["Adrenalina", "self", 0, 0, 90, { renew: 1, rage: 5 }, "#ff5a3c", "physical", "O coração dispara: todas as magias prontas, e 50% mais dano por 5 segundos.", "The heart races: every spell ready, and 50% more damage for 5 seconds."],
    assassin: ["Reprise", "self", 0, 0, 90, { renew: 1, next: 1, haste: 3 }, "#c08aff", "death", "Tudo de novo, mais rápido: todas as magias prontas, e a próxima magia de ataque dobra.", "All over again, faster: every spell ready, and the next attack spell doubles."],
    hunter: ["Fôlego", "self", 0, 0, 90, { renew: 1, haste: 7 }, "#b8f0d8", "physical", "Vento nos pulmões: todas as magias prontas, e mãos rápidas por 7 segundos.", "Wind in the lungs: every spell ready, and quick hands for 7 seconds."],
    curse: ["Usura", "self", 0, 0, 90, { renew: 1, pay: 0.2, rage: 7 }, "#d8405a", "death", "Você paga com 20% da vida: todas as magias prontas, e 50% mais dano por 7 segundos.", "You pay with 20% of your health: every spell ready, and 50% more damage for 7 seconds."],
    classic: ["Graça", "self", 0, 0, 90, { renew: 1, heal: 0.35 }, "#fff4d0", "holy", "Uma segunda manhã: todas as magias prontas, e um terço da vida de volta.", "A second morning: every spell ready, and a third of the health back."],
    naturalist: ["Brotar", "self", 0, 0, 90, { renew: 1, regen: 9 }, "#a8f08a", "earth", "Tudo rebrota: todas as magias prontas, e a vida volta por 9 segundos.", "Everything sprouts again: every spell ready, and health returns for 9 seconds."],
  },
  sold_nova: {
    guardian: ["Abalo", "around", 5.5, 4.4, 70, { stun: 2 }, "#d8a86a", "earth", "O chão se levanta com você. Todos em volta caem atordoados.", "The ground rises with you. Everybody around falls stunned."],
    berserker: ["Chacina", "around", 4.6, 5.6, 70, { drain: 1, dot: 1 }, "#ff2a44", "physical", "Um giro que não poupa ninguém. O sangue deles vira a sua vida.", "A swing that spares nobody. Their blood becomes your health."],
    assassin: ["Cutelo", "one", 8, 8.2, 70, { exec: 1, mark: 1 }, "#e8e0ff", "death", "Uma lâmina cai de lugar nenhum. O dobro em quem já sangra muito.", "A blade falls out of nowhere. Double on whoever is badly hurt."],
    hunter: ["Balista", "line", 11, 6.6, 70, { stun: 1, push: 1 }, "#ffe0a0", "physical", "Uma flecha do tamanho de uma árvore atravessa a tela e leva todos junto.", "An arrow the size of a tree crosses the screen and takes everybody with it."],
    curse: ["Implosão", "rain", 4.4, 5, 70, { pull: 1, dot: 2, late: 0.7 }, "#8a3ad0", "death", "O alvo cai para dentro de si mesmo e puxa os vizinhos.", "The target falls into itself and drags its neighbours along."],
    classic: ["Amanhecer", "around", 6, 4, 70, { stun: 1, heal: 0.25, blind: 2 }, "#fff0a0", "holy", "Amanhece de repente: queima e cega em volta, e cura um quarto da vida.", "Dawn comes all at once: it burns and blinds around you, and heals a quarter of the health."],
    naturalist: ["Emaranhado", "around", 6, 4, 70, { root: 3, dot: 2 }, "#6ab84a", "earth", "A floresta inteira agarra os pés deles por 3 segundos.", "The whole forest grabs their feet for 3 seconds."],
  },
};
export const VARIANTS: Art[] = Object.entries(SOLD).flatMap(([base, rows], pick) => (Object.entries(rows) as [BranchId, Row][]).map(([branch, row]) => make(`${base}_${branch}`, branch, 9, pick, row)));

/** Written by one's own hand: three for each calling, at levels 12, 20 and 28. */
const FORGED_ROWS: Record<BranchId, [Row, Row, Row]> = {
  guardian: [
    ["Juramento", "self", 0, 0, 40, { vow: 5, shield: 5 }, "#ffd98a", "holy", "Por 5 segundos você sofre metade. No fim, tudo o que doeu volta em dobro contra quem está em volta.", "For 5 seconds you take half. Then all that hurt goes back twofold to whoever is around."],
    ["Golias", "self", 0, 0, 70, { form: "colossus", lasts: 22, heal: 0.2 }, "#c8b8a0", "earth", "Você vira pedra viva por 22 segundos, com golpes próprios: sofre a metade e cada soco pega três.", "You become living stone for 22 seconds, with blows of its own: you take half, and each punch catches several."],
    ["Cidadela", "zone", 4.6, 0.7, 80, { hold: 9, guard: 1, bless: 1.6, stun: 0.35, glory: 1 }, "#fff0b8", "holy", "Um castelo de luz por 9 segundos. Dentro dele o grupo se cura e bate mais, e inimigo não anda direito.", "A castle of light for 9 seconds. Inside, the party heals and hits harder, and no foe walks straight."],
  ],
  berserker: [
    ["Rasante", "rush", 8, 2.3, 24, { exec: 1, reap: 1 }, "#ff6a4a", "physical", "Um salto com o machado na frente. Se o alvo morrer, o salto está pronto de novo.", "A leap, axe first. If the target dies, the leap is ready again."],
    ["Delírio", "self", 0, 0, 60, { rage: 9, haste: 9, undying: 4, pay: 0.15 }, "#ff2a2a", "physical", "Custa 15% da vida. Por 9 segundos, mais força e mais velocidade, e nos primeiros 4 você não morre.", "Costs 15% of your health. For 9 seconds, more strength and speed, and for the first 4 you cannot die."],
    ["Hecatombe", "zone", 5, 1.35, 90, { hold: 6, follow: 1, drain: 1, dot: 1 }, "#ff3a1c", "fire", "O fim do mundo anda com você por 6 segundos e se alimenta de quem encontra.", "The end of the world walks with you for 6 seconds and feeds on whoever it meets."],
  ],
  assassin: [
    ["Marionete", "chain", 8, 0.9, 24, { n: 4, pull: 1, root: 1.6, mark: 1 }, "#d8c8ff", "physical", "Fios invisíveis puxam até quatro para perto e os deixam presos.", "Unseen strings pull up to four of them close and hold them there."],
    ["Anoitecer", "zone", 3.6, 0.75, 60, { hold: 7, follow: 1, blind: 0.9, drain: 1 }, "#4a3a8a", "death", "A luz some em volta de você por 7 segundos. Eles erram, você se alimenta.", "The light goes out around you for 7 seconds. They miss, and you feed."],
    ["Réquiem", "one", 8, 9, 80, { exec: 1, reap: 1, blind: 2 }, "#ff9ae0", "death", "Uma única nota. O dobro em quem está caindo, e se ele morrer a nota toca de novo.", "A single note. Double on whoever is falling, and if they die the note plays again."],
  ],
  hunter: [
    ["Harpia", "ally", 0, 0.32, 60, { pet: "dune_harpy", n: 1, splash: 1 }, "#ffd48a", "physical", "Uma harpia que você poupou caça com você até cair. O mergulho dela pega todos em volta.", "A harpy you once spared hunts with you until it falls. Its dive catches everybody around."],
    ["Errante", "chain", 9, 1.25, 45, { n: 9 }, "#a8f0ff", "energy", "Uma flecha só, que se recusa a parar: salta entre até nove.", "One arrow that refuses to stop: it jumps between up to nine."],
    ["Constelação", "rain", 5, 6.6, 85, { late: 1, stun: 1.5, mark: 1 }, "#fff6c0", "holy", "Você aponta para o céu e doze estrelas descem juntas.", "You point at the sky and twelve stars come down together."],
  ],
  elemental: [
    ["Trindade", "line", 9, 2.4, 24, { dot: 1, slow: 1, stun: 0.6 }, "#ffc8f0", "energy", "Fogo, gelo e raio no mesmo feixe: queima, atrasa e atordoa.", "Fire, ice and lightning in one beam: it burns, slows and stuns."],
    ["Singular", "zone", 4.4, 0.75, 60, { hold: 5, aim: 1, pull: 1, slow: 1 }, "#6a4aff", "energy", "Um buraco no ar engole a luz e arrasta todos para o centro por 5 segundos.", "A hole in the air swallows the light and drags everybody to its middle for 5 seconds."],
    ["Armagedom", "zone", 5.6, 1.15, 95, { hold: 7, aim: 1, dot: 1, stun: 0.25 }, "#ff6a1c", "fire", "Sete segundos de pedras em chamas. É melhor não estar lá.", "Seven seconds of burning rocks. It is better not to be there."],
  ],
  curse: [
    ["Possessão", "one", 8, 1.7, 24, { fear: 1, weak: 1, dot: 2, reap: 1 }, "#e07ac0", "death", "Você entra no alvo: ele foge e definha. Se morrer, a possessão está pronta de novo.", "You enter the target: it flees and withers. If it dies, the possession is ready again."],
    ["Esquecidos", "ally", 0, 0.2, 70, { pet: "mute_wraith", n: 3, last: 60 }, "#a0b0ff", "death", "Três espectros sem nome lutam por você por 1 minuto.", "Three nameless wraiths fight for you for 1 minute."],
    ["Epidemia", "chain", 9, 1.6, 85, { n: 10, dot: 4, weak: 1 }, "#a8d83a", "earth", "Passa de um para outro, até dez, e nenhum se cura.", "It goes from one to the next, up to ten, and none of them recovers."],
  ],
  classic: [
    ["Ampulheta", "self", 0, 0, 45, { rewind: 1, haste: 3 }, "#ffe9b0", "holy", "O tempo volta para o seu corpo: a sua vida fica como no melhor instante dos últimos 6 segundos.", "Time runs back for your body: your health is as it was at the best moment of the last 6 seconds."],
    ["Serafim", "zone", 3.8, 0.45, 60, { hold: 10, follow: 1, bless: 1.8, glory: 1 }, "#ffffff", "holy", "Seis asas abertas em volta de você por 10 segundos: curam o grupo, dão força e queimam o resto.", "Six wings open around you for 10 seconds: they heal the party, give strength and burn the rest."],
    ["Ressurreição", "self", 0, 0, 100, { heal: 0.6, undying: 5, aegis: 60, might: 60, flow: 30 }, "#fff8d8", "holy", "Ninguém cai por 5 segundos. A vida volta, e o grupo leva força, defesa e cura consigo.", "Nobody falls for 5 seconds. Health returns, and the party takes strength, defence and healing along."],
  ],
  naturalist: [
    ["Colmeia", "zone", 2.6, 0.42, 24, { hold: 10, aim: 1, roam: 2.6, dot: 1 }, "#ffc83a", "earth", "Um enxame caça sozinho por 10 segundos, de um para outro.", "A swarm hunts by itself for 10 seconds, from one to the next."],
    ["Basilisco", "ally", 0, 0.2, 65, { pet: "reed_stalker", n: 2, last: 120 }, "#8ad05a", "earth", "Dois répteis de antes dos nomes caçam com você por 2 minutos.", "Two reptiles from before there were names hunt with you for 2 minutes."],
    ["Gaia", "around", 6.5, 3.6, 90, { root: 3, heal: 0.35, flow: 60, regen: 6 }, "#a0f06a", "earth", "A ilha acorda. Prende todos em volta e devolve a sua vida, agora e por um bom tempo.", "The isle wakes. It holds everybody around and gives your health back, now and for a good while."],
  ],
};
export const FORGED: Art[] = ORDER.flatMap((branch) => FORGED_ROWS[branch].map((row, pick) => make(`forged_${branch}_${pick}`, branch, FORGED_SLOT, pick, row)));
