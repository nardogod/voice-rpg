import type { Lang } from "../types";

/** What changed, newest first. A new `id` on top makes the window open once for whoever comes back. */
export interface NewsEntry { id: string; date: Record<Lang, string>; title: Record<Lang, string>; groups: { title: Record<Lang, string>; lines: Record<Lang, string[]> }[] }

export const NEWS: NewsEntry[] = [
  {
    id: "2026-12-24-journeys",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Masmorras AFK do seu jeito", en: "AFK dungeons your way" },
    groups: [
      {
        title: { pt: "Você escolhe", en: "You choose" },
        lines: {
          pt: ["O tempo: 1, 2, 4 ou 8 horas.", "O nível, até 40. Quanto mais alto, mais ouro, XP, material e fragmentos.", "O tipo: Normal, Horda (dobro do material) ou Elite (dobro da chance de raro)."],
          en: ["How long: 1, 2, 4 or 8 hours.", "The level, up to 40. The higher, the more gold, XP, material and shards.", "The kind: Normal, Horde (twice the material) or Elite (twice the chance of a rare piece)."],
        },
      },
      {
        title: { pt: "Recarga das magias", en: "Spells recharging" },
        lines: {
          pt: ["A recarga continua de uma luta para a outra. Fora de luta, cada 4 segundos valem um turno."],
          en: ["The wait goes on from one fight to the next. Out of a fight, every 4 seconds count as a turn."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-look",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Visual Novo", en: "A New Look" },
    groups: [
      {
        title: { pt: "Tudo redesenhado", en: "Everything drawn again" },
        lines: {
          pt: ["Heróis, 67 criaturas, casas, árvores e o chão de todas as regiões, com mais detalhe e luz de verdade.", "Cada roupa e cada arma aparece no personagem. As armas raras são maiores e brilham.", "Seu herói agora balança a arma quando ataca."],
          en: ["Heroes, 67 creatures, houses, trees and the ground of every region, with more detail and real light.", "Every piece of clothing and every weapon shows on the character. Rare weapons are larger and gleam.", "Your hero now swings the weapon when attacking."],
        },
      },
      {
        title: { pt: "Menino ou menina", en: "Boy or girl" },
        lines: {
          pt: ["Escolha ao criar o personagem.", "Quem já joga troca em Conta, na parte Aparência. Só muda o desenho."],
          en: ["Choose when you create the character.", "Current players can switch in Account, under Looks. It changes the picture only."],
        },
      },
      {
        title: { pt: "Magias que crescem com o nível", en: "Spells that grow with the level" },
        lines: {
          pt: ["As primeiras são simples. As de nível 12 chamam meteoros, tempestades e espinhos de gelo.", "As de nível 22 escurecem a tela e fazem o chão tremer.", "Os efeitos dos amigos agora aparecem em todas as regiões."],
          en: ["The first ones are plain. At level 12 they call meteors, storms and spikes of ice.", "At level 22 the screen darkens and the ground shakes.", "The effects of your friends now show in every region."],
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
