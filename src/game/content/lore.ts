import type { BranchId, Lang } from "../types";

/**
 * Why everything is the way it is. The world was called into being by a voice, and a thing lasts as long
 * as somebody knows its name. A king struck a name out of the world to hide his daughter from Death, and
 * the world lost far more than that. The first act ends when somebody says the king's own name aloud.
 *
 * The person who sends the player on the road is not telling the whole truth. What she hides is in the
 * chronicles, which open as the story does.
 */
type Text = Record<Lang, string>;
const t = (pt: string, en: string): Text => ({ pt, en });

/** What has to be so before something shows. */
export interface When { quest?: string; secret?: string; killed?: string; met?: string }

// ---------------------------------------------------------------- the eight who still have a voice

export interface Origin { title: Text; why: Text; /** What Maren says on seeing them for the first time. */ maren: Text; /** What it all comes to at the end of the act. */ end: Text }
export const ORIGINS: Record<BranchId, Origin> = {
  guardian: {
    title: t("O portão sem cidade", "The gate without a city"),
    why: t("Você guardou um portão a vida inteira. Um dia acordou e atrás dele não havia mais nada: nem muro, nem gente, nem alguém que lembrasse da sua cidade. Só você. Veio procurar quem apaga cidades.", "You guarded a gate all your life. One day you woke and there was nothing behind it: no wall, no people, nobody who remembered your city. Only you. You came to find who rubs out cities."),
    maren: t("Um guarda sem portão. Sente. Eu também já perdi uma cidade.", "A guard without a gate. Sit. I lost a city once too."),
    end: t("Sua cidade não morreu: está do outro lado, de cabeça para baixo, com o portão aberto esperando você.", "Your city did not die: it is on the other side, upside down, with its gate open, waiting for you."),
  },
  berserker: {
    title: t("O que a raiva lembra", "What rage remembers"),
    why: t("Quando o Silêncio passou pela sua tribo, levou os nomes de todos. Você não sabe mais como se chamava seu irmão. Só a raiva ficou, e quando ela sobe, por um instante, você quase lembra.", "When the Hush passed over your tribe it took everybody's name. You no longer know what your brother was called. Only the rage stayed, and when it rises, for a moment, you almost remember."),
    maren: t("Essa raiva tem um nome por baixo. Não a gaste toda antes de achar.", "There is a name under that rage. Do not spend it all before you find it."),
    end: t("No meio da luta você ouviu um nome que não era o do rei. Era o do seu irmão. Ele está lá embaixo.", "In the middle of the fight you heard a name that was not the king's. It was your brother's. He is down there."),
  },
  elemental: {
    title: t("A palavra que queimou a biblioteca", "The word that burned the library"),
    why: t("Você era aluno em Miragem e leu em voz alta uma palavra que não devia. A biblioteca queimou, e com ela a última lista dos reis. Você decorou a palavra. Agora precisa descobrir de quem ela era.", "You were a student in Mirage and read aloud a word you should not have. The library burned, and with it the last list of kings. You know the word by heart. Now you must find out whose it was."),
    maren: t("Foi você quem queimou os livros. Bom. Metade deles mentia.", "So you are the one who burned the books. Good. Half of them lied."),
    end: t("A palavra que queimou tudo era o começo do nome dele. Você já o chamava antes de saber.", "The word that burned it all was the beginning of his name. You were calling him before you knew."),
  },
  curse: {
    title: t("A sombra vendida", "The shadow sold"),
    why: t("Você vendeu a própria sombra a um padre de olhos vazios para salvar alguém. Funcionou, e no dia seguinte já não sabia quem tinha salvado. Quer a sombra de volta. Ou pelo menos o nome.", "You sold your own shadow to a hollow-eyed priest to save somebody. It worked, and the next day you no longer knew whom you had saved. You want the shadow back. Or at least the name."),
    maren: t("Não faz sombra. Sei quem compra isso. Ele mora onde o sol foi engolido.", "You cast no shadow. I know who buys those. He lives where the sun was swallowed."),
    end: t("Do outro lado as sombras andam sozinhas. A sua acenou.", "On the other side shadows walk by themselves. Yours waved."),
  },
  classic: {
    title: t("A paciente sem nome", "The patient without a name"),
    why: t("Suas preces curam qualquer um que você chame pelo nome. Então trouxeram uma menina que ninguém conhecia, e a prece não achou onde pousar. Quando você voltou com água, a cama estava feita, e só você lembrava dela.", "Your prayers heal anyone you call by name. Then they brought you a girl nobody knew, and the prayer found nowhere to land. When you came back with water the bed was made, and only you remembered her."),
    maren: t("Uma menina? Não. Não sei de menina nenhuma.", "A girl? No. I know of no girl."),
    end: t("A menina da cama vazia existe. Você nunca esteve louco. E Maren sabia.", "The girl from the empty bed is real. You were never mad. And Maren knew."),
  },
  naturalist: {
    title: t("A mata que parou de responder", "The woods that stopped answering"),
    why: t("As árvores sempre responderam quando você chamava. Num outono, uma clareira inteira ficou muda: folhas, água, bichos, tudo parado no meio de um gesto. O silêncio andava, um passo por dia. Você andou na frente dele até aqui.", "The trees always answered when you called. One autumn a whole clearing went mute: leaves, water, beasts, all stopped in the middle of a gesture. The silence was walking, one step a day. You walked ahead of it until you got here."),
    maren: t("Um passo por dia? No meu tempo era um por ano.", "One step a day? In my time it was one a year."),
    end: t("Você disse um nome e, pela primeira vez em muito tempo, uma árvore respondeu.", "You said a name and, for the first time in a long while, a tree answered."),
  },
  assassin: {
    title: t("O contrato de duzentos anos", "The two-hundred-year contract"),
    why: t("Sua família herdou um contrato já pago: matar um homem que não tem nome. Seis gerações tentaram, e as seis voltaram dizendo que não havia ninguém lá. O pagamento veio com o selo de uma escrivã.", "Your family inherited a contract, paid in full: kill a man who has no name. Six generations tried, and all six came back saying nobody was there. The payment bore a scribe's seal."),
    maren: t("Conheço essa adaga. Ou uma parecida. Faz muito tempo.", "I know that dagger. Or one like it. It was long ago."),
    end: t("O selo do contrato era o de Maren. Seis gerações morreram para ela não precisar lembrar.", "The seal on the contract was Maren's. Six generations died so that she would not have to remember."),
  },
  hunter: {
    title: t("A presa sem rastro", "The prey without a trail"),
    why: t("Você segue uma coisa que não deixa pegadas: deixa falta de pegadas. Onde ela passa, o mapa fica em branco. O mapa do seu avô mostrava uma ilha só, enorme. O seu mostra quatro.", "You track a thing that leaves no footprints: it leaves a lack of them. Where it passes, the map goes blank. Your grandfather's map showed a single, huge island. Yours shows four."),
    maren: t("Uma ilha só. Então ainda existe um mapa desses. Não mostre a ninguém.", "A single island. So one of those maps still exists. Show it to nobody."),
    end: t("O rastro terminava no espelho. Do outro lado, as quatro ilhas são uma só.", "The trail ended at the mirror. On the other side the four isles are one."),
  },
};

// ---------------------------------------------------------------- moments told in full

export interface Tale { id: string; when: When | "start"; act: Text; title: Text; text: Text[]; /** Ends with the character's own line. */ own?: "why" | "end"; /** What was decided along the way is told again. */ epilogue?: boolean }
export const TALES: Tale[] = [
  {
    id: "arrival", when: "start", act: t("Ato I", "Act I"), title: t("O Nome Riscado", "The Struck Name"), own: "why",
    text: [
      t("No começo não havia terra, só mar calado. Então uma voz chamou, e o que ela chamou veio: pedra, árvore, bicho, gente. É por isso que aqui magia se faz falando. O mundo ainda obedece a quem o chama pelo nome.", "In the beginning there was no land, only a silent sea. Then a voice called, and what it called came: stone, tree, beast, people. That is why magic here is done by speaking. The world still obeys whoever calls it by name."),
      t("Há duzentos e quarenta anos alguém descobriu que o contrário também funciona. Riscou um nome de todas as pedras, e a terra se partiu em quatro. O mar foi embora de uma ilha, o sol de outra, o tempo de uma terceira.", "Two hundred and forty years ago somebody found out that the opposite works as well. They struck a name from every stone, and the land broke in four. The sea left one isle, the sun another, and time a third."),
      t("O que entrou pela falha chamam de Silêncio. Não mata ninguém. Primeiro você esquece uma palavra. Depois, uma rua. Um dia arruma uma cama pequena no quarto ao lado e não sabe de quem ela é. E o pior é que não dói.", "What came in through the gap they call the Hush. It kills nobody. First you forget a word. Then a street. One day you make a small bed in the next room and do not know whose it is. And the worst of it is that it does not hurt."),
    ],
  },
  {
    id: "horn", when: { quest: "horn" }, act: t("Ato I", "Act I"), title: t("Quatrocentos e Doze", "Four Hundred and Twelve"),
    text: [
      t("Entre os planos de guerra havia um que não era de guerra: o desenho de uma quinta ilha, com aldeias, rios e um nome borrado. E uma lista, passada a limpo muitas vezes, em letras diferentes. Quatrocentos e doze nomes. Ao lado de alguns, uma idade. Ao lado de muitos, uma idade de um algarismo só.", "Among the war plans there was one that was not about war: the drawing of a fifth isle, with villages, rivers and a smudged name. And a list, copied out many times, in different hands. Four hundred and twelve names. Beside some of them, an age. Beside many, an age with a single digit."),
      t("Os orcs não nasceram no Vale. Eram os que estavam pescando naquela tarde. Quando voltaram, não havia para onde.", "The orcs were not born in the Vale. They were the ones out fishing that afternoon. When they turned back, there was nowhere to go."),
      t("O Senhor da Guerra não queria a sua vila. Queria um chifre alto o bastante para chamar uma ilha de volta, e lia a lista toda noite para ninguém faltar quando ela viesse. Era o último que sabia ler a primeira letra. Era.", "The Warlord did not want your village. He wanted a horn loud enough to call an isle back, and read the list every night so that nobody would be missing when it came. He was the last one who could read the first hand. He was."),
    ],
  },
  {
    id: "heart", when: { quest: "ember" }, act: t("Ato I", "Act I"), title: t("Quem Espera", "The One Who Waits"),
    text: [
      t("O dragão não levantou voo. Você só percebe isso depois. Ele tinha asas, e a montanha não tem teto. Lutou no chão, em volta de um mesmo ponto, como quem prometeu não sair dali.", "The dragon never took off. You only notice that afterwards. It had wings, and the mountain has no roof. It fought on the ground, around one spot, like something that had promised not to leave."),
      t("No ponto havia uma sela. Couro bom, de duzentos e quarenta anos, engraxado com cuidado por alguma coisa que não tem mãos.", "On the spot there was a saddle. Good leather, two hundred and forty years old, greased with care by something that has no hands."),
    ],
  },
  {
    id: "page", when: { quest: "torn_page" }, act: t("Ato I", "Act I"), title: t("A Página Arrancada", "The Torn Page"),
    text: [
      t("É uma lista de reis, e no fim dela há um buraco do tamanho de uma palavra. Embaixo, uma ordem: \"Que o nome dele não fique em pedra, papel ou boca.\" Assinam o irmão do rei, Aldemar, e uma escrivã cuja assinatura foi raspada até quase furar o papel. Alguém teve raiva da própria letra.", "It is a list of kings, and at its end there is a hole the size of a word. Below it, an order: \"Let his name stay in no stone, paper or mouth.\" It is signed by the king's brother, Aldemar, and by a scribe whose signature was scraped until the paper nearly gave. Somebody was angry at their own hand."),
      t("\"Quatro se recusaram\", lê Omar na margem. \"Cada um guardou um pedaço e jurou não juntar.\" Ele vira a folha. \"Diz aqui o que aconteceu com as famílias deles.\" Vira de volta. \"Não precisa ler isso.\"", "\"Four refused\", Omar reads in the margin. \"Each kept one piece and swore not to join them.\" He turns the sheet over. \"It says here what happened to their families.\" He turns it back. \"You need not read that.\""),
    ],
  },
  {
    id: "deck", when: { quest: "ship_log" }, act: t("Ato I", "Act I"), title: t("A Conta no Convés", "The Sum on the Deck"),
    text: [
      t("Na volta, sem ter o que fazer, você conta. Quem morreu pela sua mão, e quem pediu. Conta de novo, porque a primeira conta não agradou.", "On the way back, with nothing to do, you count. Who died by your hand, and who asked for it. You count again, because you did not care for the first result."),
      t("Lembra-se do chá. Sempre servido, sempre na temperatura certa, como se ela soubesse a hora em que você ia terminar.", "You remember the tea. Always poured, always at the right warmth, as if she knew the hour you would be done."),
    ],
  },
  {
    id: "false_end", when: { killed: "nameless_king" }, act: t("Ato I", "Act I"), title: t("Ninguém Morreu Aqui", "Nobody Died Here"),
    text: [
      t("O rei cai. Não há corpo. A coroa rola até o trono e, antes de parar, já está outra vez na cabeça de alguém que ainda não chegou.", "The king falls. There is no body. The crown rolls to the throne and, before it stops, it is already on the head of somebody who has not arrived yet."),
      t("Junto à parede há armas encostadas, em fila, por tamanho. Trinta e sete. Alguém as limpa. Quem não tem nome não pode morrer: a Morte não sabe a quem chamar. Ele vai voltar sempre. Só há uma coisa que ninguém tentou.", "Weapons lean against the wall, in a row, sorted by size. Thirty-seven of them. Somebody keeps them clean. Whoever has no name cannot die: Death does not know whom to call. He will always be back. There is only one thing nobody has tried."),
    ],
  },
  {
    id: "turn", when: { secret: "name:spoken" }, act: t("Ato I", "Act I"), title: t("Aurélio", "Aurelio"),
    text: [
      t("Ele para. A espada cai antes da mão. \"Faz tanto tempo\", diz o rei, com voz de quem acabou de acordar, \"que eu achei que esse nome era de outra pessoa.\"", "He stops. The sword falls before the hand does. \"It has been so long\", says the king, in the voice of someone just awake, \"that I thought that name was somebody else's.\""),
      t("\"Minha filha estava doente. A Morte vem chamar pelo nome, então mandei riscar o nome dela do mundo. No dia seguinte ninguém sabia quem ela era. Nem eu. Só sabia que havia uma cama desfeita e que eu não conseguia parar de olhar para ela. Então risquei o meu, para cair onde ela caiu.\"", "\"My daughter was ill. Death comes and calls by name, so I had her name struck from the world. The next day nobody knew who she was. Not even I. I only knew there was an unmade bed, and that I could not stop looking at it. So I struck my own name, to fall where she had fallen.\""),
      t("\"E a ilha?\", você pergunta. Ele demora. \"Eu precisava ter certeza de que não ia doer nela.\" Não diz mais nada sobre isso, e não pede perdão, e você nota que ele sabe o número.", "\"And the isle?\", you ask. It takes him a while. \"I had to be sure it would not hurt her.\" He says nothing more about it, and does not ask for forgiveness, and you notice that he knows the number."),
      t("\"Fiquei preso na porta. Lutei com todo mundo que veio, porque a única coisa que eu lembrava era: não deixe ninguém levá-la.\" Ele olha para o trono. O trono está no teto. O teto é o chão. O mundo vira.", "\"I got stuck in the doorway. I fought everyone who came, because the only thing I remembered was: let nobody take her.\" He looks at the throne. The throne is on the ceiling. The ceiling is the floor. The world turns."),
    ],
  },
  {
    id: "end", when: { quest: "truth" }, act: t("Fim do Ato I", "End of Act I"), title: t("O Que Ficou", "What Was Left"), own: "end", epilogue: true,
    text: [
      t("Tudo o que foi esquecido está do outro lado: ilhas, cidades, gente. Quatrocentas e doze pessoas que estavam jantando. E uma menina, que deve ter a mesma idade daquele dia.", "Everything ever forgotten is on the other side: isles, cities, people. Four hundred and twelve people who were having supper. And a girl, who must be the same age as on that day."),
      t("O Silêncio parou de andar. Do lado de lá, alguma coisa que se alimentava dele acabou de notar.", "The Hush has stopped walking. On the other side, something that was feeding on it has just noticed."),
    ],
  },
];

// ---------------------------------------------------------------- the chronicles

export interface Chronicle { id: string; group: "people" | "crown" | "foes" | "lands"; name: Text; when?: When; text: Text; /** What comes out later. */ secret?: { when: When; text: Text } }
export const CHRONICLE_GROUPS: Record<Chronicle["group"], Text> = { people: t("GENTE", "PEOPLE"), crown: t("A COROA", "THE CROWN"), foes: t("QUEM ESTÁ NO CAMINHO", "THOSE IN THE WAY"), lands: t("AS ILHAS", "THE ISLES") };
export const CHRONICLES: Chronicle[] = [
  {
    id: "maren", group: "people", name: t("Anciã Maren", "Elder Maren"),
    text: t("Cuida do Vale desde que alguém se lembra. Manda gente boa para longe com a mesma calma com que serve chá. Usa luvas para escrever.", "She has looked after the Vale for as long as anyone recalls. She sends good people far away as calmly as she pours tea. She wears gloves to write."),
    secret: { when: { quest: "truth" }, text: t("Era a escrivã do rei. Riscou uma ilha, uma criança e um homem, nessa ordem, e perdeu a própria morte por acidente. Mandou trinta e oito pessoas à cidadela. Guardava as xícaras de todas.", "She was the king's scribe. She struck an isle, a child and a man, in that order, and lost her own death by accident. She sent thirty-eight people to the citadel. She kept the cups of every one of them.") },
  },
  { id: "borin", group: "people", name: t("Borin, o Ferreiro", "Borin the Smith"), text: t("Faz portões. Vendeu um aos orcs sabendo para quê, porque tinha dívida. Três amigos seguraram uma porta para ele fugir, e ele ainda escuta a porta.", "He makes gates. He sold one to the orcs knowing what for, because he had debts. Three friends held a door so that he could run, and he can still hear the door."), when: { quest: "smith" }, secret: { when: { quest: "nameless" }, text: t("O primeiro portão da família dele foi o da cidadela. O desenho dizia: \"Que feche por dentro\". Ninguém estranhou.", "His family's first gate was the citadel's. The drawing said: \"Must close from the inside\". Nobody found it odd.") } },
  { id: "sela", group: "people", name: t("Irmã Sela", "Sister Sela"), text: t("Reza no pântano por quem morreu sem ninguém saber o nome. Antes foi curandeira da vila. Ninguém conta por que deixou de ser, e ela não corrige as versões.", "She prays in the swamp for those who died with nobody knowing their name. Before that she was the village healer. Nobody says why she stopped, and she does not correct the versions."), when: { quest: "dead" }, secret: { when: { quest: "candles" }, text: t("Num ano de febre ela esperou mais um dia, para ter certeza da dose. As velas do brejo não a assustam. Ela conhece cinco pelo nome.", "In a year of fever she waited one more day, to be sure of the dose. The bog candles do not frighten her. She knows five of them by name.") } },
  { id: "rurik", group: "people", name: t("Vigia Rurik", "Watchman Rurik"), text: t("Conta em voz alta quem sai e quem volta. Os dois números nunca foram iguais. Um dia esqueceu o nome da própria filha por uma tarde inteira. Ela perguntou se tinha feito alguma coisa errada.", "He counts aloud who leaves and who returns. The two numbers have never been the same. One day he forgot his own daughter's name for a whole afternoon. She asked whether she had done something wrong.") },
  { id: "tilda", group: "people", name: t("Tilda, a Cozinheira", "Tilda the Cook"), text: t("Põe um prato a mais na mesa desde menina, como a mãe e a avó faziam. Nenhuma sabia para quem. No ano da fome, puseram o prato vazio.", "She has set one plate too many since she was a girl, as her mother and grandmother did. None of them knew for whom. In the year of the famine they set it empty."), secret: { when: { secret: "name:spoken" }, text: t("Para a filha do rei. A família dela cozinhava no palácio. A mão lembrou o que a cabeça perdeu.", "For the king's daughter. Her family cooked at the palace. The hand remembered what the head had lost.") } },
  { id: "ines", group: "people", name: t("Professora Inês", "Scholar Ines"), text: t("Escreve o nome de cada criatura antes que suma. Já perdeu três páginas que tem certeza de ter escrito. Pelo menos uma era sobre uma pessoa.", "She writes down the name of every creature before it is gone. She has already lost three pages she is sure she wrote. At least one was about a person.") },
  { id: "brisa", group: "people", name: t("Capitã Brisa", "Captain Brisa"), text: t("A mãe dela navegou até onde o mar acaba. O barco voltou sozinho, com a mesa posta e a comida quente. Brisa jantou, porque estava com fome e tinha nove anos. Nunca contou isso a ninguém.", "Her mother sailed to where the sea ends. The boat came back alone, with the table set and the food still hot. Brisa ate the supper, because she was hungry and nine years old. She has never told anybody."), when: { secret: "seen:mirage" }, secret: { when: { secret: "name:spoken" }, text: t("O mar acaba no Avesso, onde é duro como vidro. Dá para ir a pé. Dá para voltar a pé também.", "The sea ends in the Turned World, where it is hard as glass. One can go on foot. One can come back on foot, too.") } },
  { id: "omar", group: "people", name: t("Omar, o Bibliotecário", "Omar the Librarian"), text: t("Guarda as estantes que sobraram do incêndio. O avô jurava ter lido uma página que nenhum catálogo cita, e morreu chamado de mentiroso, inclusive por ele.", "He keeps the shelves that survived the fire. His grandfather swore he had read a page that no catalogue mentions, and died being called a liar, by Omar as well."), when: { secret: "seen:mirage" } },
  { id: "zara", group: "people", name: t("Zara, a Acendedora", "Zara the Lamplighter"), text: t("Acende cem lanternas por noite porque o Silêncio entra primeiro pelas ruas escuras. Diz que nunca perdeu uma rua.", "She lights a hundred lamps a night because the Hush comes in through dark streets first. She says she has never lost a street."), when: { secret: "seen:mirage" }, secret: { when: { quest: "lamp_oil" }, text: t("São noventa e nove. Uma noite ela dormiu. De manhã havia um muro onde antes havia uma esquina, e ninguém achou estranho.", "There are ninety-nine. One night she slept. In the morning there was a wall where there used to be a corner, and nobody found it odd.") } },
  { id: "olavo", group: "people", name: t("Olavo do Farol", "Olavo of the Lighthouse"), text: t("Foi acólito do Templo do Eclipse e fugiu na noite em que apagaram o sol. Mantém um farol aceso para um barco que ele mesmo não acredita que venha. Dorme com a porta aberta, mesmo na neve. Tem mais de duzentos anos e diz que é o frio que conserva.", "He was an acolyte at the Temple of the Eclipse and fled the night they put out the sun. He keeps a lighthouse lit for a boat he himself does not believe will come. He sleeps with his door open, even in the snow. He is over two hundred years old and says it is the cold that keeps him."), when: { secret: "seen:greyport" }, secret: { when: { quest: "swallowed_sun" }, text: t("Foi ele quem passou a tranca, por fora, porque o padre mandou e porque estava com medo. Quarenta e uma pessoas. Uma delas o chamou pelo nome até de manhã.", "He was the one who dropped the bar, from the outside, because the priest told him to and because he was afraid. Forty-one people. One of them called him by name until morning.") } },
  { id: "iris", group: "people", name: t("Íris do Último Porto", "Iris of Last Port"), text: t("Nasceu no Recife quando ainda havia mar. Tem dezenove anos há muito tempo. Enterrou um marido velho e dois filhos mais velhos que ela, e ainda pedem que prove a idade na taverna.", "She was born on the Reef when there was still a sea. She has been nineteen for a long time. She buried an old husband and two children older than herself, and the tavern still asks her to prove her age."), when: { secret: "seen:lastport" } },

  { id: "king", group: "crown", name: t("O Rei Sem Nome", "The Nameless King"), text: t("Dizem que riscou o próprio nome por vaidade, para que a Morte não o achasse. Dizem que é um tirano. Dizem isso há tanto tempo que ninguém sabe quem disse primeiro.", "They say he struck his own name out of vanity, so that Death would not find him. They say he is a tyrant. They have said it for so long that nobody knows who said it first."), when: { quest: "torn_page" }, secret: { when: { secret: "name:spoken" }, text: t("Aurélio. Uniu quatro ilhas numa terra só e apagou a quinta para ver se funcionava. Amava a filha. As duas frases são sobre a mesma semana.", "Aurelio. He joined four isles into one land and erased a fifth to see whether it worked. He loved his daughter. Both sentences are about the same week.") } },
  { id: "aldemar", group: "crown", name: t("Rei Aldemar", "King Aldemar"), text: t("Reinou quarenta anos depois do irmão e está morto há duzentos. Não descansa, e diz que é por causa do coro.", "He reigned for forty years after his brother and has been dead for two hundred. He does not rest, and says it is because of the choir."), when: { quest: "crown" }, secret: { when: { quest: "nameless" }, text: t("Assinou a ordem de apagar o irmão porque queria a coroa e alguém lhe deu uma desculpa. Guardou as duas primeiras letras numa laje, ao lado do próprio túmulo. Não por remorso, diz. Por precaução.", "He signed the order to erase his brother because he wanted the crown and somebody gave him an excuse. He kept the first two letters on a slab beside his own tomb. Not out of remorse, he says. As a precaution.") } },
  { id: "girl", group: "crown", name: t("A Menina", "The Girl"), when: { secret: "name:spoken" }, text: t("Mora no Avesso, numa vila vazia, e arruma a mesa para doze todos os dias. Sabe o nome de todo mundo que já foi esquecido. Menos o dela.", "She lives in the Turned World, in an empty village, and lays the table for twelve every day. She knows the name of everyone who was ever forgotten. Except her own.") },
  { id: "founders", group: "crown", name: t("Os Quatro de Antes", "The Four from Before"), when: { secret: "seen:mirage" }, text: t("Anselmo, Betina, Caio e Dora ergueram a primeira cidade antes de haver reis, e nenhum dos quatro foi boa pessoa o tempo todo. Nas ruínas, cada um ainda espera a coisa que amou.", "Anselmo, Betina, Caio and Dora raised the first city before there were kings, and none of the four was a good person all of the time. In the ruins each of them still waits for the thing they loved.") },

  { id: "warlord", group: "foes", name: t("Senhor da Guerra Orc", "Orc Warlord"), when: { killed: "orc_warlord" }, text: t("Nasceu num barco, no dia em que o barco deu meia-volta e não achou a ilha. Juntou os clãs prometendo a única coisa que todos queriam. Também queimou duas aldeias do Vale para ter ferro. Os sobreviventes não querem saber da ilha dele.", "He was born on a boat, on the day the boat turned back and did not find the isle. He gathered the clans by promising the one thing they all wanted. He also burned two villages of the Vale for their iron. The survivors do not care to hear about his isle.") },
  { id: "necromancer", group: "foes", name: t("Necromante", "Necromancer"), when: { killed: "necromancer" }, text: t("Era professor. A mulher dele foi esquecida numa terça-feira, enquanto ele comprava pão. Acordou os mortos para achar o nome de quem abriu a porta. Não lhe ocorreu que os mortos também tinham mulheres.", "He was a teacher. His wife was forgotten on a Tuesday, while he was out buying bread. He woke the dead to find the name of whoever opened the door. It did not occur to him that the dead had wives too.") },
  { id: "dragon", group: "foes", name: t("Brasa, o Dragão", "Ember, the Dragon"), when: { killed: "dragon" }, text: t("O chifre foi tocado uma vez, há duzentos e quarenta anos, por um pai que precisava voar até o fim do mundo naquela noite. Brasa o levou e prometeu esperar. Dragões não sabem quebrar promessa. Ninguém lhes contou que se pode.", "The horn was blown once, two hundred and forty years ago, by a father who had to fly to the end of the world that night. Ember took him and promised to wait. Dragons do not know how to break a promise. Nobody told them it can be done.") },
  { id: "bull", group: "foes", name: t("Rei Touro", "Bull King"), when: { killed: "bull_king" }, text: t("Não é rei: é guarda. Recebeu um pedaço do nome e mandou erguer uma pirâmide em volta, para que só chegasse até ele quem lesse antes de bater. Você leu, e bateu assim mesmo.", "He is no king: he is a guard. He was given a piece of the name and had a pyramid raised around it, so that only those who read before they strike would reach him. You read, and struck all the same.") },
  { id: "vesper", group: "foes", name: t("Senhor do Eclipse", "Lord of the Eclipse"), when: { killed: "eclipse_lord" }, text: t("Chamava-se Vésper e rezou pelo sol durante trinta anos sem resposta. Na noite em que o rei sumiu, o Silêncio respondeu. Quem nunca foi ouvido não pergunta por quem. Trancou os fiéis para que ouvissem também.", "His name was Vesper and he prayed for the sun for thirty years with no answer. The night the king vanished, the Hush answered. Those who have never been heard do not ask by whom. He locked the faithful in so that they might hear it too.") },
  { id: "minotaurs", group: "foes", name: t("Os Minotauros", "The Minotaurs"), when: { killed: "minotaur" }, text: t("Construtores da coroa. A última ordem que receberam foi erguer um labirinto e esperar instruções. Estão esperando. Matam quem entra, porque a planta não previa visitas.", "Builders to the crown. The last order they were given was to raise a maze and await instructions. They are waiting. They kill whoever enters, because the plans made no provision for visitors.") },
  { id: "hush", group: "foes", name: t("O Silêncio", "The Hush"), text: t("Não é bicho nem deus. É o que entra pela falha quando se arranca um nome. Algumas pessoas o procuram de propósito, depois de um enterro. Mas falha não tem fome, e isto tem.", "It is neither beast nor god. It is what comes in through the gap when a name is torn out. Some people go looking for it, after a funeral. But a gap has no hunger, and this does.") },

  { id: "vale", group: "lands", name: t("O Vale", "The Vale"), text: t("A ilha que ficou com a gente. Perdeu pouco: algumas ruas, um rio, o motivo de uma festa que ainda é celebrada. Os orcs que chegaram de barco pediram abrigo primeiro. Isso também foi esquecido, mas não pelo Silêncio.", "The isle that kept the people. It lost little: a few streets, a river, the reason for a feast that is still held. The orcs who came by boat asked for shelter first. That was forgotten as well, but not by the Hush.") },
  { id: "mirage", group: "lands", name: t("Ilha de Miragem", "The Isle of Mirage"), when: { secret: "seen:mirage" }, text: t("Perdeu a chuva. A cidade antiga secou, e quem sobrou mudou para onde as lanternas não apagavam.", "It lost the rain. The old city dried up, and those who were left moved to where the lamps would not go out.") },
  { id: "eclipse", group: "lands", name: t("Ilha do Eclipse", "The Isle of the Eclipse"), when: { secret: "seen:greyport" }, text: t("Perdeu o sol. Metade virou gelo, e a outra metade queima por baixo, procurando por ele.", "It lost the sun. Half of it turned to ice, and the other half burns from below, looking for it.") },
  { id: "broken", group: "lands", name: t("Ilha Partida", "The Broken Isle"), when: { secret: "seen:lastport" }, text: t("Era a ilha do rei e perdeu mais que todas: o mar no Recife, o tempo no Jardim, o chão na Cidadela.", "It was the king's own isle and lost more than any: the sea at the Reef, time in the Garden, the ground at the Citadel.") },
  { id: "turned", group: "lands", name: t("O Avesso", "The Turned World"), when: { secret: "name:spoken" }, text: t("Onde cai tudo o que se esquece. É o mesmo mundo, de trás para frente, com o mar duro como vidro e as ilhas ainda juntas. Quem mora lá são os ecos: o que as coisas viram quando ninguém lembra delas.", "Where everything forgotten falls. It is the same world back to front, with the sea hard as glass and the isles still joined. Echoes live there: what things become when nobody remembers them.") },
];
