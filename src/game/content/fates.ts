import type { Lang, MaterialId } from "../types";
import type { NpcId } from "./world";

/**
 * Decisions. Some quests end with a question nobody can answer well: both ways cost something, nobody says
 * which was right, and the world remembers. What was chosen is in `progress.fates`.
 */
type Text = Record<Lang, string>;
const t = (pt: string, en: string): Text => ({ pt, en });

export interface FateOption {
  id: string;
  label: Text;
  /** What happens then and there. */
  after: Text;
  /** What is left of it at the end of the act. */
  later: Text;
  gold?: number;
  xp?: number;
  items?: Record<string, number>;
  materials?: Partial<Record<MaterialId, number>>;
  /** What people say from then on. */
  talk?: Partial<Record<NpcId, Text>>;
  /** Only for whoever has found this out (`progress.secrets`). */
  needs?: string;
  /** Somebody is no longer there. */
  gone?: NpcId;
}
export interface Fate { ask: Text; options: FateOption[] }

export const FATES: Record<string, Fate> = {
  antidote: {
    ask: t(
      "São quatro mordidos, não três. Três são da vila. A quarta é uma menina orc, filha do prisioneiro que Rurik guarda no celeiro. Fiz a conta três vezes, e dá para três. Se eu dividir por quatro, ninguém está a salvo. A mãe dos gêmeos está na minha porta. O pai da outra não tem permissão para vir. Eu sei rezar. Escolher, não sei. Escolha você.",
      "There are four bitten, not three. Three are from the village. The fourth is an orc girl, daughter of the prisoner Rurik keeps in the barn. I did the sum three times, and there is enough for three. If I split it in four, nobody is safe. The twins' mother is at my door. The other one's father is not allowed to come. I know how to pray. I do not know how to choose. You choose.",
    ),
    options: [
      {
        id: "three", label: t("Salvar os três da vila", "Save the three from the village"), gold: 150,
        after: t("Os três dormem sem febre. A quarta perguntou se a cobra ia ficar bem. Não chegou à manhã. As mães juntaram este dinheiro para você. O pai dela não gritou: só perguntou o seu nome, e repetiu até decorar.", "The three sleep with no fever. The fourth asked whether the snake would be all right. She did not live to see the morning. The mothers gathered this money for you. Her father did not shout: he only asked your name, and repeated it until he knew it by heart."),
        later: t("Três crianças da vila cresceram. No celeiro, um orc sabe o seu nome de cor.", "Three village children grew up. In the barn, an orc knows your name by heart."),
        talk: { sela: t("As flores do túmulo pequeno estão sempre frescas. Não sou eu que troco.", "The flowers on the small grave are always fresh. I am not the one who changes them."), rurik: t("O prisioneiro parou de comer por uns dias. Depois voltou. Pergunta sempre quando você passa.", "The prisoner stopped eating for some days. Then he started again. He always asks when you come by.") },
      },
      {
        id: "four", label: t("Dividir por quatro", "Split it in four"), items: { strong_health_potion: 1 }, materials: { tusk: 4 },
        after: t("As quatro viveram. Um dos gêmeos não fecha mais a mão direita, e a mãe dele atravessa a rua quando me vê. De manhã havia um embrulho de presas na minha porta, amarrado com nó de orc. É seu.", "All four lived. One of the twins can no longer close his right hand, and his mother crosses the street when she sees me. In the morning there was a bundle of tusks at my door, tied with an orc knot. It is yours."),
        later: t("Quatro crianças cresceram. Uma delas aprendeu a escrever com a mão esquerda e nunca soube por quê.", "Four children grew up. One of them learned to write with his left hand and never knew why."),
        talk: { sela: t("A mãe do menino me perguntou se eu tinha errado a dose. Eu disse que sim. É mais fácil para ela.", "The boy's mother asked me whether I got the dose wrong. I said yes. It is easier for her."), rurik: t("A menina orc me conta no portão, igual eu conto os outros. Um, dois. Nunca passa de dois.", "The orc girl counts with me at the gate. One, two. She never gets past two.") },
      },
    ],
  },
  candles: {
    ask: t(
      "Três pavios. Ainda estão mornos, repare. Não contei tudo: isto é gente. Quem morre no brejo sem que ninguém saiba o nome acende uma luz para ser achado. Só que quem vai atrás morre também, e acende a sua. Posso apagar estes três para sempre. Ou acendo na capela, onde talvez alguém os reconheça, e o brejo continua chamando.",
      "Three wicks. Still warm, feel them. I did not tell you everything: these are people. Whoever dies in the bog with nobody knowing their name lights a flame, so as to be found. But whoever goes looking dies as well, and lights their own. I can put these three out for good. Or I light them in the chapel, where somebody may know them, and the bog goes on calling.",
    ),
    options: [
      {
        id: "out", label: t("Apagar para sempre", "Put them out for good"), xp: 120,
        after: t("Ela molha os dedos e aperta os pavios, um por um. O terceiro demora. Naquela noite ninguém se perde na estrada. Um peregrino deixou esta arma aqui e não voltou. Agora já sabemos por quê.", "She wets her fingers and pinches the wicks, one by one. The third takes a while. That night nobody gets lost on the road. A pilgrim left this weapon here and never came back. Now we know why."),
        later: t("A estrada do pântano ficou segura. Três pessoas nunca foram achadas, e não há mais quem procure.", "The swamp road became safe. Three people were never found, and nobody is left to look for them."),
      },
      {
        id: "lit", label: t("Acender na capela", "Light them in the chapel"), gold: 120,
        after: t("No quinto dia uma velha parou diante da segunda vela e disse \"Tomé\", sem saber de onde tinha tirado aquilo. A chama subiu e se apagou sozinha. As outras duas continuam acesas. Leve a arma que um deles deixou aqui.", "On the fifth day an old woman stopped before the second candle and said \"Tomé\", with no idea where that came from. The flame rose and went out by itself. The other two are still burning. Take the weapon one of them left here."),
        later: t("Um dos afogados do brejo foi para casa. Naquele inverno, dois viajantes seguiram as luzes que ficaram.", "One of the drowned of the bog went home. That winter, two travellers followed the lights that were left."),
        talk: { sela: t("Duas velas ainda. Às vezes eu invento um nome e digo, para ver. Deus me perdoe, às vezes a chama se mexe.", "Two candles still. Sometimes I make up a name and say it, just to see. God forgive me, sometimes the flame moves.") },
      },
    ],
  },
  maze: {
    ask: t(
      "Quatro chifres e um olho! Minha caravana está paga... Ah. Isso na sua mão é um cantil. Tem \"Karim\" gravado. Era meu sócio. Eu escrevi à mulher dele que foi febre. Não foi. Ele torceu o pé no labirinto, e a água dava para um. Há dois anos ela me manda cartas agradecendo por eu ter ficado com ele até o fim. Este brasão vale uma casa, amigo. Leve, e o cantil fica comigo.",
      "Four horns and one eye! My caravan is paid for... Ah. That is a flask in your hand. It has \"Karim\" engraved on it. He was my partner. I wrote to his wife that it was a fever. It was not. He twisted his foot in the maze, and there was water for one. For two years she has been sending me letters, thanking me for staying with him to the end. This crest is worth a house, friend. Take it, and the flask stays with me.",
    ),
    options: [
      {
        id: "silent", label: t("Aceitar o brasão e calar", "Take the crest and keep quiet"), materials: { crest: 1 },
        after: t("Ele aperta a sua mão com as duas dele. \"Você é uma pessoa prática.\" Enterra o cantil na areia com o pé, conversando sobre o tempo.", "He shakes your hand with both of his. \"You are a practical person.\" He buries the flask in the sand with his foot, talking about the weather."),
        later: t("A viúva de Karim continua mandando cartas de agradecimento. Uma delas agradece a você.", "Karim's widow still sends letters of thanks. One of them thanks you."),
        talk: { salim: t("Chegou outra carta. Ela pergunta de você também. Eu respondi que você é discreto.", "Another letter came. She asks about you too. I answered that you are discreet.") },
      },
      {
        id: "tell", label: t("Mandar o cantil à viúva", "Send the flask to the widow"), xp: 260, items: { strong_health_potion: 2 },
        after: t("Salim não discute. Ajuda você a embrulhar e erra o nó duas vezes. A resposta chega em uma semana, e é uma linha: \"Eu sabia. Ele teria feito o mesmo. Obrigada por não me deixar sozinha com isso.\"", "Salim does not argue. He helps you wrap it and gets the knot wrong twice. The answer comes in a week, and it is one line: \"I knew. He would have done the same. Thank you for not leaving me alone with it.\""),
        later: t("Salim nunca voltou para casa. Vende tapetes na boca do labirinto e dá água de graça a quem entra.", "Salim never went home. He sells rugs at the mouth of the maze and gives free water to those who go in."),
        talk: { salim: t("Água? É de graça. Leve duas. Se forem dois, leve três.", "Water? It is free. Take two. If there are two of you, take three.") },
      },
    ],
  },
  horn: {
    ask: t(
      "O cerco acabou. Ponha o chifre na mesa e beba, está quente. Ela serve o chá sem olhar para a xícara. Está olhando o rolo debaixo do seu braço: o mapa de uma ilha que não existe, e quatrocentos e doze nomes em letra de orc. \"E achou mais alguma coisa lá dentro? Algum desenho?\"",
      "The siege is over. Put the horn on the table and drink, it is hot. She pours the tea without looking at the cup. She is looking at the roll under your arm: the map of an isle that does not exist, and four hundred and twelve names in an orc's hand. \"And did you find anything else in there? Some drawing?\"",
    ),
    options: [
      {
        id: "gave", label: t("Entregar o mapa e a lista", "Hand over the map and the list"), gold: 400,
        after: t("Ela lê a lista até o fim, mexendo os lábios. \"Coisa triste. Deixe comigo, que eu guardo.\" No dia seguinte há cinza de papel na lareira dela, e o Vale lhe deve a vida. O chifre não é de boi, ela diz. É de dragão, e já foi tocado uma vez.", "She reads the list to the end, her lips moving. \"How sad. Leave it with me, I will keep it.\" The next day there is paper ash in her hearth, and the Vale owes you its life. The horn is not an ox's, she says. It is a dragon's, and it was blown once before."),
        later: t("Quatrocentos e doze nomes viraram cinza na lareira de Maren. Você os levou até lá.", "Four hundred and twelve names became ash in Maren's hearth. You carried them there."),
      },
      {
        id: "hid", label: t("Dizer que não havia nada", "Say there was nothing"), xp: 250, materials: { tusk: 6 },
        after: t("\"Nada\", ela repete. É a primeira vez que você vê a mão dela tremer. \"Melhor assim.\" O Vale lhe deve a vida, ela diz, e o chifre não é de boi: é de dragão, e já foi tocado uma vez. Você não perguntou como ela sabia.", "\"Nothing\", she repeats. It is the first time you see her hand shake. \"Better that way.\" The Vale owes you its life, she says, and the horn is not an ox's: it is a dragon's, and it was blown once before. You did not ask how she knew."),
        later: t("A lista ficou com você. Quando a ilha dos orcs voltar, haverá alguém para fazer a chamada.", "You kept the list. When the isle of the orcs returns, there will be somebody to call the roll."),
        talk: { maren: t("Você tem falado pouco. Quem muito guarda, dorme mal. Eu sei.", "You have been quiet. Those who keep much sleep badly. I know.") },
      },
    ],
  },
  torn_page: {
    ask: t(
      "É ela. Uma lista de reis, com um buraco no fim. Antes de eu copiar, você precisa ver isto: chegou de barco, hoje cedo. Uma carta do Vale. A anciã oferece seiscentas moedas pela página, e pede que ninguém a leia. Nem quem a trouxe. \"Principalmente quem a trouxe\", ela escreveu.",
      "This is it. A list of kings, with a hole at the end. Before I copy it, you must see this: it came by boat, early today. A letter from the Vale. The elder offers six hundred coins for the page, and asks that nobody read it. Not even whoever brought it. \"That one least of all\", she wrote.",
    ),
    options: [
      {
        id: "sent", label: t("Mandar a página a Maren", "Send the page to Maren"), gold: 600,
        after: t("A resposta vem em uma linha: \"Obrigada, querido. Não leia mais nada sozinho.\" Omar espera você contar o dinheiro e tira uma cópia da manga. \"Bibliotecários mentem por ofício.\"", "The answer is one line: \"Thank you, dear. Do not read anything else alone.\" Omar waits until you have counted the money and pulls a copy out of his sleeve. \"Librarians lie for a living.\""),
        later: t("Você vendeu a página. Omar tinha uma cópia, e nunca mais virou as costas para você.", "You sold the page. Omar had a copy, and never turned his back on you again."),
        talk: { omar: t("As estantes estão abertas para você. As gavetas, não. Não leve a mal.", "The shelves are open to you. The drawers are not. Do not take it badly.") },
      },
      {
        id: "kept", label: t("Ficar com a página", "Keep the page"), items: { great_mana_potion: 2 },
        after: t("Omar escreve a resposta ali mesmo: \"Perdeu-se no mar.\" Sopra a tinta e sorri como quem quebra um vaso. \"Meu avô jurou que tinha lido esta página. Morreu chamado de mentiroso.\"", "Omar writes the answer on the spot: \"Lost at sea.\" He blows on the ink and smiles like somebody breaking a vase. \"My grandfather swore he had read this page. He died being called a liar.\""),
        later: t("A página voltou à estante de Omar, com o nome do avô dele na ficha.", "The page is back on Omar's shelf, with his grandfather's name on the card."),
        talk: { omar: t("Chegou outra carta do Vale. Não abri. Estou colecionando.", "Another letter came from the Vale. I did not open it. I am collecting them.") },
      },
    ],
  },
  swallowed_sun: {
    ask: t(
      "Quente... Fique longe da porta, por favor. Eu não contei uma coisa. Na noite em que fecharam o templo, quem passou a tranca fui eu. Por fora. Eram quarenta e uma pessoas, e bateram até de manhã. Se isto voltar para o altar, o gelo solta os corpos, e eu posso enterrar cada um. Se for para o farol, Porto Cinza terá um verão. Há crianças aqui que nunca tiraram o casaco. Só dá para um. Eu já escolhi uma vez, e escolhi mal.",
      "Warm... Stay away from the door, please. There is one thing I did not tell. The night they shut the temple, the one who dropped the bar was me. From the outside. There were forty-one people, and they knocked until morning. If this goes back to the altar, the ice will let the bodies go, and I can bury each of them. If it goes to the lighthouse, Greyport will have a summer. There are children here who have never taken off their coats. There is only enough for one. I chose once before, and chose badly.",
    ),
    options: [
      {
        id: "dead", label: t("No templo, pelos mortos", "To the temple, for the dead"), xp: 900,
        after: t("O gelo levou três dias para soltar todos. Olavo cavou sozinho e não aceitou ajuda. Na quadragésima primeira cova, ficou de pé muito tempo, como quem espera que alguém bata.", "The ice took three days to let them all go. Olavo dug alone and would take no help. At the forty-first grave he stood for a long time, like somebody waiting for a knock."),
        later: t("Quarenta e um túmulos em Porto Cinza têm nome. O inverno lá não acabou.", "Forty-one graves in Greyport have names. Winter there has not ended."),
        talk: { olavo: t("Consegui dormir ontem. Acordei assustado com o silêncio. Demorei a lembrar que era bom.", "I managed to sleep last night. I woke frightened by the quiet. It took me a while to remember that was good.") },
      },
      {
        id: "living", label: t("No farol, pelos vivos", "To the lighthouse, for the living"), gold: 1200,
        after: t("No segundo dia uma menina entrou no mar até os joelhos e gritou de susto, rindo. Porto Cinza inteiro foi ver. Olavo ficou no farol, de costas para o templo. \"Eles continuam batendo\", disse. \"Mas agora eu ouço o mar junto.\"", "On the second day a girl walked into the sea up to her knees and screamed with fright, laughing. All of Greyport went to see. Olavo stayed in the lighthouse, his back to the temple. \"They are still knocking\", he said. \"But now I hear the sea as well.\""),
        later: t("Porto Cinza teve o primeiro verão em duzentos e quarenta anos. No templo, quarenta e uma pessoas continuam atrás da porta.", "Greyport had its first summer in two hundred and forty years. In the temple, forty-one people are still behind the door."),
        talk: { olavo: t("As crianças perguntam por que eu não desço para a praia. Eu digo que alguém tem de cuidar da luz.", "The children ask why I never go down to the beach. I tell them somebody has to mind the light.") },
      },
    ],
  },
  truth: {
    ask: t(
      "Você falou com ele. Vejo pelo jeito que me olha. Sente. A mão era minha. Ele ditava, eu riscava. Quis saber antes se a tinta funcionava, então escolhemos um lugar longe, de gente que não pagava imposto. Uma ilha. Funcionou. Quatrocentas pessoas estavam em casa naquela tarde, e eu escrevi \"satisfatório\" na margem. Depois a menina. Depois ele. A tinta respingou em mim, e a Morte também me perdeu. Mandei gente boa matar aquele homem durante duzentos e quarenta anos, porque morto ele não conta. Agora você sabe o meu nome, sabe o que eu fiz, e sabe que basta dizê-lo a sério. Faça o que veio fazer.",
      "You talked to him. I can tell from the way you look at me. Sit. The hand was mine. He dictated, I struck. He wanted to know first whether the ink worked, so we chose a place far away, with people who paid no taxes. An isle. It worked. Four hundred people were home that afternoon, and I wrote \"satisfactory\" in the margin. Then the girl. Then him. The ink splashed on me, and Death lost me too. For two hundred and forty years I sent good people to kill that man, because dead he tells nothing. Now you know my name, you know what I did, and you know it is enough to say it in earnest. Do what you came to do.",
    ),
    options: [
      {
        id: "called", label: t("Dizer o nome dela em voz alta", "Say her name aloud"), xp: 1500, gone: "maren",
        after: t("\"Maren.\" Ela fecha os olhos como quem ouve chamarem para jantar. A Morte entra sem bater, reconhece a cozinha e puxa uma cadeira. As duas conversam baixo, sem pressa. Quando o chá esfria, só há uma cadeira ocupada, e depois nenhuma.", "\"Maren.\" She closes her eyes like somebody being called to supper. Death walks in without knocking, knows the kitchen, and pulls up a chair. The two of them talk low, in no hurry. When the tea goes cold only one chair is taken, and then none."),
        later: t("O Vale enterrou Maren com honras de heroína. Você sabe o que ela fez e não contou a ninguém, ou contou, e não acreditaram.", "The Vale buried Maren with a hero's honours. You know what she did and told nobody, or told them, and they did not believe you."),
        talk: { maren: t("Uma cadeira vazia. Alguém deixou uma xícara servida, e ela ainda está morna.", "An empty chair. Somebody left a cup poured, and it is still warm."), rurik: t("Fecho a conta do dia e falta uma. Vai faltar sempre.", "I close the day's count and one is missing. One always will be.") },
      },
      {
        id: "spared", label: t("Deixá-la viver com isso", "Let her live with it"), gold: 3000,
        after: t("\"Não\", você diz. É a única coisa que ela não esperava. Na manhã seguinte ela sobe no banco da praça e lê em voz alta, um por um, os nomes que lembra ter riscado. No primeiro dia jogam pedras. No décimo, alguém traz um banco com encosto. Ninguém fala com ela.", "\"No\", you say. It is the only thing she did not expect. The next morning she climbs on the bench in the square and reads aloud, one by one, the names she remembers striking. On the first day they throw stones. On the tenth, somebody brings a bench with a back. Nobody speaks to her."),
        later: t("Toda manhã, na praça, uma velha lê nomes em voz alta. Uns dizem que é castigo. Outros levam os filhos para ouvir.", "Every morning, in the square, an old woman reads names aloud. Some say it is a punishment. Others bring their children to listen."),
        talk: { maren: t("Cheguei a trezentos e nove. Os outros estão na ponta da língua há duzentos anos. Não vá embora ainda. Ouça mais um.", "I have reached three hundred and nine. The rest have been on the tip of my tongue for two hundred years. Do not go yet. Listen to one more."), tilda: t("Levei sopa para ela. Não disse nada. Ela também não. Lavei o prato duas vezes.", "I took her some soup. I said nothing. Neither did she. I washed the bowl twice.") },
      },
      {
        id: "diary", label: t("Pôr o diário na mesa", "Put the diary on the table"), xp: 1000, gold: 1500, needs: "case:diary", gone: "maren",
        after: t("Ela lê de pé. Na página do açúcar, senta. \"Ele esperou\", diz. \"Eu achei que deixá-lo ir era a parte boa.\" Demora a fechar o caderno. Depois veste o casaco de viagem, lava as mãos até onde a tinta deixa, e pergunta o caminho do trono virado. \"Há uma menina lá que não sabe o próprio nome. Fui eu que tirei. Vou procurar com as mesmas mãos.\"", "She reads standing. At the page with the sugar, she sits. \"He waited\", she says. \"I thought letting him go was the kind part.\" It takes her a while to close the book. Then she puts on her travelling coat, washes her hands as far as the ink allows, and asks the way to the turned throne. \"There is a girl there who does not know her own name. I am the one who took it. I will look for it with the same hands.\""),
        later: t("Maren atravessou o trono com um caderno debaixo do braço. Do outro lado, doze lugares estão postos, e agora são duas pessoas procurando um nome.", "Maren crossed the throne with a notebook under her arm. On the other side twelve places are laid, and now two people are looking for a name."),
        talk: { maren: t("Uma cadeira vazia, e a tinta lavada da mesa até onde deu. Na parede, um bilhete: \"Volto quando ela souber.\"", "An empty chair, and the ink scrubbed off the table as far as it would go. On the wall, a note: \"Back when she knows.\""), menina: t("Chegou uma velha com as mãos pretas. Ela não sabe brincar, mas está aprendendo. Toda noite ela me diz três nomes, e eu digo: não é esse.", "An old woman with black hands arrived. She does not know how to play, but she is learning. Every night she tells me three names, and I say: not that one.") },
      },
    ],
  },
};
