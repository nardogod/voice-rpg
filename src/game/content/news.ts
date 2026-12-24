import type { Lang } from "../types";

/** What changed, newest first. A new `id` on top makes the window open once for whoever comes back. */
export interface NewsEntry { id: string; date: Record<Lang, string>; title: Record<Lang, string>; groups: { title: Record<Lang, string>; lines: Record<Lang, string[]> }[] }

export const NEWS: NewsEntry[] = [
  {
    id: "2026-12-24-relief",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Volume e Luz", en: "Volume and Light" },
    groups: [
      {
        title: { pt: "O mundo ganhou corpo", en: "The world has a body now" },
        lines: {
          pt: ["Personagens, monstros, itens, casas e chão agora têm volume, brilho e sombra suave.", "A água reflete a luz e a lava respira."],
          en: ["Characters, monsters, items, houses and the ground now have volume, shine and soft shadows.", "Water catches the light and lava breathes."],
        },
      },
      {
        title: { pt: "Magias e golpes novos de se ver", en: "Spells and blows look new" },
        lines: {
          pt: ["Círculo de runas no chão de quem conjura, raio que cai do céu, gelo que sai da terra e fogo que sobe.", "Os números de dano saltam do corpo.", "Subir de nível acende uma coluna de luz."],
          en: ["A circle of runes under the caster, lightning from the sky, ice out of the ground and fire that rises.", "Damage numbers jump out of the body.", "A new level lights a pillar of light."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-realm",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Além do Templo", en: "Past the Temple" },
    groups: [
      {
        title: { pt: "Três regiões novas, até o nível 30", en: "Three new regions, up to level 30" },
        lines: {
          pt: ["Recife Seco (19–21), ao sul da Geleira Muda.", "Jardim de Vidro (22–25), a leste do Recife.", "Cidadela Partida (26–30), com o chefe Rei Sem Nome.", "Cada região tem música própria."],
          en: ["The Dry Reef (19–21), south of the Mute Glacier.", "The Glass Garden (22–25), east of the Reef.", "The Broken Citadel (26–30), home of a boss: the Nameless King.", "Each region has its own tune."],
        },
      },
      {
        title: { pt: "24 monstros novos", en: "24 new monsters" },
        lines: {
          pt: ["10 nas regiões que você já conhece e 14 nas novas.", "Truques novos: tirar a sua força, calar a sua voz, desfazer escudos e explodir quando está morrendo.", "Cada um deixa uma peça que nenhum outro tem."],
          en: ["10 in the lands you know and 14 in the new ones.", "New tricks: sapping your strength, taking your voice, undoing shields and blowing up when dying.", "Each leaves a piece that no other has."],
        },
      },
      {
        title: { pt: "121 itens novos", en: "121 new items" },
        lines: {
          pt: ["Conjuntos de placa, couro e tecido para os níveis 4, 10, 20 e 27.", "Machados e lanças em todas as faixas, armas de maré e da Aurora Negra.", "Amuletos: um lugar novo no equipamento, que segura a magia dos monstros.", "Alguns só se criam, outros só caem de um monstro, outros são prêmio de missão. A aba Itens da Jornada mostra de onde vem cada um."],
          en: ["Plate, leather and cloth sets for levels 4, 10, 20 and 27.", "Axes and spears for every stage, tidal weapons and those of the Black Dawn.", "Amulets: a new gear slot that holds back the magic of monsters.", "Some are only crafted, some only fall from one monster, some are quest rewards. The Items tab of the Journey shows where each comes from."],
        },
      },
      {
        title: { pt: "16 magias novas, duas por classe", en: "16 new spells, two for each class" },
        lines: {
          pt: ["Guardião: Reflexo e Juramento. Berserker: Sacrifício e Frenesi.", "Elemental: Mantra e Colapso. Maldição: Pacto e Espectro.", "Clássico: Catarse e Santuário. Naturalista: Reflexo e Totem.", "Assassino: Frenesi e Miragem. Caçador: Falcão e Horizonte."],
          en: ["Guardian: Reflexo and Juramento. Berserker: Sacrifício and Frenesi.", "Elemental: Mantra and Colapso. Curse: Pacto and Espectro.", "Classic: Catarse and Santuário. Naturalist: Reflexo and Totem.", "Assassin: Frenesi and Miragem. Hunter: Falcão and Horizonte."],
        },
      },
      {
        title: { pt: "Quadro de maestrias", en: "The mastery board" },
        lines: {
          pt: ["Cada tipo de arma, de armadura e o escudo ganham nível quando você luta com eles.", "Nos níveis 5, 15 e 25 você escolhe um de dois bônus, e pode trocar quando quiser fora da luta.", "Abra em Habilidades ou diga \"quadro de maestrias\"."],
          en: ["Each kind of weapon and armour, and the shield, gains levels as you fight with it.", "At levels 5, 15 and 25 you pick one of two gifts, and can change it whenever you are out of a fight.", "Open it in Skills or say \"mastery board\"."],
        },
      },
      {
        title: { pt: "9 missões novas", en: "9 new quests" },
        lines: {
          pt: ["Cinco delas vestem você com o conjunto do Andarilho, do tamanho da sua classe.", "As outras levam às regiões novas e dão amuletos únicos."],
          en: ["Five of them dress you in the Wayfarer set, cut for your class.", "The others lead to the new regions and give unique amulets."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-bag",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Bolsa de criação e barra de magias", en: "Crafting bag and spell bar" },
    groups: [
      {
        title: { pt: "O que mudou", en: "What changed" },
        lines: {
          pt: ["Materiais ficam numa bolsa só deles, sem pesar.", "Quem morre perde essa bolsa. Guarde no Depot da vila: diga \"guardar materiais\".", "No computador, a barra de magias cabe em qualquer tela."],
          en: ["Materials have a bag of their own, weightless.", "Dying loses that bag. Put it away in the village Depot: say \"store materials\".", "On a computer, the spell bar fits any screen."],
        },
      },
    ],
  },
];
const SEEN = "voice-rpg-news-v1";
export const newsSeen = (): boolean => { try { return localStorage.getItem(SEEN) === NEWS[0].id; } catch { return true; } };
export const markNewsSeen = (): void => { try { localStorage.setItem(SEEN, NEWS[0].id); } catch { /* Private mode: it simply shows again. */ } };
