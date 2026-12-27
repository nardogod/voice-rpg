import { DEPTHS, type DepthId } from "./depths";
import type { Lang, ZoneId } from "../types";

/**
 * What a place is and why it is like that, told once, when somebody sets foot in it for the first time.
 * Short on purpose: it is read while walking. The long version is in the chronicles (content/lore.ts).
 */
const t = (pt: string, en: string): Record<Lang, string> => ({ pt, en });
export const PLACES: Record<ZoneId, Record<Lang, string>> = {
  village: t("A última vila com as luzes acesas. Aqui ninguém ataca você, e quase todos já esqueceram alguém.", "The last village with its lights on. Nobody attacks you here, and almost everyone has forgotten somebody."),
  greyport: t("A cidade que ficou sem sol. Vive de um farol que chama um barco que não vem.", "The town left without a sun. It lives by a lighthouse that calls a ship that never comes."),
  lastport: t("Porto de um mar que foi embora. Quem mora aqui não envelhece: o tempo também partiu.", "The port of a sea that left. Nobody who lives here grows old: time left as well."),
  mirage: t("Cidade das cem lanternas. O esquecimento entra primeiro pelas ruas escuras, então nenhuma se apaga.", "The city of a hundred lanterns. Oblivion comes in by the dark streets first, so none is ever let go out."),
  farms: t("O trigo ainda cresce para uma festa cujo motivo ninguém lembra. Os ratos agradecem.", "The wheat still grows for a feast nobody remembers the reason of. The rats are thankful."),
  meadows: t("Campos calmos em volta da vila. É onde todo aventureiro aprende a apanhar.", "Quiet fields around the village. It is where every adventurer learns to take a beating."),
  lake: t("As garças voltam todo ano para um lago que perdeu alguém. Há uma pedra na ilha do meio.", "The herons return each year to a lake that lost somebody. There is a stone on the island in the middle."),
  forest: t("Os lobos desceram da serra quando a floresta ficou muda. Goblins roubam o que os viajantes largam ao fugir.", "The wolves came down from the hills when the forest went silent. Goblins steal what travellers drop as they run."),
  hills: t("Colinas ocas, cavadas por anões que procuravam uma saída e não um tesouro.", "Hollow hills, dug by dwarves who were looking for a way out, not for treasure."),
  caves: t("Os anões se trancaram aqui para não esquecer uns dos outros. Agora ninguém de fora entra em paz.", "The dwarves shut themselves in here so as not to forget each other. Now nobody from outside comes in peace."),
  burrows: t("Os vermes cavam onde a terra ficou fofa. Ela só fica fofa em cima de cova.", "The worms dig where the earth is loose. It is only loose over graves."),
  mine: t("Pararam de cavar numa terça-feira, no meio de um golpe. As picaretas ainda estão na parede.", "They stopped digging on a Tuesday, in the middle of a blow. The picks are still in the wall."),
  deepmine: t("Abaixo da mina havia outra, mais velha, que nenhum mapa mostra. Alguém cavou de baixo para cima.", "Under the mine there was another, older, that no map shows. Somebody dug it from below."),
  sewers: t("Tudo o que a cidade joga fora vem parar aqui, inclusive o que ela não quer lembrar.", "Whatever the city throws away ends up here, even what it would rather not remember."),
  swamp: t("Gente se perdeu nesta névoa sem saber o próprio nome. Cada vela do brejo é um deles.", "People were lost in this mist without knowing their own names. Each candle in the bog is one of them."),
  crypt: t("O necromante acordou estes mortos para fazer uma pergunta. Nenhum soube responder.", "The necromancer woke these dead to ask them a question. None of them knew the answer."),
  belfry: t("O sineiro tocou por cada enterro da vila até não caber mais nome no sino. Ainda toca.", "The ringer tolled for every burial in the village until the bell had no room for names. He still tolls."),
  barrow: t("Enterraram o gigante de pé, para ele não descobrir que morreu.", "They buried the giant standing, so he would not find out he was dead."),
  havoc: t("Terra queimada entre dois povos. Os orcs chegaram de barco pedindo abrigo, e essa parte ninguém conta.", "Burnt land between two peoples. The orcs came by ship asking for shelter, and nobody tells that part."),
  warroad: t("A estrada por onde os orcs marcham para casa. A casa deles é uma ilha que foi apagada.", "The road the orcs march home on. Their home is an island that was erased."),
  fortress: t("Os clãs se juntaram aqui por uma promessa: chamar de volta uma ilha com 412 pessoas.", "The clans gathered here around a promise: to call back an island with 412 people on it."),
  lair: t("O dragão poderia voar para longe. Ele espera um cavaleiro que o mundo esqueceu.", "The dragon could fly away. It waits for a rider the world has forgotten."),
  desert: t("Já foi um lago. Os minotauros guardam uma obra e esperam ordens de um rei que ninguém lembra.", "It was once a lake. The minotaurs guard a building site and wait for orders from a king nobody remembers."),
  canyon: t("O rio secou de um dia para o outro. As harpias fizeram ninho onde os barcos paravam.", "The river dried up overnight. The harpies nested where the boats used to stop."),
  oasis: t("A única água que ficou na ilha. Quem acampa aqui conta histórias para não perder as próprias.", "The only water left on the isle. Those who camp here tell stories so as not to lose their own."),
  pyramid: t("O Touro guarda um pedaço de um nome. Só passa quem lê antes de bater.", "The Bull guards a piece of a name. Only those who read before they strike get through."),
  ruins: t("A primeira cidade, erguida por quatro pessoas. Os túmulos dizem o que cada uma amava, e os altares esperam por isso.", "The first city, raised by four people. The graves say what each one loved, and the altars wait for it."),
  maze: t("A última ordem do rei foi erguer um labirinto. Terminaram há séculos. Ninguém avisou que podiam parar.", "The king's last order was to build a maze. They finished centuries ago. Nobody told them they could stop."),
  ashlands: t("Tiraram o sol daqui, e a terra queima por baixo procurando por ele.", "They took the sun from here, and the land burns from below looking for it."),
  crater: t("Foi aqui que o sol caiu no dia em que riscaram o rei. A pedra ainda está quente.", "This is where the sun fell on the day the king was struck out. The stone is still warm."),
  glacier: t("O frio daqui come o som. Se você gritar, só vai se ouvir amanhã.", "The cold here eats sound. If you shout, you will only hear it tomorrow."),
  icelake: t("O lago congelou com a festa em cima. Olhe para baixo: ainda há luzes acesas.", "The lake froze with a feast upon it. Look down: there are still lights on."),
  icecave: t("Alguém se escondeu do Silêncio aqui dentro. O gelo guardou o esconderijo, e quem se escondeu.", "Somebody hid from the Silence in here. The ice kept the hiding place, and whoever was hiding."),
  sanctum: t("Quarenta e uma pessoas foram trancadas aqui para rezar pelo sol. A porta foi fechada por fora.", "Forty-one people were locked in here to pray for the sun. The door was barred from outside."),
  reef: t("O fundo de um mar que recuou. Três sinos chamavam a maré, e talvez ela ainda escute.", "The bottom of a sea that drew back. Three bells used to call the tide, and it may still be listening."),
  wreck: t("Os navios ficaram onde estavam quando a água foi embora. Os marinheiros também.", "The ships stayed where they were when the water left. So did the sailors."),
  garden: t("O tempo parou neste jardim. As árvores de vidro guardam o rosto de quem passou.", "Time stopped in this garden. The glass trees keep the face of whoever walked by."),
  citadel: t("O trono do rei que ninguém sabe chamar. Trinta e sete pessoas vieram antes de você.", "The throne of the king nobody knows how to call. Thirty-seven people came before you."),
  ...(Object.fromEntries(DEPTHS.map(({ id, tells }) => [id, tells])) as Record<DepthId, Record<Lang, string>>),
  turned_vale: t("O mesmo Vale, de cabeça para baixo. Aqui cai tudo o que foi esquecido.", "The same Vale, upside down. All that is forgotten falls here."),
  turned_mirage: t("Aqui a chuva nunca parou, e a biblioteca não queimou.", "Here the rain never stopped, and the library never burned."),
  turned_eclipse: t("O sol que falta do outro lado está aqui, e não sabe para onde ir.", "The sun missing from the other side is here, and does not know where to go."),
  turned_broken: t("O castelo ainda inteiro, com a mesa posta para doze.", "The castle still whole, with the table laid for twelve."),
};

/** Why something written matters, for whoever has just read it. */
export const SENSES: Record<string, Record<Lang, string>> = {
  statue_vale: t("Este é o rei que o mundo esqueceu. Alguém mandou riscar o nome dele de todas as pedras, e a terra se partiu. Descobrir quem era é a sua história principal.", "This is the king the world forgot. Somebody had his name struck from every stone, and the land broke apart. Finding out who he was is your main story."),
  grave_lake: t("Neste mundo, quem é esquecido some. Alguém ainda vem aqui para que esta pessoa não suma. Não é o único: há pedras assim em todas as ilhas.", "In this world, whoever is forgotten vanishes. Somebody still comes here so that this one will not. They are not alone: there are stones like this on every isle."),
  grave_wreck: t("O mar sumiu deste recife no dia em que riscaram o nome do rei. Por isso os navios estão em terra seca, e a tripulação ainda cumpre ordens.", "The sea left this reef on the day the king's name was struck out. That is why the ships lie on dry land, and the crew still follows orders."),
  book_bull: t("É uma pista: a Pirâmide do Touro tem quatro alavancas. A história diz a ordem de puxá-las.", "It is a clue: the Bull Pyramid has four levers. The story tells the order to pull them in."),
  book_ruins: t("É uma pista: nas Ruínas Caladas, leia os quatro túmulos e leve a cada altar o que aquela pessoa amava.", "It is a clue: in the Hushed Ruins, read the four graves and take to each altar what that person loved."),
  log_bells: t("É uma pista: os três sinos do Recife Seco precisam tocar nesta ordem. A maré esconde uma das quatro lajes com o nome do rei.", "It is a clue: the three bells of the Dry Reef must ring in this order. The tide hides one of the four slabs with the king's name."),
  book_temple: t("É uma pista: no Templo do Eclipse, acender um braseiro muda os dois vizinhos. Com os cinco acesos, aparece uma laje com o nome do rei.", "It is a clue: in the Temple of the Eclipse, lighting one brazier changes its two neighbours. With all five burning, a slab with the king's name appears."),
  wall_pyramid: t("As quatro alavancas ficam no andar de baixo. A ordem está em um livro, na cidade de Miragem.", "The four levers are on the floor below. The order is in a book, in the city of Mirage."),
  grave_anselmo: t("O altar de Anselmo fica na cripta, embaixo destas ruínas. Ele aceita três do que o túmulo diz que ele amava.", "Anselmo's altar is in the crypt under these ruins. It takes three of what the grave says he loved."),
  grave_betina: t("O altar de Betina fica na cripta, embaixo destas ruínas. Pense em quem tem oito patas.", "Betina's altar is in the crypt under these ruins. Think of who has eight legs."),
  grave_caio: t("O altar de Caio fica na cripta, embaixo destas ruínas. Pense no que uma fera usa para arranhar.", "Caio's altar is in the crypt under these ruins. Think of what a beast scratches with."),
  grave_dora: t("O altar de Dora fica na cripta, embaixo destas ruínas. O que ela queria colher ainda cresce nos campos.", "Dora's altar is in the crypt under these ruins. What she wished to harvest still grows in the fields."),
  slab: t("É um pedaço do nome do rei esquecido. São quatro lajes, uma em cada ilha. Com o nome inteiro, você pode dizê-lo em voz alta, diante dele.", "It is a piece of the forgotten king's name. There are four slabs, one on each isle. With the whole name, you can say it aloud, before him."),
};
