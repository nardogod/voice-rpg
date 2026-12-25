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

export interface Tale { id: string; when: When | "start"; act: Text; title: Text; text: Text[]; /** Ends with the character's own line. */ own?: "why" | "end" }
export const TALES: Tale[] = [
  {
    id: "arrival", when: "start", act: t("Ato I", "Act I"), title: t("O Nome Riscado", "The Struck Name"), own: "why",
    text: [
      t("No começo não havia terra, só mar calado. Então uma voz chamou, e o que ela chamou veio: pedra, árvore, bicho, gente. É por isso que aqui magia se faz falando. O mundo ainda obedece a quem o chama pelo nome.", "In the beginning there was no land, only a silent sea. Then a voice called, and what it called came: stone, tree, beast, people. That is why magic here is done by speaking. The world still obeys whoever calls it by name."),
      t("Mas o que perde o nome se perde inteiro. Há duzentos e quarenta anos alguém riscou um nome de todas as pedras, e a terra se partiu em quatro. O mar foi embora de uma ilha, o sol de outra, o tempo de uma terceira.", "But whatever loses its name is lost altogether. Two hundred and forty years ago somebody struck a name from every stone, and the land broke in four. The sea left one isle, the sun another, and time a third."),
      t("Chamam o resto de Silêncio. Ele cresce. Primeiro as pessoas esquecem uma palavra. Depois, uma rua. Depois, um filho.", "What is left they call the Hush. It grows. First people forget a word. Then a street. Then a child."),
    ],
  },
  {
    id: "horn", when: { quest: "horn" }, act: t("Ato I", "Act I"), title: t("O Que os Orcs Queriam", "What the Orcs Wanted"),
    text: [
      t("Entre os planos de guerra há um que não é de guerra: o desenho de uma quinta ilha, com aldeias, rios e um nome borrado. Os orcs não nasceram no Vale. A ilha deles foi riscada do mapa por ordem de um rei, e sumiu com quem estava em casa.", "Among the war plans there is one that is not about war: the drawing of a fifth isle, with villages, rivers and a smudged name. The orcs were not born in the Vale. Their isle was struck from the map by order of a king, and it vanished with everyone who was home."),
      t("O Senhor da Guerra não queria o Vale. Queria um chifre alto o bastante para chamar uma ilha de volta.", "The Warlord did not want the Vale. He wanted a horn loud enough to call an isle back."),
    ],
  },
  {
    id: "page", when: { quest: "torn_page" }, act: t("Ato I", "Act I"), title: t("A Página Arrancada", "The Torn Page"),
    text: [
      t("Omar junta os pedaços. É uma lista de reis, e no fim dela há um buraco do tamanho de uma palavra. Embaixo, uma ordem: \"Que o nome dele não fique em pedra, papel ou boca.\" Assinam o irmão do rei, Aldemar, e uma escrivã cuja assinatura foi raspada.", "Omar joins the pieces. It is a list of kings, and at its end there is a hole the size of a word. Below it, an order: \"Let his name stay in no stone, paper or mouth.\" It is signed by the king's brother, Aldemar, and by a scribe whose signature was scraped off."),
      t("\"Quatro se recusaram\", lê Omar na margem. \"Cada um guardou um pedaço e jurou não juntar. Um pedaço em cada ilha.\"", "\"Four refused\", Omar reads in the margin. \"Each kept one piece and swore not to join them. One piece on each isle.\""),
    ],
  },
  {
    id: "false_end", when: { killed: "nameless_king" }, act: t("Ato I", "Act I"), title: t("Ninguém Morreu Aqui", "Nobody Died Here"),
    text: [
      t("O rei cai. Não há corpo. A coroa rola até o trono e, antes de parar, já está outra vez na cabeça de alguém que ainda não chegou.", "The king falls. There is no body. The crown rolls to the throne and, before it stops, it is already on the head of somebody who has not arrived yet."),
      t("Quem não tem nome não pode morrer: a Morte não sabe a quem chamar. Ele vai voltar. Vai voltar sempre. Só há uma coisa que ninguém tentou.", "Whoever has no name cannot die: Death does not know whom to call. He will be back. He will always be back. There is only one thing nobody has tried."),
    ],
  },
  {
    id: "turn", when: { secret: "name:spoken" }, act: t("Ato I", "Act I"), title: t("Aurélio", "Aurelio"),
    text: [
      t("Ele para. A espada cai antes da mão. \"Faz tanto tempo\", diz o rei, com uma voz de quem acabou de acordar, \"que eu achei que esse nome era de outra pessoa.\"", "He stops. The sword falls before the hand does. \"It has been so long\", says the king, in the voice of someone just awake, \"that I thought that name was somebody else's.\""),
      t("\"Eu tinha uma filha. A Morte vinha chamá-la pelo nome, então mandei riscar o nome dela do mundo. Deu certo. No dia seguinte ninguém sabia quem ela era. Nem eu. Só sabia que faltava alguém. Então risquei o meu, para cair onde ela caiu.\"", "\"I had a daughter. Death was coming to call her by her name, so I had her name struck from the world. It worked. The next day nobody knew who she was. Not even I. I only knew that somebody was missing. So I struck my own, to fall where she had fallen.\""),
      t("\"Fiquei preso na porta. Lutei com todo mundo que veio, porque a única coisa que eu lembrava era: não deixe ninguém levá-la.\" Ele olha para o trono. O trono está no teto. O teto é o chão. O mundo vira.", "\"I got stuck in the doorway. I fought everyone who came, because the only thing I remembered was: let nobody take her.\" He looks at the throne. The throne is on the ceiling. The ceiling is the floor. The world turns."),
    ],
  },
  {
    id: "end", when: { quest: "truth" }, act: t("Fim do Ato I", "End of Act I"), title: t("A Escrivã", "The Scribe"), own: "end",
    text: [
      t("Maren não nega. \"A mão era minha. Ele ditou, eu risquei. Primeiro o nome da menina, depois o dele. A tinta respingou no meu, e a Morte também me perdeu de vista. Faz duzentos e quarenta anos que mando gente matar aquele homem. Se ele morresse, a porta fechava, e ninguém nunca ia saber o que eu fiz.\"", "Maren does not deny it. \"The hand was mine. He dictated, I struck. First the girl's name, then his. Some ink splashed on my own, and Death lost sight of me too. For two hundred and forty years I have sent people to kill that man. If he died the door would close, and nobody would ever know what I did.\""),
      t("\"Você abriu a porta. Tudo o que foi esquecido está do outro lado: ilhas, cidades, gente. E uma menina, que deve ter a mesma idade daquele dia. Eu não lembro o nome dela. Fui eu que risquei, e não lembro.\"", "\"You opened the door. Everything ever forgotten is on the other side: isles, cities, people. And a girl, who must be the same age as on that day. I do not remember her name. I am the one who struck it, and I do not remember.\""),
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
    text: t("Cuida do Vale desde que alguém se lembra. Quer acabar com o Silêncio e manda gente boa para longe com a mesma calma com que serve chá.", "She has looked after the Vale for as long as anyone recalls. She wants the Hush to end, and sends good people far away as calmly as she pours tea."),
    secret: { when: { quest: "truth" }, text: t("Era a escrivã do rei. Riscou dois nomes com a própria mão e perdeu a própria morte por acidente. Cada herói que mandou à cidadela foi uma tentativa de não ser descoberta. E, no fundo, de ser.", "She was the king's scribe. She struck two names with her own hand and lost her own death by accident. Every hero she sent to the citadel was an attempt not to be found out. And, deep down, to be.") },
  },
  { id: "borin", group: "people", name: t("Borin, o Ferreiro", "Borin the Smith"), text: t("Faz portões. Vendeu um aos orcs sem perguntar para quê, e desde então pergunta a si mesmo toda noite. Conserta o que pode para pagar o que não pode.", "He makes gates. He sold one to the orcs without asking what for, and has asked himself every night since. He mends what he can to pay for what he cannot."), when: { quest: "smith" }, secret: { when: { quest: "nameless" }, text: t("O primeiro portão da família dele foi o da cidadela. O desenho dizia: \"Que feche por dentro\". Ninguém estranhou.", "His family's first gate was the citadel's. The drawing said: \"Must close from the inside\". Nobody found it odd.") } },
  { id: "sela", group: "people", name: t("Irmã Sela", "Sister Sela"), text: t("Reza no pântano por quem morreu sem ninguém saber o nome. Diz que são eles que acendem as velas do brejo, para serem achados.", "She prays in the swamp for those who died with nobody knowing their name. She says they are the ones who light the bog candles, to be found."), when: { quest: "dead" } },
  { id: "rurik", group: "people", name: t("Vigia Rurik", "Watchman Rurik"), text: t("Conta em voz alta quem sai e quem volta. Começou no dia em que esqueceu o nome da própria filha por uma tarde inteira.", "He counts aloud who leaves and who returns. He began the day he forgot his own daughter's name for a whole afternoon.") },
  { id: "tilda", group: "people", name: t("Tilda, a Cozinheira", "Tilda the Cook"), text: t("Põe um prato a mais na mesa desde menina, como a mãe e a avó faziam. Nenhuma sabia para quem.", "She has set one plate too many since she was a girl, as her mother and grandmother did. None of them knew for whom."), secret: { when: { secret: "name:spoken" }, text: t("Para a filha do rei. A família dela cozinhava no palácio. A mão lembrou o que a cabeça perdeu.", "For the king's daughter. Her family cooked at the palace. The hand remembered what the head had lost.") } },
  { id: "ines", group: "people", name: t("Professora Inês", "Scholar Ines"), text: t("Escreve o nome de cada criatura antes que suma. Já perdeu três páginas que tem certeza de ter escrito.", "She writes down the name of every creature before it is gone. She has already lost three pages she is sure she wrote.") },
  { id: "brisa", group: "people", name: t("Capitã Brisa", "Captain Brisa"), text: t("A mãe dela navegou até onde o mar acaba para ver o que havia. O barco voltou sozinho, com a mesa posta. Brisa faz a rota toda semana, para o caso de alguém pedir carona.", "Her mother sailed to where the sea ends to see what was there. The boat came back alone, with the table set. Brisa sails the route every week, in case somebody needs a ride."), when: { secret: "seen:mirage" }, secret: { when: { secret: "name:spoken" }, text: t("O mar acaba no Avesso, onde é duro como vidro. Dá para ir a pé. Dá para voltar a pé também.", "The sea ends in the Turned World, where it is hard as glass. One can go on foot. One can come back on foot, too.") } },
  { id: "omar", group: "people", name: t("Omar, o Bibliotecário", "Omar the Librarian"), text: t("Guarda as estantes que sobraram do incêndio. Procura uma página que o avô jurava ter lido e que nenhum catálogo cita.", "He keeps the shelves that survived the fire. He is looking for a page his grandfather swore he had read and that no catalogue mentions."), when: { secret: "seen:mirage" } },
  { id: "zara", group: "people", name: t("Zara, a Acendedora", "Zara the Lamplighter"), text: t("Acende cem lanternas por noite porque o Silêncio entra primeiro pelas ruas escuras. Nunca perdeu uma rua.", "She lights a hundred lamps a night because the Hush comes in through dark streets first. She has never lost a street."), when: { secret: "seen:mirage" } },
  { id: "olavo", group: "people", name: t("Olavo do Farol", "Olavo of the Lighthouse"), text: t("Foi acólito do Templo do Eclipse e fugiu na noite em que apagaram o sol. Mantém um farol aceso para um barco que ele mesmo não acredita que venha.", "He was an acolyte at the Temple of the Eclipse and fled the night they put out the sun. He keeps a lighthouse lit for a boat he himself does not believe will come."), when: { secret: "seen:greyport" } },
  { id: "iris", group: "people", name: t("Íris do Último Porto", "Iris of Last Port"), text: t("Nasceu no Recife quando ainda havia mar. Tem dezenove anos há muito tempo, e só repara nisso quando alguém pergunta a idade.", "She was born on the Reef when there was still a sea. She has been nineteen for a long time, and only notices when somebody asks her age."), when: { secret: "seen:lastport" } },

  { id: "king", group: "crown", name: t("O Rei Sem Nome", "The Nameless King"), text: t("Dizem que riscou o próprio nome por vaidade, para que a Morte não o achasse. Dizem que é um tirano. Dizem isso há tanto tempo que ninguém sabe quem disse primeiro.", "They say he struck his own name out of vanity, so that Death would not find him. They say he is a tyrant. They have said it for so long that nobody knows who said it first."), when: { quest: "torn_page" }, secret: { when: { secret: "name:spoken" }, text: t("Aurélio. Uniu quatro ilhas numa terra só e partiu tudo por uma pessoa. Foi Maren quem disse primeiro.", "Aurelio. He joined four isles into one land and broke it all for one person. It was Maren who said it first.") } },
  { id: "aldemar", group: "crown", name: t("Rei Aldemar", "King Aldemar"), text: t("Reinou quarenta anos depois do irmão e está morto há duzentos. Não descansa, e diz que é por causa do coro.", "He reigned for forty years after his brother and has been dead for two hundred. He does not rest, and says it is because of the choir."), when: { quest: "crown" }, secret: { when: { quest: "nameless" }, text: t("Assinou a ordem de apagar o irmão porque a escrivã disse que era a vontade dele. Guardou as duas primeiras letras numa laje, ao lado do próprio túmulo, para o caso de ela ter mentido.", "He signed the order to erase his brother because the scribe said it was the king's own wish. He kept the first two letters on a slab beside his tomb, in case she had lied.") } },
  { id: "girl", group: "crown", name: t("A Menina", "The Girl"), when: { secret: "name:spoken" }, text: t("Mora no Avesso, numa vila vazia, e arruma a mesa para doze todos os dias. Sabe o nome de todo mundo que já foi esquecido. Menos o dela.", "She lives in the Turned World, in an empty village, and lays the table for twelve every day. She knows the name of everyone who was ever forgotten. Except her own.") },
  { id: "founders", group: "crown", name: t("Os Quatro de Antes", "The Four from Before"), when: { secret: "seen:mirage" }, text: t("Anselmo, Betina, Caio e Dora ergueram a primeira cidade antes de haver reis. Nas ruínas, cada um ainda espera a coisa que amou.", "Anselmo, Betina, Caio and Dora raised the first city before there were kings. In the ruins each of them still waits for the thing they loved.") },

  { id: "warlord", group: "foes", name: t("Senhor da Guerra Orc", "Orc Warlord"), when: { killed: "orc_warlord" }, text: t("Nasceu num barco, a caminho de uma casa que não existia mais. Juntou os clãs prometendo a única coisa que todos queriam: voltar.", "He was born on a boat, on the way to a home that no longer existed. He gathered the clans by promising the one thing they all wanted: to go back.") },
  { id: "necromancer", group: "foes", name: t("Necromante", "Necromancer"), when: { killed: "necromancer" }, text: t("Acorda os mortos para interrogar. Quer o nome do rei para mandar nele. Os guardas de Aldemar não sabem, e ele continua perguntando.", "He wakes the dead to question them. He wants the king's name so as to command him. Aldemar's guards do not know it, and he goes on asking.") },
  { id: "dragon", group: "foes", name: t("Brasa, o Dragão", "Ember, the Dragon"), when: { killed: "dragon" }, text: t("O chifre foi tocado uma vez, há duzentos e quarenta anos, por um pai que precisava voar até o fim do mundo naquela noite. Brasa o levou e prometeu esperar. Ainda esperava.", "The horn was blown once, two hundred and forty years ago, by a father who had to fly to the end of the world that night. Ember took him and promised to wait. It was still waiting.") },
  { id: "bull", group: "foes", name: t("Rei Touro", "Bull King"), when: { killed: "bull_king" }, text: t("Não é rei: é guarda. Recebeu um pedaço do nome e mandou erguer uma pirâmide em volta, com quatro alavancas, para que só chegasse até ele quem lesse antes de bater.", "He is no king: he is a guard. He was given a piece of the name and had a pyramid raised around it, with four levers, so that only those who read before they strike would reach him.") },
  { id: "vesper", group: "foes", name: t("Senhor do Eclipse", "Lord of the Eclipse"), when: { killed: "eclipse_lord" }, text: t("Chamava-se Vésper e rezava pelo sol. Quando o rei sumiu, ouviu o Silêncio responder às preces, coisa que o sol nunca tinha feito. Engoliu o sol para que os dois pudessem conversar.", "His name was Vesper and he prayed for the sun. When the king vanished he heard the Hush answer his prayers, which the sun had never done. He swallowed the sun so that the two of them could talk.") },
  { id: "minotaurs", group: "foes", name: t("Os Minotauros", "The Minotaurs"), when: { killed: "minotaur" }, text: t("Construtores da coroa. A última ordem que receberam foi erguer um labirinto e esperar instruções. Ninguém mais lembra que eles estão esperando.", "Builders to the crown. The last order they were given was to raise a maze and await instructions. Nobody remembers that they are waiting.") },
  { id: "hush", group: "foes", name: t("O Silêncio", "The Hush"), text: t("Não é bicho nem deus. É o que entra pela falha quando se arranca um nome. Mas falha não tem fome, e isto tem.", "It is neither beast nor god. It is what comes in through the gap when a name is torn out. But a gap has no hunger, and this does.") },

  { id: "vale", group: "lands", name: t("O Vale", "The Vale"), text: t("A ilha que ficou com a gente. Perdeu pouco: algumas ruas, um rio, o motivo de uma festa que ainda é celebrada.", "The isle that kept the people. It lost little: a few streets, a river, the reason for a feast that is still held.") },
  { id: "mirage", group: "lands", name: t("Ilha de Miragem", "The Isle of Mirage"), when: { secret: "seen:mirage" }, text: t("Perdeu a chuva. A cidade antiga secou, e quem sobrou mudou para onde as lanternas não apagavam.", "It lost the rain. The old city dried up, and those who were left moved to where the lamps would not go out.") },
  { id: "eclipse", group: "lands", name: t("Ilha do Eclipse", "The Isle of the Eclipse"), when: { secret: "seen:greyport" }, text: t("Perdeu o sol. Metade virou gelo, e a outra metade queima por baixo, procurando por ele.", "It lost the sun. Half of it turned to ice, and the other half burns from below, looking for it.") },
  { id: "broken", group: "lands", name: t("Ilha Partida", "The Broken Isle"), when: { secret: "seen:lastport" }, text: t("Era a ilha do rei e perdeu mais que todas: o mar no Recife, o tempo no Jardim, o chão na Cidadela.", "It was the king's own isle and lost more than any: the sea at the Reef, time in the Garden, the ground at the Citadel.") },
  { id: "turned", group: "lands", name: t("O Avesso", "The Turned World"), when: { secret: "name:spoken" }, text: t("Onde cai tudo o que se esquece. É o mesmo mundo, de trás para frente, com o mar duro como vidro e as ilhas ainda juntas. Quem mora lá são os ecos: o que as coisas viram quando ninguém lembra delas.", "Where everything forgotten falls. It is the same world back to front, with the sea hard as glass and the isles still joined. Echoes live there: what things become when nobody remembers them.") },
];
