import type { Lang } from "../types";

/**
 * Cases: what nobody in the story says outright. The player fills in the blanks from what was read, heard and
 * found, and is only told whether everything fits. `{key}` in the text is the place of a blank.
 */
type Text = Record<Lang, string>;
const t = (pt: string, en: string): Text => ({ pt, en });
export interface Blank { answer: string; options: Record<string, Text> }
export interface Case { id: string; quest?: string; /** Pages of the diary needed to begin. */ pages?: number; title: Text; intro: Text; text: Text; blanks: Record<string, Blank>; solved: Text; level: number; gold: number; xp: number }

export const CASES: Case[] = [
  {
    id: "witnesses", quest: "ember", level: 13, gold: 700, xp: 700,
    title: t("Os três que sabiam", "The three who knew"),
    intro: t("Três morreram pela sua mão no mesmo ano, e cada um guardava uma coisa. Releia as missões, os momentos e as crônicas.", "Three died by your hand in the same year, and each was keeping something. Read the quests, the moments and the chronicles again."),
    text: t("O Senhor da Guerra sabia {war}. O necromante perguntava {asks}. O dragão tinha levado nas costas {rode}. Os três estão mortos, e por trás dos três pedidos estava {who}.", "The Warlord knew {war}. The necromancer was asking {asks}. The dragon had carried on its back {rode}. All three are dead, and behind the three requests was {who}."),
    blanks: {
      war: { answer: "isle", options: { gold: t("onde o rei escondeu o ouro", "where the king hid the gold"), isle: t("que uma ilha foi apagada com gente dentro", "that an isle was erased with people in it"), gate: t("como arrombar o portão de Borin", "how to force Borin's gate"), spies: t("quem espionava a vila", "who was spying on the village") } },
      asks: { answer: "brother", options: { key: t("onde estava a chave", "where the key was"), tomb: t("quem abriu a tumba", "who opened the tomb"), brother: t("como se chamava o irmão de Aldemar", "what Aldemar's brother was called"), wake: t("como acordar um dragão", "how to wake a dragon") } },
      rode: { answer: "man", options: { army: t("um exército orc", "an orc army"), body: t("o corpo de Aldemar", "the body of Aldemar"), sun: t("o sol", "the sun"), man: t("um homem, na noite em que o Silêncio nasceu", "a man, the night the Hush was born") } },
      who: { answer: "maren", options: { borin: t("Borin", "Borin"), sela: t("Irmã Sela", "Sister Sela"), rurik: t("Vigia Rurik", "Watchman Rurik"), maren: t("Maren", "Maren") } },
    },
    solved: t("Não eram ameaças. Eram testemunhas. Alguém está apagando os últimos que lembram, e usa você, que faz isso bem e não pergunta nada. O chá, agora que você pensa, sempre esteve servido quando você chegava.", "They were not threats. They were witnesses. Somebody is rubbing out the last ones who remember, and uses you because you are good at it and ask no questions. The tea, now that you think of it, was always poured by the time you arrived."),
  },
  {
    id: "night", quest: "swallowed_sun", level: 21, gold: 3000, xp: 2200,
    title: t("A noite da tinta", "The night of the ink"),
    intro: t("Ninguém viu a noite inteira. Há uma ordem assinada, um juramento, uma cena dentro do sol e um diário de bordo.", "Nobody saw the whole night. There is a signed order, an oath, a scene inside the sun and a ship's log."),
    text: t("{told} ditou. {wrote} escreveu. {signed} assinou sem perguntar. Antes, para saber se a tinta funcionava, usaram-na {trial}. Tudo para que {hunter} não encontrasse uma criança.", "{told} dictated. {wrote} wrote. {signed} signed without asking. Before that, to learn whether the ink worked, they used it {trial}. All so that {hunter} would not find a child."),
    blanks: {
      told: { answer: "king", options: { vesper: t("O padre Vésper", "The priest Vesper"), aldemar: t("Aldemar", "Aldemar"), king: t("O rei sem nome", "The nameless king"), scribe: t("A escrivã", "The scribe") } },
      wrote: { answer: "scribe", options: { scribe: t("A escrivã", "The scribe"), captain: t("O capitão do navio", "The captain of the ship"), vesper: t("O padre Vésper", "The priest Vesper"), aldemar: t("Aldemar", "Aldemar") } },
      signed: { answer: "aldemar", options: { bull: t("O Rei Touro", "The Bull King"), king: t("O rei sem nome", "The nameless king"), aldemar: t("Aldemar", "Aldemar"), borin: t("O avô de Borin", "Borin's grandfather") } },
      trial: { answer: "isle", options: { dog: t("num cachorro", "on a dog"), thief: t("num condenado", "on a convict"), sun: t("no nome do sol", "on the name of the sun"), isle: t("numa ilha com gente dentro", "on an isle with people in it") } },
      hunter: { answer: "death", options: { hush: t("o Silêncio", "the Hush"), death: t("a Morte", "Death"), brother: t("o irmão do rei", "the king's brother"), dragon: t("o dragão", "the dragon") } },
    },
    solved: t("Um pai não quis perder a filha. É a parte que se conta. A outra é que ele quis ter certeza antes, e que certeza custou quatrocentas e doze pessoas que estavam jantando. As duas coisas são verdade na mesma noite, sobre o mesmo homem.", "A father would not lose his daughter. That is the part people tell. The other is that he wanted to be sure first, and that being sure cost four hundred and twelve people who were having supper. Both things are true on the same night, of the same man."),
  },
  {
    id: "diary", pages: 10, level: 22, gold: 2500, xp: 2500,
    title: t("O homem do diário", "The man of the diary"),
    intro: t("Doze páginas sem assinatura, espalhadas pelo mundo. Quem escreveu não diz quem era, nem quem procurava.", "Twelve unsigned pages, scattered over the world. Whoever wrote them does not say who he was, nor whom he was looking for."),
    text: t("Quem escreveu foi {author}. Procurava {sought}. Encontrou {place}. E ela {knew}.", "The writer was {author}. He was looking for {sought}. He found her {place}. And she {knew}."),
    blanks: {
      author: { answer: "husband", options: { acolyte: t("um acólito do templo", "an acolyte of the temple"), captain: t("o capitão do último navio", "the captain of the last ship"), husband: t("o marido da escrivã", "the scribe's husband"), omar: t("o avô de Omar", "Omar's grandfather") } },
      sought: { answer: "wife", options: { king: t("a filha do rei", "the king's daughter"), wife: t("a mulher que dormia ao lado dele", "the woman who slept beside him"), mother: t("a mãe de Brisa", "Brisa's mother"), sister: t("uma irmã perdida", "a lost sister") } },
      place: { answer: "vale", options: { reef: t("no fundo do recife", "at the bottom of the reef"), glass: t("num galho de vidro", "on a branch of glass"), never: t("só na memória", "only in memory"), vale: t("no Vale, servindo chá", "in the Vale, pouring tea") } },
      knew: { answer: "silent", options: { forgot: t("não sabia mais quem ele era", "no longer knew who he was"), silent: t("o reconheceu e não disse nada", "knew him and said nothing"), sorry: t("pediu perdão", "asked for forgiveness"), dead: t("já tinha morrido", "had already died") } },
    },
    solved: t("Trinta anos a pé atrás de uma mulher de quem ele não lembrava nem o rosto. Ela lembrava de tudo. Perguntou se ele queria açúcar. Este caderno devia estar com ela.", "Thirty years on foot after a woman whose very face he could not recall. She remembered everything. She asked whether he wanted sugar. This notebook ought to be with her."),
  },
];
export const caseById = (id: string): Case | undefined => CASES.find((entry) => entry.id === id);
