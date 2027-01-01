import type { Lang } from "../types";

/** What changed, newest first. A new `id` on top makes the window open once for whoever comes back. */
export interface NewsEntry { id: string; date: Record<Lang, string>; title: Record<Lang, string>; groups: { title: Record<Lang, string>; lines: Record<Lang, string[]> }[] }

export const NEWS: NewsEntry[] = [
  {
    id: "2027-01-01-return",
    date: { pt: "1 de janeiro de 2027", en: "January 1, 2027" },
    title: { pt: "O relatório da Caça AFK", en: "The AFK hunt report" },
    groups: [
      { title: { pt: "Ao voltar ao jogo", en: "When you come back" }, lines: {
        pt: ["Se o personagem está em Caça AFK, o relatório abre sozinho quando você volta.", "Ele mostra cada masmorra, o que deu bom, o que deu ruim e por quê, e o que mudar na próxima.", "No celular, o topo das janelas não fica mais atrás do relógio."],
        en: ["If your character is out on an AFK hunt, the report opens by itself when you come back.", "It shows each dungeon, what went well, what did not and why, and what to change next time.", "On phones the top of a window no longer hides behind the clock."] } },
    ],
  },
  {
    id: "2027-01-01-phone",
    date: { pt: "1 de janeiro de 2027", en: "January 1, 2027" },
    title: { pt: "O jogo refeito para o celular", en: "The game remade for the phone" },
    groups: [
      { title: { pt: "Muito menos travadas", en: "Far fewer stutters" }, lines: {
        pt: ["Um cálculo repetido milhares de vezes por segundo prendia o celular. Ele foi corrigido.", "O jogo percebe quando o aparelho não acompanha e deixa os gráficos mais leves sozinho, sem trocar o visual.", "Em Menu, Ajustes, Gráficos você escolhe: automático, leve ou bonito."],
        en: ["A sum done thousands of times a second was holding the phone back. It is fixed.", "The game notices when the device cannot keep up and makes the graphics lighter by itself, without changing the look.", "In Menu, Settings, Graphics you choose: automatic, light or fine."] } },
      { title: { pt: "Em pé ou deitado", en: "Upright or on its side" }, lines: {
        pt: ["O jogo agora ocupa a tela toda também com o celular em pé, com os mesmos controles.", "A câmera ficou mais perto. Afaste ou aproxime com dois dedos."],
        en: ["The game now fills the screen with the phone held upright too, with the same controls.", "The camera is closer. Pinch to change it."] } },
      { title: { pt: "Controles", en: "Controls" }, lines: {
        pt: ["Atacar, trocar de alvo e poções respondem assim que o dedo encosta.", "Só aparecem as magias que você já pode usar, com botões maiores.", "As poções ficam ao lado das magias, e a de vida brilha quando você está mal.", "Objetivo e primeiros passos viraram uma linha só."],
        en: ["Attack, next target and potions answer as soon as the finger lands.", "Only the spells you can use are shown, with larger buttons.", "Potions sit beside the spells, and the health one glows when you are in trouble.", "The goal and the first steps are now a single line."] } },
    ],
  },
  {
    id: "2027-01-01-afk",
    date: { pt: "1 de janeiro de 2027", en: "January 1, 2027" },
    title: { pt: "A Caça AFK agora vale a pena", en: "The AFK hunt is worth it now" },
    groups: [
      { title: { pt: "Para quem tem trabalho e família", en: "For those with a job and a family" }, lines: {
        pt: ["Uma noite de Caça AFK rende de 2 a 3 níveis. Antes, no nível 29, rendia um quarto de nível.", "As maestrias da arma, da armadura e das peças também sobem.", "Se um amigo está na sua frente, você recebe até o dobro de XP na Caça AFK, até chegar perto dele. Conta quem já esteve em grupo com você.", "Do nível 20 em diante, a cada 30 vitórias AFK você ganha uma Marca de Caça. Buscando Marcas, cada vitória conta em dobro."],
        en: ["A night of AFK hunting is worth 2 to 3 levels. Before, at level 29, it was worth a quarter of one.", "The masteries of weapon, armour and pieces rise too.", "If a friend is ahead of you, you get up to double XP on the AFK hunt, until you are close. Whoever has been in your party counts.", "From level 20 on, every 30 AFK victories bring a Hunt Mark. Going for Marks, each one counts twice."] } },
      { title: { pt: "Escolha o que buscar", en: "Choose what to go for" }, lines: {
        pt: ["Treino: mais XP e maestria.", "Ingredientes: traz o que falta para as suas próximas magias, e a tela mostra a lista.", "Marcas: Marcas de Caça e peças raras em dobro.", "Tesouro: o dobro do ouro, e às vezes uma peça de armadura da sua classe.", "Na volta, o personagem conta uma linha do diário dele."],
        en: ["Training: more XP and mastery.", "Ingredients: brings what your next spells still ask for, and the window shows the list.", "Marks: twice the Hunt Marks and rare pieces.", "Treasure: twice the gold, and now and then a piece of armour for your calling.", "On the way back, the character tells a line of its diary."] } },
      { title: { pt: "Sua hora de jogo rende mais", en: "Your hour of play goes further" }, lines: {
        pt: ["Descansado agora dá XP em dobro, em vez de metade a mais, e junta mais rápido enquanto você está fora.", "A Caça AFK também conta como descanso.", "Quem já passou do nível de uma masmorra AFK não precisa vencer as anteriores para abrir."],
        en: ["Being rested now gives double XP instead of half as much again, and gathers faster while you are away.", "The AFK hunt counts as rest too.", "Whoever has outgrown an AFK dungeon no longer has to clear those before it."] } },
    ],
  },
  {
    id: "2027-01-01-beasts",
    date: { pt: "1 de janeiro de 2027", en: "January 1, 2027" },
    title: { pt: "Monstros e chefes mais fortes", en: "Stronger monsters and bosses" },
    groups: [
      { title: { pt: "Os monstros alcançaram você", en: "The monsters caught up with you" }, lines: {
        pt: ["Do nível 11 em diante, os monstros aguentam mais e batem mais forte, e a diferença cresce com o nível.", "Até o nível 10 nada mudou.", "As magias de nível II continuam sendo uma grande vantagem."],
        en: ["From level 11 on, monsters stand more and hit harder, and the more so the higher they are.", "Up to level 10 nothing has changed.", "Spells of level II are still a great advantage."] } },
      { title: { pt: "Chefes", en: "Bosses" }, lines: {
        pt: ["Os chefes que caíam em poucos segundos agora são uma luta de verdade, perto de um minuto e meio para quem vai sozinho.", "A Fome e A Dona da Casa recuperavam vida demais e algumas classes não conseguiam vencer. Corrigido."],
        en: ["Bosses that fell in seconds are now a real fight, about a minute and a half for whoever goes alone.", "The Hunger and The Hostess healed too much, and some callings could not win. Fixed."] } },
    ],
  },
  {
    id: "2026-12-31-wear-aims",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Maestria de capacete, calça e botas", en: "Mastery of helmet, legs and boots" },
    groups: [
      { title: { pt: "Cada peça com a sua função", en: "Each piece for its purpose" }, lines: {
        pt: ["Capacete: sobreviver. Dano que volta como vida, golpes pagos com mana, cura a cada vitória.", "Calça: a força da sua classe e da sua trilha.", "Botas: ritmo. Correr depois de derrotar um inimigo, esquivar, se soltar mais cedo, magias que voltam antes.", "Os bônus são próprios de cada classe. Você escolhe um nos níveis 5, 15, 25 e 50, em Maestrias, Armaduras.", "Cada nível também conta: placa resiste, couro dá crítico e tecido fortalece as magias."],
        en: ["Helmet: survival. Damage that comes back as health, blows paid in mana, health for each victory.", "Legs: the strength of your calling and of your trail.", "Boots: pace. Run after a foe falls, dodge, break free sooner, spells ready earlier.", "The gifts belong to each calling. You pick one at levels 5, 15, 25 and 50, in Masteries, under Armour.", "Each level counts too: plate holds, leather gives criticals and cloth strengthens the spells."] } },
      { title: { pt: "O que mudou", en: "What changed" }, lines: {
        pt: ["Os poderes das teclas Z, X e N saíram. O nível das peças ficou, e as escolhas são feitas de novo."],
        en: ["The powers on Z, X and N are gone. The levels of the pieces stay, and the choices are made again."] } },
    ],
  },
  {
    id: "2026-12-31-degree",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Magias de nível II", en: "Spells of degree II" },
    groups: [
      { title: { pt: "Livros de magia: ingredientes", en: "Books of spells: ingredients" }, lines: {
        pt: ["Peles, plantas e minérios melhores agora contam no lugar dos simples. Antes, quem subia Esfola parava de juntar Pele Crua, e o livro não andava.", "A Glândula Pegajosa na mochila vale como Glândula de Veneno."],
        en: ["Better hides, plants and ores now count in place of the plain ones. Before, whoever trained Skinning stopped finding plain Hides, and the book stood still.", "A Sticky Gland in the bag does for a Venom Gland."] } },
      { title: { pt: "Cor nova, dois elementos", en: "A new colour, two elements" }, lines: {
        pt: ["Toda magia de toda classe pode subir ao nível II. Só Vita continua como antes: o rito dela é do Elemental.", "A magia muda de cor e bate 30% mais forte. O fogo fica azul, porque agora também tem raio.", "O dano é misto: em cada monstro vale o elemento que ele aguenta menos.", "Magias que não atacam aprendem um efeito novo. O livro de magias mostra o que cada uma ganha."],
        en: ["Every spell of every calling can rise to degree II. Only Vita stays as it was: her rite belongs to the Elemental.", "The spell changes colour and hits 30% harder. Fire turns blue, for there is lightning in it now.", "The damage is mixed: on each monster it counts as the element it bears worse.", "Spells that do not strike learn something new. The book of spells shows what each one gains."] } },
      { title: { pt: "Como fazer", en: "How to do it" }, lines: {
        pt: ["Vença os donos das cavernas e das pirâmides: cada um dá uma Marca de Caça.", "Greta, na Vila, troca 3 marcas por um Lacre Ancestral.", "Leve o Lacre a Bento, na Ilha dos Mestres. A bigorna pede 1 Lacre por magia comum, 2 pela suprema e 3 pela maior de cada trilha, mais ouro, poeira e brasões.", "É preciso nível 20 e ter usado bastante a magia: ela mesma no nível 20 ou 25."],
        en: ["Beat the owners of the caves and of the pyramids: each gives a Hunt Mark.", "Greta, in the Vale, trades 3 marks for an Ancestral Seal.", "Take the Seal to Bento, on the Isle of the Masters. The anvil asks 1 Seal for a common spell, 2 for the ultimate and 3 for the greatest of each trail, besides gold, dust and crests.", "You need level 20, and to have used the spell a good deal: the spell itself at level 20 or 25."] } },
    ],
  },
  {
    id: "2026-12-31-pyramids",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "A Necrópole da Areia Branca", en: "The Necropolis of the White Sand" },
    groups: [
      { title: { pt: "Três pirâmides (nível 20 a 42)", en: "Three pyramids (level 20 to 42)" }, lines: {
        pt: ["O deserto de Miragem cresceu para o oeste. Do píer, suba pela esquerda do cânion.", "A Grande Pirâmide tem térreo, três andares para cima e três para baixo. Cada um é mais forte que o anterior.", "Dezessete criaturas novas: escaravelhos, servos enfaixados, guardas-chacal, esfinges, embalsamadores e outras.", "Quatro chefes novos, cada um com título, Marca de Caça e Baú Lendário. Dois deles já foram o mesmo faraó."],
        en: ["The desert of Mirage has grown to the west. From the pier, go up along the left of the canyon.", "The Great Pyramid has a ground floor, three floors up and three down. Each is harder than the one before.", "Seventeen new creatures: scarabs, wrapped servants, jackal guards, sphinxes, embalmers and more.", "Four new bosses, each with a title, a Hunt Mark and a Legendary Chest. Two of them used to be the same pharaoh."] } },
      { title: { pt: "Portas que abrem longe dali", en: "Doors that open from far away" }, lines: {
        pt: ["Cinco portas não têm fechadura: cada uma espera algo feito em outro lugar do mapa. Encoste na porta para ler o que falta.", "As pistas também estão nas paredes, e Nefa, a Escavadora, tem três missões no acampamento."],
        en: ["Five doors have no lock: each waits for something done elsewhere on the map. Walk up to a door to read what is missing.", "The clues are on the walls too, and Nefa the Digger has three quests at her camp."] } },
      { title: { pt: "O que tem lá", en: "What is there" }, lines: {
        pt: ["Mais de trinta baús. Os comuns enchem de novo em 4 horas.", "Uma peça própria de cada criatura, a Máscara de Ankhemar, que toda classe usa, o Coração Leve, e dois tesouros garantidos nas pirâmides menores."],
        en: ["More than thirty chests. The common ones fill up again in 4 hours.", "A piece of its own from each creature, the Mask of Ankhemar, which every calling can wear, A Light Heart, and two sure treasures in the lesser pyramids."] } },
      { title: { pt: "Cavernas maiores", en: "Larger caves" }, lines: {
        pt: ["Os andares 2 e 3 de todas as cavernas ficaram bem maiores, com mais bandos para caçar por mais tempo.", "Quem salvou lá dentro volta para a cidade desta vez."],
        en: ["Floors 2 and 3 of every cave are much larger, with more bands, for longer hunts.", "Whoever saved down there comes back to the city this once."] } },
    ],
  },
  {
    id: "2026-12-31-masters",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "A Ilha dos Mestres e duas masmorras", en: "The Isle of the Masters, and two dungeons" },
    groups: [
      { title: { pt: "Ilha dos Mestres (nível 21 a 30)", en: "Isle of the Masters (level 21 to 30)" }, lines: {
        pt: ["Uma escola de magia abandonada. O barco sai de qualquer píer.", "Onze criaturas novas em três terras: Jardim das Provas, Mata de Giz e Pátio dos Reprovados.", "Embaixo fica a Biblioteca Trancada, com três andares, baús e dono próprio.", "Duas missões de Bento, o Zelador, um chefe de mundo, o Oitavo Mestre, e dois conjuntos novos de equipamento, dos níveis 25 e 30.", "Bento guarda a bigorna onde as magias vão subir de nível. Ela ainda está fria: junte seus Lacres."],
        en: ["An abandoned school of magic. The boat leaves from any pier.", "Eleven new creatures in three lands: the Proving Garden, the Chalk Wood and the Court of the Failed.", "Below lies the Locked Library, three floors deep, with chests and an owner of its own.", "Two quests from Bento, the Caretaker, a world boss, the Eighth Master, and two new sets of gear, for levels 25 and 30.", "Bento keeps the anvil where spells will rise in degree. It is still cold: gather your Seals."] } },
      { title: { pt: "Masmorras com chave", en: "Dungeons with a key" }, lines: {
        pt: ["Caravana Perdida, nível 10, para um. A porta fica no Oásis das Tendas.", "O Grande Jantar, nível 29, para um grupo. A porta fica na Vila dos 412."],
        en: ["The Lost Caravan, level 10, for one. The door is at the Oasis.", "The Long Supper, level 29, for a group. The door is in the Village of the 412."] } },
    ],
  },
  {
    id: "2026-12-31-owners",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Os donos das cavernas e os baús do fundo", en: "The owners of the caves, and the chests below" },
    groups: [
      { title: { pt: "Baús", en: "Chests" }, lines: {
        pt: ["Andar 1: sem baú. É onde ficam os chefes das missões.", "Andar 2: dois baús simples, com ouro, poções e poeira. Enchem de novo em 4 horas.", "Andar 3: o Baú Lendário, com muito ouro, poções, uma peça certa e 10% de chance de uma arma rara. Destranca cada vez que você vence o dono da caverna."],
        en: ["Floor 1: no chest. It is where the bosses of the quests are.", "Floor 2: two plain chests, with gold, potions and dust. They fill up again in 4 hours.", "Floor 3: the Legendary Chest, with plenty of gold, potions, one piece for sure and a 10% chance of a rare weapon. It unlocks each time you beat the owner of the cave."] } },
      { title: { pt: "Dezessete chefes novos", en: "Seventeen new bosses" }, lines: {
        pt: ["Cada caverna funda tem o seu verdadeiro dono, no andar 3. Ele volta em 15 minutos.", "A primeira vitória sobre cada um dá um título novo.", "Toda vitória vale uma Marca de Caça. Troque com Greta, na Vila: 2 marcas por uma peça simples, 3 por um Lacre Ancestral, 10 por uma arma rara da sua classe.", "Guarde os Lacres: eles vão servir para levar magias ao nível II."],
        en: ["Every deep cave has its true owner, on floor 3. It comes back in 15 minutes.", "The first victory over each one gives a new title.", "Every victory is worth a Hunt Mark. Trade them with Greta, in the Vale: 2 marks for a plain piece, 3 for an Ancestral Seal, 10 for a rare weapon of your calling.", "Keep the Seals: they will take spells to degree II."] } },
    ],
  },
  {
    id: "2026-12-31-second-life",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Rito da Segunda Vida e o elemental de pé", en: "Rite of the Second Life, and an elemental who stands" },
    groups: [
      { title: { pt: "Vita II, por um ritual", en: "Vita II, through a rite" }, lines: {
        pt: ["No nível 12, fale com a Sacerdotisa Aurora, no templo da Vila. É só para o Elemental.", "Junte três oferendas de cada: cera das Velas do Brejo, centelhas das Lanternas Vivas e linho dos Vizires Enfaixados.", "Depois vá à pedra na ilhota do Lago das Garças e lance Vita três vezes ao lado dela.", "Vita II cura 25% mais."],
        en: ["At level 12, talk to Priestess Aurora, in the temple of the Vale. It is for the Elemental alone.", "Gather three of each offering: wax of Bog Candles, sparks of Living Lanterns and linen of Bandaged Viziers.", "Then go to the stone on the islet of Heron Lake and cast Vita three times beside it.", "Vita II heals 25% more."] } },
      { title: { pt: "Magos", en: "Mages" }, lines: {
        pt: ["A Vita dos magos volta em 8 segundos, antes 10.", "Fogo: o muro da Labareda começa com 3 quadrados e cresce com o nível da magia, até 9. Quem chega perto dele também bate mais fraco.", "Raio: Faísca atordoa por 2 segundos quem estava perto quando você salta.", "Gelo: Geada congela o chão por 4 segundos e prende quem está em cima e quem entrar."],
        en: ["The Vita of mages is back in 8 seconds, 10 before.", "Fire: the wall of Labareda begins 3 tiles wide and grows with the level of the spell, up to 9. Whoever comes near it also hits softer.", "Lightning: Faísca stuns whoever was near for 2 seconds when you leap.", "Ice: Geada freezes the ground for 4 seconds and holds whoever stands on it or walks in."] } },
    ],
  },
  {
    id: "2026-12-31-depths",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Bandos, cavernas fundas, muro de fogo e drops raros", en: "Bands, deep caves, a wall of fire and rare drops" },
    groups: [
      { title: { pt: "Bandos", en: "Bands" }, lines: {
        pt: ["Da segunda ilha em diante os monstros moram em bandos da mesma espécie. Ficou bem mais fácil fechar uma missão de caça.", "Bando de uma espécie só bate 15% mais forte, sem pagar mais por isso. Duas setas vermelhas ao lado do nível avisam, e o nome do monstro também.", "Aqui e ali há bandos misturados, de duas espécies. Esses não ganham o bônus."],
        en: ["From the second isle on, monsters live in bands of their own kind. Hunting quests are much easier to finish.", "A band of a single kind hits 15% harder, and pays nothing extra for it. Two red arrows beside the level tell you, and so does the monster's name.", "Here and there a band mixes two kinds. Those get no bonus."] } },
      { title: { pt: "Cavernas de três andares", en: "Caves three floors deep" }, lines: {
        pt: ["Quatro cavernas novas: Pedreira Enterrada (Cânion Vermelho), Fornalha Velha (Terras de Escória), Jardim de Baixo (Jardim de Vidro) e Raízes de Âmbar (Bosque de Âmbar).", "As doze cavernas que já existiam, da Colmeia Dourada aos salões dos sete reinos, ganharam mais dois andares.", "Andar 2: +35% de XP e ouro e +50% de chance de itens. Andar 3: +80% e o dobro. Os monstros também ficam mais fortes: no andar 3, leve um amigo.", "Os chefes continuam no primeiro andar."],
        en: ["Four new caves: the Buried Quarry (Red Canyon), the Old Furnace (Slag Lands), the Garden Below (Glass Garden) and the Amber Roots (Amber Wood).", "The twelve caves that were already there, from the Golden Hive to the halls of the seven realms, got two more floors.", "Floor 2: +35% XP and gold and +50% item chance. Floor 3: +80% and double. The monsters grow stronger too: take a friend to floor 3.", "The bosses are still on the first floor."] } },
      { title: { pt: "Elemental do Fogo: a Labareda virou um muro", en: "Elemental of Fire: Labareda is now a wall" }, lines: {
        pt: ["A Labareda ergue um muro de fogo por 6 segundos, entre você e o alvo. Os monstros não passam: dão a volta, e queimam se chegarem perto. Quem estiver em cima dele é jogado para o outro lado.", "Você atravessa o seu muro. Ataque de um lado e, quando derem a volta, passe para o outro.", "Chefes e monstros resistentes a fogo atravessam. Contra eles, use outra trilha."],
        en: ["Labareda raises a wall of fire for 6 seconds, between you and the target. Monsters cannot walk through: they go around, and burn if they come near. Whoever stands on it is thrown to the far side.", "You walk through your own wall. Attack from one side and, when they come around, cross to the other.", "Bosses and monsters that resist fire walk through it. Against them, use another trail."] } },
      { title: { pt: "Drops", en: "Drops" }, lines: {
        pt: ["O monstro dourado não garante mais a melhor peça. Ele tem o dobro de chance e paga o triplo de ouro e XP.", "Nas masmorras de chave, os monstros têm o dobro de chance de deixar itens.", "A arma de um chefe agora cai cerca de 2% das vezes.", "O baú dourado garante uma peça simples e tem 5% de chance de uma arma rara e 10% do tesouro da masmorra. Cada grau de dificuldade aumenta as duas chances.", "A Oficina continua sendo o caminho certo para se equipar."],
        en: ["The golden monster no longer guarantees its best piece. It has twice the chance and pays three times the gold and XP.", "In the dungeons that take a key, monsters have twice the chance of leaving items.", "A boss's weapon now drops about 2% of the time.", "The golden chest guarantees one plain piece, with a 5% chance of a rare weapon and 10% of the dungeon's treasure. Each grade of difficulty raises both chances.", "The Workshop is still the sure way to get equipped."] } },
    ],
  },
  {
    id: "2026-12-31-attributes",
    date: { pt: "31 de dezembro de 2026", en: "December 31, 2026" },
    title: { pt: "Oito atributos sem limite, e a Maldição nova", en: "Eight attributes with no limit, and a new Curse" },
    groups: [
      {
        title: { pt: "Atributos", en: "Attributes" },
        lines: {
          pt: ["Agora são oito: Força, Agilidade, Precisão, Magia, Concentração, Mana, Vitalidade e Defesa.", "Cada nível dá 3 pontos, e não mais 1. Nenhum atributo tem limite: se quiser tudo em Mana, pode.", "Quem já tinha pontos ficou com o triplo em cada lugar. Confira em Habilidades (K), Atributos.", "Morrer não mexe mais nos atributos. Antes, quem perdia um nível podia ficar sem o efeito de todos eles.", "Estilos prontos novos: Varinha ligeira e Poço de mana."],
          en: ["There are eight now: Strength, Agility, Precision, Magic, Focus, Mana, Vitality and Defence.", "Each level gives 3 points, and no longer 1. No attribute has a limit: everything in Mana, if you like.", "Whoever had points has three times as many in each place. Look in Skills (K), Attributes.", "Dying no longer touches the attributes. Before, losing a level could take away the effect of them all.", "New ready styles: Quick wand and Well of mana."],
        },
      },
      {
        title: { pt: "Maldição", en: "Curse" },
        lines: {
          pt: ["O Escudo de Mana não come mais a sua mana. Agora é uma magia: aperte Y e os próximos golpes não machucam você (5 no começo). Espera de 20 segundos.", "O escudo cresce com você: segura 5 golpes no começo, 6 no nível 33, 7 no 66 e 8 no 99.", "Ele não volta mais sozinho, e o botão mostra quantos golpes ainda segura. Veneno e fogo que já estão em você passam por ele.", "O modo super da Maldição levanta o escudo inteiro na hora.", "Eclipse, a magia da Praga, agora deixa você invisível por 10 segundos, e atacar não quebra a invisibilidade. Chefes só perdem você de vista por 4 segundos. A espera subiu de 10 para 30 segundos.", "O modo super da Maldição agora se chama Noite Interior, para não confundir com a magia Eclipse. Nas missões dele, vale vencer qualquer monstro com o modo ligado: antes, os muito abaixo do seu nível não contavam, e o jogo não avisava.", "Mana automática: você bebe a poção com menos da metade da mana, e não mais só abaixo de 30%. Vale para todas as classes."],
          en: ["The Mana Shield no longer eats your mana. It is a spell now: press Y, and the next blows do not hurt you (5 at first). A wait of 20 seconds.", "The shield grows with you: it stops 5 blows at first, 6 at level 33, 7 at 66 and 8 at 99.", "It no longer comes back by itself, and the button shows how many blows it still stops. Poison and fire already in you go through it.", "The super mode of the Curse raises the whole shield at once.", "Eclipse, the Plague spell, now makes you invisible for 10 seconds, and attacking does not break it. Bosses only lose sight of you for 4 seconds. The wait went from 10 to 30 seconds.", "The super mode of the Curse is now called Inner Night, so that nobody takes it for the spell Eclipse. For its quests any monster beaten with it on counts: before, those far below your level did not, and the game never said so.", "Automatic mana: you drink the potion below half of your mana, and no longer only below 30%. For every calling."],
        },
      },
    ],
  },
  {
    id: "2026-12-30-addons",
    date: { pt: "30 de dezembro de 2026", en: "December 30, 2026" },
    title: { pt: "Addons nas skins, e uma versão feminina de verdade", en: "Addons for the skins, and hers are really hers" },
    groups: [
      {
        title: { pt: "Jacinto, na Vila", en: "Jacinto, in the Village" },
        lines: {
          pt: ["Cada skin agora tem quatro formas: só a roupa, com o addon 1, com o addon 2 e completa. Os botões ficam no alto da janela, com um para virar de costas.", "As femininas foram refeitas: outra roupa, outro cabelo e outros addons, e não a masculina com cabelo comprido.", "Skin nova: Xamã das Três Vozes. Ele usa máscara e totens; ela, uma coruja na testa e um tambor.", "Continuam bloqueadas."],
          en: ["Each skin now has four forms: the outfit alone, with addon 1, with addon 2, and complete. The buttons are at the top of the window, with one to turn around.", "Hers were made anew: other clothes, other hair and other addons, and not his with long hair.", "A new skin: Shaman of the Three Voices. He wears a mask and totems; she, an owl on the brow and a drum.", "They are still shut."],
        },
      },
      {
        title: { pt: "Guardião e Berserker mais lento", en: "Guardian, and a slower Berserker" },
        lines: {
          pt: ["Guardião: o dano base caiu 7%, nos golpes e nas magias de dano. O treino com a arma soma como antes.", "Berserker: com Machado ou Espadão, dá quase um golpe para cada dois de um monstro comum, e cada golpe pesa bem mais. Com Duas Armas também ficou mais lento, mas segue sendo o mais rápido dos três."],
          en: ["Guardian: the base damage is 7% lower, for blows and damage spells. Training with the weapon adds as much as before.", "Berserker: with an Axe or the Greatsword, about one blow for every two of an ordinary monster, and each one weighs much more. Two Weapons are slower too, and still the quickest of the three."],
        },
      },
    ],
  },
  {
    id: "2026-12-30-warriors",
    date: { pt: "30 de dezembro de 2026", en: "December 30, 2026" },
    title: { pt: "Exeta Res de verdade, e guerreiros revisados", en: "Exeta Res for real, and warriors reviewed" },
    groups: [
      {
        title: { pt: "Subir de nível", en: "Going up a level" },
        lines: {
          pt: ["Subir de nível não enfraquece mais ninguém. Antes, com a mesma arma, o golpe, a magia e a cura podiam cair.", "Vale para as 8 classes e todas as trilhas. Trocar de equipamento continua valendo muito."],
          en: ["Going up a level no longer makes anybody weaker. With the same weapon, the blow, the spells and the heal could drop.", "It holds for all 8 callings and every trail. New gear is still well worth it."],
        },
      },
      {
        title: { pt: "Missão do modo super e caminho no chão", en: "The super mode quest, and the way on the ground" },
        lines: {
          pt: ["A primeira missão do modo super, no nível 10, agora se faz inteira na primeira ilha, a pé, com qualquer classe. Antes, quatro classes eram mandadas para o deserto ou para uma masmorra.", "No lugar da seta, pontos dourados mostram o caminho inteiro no chão, com uma luz correndo para onde você deve ir. Eles aparecem no minimapa também."],
          en: ["The first quest of the super mode, at level 10, can now be done entirely on the first isle, on foot, with any calling. Four callings used to be sent to the desert or into a dungeon.", "Instead of the arrow, golden dots show the whole way on the ground, with a light running to where you should go. They are on the minimap as well."],
        },
      },
      {
        title: { pt: "Cor da pele", en: "Skin colour" },
        lines: {
          pt: ["Sete cores de pele para escolher ao criar o personagem. Quem já tem um muda em Conta, Aparência."],
          en: ["Seven colours of skin to choose from when making a character. Whoever has one already changes it in Account, Looks."],
        },
      },
      {
        title: { pt: "Exeta Res", en: "Exeta Res" },
        lines: {
          pt: ["Agora funciona em qualquer lugar: os monstros a até 6 passos vêm lutar com você, de perto, por 8 segundos.", "Arqueiro larga a distância, voador pousa e quem fugia volta. Se eles estavam atrás de um amigo, passam a vir atrás de você.", "Ganhou rugido, onda dourada, um sinal em cada monstro que ouviu e a recarga no botão. Sem monstro perto, não gasta mana."],
          en: ["It now works anywhere: monsters within 6 steps come and fight you, up close, for 8 seconds.", "Archers give up their distance, flyers land and those who fled turn back. If they were after a friend, they come after you.", "It has a roar, a golden wave, a sign on each monster that heard and its rest on the button. With no monster near, it costs no mana."],
        },
      },
      {
        title: { pt: "Treino que se sente", en: "Training you can feel" },
        lines: {
          pt: ["As habilidades pesam bem mais, e cada classe do seu jeito. O Berserker é quem mais ganha com a arma: +4% de golpe por nível (era 2%).", "Para quem luta com arma, a habilidade dela agora fortalece as magias também. Antes, só o nível de magia contava.", "Assassino ganha crítico com a adaga, Guardião bloqueia mais com o escudo, magos ganham 1,7% por nível de magia (era 1%).", "Treinar acima do seu nível vale 40% de cada nível (era 25%). Quem não treina fica para trás."],
          en: ["Skills weigh much more, to each calling in its own way. The Berserker gains the most from the weapon: +4% to the blow for each level (it was 2%).", "For those who fight with a weapon, its skill now makes the spells stronger too. Only the magic level used to count.", "The Assassin gains criticals with the dagger, the Guardian blocks more with the shield, and mages gain 1.7% for each magic level (it was 1%).", "Training past your own level is worth 40% of each level (it was 25%). Who does not train falls behind."],
        },
      },
      {
        title: { pt: "Itens valem mais", en: "Things are worth more" },
        lines: {
          pt: ["Equipamento cai mais raramente dos monstros comuns: do nível 6 em diante, uma peça a cada cem, mais ou menos. Chefes e baús de masmorra continuam iguais.", "Por isso vale criar na Oficina, entrar em masmorra, e guardar aquela varinha para um amigo.", "O Mercador paga 60% do valor pelo que só se acha caçando (era 40%). O que sai da Oficina paga no máximo o que custou fazer."],
          en: ["Gear falls more rarely from ordinary monsters: from level 6 on, about one piece in a hundred. Bosses and dungeon chests are as they were.", "So it pays to make things at the Workshop, to go into dungeons, and to keep that wand for a friend.", "The Merchant pays 60% of the worth of what is only found by hunting (it was 40%). What comes from the Workshop pays at most what it cost to make."],
        },
      },
      {
        title: { pt: "Jacinto, na Vila", en: "Jacinto, in the Village" },
        lines: {
          pt: ["Skins, cada uma em versão masculina e feminina, e dez montarias para ver de perto. Cada skin tem peças só dela: coroa de brasas, galhada, bico de médico da praga, papagaio no ombro, caveira com velas negras, cauda de sereia, relógio atrasado nas costas. Ainda não estão à venda.", "As skins agora também existem no visual 2D, e a sereia e o tritão ficaram menores."],
          en: ["Skins, each for men and for women, and ten mounts to be seen up close. Each skin has pieces of its own: a crown of embers, antlers, the beak of a plague doctor, a parrot on the shoulder, a skull with black candles, a tail from the deep, a late watch on the back. Not for sale yet.", "The skins now exist in the 2D look too, and the mermaid and the merman are smaller."],
        },
      },
      {
        title: { pt: "Berserker", en: "Berserker" },
        lines: {
          pt: ["O Espadão ficou mais lento e mais pesado: cada golpe pesa 13% mais e demora 12% mais. O remate do combo devolve 5% da sua vida.", "As três trilhas aguentam mais, sobretudo do nível 40 em diante. Assassino e Caçador também, depois do 30.", "Ragnarok e Ruína batem mais forte. Carnificina bate um pouco menos: valia por três magias grandes.", "Algoz dobra a próxima magia de ataque em todos que ela acertar, e não só no primeiro.", "Um sangramento leve não fecha mais um forte: ele o mantém aberto. Gume e Ímpeto ganharam desenho."],
          en: ["The Greatsword is slower and heavier: each blow weighs 13% more and takes 12% longer. The finisher of the combo gives back 5% of your health.", "All three trails hold out longer, above all from level 40 on. So do the Assassin and the Hunter, past 30.", "Ragnarok and Ruína hit harder. Carnificina hits a little less: it was worth three great spells.", "Algoz doubles the next attack spell on everybody it lands on, and not only the first.", "A light bleeding no longer closes a deep one: it keeps it open. Gume and Ímpeto now have a picture."],
        },
      },
      {
        title: { pt: "Guardião e chefes", en: "Guardian and bosses" },
        lines: {
          pt: ["No Escudo, quanto mais defesa você tem, um pouco mais de dano você dá: uns 3% no nível 9 e 9% no nível 100. Cada ponto de Vigor soma 0,3%.", "As três trilhas do Guardião batem um pouco mais até o nível 45. Terremoto e Apocalipse ficaram mais fortes.", "Chefes que se curam recuperam menos por vez. O Velho da Serra podia curar mais do que a clava feria, e a luta não acabava.", "Sangue conta como dano físico e fogo como fogo, para as fraquezas dos monstros. Antes quase todo dano com o tempo contava como terra."],
          en: ["With the Shield, the more defence you have the more damage you do, by a little: some 3% at level 9 and 9% at level 100. Each point of Grit adds 0.3%.", "All three Guardian trails hit a little harder up to level 45. Terremoto and Apocalipse are stronger.", "Bosses that heal get less back each time. The Old Man of the Hills could heal more than a club wounded, and the fight never ended.", "Bleeding counts as physical and burning as fire, against the weaknesses of monsters. Almost all damage over time used to count as earth."],
        },
      },
    ],
  },
  {
    id: "2026-12-30-practice",
    date: { pt: "30 de dezembro de 2026", en: "December 30, 2026" },
    title: { pt: "Magia sobe com o uso, até o nível 100", en: "Spells rise with use, up to level 100" },
    groups: [
      {
        title: { pt: "Acabaram os pontos de magia", en: "No more spell points" },
        lines: {
          pt: ["Cada magia da trilha, e a Vita, tem nível próprio, de 1 a 100. Ele sobe sozinho quando você usa a magia na luta.", "Magia de espera longa aprende mais por uso. Nas invocações, cada mordida da fera conta.", "Acima do seu nível, a magia aprende um quarto. Quem usa tudo mantém as magias perto do próprio nível.", "Em Magias (K) você vê o nível, quantos usos faltam e o que muda."],
          en: ["Each spell of the trail, and Vita, has a level of its own, from 1 to 100. It rises by itself when you use the spell in a fight.", "Spells with a long wait learn more from each use. For those that call beasts, every bite counts.", "Past your own level a spell learns a quarter. Whoever uses them all keeps them near their own level.", "Spells (K) shows the level, how many uses are left and what changes."],
        },
      },
      {
        title: { pt: "Rastrear um monstro", en: "Tracking a monster" },
        lines: {
          pt: ["No Bestiário ou na Caça, clique no monstro: a seta dourada leva até o mais próximo e ele fica marcado no mapa.", "O botão Ir até lá caminha sozinho, e para se alguém atacar. Clique de novo para deixar de rastrear."],
          en: ["In the Bestiary or the Hunts, click a monster: the golden arrow leads to the nearest one, and it is marked on the map.", "Walk there goes by itself, and stops if somebody attacks. Click again to stop tracking."],
        },
      },
      {
        title: { pt: "Mercado, alquimia e tela", en: "Market, alchemy and screen" },
        lines: {
          pt: ["No Mercador, quando você tem mais de um do mesmo item, aparece o botão Todos, com o valor da pilha.", "Ao criar poções e outros consumíveis, você escolhe quantas vezes fazer e confirma com OK.", "O painel de objetivos não sai mais da tela no PC.", "Andar ficou mais leve: o caminho da seta e o terreno à frente são calculados aos poucos, e não de uma vez a cada passo."],
          en: ["At the Merchant, with more than one of the same item there is an All button, with the worth of the pile.", "When making potions and other consumables you choose how many times and confirm with OK.", "The goal panel no longer runs off the screen on a computer.", "Walking is lighter: the way of the arrow and the land ahead are worked out little by little, not all at once at each step."],
        },
      },
      {
        title: { pt: "Quem já jogava", en: "For those already playing" },
        lines: {
          pt: ["Nenhuma magia ficou mais fraca. Grau 2 virou nível 12, grau 3 virou 23, grau 4 virou 34 e grau 5 virou 45.", "Magias com poucos pontos ganharam o nível de quem usou até aqui, calculado pela sua maestria na trilha e pela mana que você já gastou.", "Feras do Naturalista evoluem quando a magia chega ao nível pedido, e não mais no grau 5."],
          en: ["No spell became weaker. Rank 2 became level 12, rank 3 became 23, rank 4 became 34 and rank 5 became 45.", "Spells with few points got the level of whoever had used them until now, worked out from your mastery of the trail and the mana you have spent.", "The beasts of the Naturalist evolve when the spell reaches the level asked, and no longer at rank 5."],
        },
      },
    ],
  },
  {
    id: "2026-12-30-training",
    date: { pt: "30 de dezembro de 2026", en: "December 30, 2026" },
    title: { pt: "Área de Treino, com barco de graça", en: "The Training Yard, and a free boat to it" },
    groups: [
      {
        title: { pt: "Treinar no boneco", en: "Training on a straw man" },
        lines: {
          pt: ["Fale com o capitão em qualquer píer e escolha Área de Treino. A viagem é grátis, e a volta deixa você no mesmo píer.", "Chegue perto de um boneco e escolha: espada, machado, clava, distância, escudo ou magia.", "Pode fechar o jogo. O treino segue por até 12 horas, e você vê o resultado quando voltar.", "A conta é a do Tibia, 3 vezes mais rápida: machado 50 leva 4 horas, 60 leva 11 e 80 leva 73."],
          en: ["Talk to the captain at any pier and choose the Training Yard. The trip is free, and the way back leaves you at the same pier.", "Walk up to a straw man and choose: sword, axe, club, distance, shield or magic.", "You can close the game. It goes on for up to 12 hours, and you see what came of it when you return.", "The sums are Tibia's, 3 times as fast: axe 50 takes 4 hours, 60 takes 11 and 80 takes 73."],
        },
      },
      {
        title: { pt: "Agora e no próximo nível", en: "Now, and one level on" },
        lines: {
          pt: ["Em Habilidades, cada linha mostra quanto você bate, cura e defende agora e quanto vai ser no próximo nível. Vale para o nível do personagem também.", "Habilidade acima do seu nível vale um quarto por ponto. O treino adianta o personagem, mas não substitui a caça."],
          en: ["In Skills, each row shows how much you hit, heal and defend now, and how much one level on. The level of the character has its own table.", "A skill past your own level counts a quarter for each point. Training is a head start and does not replace hunting."],
        },
      },
    ],
  },
  {
    id: "2026-12-30-harsh",
    date: { pt: "30 de dezembro de 2026", en: "December 30, 2026" },
    title: { pt: "Menos itens no chão e um mundo que bate de volta", en: "Less on the ground, and a world that hits back" },
    groups: [
      {
        title: { pt: "Chefes, poções e classes", en: "Bosses, potions and callings" },
        lines: {
          pt: ["Monstro três níveis ou mais acima de você bate mais forte e sente menos os seus golpes, e piora a cada nível. Vencer um chefe 30 no nível 17 não dá mais.", "Chefes do nível 12 em diante têm mais força e aguentam mais, dentro e fora do Vale.", "Cada poção devolve no máximo uma parte da sua vida ou mana: 30% a simples, 38% a forte, 45% a suprema (mana: 25%, 30% e 36%). Entre uma e outra passam cerca de 6 segundos.", "As 24 trilhas foram medidas do nível 11 ao 25 e acertadas: subiram as que morriam para dois monstros, como Metamorfose, Duas Armas, Espadão, Fogo e Precisão, e a Praga e a Clava ficaram menos difíceis de matar."],
          en: ["A monster three levels or more above you hits harder and feels your blows less, and it grows worse with each level. Beating a level 30 boss at level 17 is over.", "Bosses from level 12 on are stronger and last longer, in and out of the Vale.", "Each potion gives back at most a share of your health or mana: 30% the plain one, 38% the strong, 45% the great (mana: 25%, 30% and 36%). About 6 seconds pass between one and the next.", "All 24 trails were measured from level 11 to 25 and set right: those that died to two monsters went up, such as Metamorphosis, Two Weapons, Greatsword, Fire and Precision, and Plague and Club are less hard to kill."],
        },
      },
      {
        title: { pt: "Drops mais raros", en: "Rarer drops" },
        lines: {
          pt: ["Antes, todo monstro deixava alguma coisa. Agora mais da metade deixa só ouro.", "Equipamento cai metade do que caía. Materiais, produtos, poções e troféus, cerca de um terço.", "Itens de missão também ficaram mais difíceis de achar.", "Chefes, chaves e couro tirado à mão continuam iguais. Monstro raro ainda deixa o melhor que tem."],
          en: ["Every monster used to leave something. Now more than half leave only gold.", "Gear falls half as often. Materials, goods, potions and trophies, about a third.", "Quest items are harder to find as well.", "Bosses, keys and hides taken by hand are as they were. A rare monster still leaves the best it has."],
        },
      },
      {
        title: { pt: "Da segunda cidade em diante", en: "From the second city on" },
        lines: {
          pt: ["O Vale continua sendo o lugar de aprender. Fora dele, os monstros batem bem mais forte e aguentam mais.", "Eles acordam só um nível abaixo do seu, e antes ficavam quatro.", "Um de cada vez dá para vencer. Dois pedem atenção, três pedem poção, e cinco pedem um amigo.", "A caça lá fora dá até 40% mais experiência e ouro.", "A partir do nível 13, um objetivo avisa que o Vale ficou pequeno e diz para onde ir."],
          en: ["The Vale is still the place to learn. Outside it the monsters hit much harder and last longer.", "They wake only one level below yours; it used to be four.", "One at a time can be beaten. Two ask for care, three for potions, and five for a friend.", "Hunting out there gives up to 40% more experience and gold.", "From level 13 on, a goal says that the Vale has grown small, and where to go."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-ildra",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "O modo super ficou fácil de achar", en: "The super mode is easy to find" },
    groups: [
      {
        title: { pt: "Ildra, ao lado da fonte", en: "Ildra, by the fountain" },
        lines: {
          pt: ["Uma pessoa só dá e recebe as missões do modo super de todas as classes: Ildra, ao lado da fonte, no meio da praça da Vila. Ela brilha e tem o nome escrito em cima.", "A missão vem primeiro nos objetivos, a seta no chão leva até ela, e o mapa mostra uma estrela.", "Está longe? Aperte U, ou toque no ícone do modo super, e a seta mostra o caminho.", "Quem já tinha pegado a missão não perde nada: agora a entrega é com Ildra.", "O mapa também mostra quando um lojista tem missão para você."],
          en: ["One person alone gives and takes the super mode quests of every calling: Ildra, by the fountain, in the middle of the Village square. She glows, and it is written over her head.", "The quest comes first among the goals, the arrow on the ground takes you to her, and the map shows a star.", "Far away? Press U, or tap the super mode icon, and the arrow shows the way.", "Whoever had taken the quest loses nothing: it is now delivered to Ildra.", "The map also shows when a shopkeeper has a quest for you."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-surge",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Modo super, Escudo de Mana e trilhas refeitas", en: "Super mode, Mana Shield and trails made anew" },
    groups: [
      {
        title: { pt: "Modo super", en: "Super mode" },
        lines: {
          pt: ["Cada classe tem o seu: Muralha Viva, Frenesi Rubro, Boca do Temporal, Eclipse Interior, Sexta Vigília, Coração Selvagem, Mil Sombras e Chuva de Flechas.", "Uma missão só da sua classe libera no nível 10. Outras duas, nos níveis 25 e 42, deixam mais forte e mais longo: de 20% de dano por 15 segundos até 45% por 26.", "Lutar enche a barra. Quando ela enche, aperte U, a casa 0 da barra, ou diga o nome dele."],
          en: ["Each calling has its own: Living Wall, Red Frenzy, Mouth of the Storm, Inner Eclipse, Sixth Vigil, Wild Heart, Thousand Shadows and Rain of Arrows.", "A quest for your calling alone opens it at level 10. Two more, at levels 25 and 42, make it stronger and longer: from 20% damage for 15 seconds to 45% for 26.", "Fighting fills the gauge. When it is full, press U, slot 0 of the bar, or say its name."],
        },
      },
      {
        title: { pt: "Mago da Maldição", en: "Curse mage" },
        lines: {
          pt: ["Escudo de Mana, que só ele tem: a mana paga 75% de cada golpe. Sem mana ele quebra e volta depois de 14 segundos. Liga e desliga com Y.", "Praga virou a trilha de caçar muitos de uma vez: cargas que se acumulam, passam para quem está ao lado e ficam piores quanto mais inimigos juntos.", "Pacto transforma em mana a vida roubada que sobra. Espectro ganha mana a cada monstro que cai."],
          en: ["The Mana Shield, which no other has: mana pays for 75% of each blow. With none it breaks, and is back after 14 seconds. Y raises and lowers it.", "Plague is now the trail for hunting many at once: charges that pile up, pass on to those beside and grow worse the more enemies there are together.", "Pact turns the stolen health you cannot hold into mana. Spectre gains mana with each monster that falls."],
        },
      },
      {
        title: { pt: "Guardião e Assassino", en: "Guardian and Assassin" },
        lines: {
          pt: ["Escudo: agora ele é a arma, com as duas mãos, e não se usa outra. O golpe ganhou investida, salto e impacto. A sua clava foi para a bolsa.", "Espada Arcana: cada magia deixa luz, fogo, gelo ou raio na lâmina, e os três golpes seguintes ferem com isso.", "Duelista, no lugar de Lâminas: duas lâminas, muita esquiva, e cada esquiva prepara um golpe crítico."],
          en: ["Shield: it is now the weapon, in both hands, and no other is used. Its blow has a rush, a leap and an impact. Your club went to the bag.", "Arcane Sword: each spell leaves light, fire, ice or lightning on the blade, and the next three blows wound with it.", "Duelist, in place of Blades: two blades, a lot of dodging, and each dodge readies a critical blow."],
        },
      },
      {
        title: { pt: "Mana", en: "Mana" },
        lines: {
          pt: ["As transformações não têm mais tempo certo: gastam mana a cada segundo, mais quanto maior o seu nível, e acabam quando ela acaba.", "Cada mordida das feras invocadas gasta mana. Sem mana, elas mordem pela metade.", "Na luta, com menos de 30% de mana, você bebe a poção sozinho. Dá para desligar no Menu."],
          en: ["Shapes no longer have a set time: they take mana every second, more so the higher your level, and end when it does.", "Each bite of the beasts you call takes mana. Without it, they bite at half strength.", "In a fight, below 30% of mana, you drink the potion by yourself. It can be turned off in the Menu."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-mastery",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Maestria: quem fica, fica forte", en: "Mastery: who stays grows strong" },
    groups: [
      {
        title: { pt: "Barra de maestria", en: "The bar of mastery" },
        lines: {
          pt: ["Cada trilha tem a sua maestria, de 1 a 100. Toda a experiência que você ganha nela conta. A barra fica logo abaixo da de XP.", "Trocar de trilha continua grátis, mas a maestria não vai junto. Longe do seu nível, você chega a perder 40% do dano e das curas e a apanhar um terço a mais.", "Voltar para a trilha antiga devolve tudo: nada se perde.", "Personagens de antes começam com a maestria no próprio nível, na trilha que estavam usando. As outras duas começam do 1."],
          en: ["Each trail has a mastery of its own, from 1 to 100. All the experience you earn on it counts. The bar is right under the one for XP.", "Changing trails is still free, but the mastery does not come along. Far from your level, you can lose 40% of your damage and heals and take a third more.", "Going back to the old trail gives it all back: nothing is lost.", "Characters from before begin with a mastery equal to their level, on the trail they were using. The other two begin at 1."],
        },
      },
      {
        title: { pt: "Armas, escudos e magias", en: "Weapons, shields and spells" },
        lines: {
          pt: ["Armas e escudos agora pedem maestria: uma clava de nível 22 só serve para quem tem maestria 22 na trilha.", "As magias da trilha também abrem com a maestria, não mais com o nível.", "Magias novas viram livro: junte o que falta, vá até Tomás, na Oficina, crie o livro e use-o para aprender. Elias ainda vende o livro pronto, mais caro."],
          en: ["Weapons and shields now ask for mastery: a club of level 22 is only for somebody with mastery 22 on the trail.", "The spells of the trail open with the mastery too, no longer with the level.", "New spells come as a book: gather what is missing, go to Tomás, at the Workshop, make the book and use it to learn. Elias still sells the book ready, for more."],
        },
      },
      {
        title: { pt: "Asas", en: "Wings" },
        lines: {
          pt: ["Tomás também faz asas: quatro pares por classe, com maestria 10, 22, 40 e 70. Dão dano, defesa e velocidade.", "Não pesam e não se perdem ao morrer. Em uma trilha que você ainda não domina, as grandes ficam fechadas."],
          en: ["Tomás also makes wings: four pairs for each calling, at mastery 10, 22, 40 and 70. They give damage, defence and speed.", "They weigh nothing and are not lost on death. On a trail you have yet to master, the great ones stay folded."],
        },
      },
      {
        title: { pt: "Consertos", en: "Fixes" },
        lines: {
          pt: ["Ao entrar, você volta para onde deixou o personagem, com 8 segundos sem ser notado. Quem saiu de dentro de uma masmorra volta à porta dela; quem morreu, à cidade.", "A coleta AFK mostra também o próximo material de cada ofício e diz o que falta: o nível ou a ferramenta."],
          en: ["When you enter, you are back where you left the character, unnoticed for 8 seconds. Whoever left from inside a dungeon is back at its door; whoever had died, in the city.", "AFK gathering also shows the next material of each craft and says what is missing: the level or the tool."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-road",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Mais tempo para cada nível", en: "More time for each level" },
    groups: [
      {
        title: { pt: "Níveis, missões e tarefas", en: "Levels, quests and tasks" },
        lines: {
          pt: ["Os níveis de 2 a 30 pedem mais experiência. O seu nível atual não muda.", "As missões pagam mais, na mesma proporção.", "As tarefas do Mestre de Caça pagam quase o dobro de experiência e pedem um monstro a mais."],
          en: ["Levels 2 to 30 ask for more experience. The level you have does not change.", "Quests pay more, by the same measure.", "The tasks of the Hunt Master pay almost twice the experience and ask for one more monster."],
        },
      },
      {
        title: { pt: "Oficina desde o começo", en: "The workshop from the start" },
        lines: {
          pt: ["As roupas de aço, de couro curtido e arcanas agora podem ser feitas na oficina, com material do vale. Sai bem mais barato que na loja.", "O segundo degrau de coleta e de ofício abre no nível 5, não mais no 8. O terceiro, no 12.", "A arma de cada degrau é a primeira peça que você consegue fazer.", "As armas de nível 3 estão mais fortes.", "As armas de nível 7 pedem menos material, e o cabo ou a corda usa material do degrau de baixo: um ofício só basta.", "Esfolar treina mais rápido, e feras de nível 5 já dão pele melhor."],
          en: ["The steel, tanned and arcane clothes can now be made in the workshop, with stuff from the valley. It costs far less than the shop.", "The second step of gathering and crafting opens at level 5, no longer at 8. The third, at 12.", "The weapon of each step is the first piece you can make.", "The weapons of level 3 are stronger.", "Weapons of level 7 ask for less, and the grip or the string uses stuff of the step below: one craft is enough.", "Skinning trains faster, and beasts of level 5 already leave a better hide."],
        },
      },
      {
        title: { pt: "Equilíbrio", en: "Balance" },
        lines: {
          pt: ["Mais dano: Fogo, Praga, a luz do Curandeiro (Luz) e a primeira magia do Pacto.", "O Lobisomem bate um pouco menos: 15% a mais, no lugar de 30%.", "A Clava do Guardião causa menos dano. A defesa e o atordoamento continuam iguais.", "Os monstros dos níveis 1 e 2 batem mais fraco. Dois ao mesmo tempo não são mais uma sentença."],
          en: ["More damage: Fire, Plague, the light of the Healer (Light) and the first spell of the Pact.", "The Werewolf hits a little less: 15% more, instead of 30%.", "The Club of the Guardian does less damage. Its defence and its stuns stay the same.", "The monsters of levels 1 and 2 hit softer. Two at a time are no longer a sentence."],
        },
      },
      {
        title: { pt: "Trocar de trilha", en: "Changing trails" },
        lines: {
          pt: ["Se você não tem a arma da trilha nova, ela empresta a primeira. Uma vez por trilha.", "Transformado em fera, todas as magias dela respondem, em qualquer nível."],
          en: ["If you have no weapon for the new trail, it hands you the first one. Once for each trail.", "In the body of a beast, all of its spells answer, at any level."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-gifts",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Uma passiva para cada classe", en: "A passive for each calling" },
    groups: [
      {
        title: { pt: "Adeus, combo", en: "Goodbye, combo" },
        lines: {
          pt: ["Não existe mais ritmo para acertar. Cada magia acende uma bolinha, e a última dispara a passiva da sua classe sozinha.", "Guardião: Muralha. Berserker: Banquete. Elementalista: Sobrecarga. Maldição: Colheita.", "Curandeiro: Milagre. Naturalista: Primavera Interior. Assassino: Golpe Fantasma. Caçador: Flecha Mestra.", "Vita não conta. Magia falada acende duas bolinhas. O que cada passiva faz está em Magias (K)."],
          en: ["There is no beat to keep any more. Each spell lights a dot, and the last one sets off the passive of your calling by itself.", "Guardian: Rampart. Berserker: Feast. Elementalist: Overload. Curse: Reaping.", "Healer: Miracle. Naturalist: Inner Spring. Assassin: Phantom Blow. Hunter: Master Arrow.", "Vita does not count. A spoken spell lights two dots. What each passive does is in Spells (K)."],
        },
      },
      {
        title: { pt: "Defesa e equipamento", en: "Defence and gear" },
        lines: {
          pt: ["Magos, Berserker, Caçador e Assassino sofrem mais dano. Só o Guardião continua difícil de derrubar.", "A armadura pesa muito mais: sem ela, no nível 20 você sofre o dobro. Peça criada, forjada e do seu nível faz diferença de verdade."],
          en: ["Mages, the Berserker, the Hunter and the Assassin take more damage. Only the Guardian is still hard to bring down.", "Armour weighs far more: without it, at level 20 you take twice as much. A crafted, forged piece of your level truly matters."],
        },
      },
      {
        title: { pt: "Recompensas e começo", en: "Rewards and first steps" },
        lines: {
          pt: ["Caçadas e missões pagam mais ouro e experiência, e o prêmio aparece com desenho antes de você aceitar.", "Toda tarefa de caça dá poções do seu nível, e a cada 5 vem uma peça para a sua classe. Muitas missões também dão uma peça.", "Personagem novo começa com um kit e um tutorial curto: vestir, lutar, criar poção e arma, forjar, magias, caçada e missão. Cada passo dá um prêmio, e dá para pular."],
          en: ["Hunts and quests pay more gold and experience, and the prize is drawn before you accept.", "Every hunting task gives potions of your level, and every fifth brings a piece for your calling. Many quests give a piece as well.", "A new character starts with a kit and a short tutorial: dress, fight, brew a potion, make a weapon, forge, spells, hunt and quest. Each step has a prize, and it can be skipped."],
        },
      },
      {
        title: { pt: "Ferramentas, armas e poções", en: "Tools, weapons and potions" },
        lines: {
          pt: ["Material melhor agora exige ferramenta melhor: picareta, machadinha, foice e faca de esfola. O primeiro degrau se faz sem nenhuma.", "Cada classe só usa as suas armas. Guardião: clava e espada. Berserker: espada e machado. Caçador: arco e lança. Assassino: adaga. Magos: varinha. Curandeiros: cajado. Quem segurava outra recebe uma da sua, com a forja.", "Cada trilha usa uma arma. Escudo e Clava: clava. Espada: espada. Machado: machado. Precisão: arco longo. Tempestade: arco curto. Metamorfose: cajado de fera. Ao trocar de trilha, a arma certa da bolsa vai para a mão. Escudo com espinhos é só da trilha Escudo.", "As magias da trilha só saem com a arma dela na mão: a do Escudo pede escudo, a do Machado pede machado, a da Tempestade pede arco curto. Vita não pede nada.", "Poções curam muito mais: a menor dá 75 de vida ou 50 de mana, e as seguintes crescem até 400 e 440."],
          en: ["Better material now takes a better tool: pickaxe, hatchet, sickle and skinning knife. The first step needs none.", "Each calling only wields its own weapons. Guardian: club and sword. Berserker: sword and axe. Hunter: bow and spear. Assassin: dagger. Mages: wand. Healers: rod. Whoever held another gets one of theirs, with its forge.", "Each trail has its weapon. Shield and Club: a club. Sword: a sword. Axe: an axe. Precision: a long bow. Tempest: a short bow. Metamorphosis: a beast staff. When you change trails, the right weapon in your bag comes to your hand. A shield with thorns is only for the Shield trail.", "The spells of a trail only come out with its weapon in hand: Shield asks for a shield, Axe for an axe, Tempest for a short bow. Vita asks for nothing.", "Potions heal far more: the smallest gives 75 health or 50 mana, and the next ones grow up to 400 and 440."],
        },
      },
      {
        title: { pt: "Naturalista: transformações", en: "Naturalist: transformations" },
        lines: {
          pt: ["A fera dura muito mais: de 20 a 35 segundos. Enquanto dura, a barra troca pelas magias dela, todas abertas de uma vez. A tecla 8 volta ao seu corpo.", "Lobisomem: um inimigo forte ou chefe. Pantera: matar rápido quem está longe ou ferido. Urso: cercado por vários. Ente: prender um grupo e aguentar.", "Os outros cajados de fera que estiverem na bolsa aparecem na barra: um toque troca o cajado, e a próxima Lupus é outra fera.", "Cervo, Quimera e Golias também duram mais e têm magias próprias.", "Feras invocadas: o dobro da vida e quase o dobro da mordida, mesmo com um cajado fraco. A vida de cada uma aparece na tela.", "Com a magia no grau 5, a espécie evolui. São 7 formas de lobo, até Fenrir, e 7 de urso, até a Ursa Maior. Cada uma tem nome, cor e um poder novo, e guarda os anteriores."],
          en: ["The beast lasts far longer: 20 to 35 seconds. Meanwhile the bar changes to its spells, all open at once. Key 8 brings you back to your body.", "Werewolf: one strong enemy or a boss. Panther: a quick death for who is far or wounded. Bear: surrounded by many. Ent: holding a group and enduring.", "The other beast staves in your bag show on the bar: one press changes the staff, and the next Lupus is another beast.", "Stag, Chimera and Goliath also last longer and have spells of their own.", "Summoned beasts: twice the health and nearly twice the bite, even with a poor staff. The health of each one is on the screen.", "With the spell at rank 5 the kind evolves. There are 7 forms of wolf, up to Fenrir, and 7 of bear, up to the Great Bear. Each has a name, a coat and a new power, and keeps the earlier ones."],
        },
      },
      {
        title: { pt: "Noite e escuridão", en: "Night and darkness" },
        lines: {
          pt: ["A noite e as cavernas estão bem mais escuras. Sem luz, você bate 30% menos e sofre 25% mais.", "Tocha e magias de luz (Utevo Lux) resolvem. Nas cidades e nas masmorras há luz própria.", "À noite todos os monstros ficam 20% mais fortes e valem 35% mais experiência."],
          en: ["Night and caves are much darker. Without a light you hit 30% less and take 25% more.", "A torch or a light spell (Utevo Lux) solves it. Cities and dungeons have light of their own.", "At night every monster is 20% stronger and worth 35% more experience."],
        },
      },
      {
        title: { pt: "Pontos nas magias", en: "Points in spells" },
        lines: {
          pt: ["Antes de gastar o ponto você vê os números de agora e os de depois: dano, cura, espera, alcance e duração. Ao gastar, o que mudou aparece em verde."],
          en: ["Before spending a point you see the numbers now and after: damage, heal, wait, reach and length. When you spend it, what changed shows in green."],
        },
      },
      {
        title: { pt: "Mundo", en: "World" },
        lines: {
          pt: ["Equipamento raro ou melhor cai com metade da frequência, também dos chefes.", "Do nível 31 em diante os monstros aguentam mais e batem mais, e ainda mais perto do nível 60. Eles também pagam 25% mais.", "As feras e os fantasmas não seguram mais um monstro para sempre: depois de um tempo ele volta a olhar para você."],
          en: ["Rare gear or better falls half as often, from bosses too.", "From level 31 on monsters last longer and hit harder, and more so towards level 60. They also pay 25% more.", "Beasts and ghosts no longer hold a monster for ever: after a while it turns to you again."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-erase",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Apagar personagem", en: "Delete a character" },
    groups: [
      {
        title: { pt: "Conta", en: "Account" },
        lines: {
          pt: ["Agora dá para apagar um personagem, na tela inicial ou em Conta. Não dá para desfazer.", "A partir do nível 10, o jogo pede o nome dele para confirmar."],
          en: ["A character can now be deleted, on the first screen or in Account. It cannot be undone.", "From level 10 on, the game asks for its name to confirm."],
        },
      },
    ],
  },
  {
    id: "2026-12-29-beasts",
    date: { pt: "29 de dezembro de 2026", en: "December 29, 2026" },
    title: { pt: "Feras, arcos e sombras", en: "Beasts, bows and shadows" },
    groups: [
      {
        title: { pt: "Naturalista", en: "Naturalist" },
        lines: {
          pt: ["Metamorfose: agora existem cajados de fera, e o cajado decide no que você vira. O Lobisomem sangra o alvo e se cura, o Urso atordoa, a Pantera é rápida e crítica, o Ente aguenta tudo e prende.", "Como humano, cada golpe enche o Instinto. Lupus gasta as marcas: quanto mais marcas, mais tempo e mais força como fera.", "Ursa virou Instinto: dá 3 marcas na hora. O urso agora vem do cajado.", "As outras trilhas também mudaram: as plantas semeiam o alvo e florescem, e as feras lutam melhor juntas."],
          en: ["Metamorphosis: there are now beast staves, and the staff decides what you turn into. The Werewolf bleeds its target and heals, the Bear stuns, the Panther is quick and critical, the Ent endures it all and holds.", "As a human, each blow fills your Instinct. Lupus spends the marks: the more marks, the longer and stronger the beast.", "Ursa became Instinct: it gives 3 marks at once. The bear now comes from the staff.", "The other trails changed too: plants seed the target and bloom, and beasts fight better together."],
        },
      },
      {
        title: { pt: "Caçador", en: "Hunter" },
        lines: {
          pt: ["Arco longo: para parar, mirar e bater forte de longe. É o arco da trilha Precisão.", "Arco curto: atira rápido e andando. É o arco da trilha Tempestade."],
          en: ["Longbow: stop, aim and hit hard from afar. It is the bow of the Precision trail.", "Short bow: shoots fast and on the move. It is the bow of the Tempest trail."],
        },
      },
      {
        title: { pt: "Assassino e Maldição", en: "Assassin and Curse" },
        lines: {
          pt: ["Assassino mais forte: bate mais em quem ainda não o viu, o ritmo também aumenta o dano, e cinco doses de veneno deixam o alvo lento e fraco.", "Maldição: a praga passa para os vizinhos, roubar vida enche uma dívida que a próxima magia cobra, e cada morte deixa uma alma que fortalece você e os fantasmas."],
          en: ["A stronger Assassin: hits harder whoever has not seen him yet, rhythm raises the damage too, and five doses of poison leave the target slow and weak.", "Curse: the plague passes on to neighbours, stealing health fills a debt that the next spell calls in, and each death leaves a soul that strengthens you and your ghosts."],
        },
      },
      {
        title: { pt: "Onde achar", en: "Where to find them" },
        lines: {
          pt: ["O arco curto e o primeiro cajado de fera estão na loja da vila. Os melhores você cria ou acha onde já caíam arcos e cajados.", "Quem já usava Tempestade ou Metamorfose recebe a versão certa da arma que tinha, com a forja."],
          en: ["The short bow and the first beast staff are in the village shop. The better ones are made, or found where bows and rods already fell.", "Whoever was already on Tempest or Metamorphosis gets the right version of the weapon they had, with its forge."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-spellcraft",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Crie as suas magias", en: "Make your spells" },
    groups: [
      {
        title: { pt: "Magias", en: "Spells" },
        lines: {
          pt: ["As três primeiras magias de cada caminho vêm prontas, e a Vita também. As outras cinco você cria com o que os monstros deixam, na cidade.", "Quanto maior o nível da magia, maior a lista: a do nível 5 é simples, a do nível 16 pede ingredientes raros e uma Voz Antiga, de chefe.", "Com pressa? Dá para comprar pronta, por muito mais ouro. Tudo em Magias (K).", "Quem já jogava mantém as magias do caminho em uso e as que receberam pontos. Trocar de caminho ou de classe não apaga nada."],
          en: ["The first three spells of each trail come ready, and so does Vita. The other five you make with what monsters leave, in a city.", "The higher the spell, the longer the list: the one of level 5 is simple, the one of level 16 asks for rare ingredients and an Old Voice, from a boss.", "In a hurry? They can be bought ready, for far more gold. All in Spells (K).", "Whoever was already playing keeps the spells of the trail in use and those with points in them. Changing trail or calling erases nothing."],
        },
      },
      {
        title: { pt: "Curandeiro", en: "Healer" },
        lines: {
          pt: ["Luz: cada cura dá uma marca, e com 5 a próxima vale 60% mais. As curas valem mais nos amigos do que em você.", "Proteção: as bênçãos duram mais no grupo. Sozinho, elas valem a metade em você.", "Julgamento: três acertos no mesmo alvo chamam um raio de luz que fere muito."],
          en: ["Light: each heal gives a mark, and with 5 the next is worth 60% more. Heals are worth more on friends than on you.", "Protection: blessings last longer on the party. Alone, they are worth half on you.", "Judgement: three hits on the same target call down a beam that wounds deeply."],
        },
      },
      {
        title: { pt: "Berserker", en: "Berserker" },
        lines: {
          pt: ["Usa couro, como o Arqueiro, e tem a mesma defesa baixa. Placa agora é só do Guardião.", "Em troca, bate 10% mais forte.", "Quem vestia placa recebe a peça de couro equivalente, com a forja. O treino de Placa passou para Couro."],
          en: ["Wears leather, as the Archer does, with the same low defence. Plate is now only for the Guardian.", "In return, it hits 10% harder.", "Whoever wore plate gets the matching piece of leather, with its forge. What was learned in Plate went to Leather."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-ways",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Cada caminho, um jeito de lutar", en: "Each trail, a way to fight" },
    groups: [
      {
        title: { pt: "Guardião", en: "Guardian" },
        lines: {
          pt: ["Escudo: o escudo é a arma. Titan agora arremessa o escudo, que salta entre três. O que você bloqueia volta em quem bateu.", "Espada: o Guardião pode usar espadas. Cada golpe deixa você mais firme, e com 5 marcas a próxima magia protege o grupo.", "Clava: três golpes abalam o alvo, que fica atordoado e sofre mais. Lança virou Fenda, que atordoa a fila inteira.", "Clavas agora atordoam de verdade nos golpes comuns, menos no caminho do Escudo."],
          en: ["Shield: the shield is the weapon. Titan now throws the shield, which leaps between three. What you block goes back to whoever struck.", "Sword: the Guardian may use swords. Each blow makes you firmer, and with 5 marks the next spell guards the party.", "Club: three blows stagger the target, which is stunned and takes more. Lança became Fenda, which stuns the whole line.", "Clubs now truly stun with plain blows, except on the trail of the Shield."],
        },
      },
      {
        title: { pt: "Berserker", en: "Berserker" },
        lines: {
          pt: ["Machado: quanto menos vida, mais forte. Quem sangra sofre mais.", "Espadão: a espada nas duas mãos. Três magias diferentes em seguida e a quarta é o remate, 70% mais forte. Machado, a magia, virou Gume.", "Duas Armas: cada golpe acerta duas vezes, e a fúria cresce até explodir por 5 segundos."],
          en: ["Axe: the less health, the stronger. Whoever bleeds takes more.", "Greatsword: the sword in both hands. Three different spells in a row and the fourth is the finisher, 70% stronger. The spell Machado became Gume.", "Two Weapons: each blow lands twice, and fury grows until it bursts for 5 seconds."],
        },
      },
      {
        title: { pt: "Elementalista", en: "Elementalist" },
        lines: {
          pt: ["Raio: cada golpe deixa uma carga. Na terceira ela descarrega e salta entre os monstros da luta, cada salto mais forte.", "Fogo: quem morre queimando explode e passa o fogo.", "Gelo: quatro magias congelam o alvo, e congelado ele sofre 40% mais."],
          en: ["Lightning: each blow leaves a charge. At the third it goes off and leaps between the monsters of the fight, each leap stronger.", "Fire: whoever dies burning blows up and passes the fire on.", "Ice: four spells freeze the target, and frozen it takes 40% more."],
        },
      },
      {
        title: { pt: "Equilíbrio", en: "Balance" },
        lines: {
          pt: ["Roubar vida tem limite: até 8% da vida por turno. Antes quem roubava vida quase não morria.", "Bichos e fantasmas invocados têm menos vida e batem menos. O Curandeiro apanha mais e a sua área sagrada cura menos.", "Venenos da Maldição e do Assassino estão mais fortes.", "Os caminhos do Guardião e do Berserker pedem a arma certa: veja em Magias (K). A loja da vila vende a Espada de Ferro."],
          en: ["Stealing health has a limit: up to 8% of the health each turn. Before, whoever stole health hardly ever died.", "Summoned beasts and ghosts have less health and hit softer. The Healer takes more, and its holy ground heals less.", "The poisons of the Curse and the Assassin are stronger.", "The trails of the Guardian and the Berserker ask for the right weapon: see Spells (K). The shop of the village sells the Iron Sword."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-timing",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "A hora certa de se curar", en: "The right time to heal" },
    groups: [
      {
        title: { pt: "Cura", en: "Healing" },
        lines: {
          pt: ["Vita agora espera 10 segundos e cura mais de uma vez. Gaste cedo demais e ela falta na hora ruim.", "Curandeiro e Naturalista vivem de curar: neles a espera continua em 6 segundos.", "Quanto melhor a poção, antes se bebe a próxima: 4 segundos na simples, 3,5 na forte, 3 na suprema, 2,5 no elixir e 2 no néctar.", "Urso e Quimera, do Naturalista, não curam mais. Seguem dando força e resistência."],
          en: ["Vita now takes 10 seconds to come back and heals more at once. Spend it too soon and it is missing when it matters.", "Healer and Naturalist live by healing: for them the wait is still 6 seconds.", "The better the potion, the sooner the next one: 4 seconds for the plain, 3.5 strong, 3 great, 2.5 elixir and 2 nectar.", "Bear and Chimera, of the Naturalist, no longer heal. They still give strength and toughness."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-harder",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Mais perigo, e poções que importam", en: "More danger, and potions that matter" },
    groups: [
      {
        title: { pt: "Luta", en: "Fighting" },
        lines: {
          pt: ["Os monstros batem mais forte, sobretudo nos primeiros níveis e nos reinos. Ficar parado só atacando já não basta.", "Leve um de cada vez, saia do chão vermelho, use as magias e fuja antes de ser tarde.", "Fora da cidade a vida volta bem devagar: uns doze minutos do zero ao cheio.", "Vita cura de verdade só em magos e curandeiros. Nas outras classes ajuda até o nível 8. As curas próprias dessas classes ficaram menores."],
          en: ["Monsters hit harder, above all in the first levels and in the realms. Standing there and swinging is no longer enough.", "Take them one at a time, step out of the red ground, use your spells and run before it is too late.", "Out of town health comes back very slowly: some twelve minutes from nothing to full.", "Vita truly heals only mages and healers. For the other callings it helps until level 8. The heals of those callings are smaller too."],
        },
      },
      {
        title: { pt: "Poções e Alquimia", en: "Potions and Alchemy" },
        lines: {
          pt: ["Alquimia é uma profissão nova. São cinco forças de poção, e a cidade só vende a mais simples.", "As outras você faz com plantas e com o que os monstros deixam. Fale com Lívia, na Vila Segura, e toque em Fazer poções.", "Quem já tinha Encantamento começa a Alquimia no mesmo nível."],
          en: ["Alchemy is a new craft. There are five strengths of potion, and the town only sells the plainest.", "The others you make from plants and from what monsters leave. Talk to Livia, in the Safe Village, and tap Brew potions.", "Whoever had Enchanting starts Alchemy at the same level."],
        },
      },
      {
        title: { pt: "Atacar", en: "Attacking" },
        lines: {
          pt: ["O botão grande do celular agora ataca o monstro mais perto e continua nele. Para trocar de alvo há um botão separado.", "Também ficou mais fácil acertar um monstro com o dedo. No computador, Espaço ataca o mais perto.", "Corrigido: no celular, o botão Falar abria a conversa e ela fechava na hora."],
          en: ["The big button of the phone now attacks the closest monster and stays on it. A separate button goes to the next.", "It is also easier to hit a monster with a finger. On a computer, Space attacks the closest.", "Fixed: on the phone, the Talk button opened the talk and it closed at once."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-hand",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Celular deitado, com o mesmo mundo 3D", en: "The phone on its side, with the same 3D world" },
    groups: [
      {
        title: { pt: "No celular", en: "On a phone" },
        lines: {
          pt: ["Vire o celular de lado: o mundo ocupa a tela toda.", "O polegar esquerdo anda, também em diagonal. O direito ataca, lança magias e bebe poções.", "O botão grande muda com o momento: atacar, trocar de alvo, falar, esfolar ou coletar.", "Toque no chão para andar até lá, ou em um monstro para atacar. Com dois dedos, aproxime ou afaste.", "Segure uma magia para ler o que ela faz e trocar de lugar com outra.", "O visual agora é o 3D do computador. Se o celular ficar lento, o jogo baixa a qualidade sozinho. Em Menu, Ajustes, dá para voltar ao clássico."],
          en: ["Turn the phone on its side: the world fills the whole screen.", "The left thumb walks, askew too. The right one strikes, casts and drinks potions.", "The big button changes with the moment: attack, next target, talk, skin or gather.", "Tap the ground to walk there, or a monster to attack it. With two fingers, move closer or farther.", "Hold a spell to read what it does and swap it with another.", "The look is now the 3D one of the computer. If the phone gets slow, the game lowers the quality by itself. Menu, Settings, brings back the classic one."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-keeps",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Masmorras grandes, com menu próprio", en: "Large dungeons, with a menu of their own" },
    groups: [
      {
        title: { pt: "O menu", en: "The menu" },
        lines: {
          pt: ["Aperte P, ou diga \"masmorras\". No celular, fica em Menu.", "Cada masmorra mostra o mapa, os golpes do chefe e os prêmios para a sua classe.", "Escolha o grau e entre direto de lá, de onde estiver, se tiver a chave. Sem a chave, o menu diz de quem ela cai."],
          en: ["Press P, or say \"dungeons\". On a phone it is in the Menu.", "Each dungeon shows its map, what its boss does and the rewards for your calling.", "Pick the grade and go in from there, wherever you are, if you have the key. Without it, the menu tells who drops it."],
        },
      },
      {
        title: { pt: "As masmorras", en: "The dungeons" },
        lines: {
          pt: ["As dez ficaram grandes: oito salas, 17 guardas, dois campeões e o chefe. Antes eram três salas e oito guardas.", "O baú paga 50% mais ouro e materiais, o dobro de poções e uma peça a mais.", "O tempo da peça extra subiu para 12 minutos sozinho e 15 em grupo.", "Os graus agora acompanham os reinos até o nível 100. Antes, os mais altos ficavam impossíveis."],
          en: ["All ten are large now: eight halls, 17 guards, two champions and the boss. They used to be three rooms and eight guards.", "The chest pays 50% more gold and materials, twice the potions and one more piece.", "The time for the extra piece is now 12 minutes alone and 15 in a group.", "The grades now keep pace with the realms up to level 100. The highest used to be impossible."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-hundred",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Até o nível 100", en: "Up to level 100" },
    groups: [
      {
        title: { pt: "Sete reinos depois da Beira do Mundo", en: "Seven realms past the Brink" },
        lines: {
          pt: ["O nível máximo agora é 100. Cada reino cobre dez níveis e se chega de barco, falando com o capitão.", "31 a 40: O Rascunho. 41 a 50: O Corpo. 51 a 60: As Engrenagens. 61 a 70: O Mar de Cima.", "71 a 80: A Mata que Caça. 81 a 90: O Tribunal das Cinzas. 91 a 100: O Silêncio.", "Cada um tem uma cidade, três terras, um subterrâneo, 11 criaturas, um chefe de mundo e duas missões."],
          en: ["The highest level is now 100. Each realm covers ten levels and is reached by ship, through the captain.", "31 to 40: The Draft. 41 to 50: The Body. 51 to 60: The Works. 61 to 70: The Upper Sea.", "71 to 80: The Hunting Wood. 81 to 90: The Court of Ashes. 91 to 100: The Silence.", "Each has a city, three lands, a hall below, 11 creatures, a world boss and two quests."],
        },
      },
      {
        title: { pt: "Equipamento", en: "Gear" },
        lines: {
          pt: ["Dois conjuntos completos por reino, para todas as classes: 308 peças novas.", "Cada peça cai de uma criatura só. Procure o nome dela na aba Itens.", "As armas e armaduras mais finas têm um bônus do reino.", "Dois degraus novos de coleta e oficina, e poções maiores para vidas maiores."],
          en: ["Two whole wardrobes in each realm, for every calling: 308 new pieces.", "Each piece falls from a single creature. Look for its name in the Items tab.", "The finer weapons and armours carry a gift of their realm.", "Two new steps of gathering and workshop, and larger potions for larger lives."],
        },
      },
      {
        title: { pt: "Magias e habilidades", en: "Spells and skills" },
        lines: {
          pt: ["As magias da trilha agora vão até o grau 10. Os graus 6 a 10 abrem nos níveis 33, 43, 53, 63 e 73.", "As magias que você escreveu podem ser reescritas sete vezes, uma com o ingrediente de cada reino.", "Despertares: do nível 40 em diante, a cada dez níveis, escolha um de três. Fica em Habilidades, Atributos.", "Cada atributo passa de 15 e chega a 25 no nível 80."],
          en: ["The spells of the trail now go up to rank 10. Ranks 6 to 10 open at levels 33, 43, 53, 63 and 73.", "The spells you wrote can be written again seven times, once with the ingredient of each realm.", "Awakenings: from level 40 on, every ten levels, choose one of three. They are in Skills, Attributes.", "Each attribute goes past 15 and reaches 25 at level 80."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-fifth",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "A Quinta Ilha", en: "The Fifth Isle" },
    groups: [
      {
        title: { pt: "Uma ilha que voltou", en: "An isle that came back" },
        lines: {
          pt: ["Do nível 25 ao 30: fale com o capitão em qualquer cais e navegue para a Quinta Ilha. São uma cidade e cinco terras.", "Na Beira do Mundo mora o quinto chefe de mundo. Ele volta a cada 6 horas.", "Varga, a primeira que voltou, tem três missões."],
          en: ["From level 25 to 30: talk to the captain at any pier and sail to the Fifth Isle. It has one city and five lands.", "The fifth world boss lives at the Brink. He comes back every 6 hours.", "Varga, the first who came back, has three quests."],
        },
      },
      {
        title: { pt: "Quatro mundos embaixo da terra", en: "Four worlds under the ground" },
        lines: {
          pt: ["Colmeia Dourada, nível 7 a 10: a escada fica na Floresta dos Lobos.", "Cisterna dos Espelhos, nível 10 a 13: a escada fica no Oásis Verde.", "Veias de Magma, nível 16 a 19: a escada fica na Cratera.", "Fossa sem Fundo, nível 22 a 26: a escada fica no Cemitério de Navios.", "Cada uma tem três criaturas novas, um chefe no fim e uma missão."],
          en: ["The Golden Hive, level 7 to 10: the stairs are in the Wolf Forest.", "The Cistern of Mirrors, level 10 to 13: the stairs are in the Green Oasis.", "The Veins of Magma, level 16 to 19: the stairs are in the Crater.", "The Bottomless Trench, level 22 to 26: the stairs are in the Graveyard of Ships.", "Each has three new creatures, a boss at the end and a quest."],
        },
      },
      {
        title: { pt: "Magias que você escreve", en: "Spells that you write" },
        lines: {
          pt: ["Cada classe tem três magias só dela, nos níveis 12, 20 e 28. Ninguém vende: junte os ingredientes e escreva na cidade.", "Os ingredientes só caem para quem ainda precisa deles. O livro, em Habilidades (K), diz quem carrega cada um. Para lançar: F10 ou N.", "As quatro magias caras do Elias agora têm uma versão diferente em cada classe. Quem já comprou recebe a sua.", "O livro também mostra onde começam as três magias de missão."],
          en: ["Each calling has three spells of its own, at levels 12, 20 and 28. Nobody sells them: gather the ingredients and write them in the city.", "The ingredients only fall for whoever still needs them. The book, in Skills (K), tells who carries each. To cast: F10 or N.", "The four dear spells of Elias now have a different version for each calling. Whoever bought one already gets theirs.", "The book also shows where the three spells of quests begin."],
        },
      },
      {
        title: { pt: "Itens", en: "Items" },
        lines: {
          pt: ["Revisão de todos os itens, nível por nível. Faltava arma entre o 14 e o 20, e armadura entre o 12 e o 20 e depois do 27.", "Entraram as armas da Veia (nível 17), três conjuntos no 16 e três no 30.", "Cada criatura nova deixa uma peça que só ela tem."],
          en: ["All items were gone over, level by level. Weapons were missing between 14 and 20, and armour between 12 and 20 and past 27.", "New: the weapons of the Vein (level 17), three sets at 16 and three at 30.", "Each new creature leaves a piece that only it has."],
        },
      },
    ],
  },
  {
    id: "2026-12-28-grades",
    date: { pt: "28 de dezembro de 2026", en: "December 28, 2026" },
    title: { pt: "Masmorras sem limite", en: "Dungeons without a limit" },
    groups: [
      {
        title: { pt: "Graus", en: "Grades" },
        lines: {
          pt: ["Depois de vencer uma masmorra, escolha o grau antes de entrar. Cada grau põe os monstros 2 níveis acima, e não há último.", "Do grau 2 em diante, uma regra do dia muda a luta. No 5 são duas, no 9 são três.", "O baú cresce com o grau, e as peças acompanham o nível dos monstros. Vencer dentro do tempo dá uma peça a mais.", "O grau conta com 100% da masmorra vencida. Na metade do tempo, conta como o grau seguinte.", "O tesouro de cada masmorra fica 5% mais forte a cada grau que você venceu nela, até dobrar."],
          en: ["Once a dungeon is beaten, pick the grade before you go in. Each grade puts its monsters 2 levels up, and there is no last one.", "From grade 2 on, a rule of the day changes the fight. At 5 there are two, at 9 three.", "The chest grows with the grade, and its pieces follow the level of the monsters. Winning in time gives one piece more.", "The grade counts with 100% of the dungeon beaten. In half the time, it counts as the next one.", "The treasure of each dungeon grows 5% stronger with every grade you have won there, until it doubles."],
        },
      },
      {
        title: { pt: "Chefes", en: "Bosses" },
        lines: {
          pt: ["Todo chefe agora tem momentos próprios, com 70% e com 35% da vida. Um aviso na tela diz o que fazer.", "Quebre a carapaça, interrompa o canto, derrube os servos: quem acerta deixa o chefe exposto, sofrendo 40% mais.", "Na tempestade, corra para a luz verde."],
          en: ["Every boss now has moments of its own, at 70% and at 35% of its health. A sign on the screen says what to do.", "Break the crust, interrupt the chant, bring the servants down: get it right and the boss stands exposed, taking 40% more.", "In the storm, run to the green light."],
        },
      },
      {
        title: { pt: "Combo no ritmo", en: "The chain on the beat" },
        lines: {
          pt: ["Lance a próxima magia quando a luz chegar na parte dourada: o combo sobe, e o dano também.", "Na décima vem o Clímax: 60% mais dano.", "Falar o nome da magia sempre acerta o ritmo, vale dois passos e dá mais 10% de dano. Apertar a tecla sem parar não funciona."],
          en: ["Cast the next spell when the light reaches the golden part: the chain grows, and so does the damage.", "The tenth is the Climax: 60% more damage.", "Saying the name of a spell is always on the beat, counts for two and gives 10% more damage. Hammering the key does not work."],
        },
      },
      {
        title: { pt: "Aura e asas", en: "Aura and wings" },
        lines: {
          pt: ["Some os seus recordes de grau: com 10 nasce uma aura, com 45 nascem asas, e elas mudam até 130. Seus amigos veem."],
          en: ["Add up your best grades: at 10 an aura appears, at 45 wings do, and they change up to 130. Your friends see them."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-hundred",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Maestria até o nível 100", en: "Mastery up to level 100" },
    groups: [
      {
        title: { pt: "Um caminho longo, com prêmio no meio", en: "A long road, with prizes on the way" },
        lines: {
          pt: ["Armas e armaduras agora vão até o nível 100. O que você já treinou continua valendo.", "Níveis 40, 60 e 80: os dois bônus que antes você tinha de escolher passam a valer juntos.", "Nível 50: um bônus novo. Na arma, Eco: a magia às vezes sai sem espera e sem mana. Na armadura, Fôlego: abaixo de 30% da vida, ela cura você na hora, uma vez por minuto. Ou siga mais fundo na sua trilha.", "Nível 100: o bônus do nível 50 vale metade a mais.", "Níveis 50 e 100 da arma dão os títulos de Mestre e Lenda.", "Quem domina uma arma ou armadura aprende as outras até duas vezes mais rápido."],
          en: ["Weapons and armour now go up to level 100. What you have trained still counts.", "Levels 40, 60 and 80: the two gifts you used to choose between now work together.", "Level 50: a new gift. On the weapon, Echo: now and then a spell costs no wait and no mana. On the armour, Breath: below 30% health it heals you at once, once a minute. Or go further down your own trail.", "Level 100: the gift of level 50 is worth half as much again.", "Levels 50 and 100 of a weapon bring the titles of Master and Legend.", "Whoever masters one weapon or armour learns the others up to twice as fast."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-wilds2",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "As outras ilhas reagem a você", en: "The other isles answer to you" },
    groups: [
      {
        title: { pt: "Monstros", en: "Monsters" },
        lines: {
          pt: ["Fora do Vale, os monstros acordam mais fortes conforme o seu nível, até 8 níveis acima do que eram. O número sobre a cabeça já mostra a força que terão.", "Eles atacam de mais longe, e pagam mais ouro e experiência.", "Em grupo, vale o nível do mais fraco por perto. Masmorras e chefes de mundo não mudam."],
          en: ["Beyond the Vale, monsters wake stronger as your level grows, up to 8 levels above what they were. The number over their heads already shows how strong they will be.", "They attack from further away, and pay more gold and experience.", "In a party, the level of the weakest nearby counts. Dungeons and world bosses do not change."],
        },
      },
      {
        title: { pt: "Pirâmide do Touro", en: "The Bull Pyramid" },
        lines: {
          pt: ["A seta e o objetivo agora explicam que uma alavanca precisa do óleo da Zara, em Miragem, antes de levar você à porta.", "Alavanca fora da ordem volta sozinha, e as certas ficam abaixadas. O objetivo mostra a pista do livro e quantas já estão certas."],
          en: ["The arrow and the goal now tell that one lever needs oil from Zara, in Mirage, before leading you to the door.", "A lever out of order springs back, and the right ones stay down. The goal shows the clue of the book and how many are right."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-horizon",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Dez masmorras e motivos para voltar", en: "Ten dungeons, and reasons to come back" },
    groups: [
      {
        title: { pt: "Masmorras novas", en: "New dungeons" },
        lines: {
          pt: ["Oito masmorras novas, somando dez, espalhadas pelas quatro ilhas. Sozinho: níveis 6, 17, 23 e 28. Em grupo: níveis 15, 20, 26 e 30.", "Cada uma tem chave, monstros, chefe e um tesouro que só existe nela. A chave leva direto para lá.", "O tesouro sai às vezes do baú dourado, que você ganha vencendo 100% da masmorra."],
          en: ["Eight new dungeons, ten in all, spread over the four isles. Alone: levels 6, 17, 23 and 28. In a party: levels 15, 20, 26 and 30.", "Each has its key, its monsters, its lord and a treasure found nowhere else. The key takes you straight there.", "The treasure is sometimes in the golden chest, which you earn by beating 100% of the dungeon."],
        },
      },
      {
        title: { pt: "Chefes de mundo e campeões", en: "World bosses and champions" },
        lines: {
          pt: ["Quatro chefes enormes, um em cada ilha. Quando um cai, dorme de 2 a 5 horas, e o mapa mostra quanto falta.", "Mate 12 criaturas do mesmo tipo em pouco tempo e um campeão dourado aparece no lugar."],
          en: ["Four huge bosses, one on each isle. When one falls it sleeps for 2 to 5 hours, and the map shows how long is left.", "Kill 12 creatures of one kind in a short while and a golden champion comes in their place."],
        },
      },
      {
        title: { pt: "Achados raros", en: "Rare finds" },
        lines: {
          pt: ["Item raro agora cai com um pilar de luz, som e um cartão na tela. Os mais raros são contados aos seus amigos.", "Qualquer criatura, de vez em quando, carrega uma chave ou o anel da sua trilha."],
          en: ["A rare item now falls with a pillar of light, a sound and a card on the screen. Your friends hear of the rarest.", "Any creature may, once in a while, carry a key or the ring of your trail."],
        },
      },
      {
        title: { pt: "Gêmeo", en: "Gêmeo" },
        lines: {
          pt: ["O reflexo da magia Gêmeo fica 3 minutos, ou até cair. A linha azul sob a vida dele mostra o tempo."],
          en: ["The reflection of the spell Gêmeo stays 3 minutes, or until it falls. The blue line under its health shows the time."],
        },
      },
      {
        title: { pt: "Todo dia", en: "Every day" },
        lines: {
          pt: ["Três tarefas por dia, na Jornada (J), aba Caça. As três dão uma chave de masmorra. Se você faltar, até dois dias ficam guardados.", "Tempo longe do jogo vira descanso: as próximas criaturas dão metade a mais de experiência.", "Sob o objetivo aparece o ritmo da caçada: experiência e ouro por hora, e quanto falta para o próximo nível. O que está quase pronto pulsa."],
          en: ["Three tasks a day, in the Journey (J), Hunt tab. All three bring a dungeon key. If you miss a day, up to two are kept.", "Time away from the game becomes rest: the next creatures give half as much experience again.", "Under the goal you see the pace of the hunt: experience and gold by the hour, and how long to the next level. What is almost done pulses."],
        },
      },
      {
        title: { pt: "O que os outros veem", en: "What others see" },
        lines: {
          pt: ["A arma forjada ganha runas acesas, uma para cada nível da forja, e muda de cor até o +8.", "Feitos dão títulos sob o seu nome. Escolha o seu na Jornada, aba Crônicas."],
          en: ["A forged weapon gets glowing runes, one for each step of the forge, and changes colour up to +8.", "Deeds bring titles under your name. Choose yours in the Journey, Chronicles tab."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-ways",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Cada um joga do seu jeito", en: "Everybody plays their own way" },
    groups: [
      {
        title: { pt: "Caçador e Assassino", en: "Hunter and Assassin" },
        lines: {
          pt: ["Cada trilha tem uma regra própria, com marcas sob o seu nome.", "Precisão: mire parado e solte um tiro enorme. Armadilha: prenda e castigue quem está preso. Tempestade: cada flecha acelera a próxima, até atirar em três.", "Veneno: empilhe doses, e quem morre passa o veneno adiante. Sombra: golpes de emboscada, e matar arma outra. Lâminas: suba o ritmo e ganhe magia de graça."],
          en: ["Each trail has a rule of its own, with marks under your name.", "Precision: aim standing still and let go one huge shot. Trap: catch them and punish whoever is caught. Storm: each arrow speeds up the next, until you shoot at three.", "Poison: pile up doses, and whoever dies passes them on. Shadow: ambushes, and a kill readies another. Blades: raise the rhythm and earn a free spell."],
        },
      },
      {
        title: { pt: "Armas", en: "Weapons" },
        lines: {
          pt: ["Cada tipo de arma tem o seu jeito. Adaga: muito rápida, com muitos críticos. Arco: de muito longe, fraco à queima-roupa. Lança: lenta, atravessa quem está atrás. Machado: pega quem está ao lado.", "Acerto crítico é novo: 70% mais dano, em laranja."],
          en: ["Each kind of weapon has its own hand. Dagger: very quick, with many criticals. Bow: from far away, weak at arm's length. Spear: slow, goes through to whoever is behind. Axe: catches whoever is beside.", "Critical hits are new: 70% more damage, in orange."],
        },
      },
      {
        title: { pt: "Atributos, para todas as classes", en: "Attributes, for every calling" },
        lines: {
          pt: ["Você ganha um ponto por nível, contando os que já subiu, para pôr em Força, Destreza, Mira, Mente ou Vigor.", "Em Habilidades (K), Atributos, escolha um estilo pronto ou monte o seu: ataque rápido, golpe forte, só magias ou resistente. Mudar é grátis fora de luta."],
          en: ["You get one point for each level, counting those you already have, to put in Strength, Dexterity, Aim, Mind or Grit.", "In Skills (K), Attributes, pick a ready style or build your own: quick strikes, heavy blow, all spells or steady. Changing is free outside a fight."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-world-tales",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "O mundo fala, e você esfola", en: "The world speaks, and you skin" },
    groups: [
      {
        title: { pt: "O mundo", en: "The world" },
        lines: {
          pt: ["Uma folha flutua sobre toda pedra, livro ou parede que você ainda não leu, e uma faísca azul sobre alavancas, sinos e altares.", "Aperte Espaço para ler. A página abre inteira e explica o que aquilo quer dizer. A primeira leitura dá XP.", "Na primeira visita, cada lugar conta o que é e por que ficou assim.", "Em Jornada, Crônicas, você vê o que já leu e onde ainda falta ler."],
          en: ["A sheet floats over every stone, book or wall you have not read yet, and a blue spark over levers, bells and altars.", "Press Space to read. The page opens whole and tells what it means. The first reading gives XP.", "On the first visit, each place tells what it is and why it became like that.", "In Journey, Chronicles, you see what you have read and where there is still something to read."],
        },
      },
      {
        title: { pt: "Esfolar", en: "Skinning" },
        lines: {
          pt: ["O corpo do animal fica no chão por 1 minuto. Clique nele ou aperte Espaço para tirar a pele.", "A pele agora só sai na faca, e sempre sai pelo menos uma. Em grupo, fica com quem esfolar primeiro."],
          en: ["The body of the animal lies there for 1 minute. Click it or press Space to take the hide.", "Hides now only come by the knife, and there is always at least one. In a party, whoever skins first has it."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-goals-keys",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Mais objetivos, e chaves que levam até a masmorra", en: "More goals, and keys that take you there" },
    groups: [
      {
        title: { pt: "Objetivos", en: "Goals" },
        lines: {
          pt: ["O quadro de objetivo tem setas: passe por tudo o que dá para fazer agora. A seta do chão acompanha a missão que você escolher."],
          en: ["The goal card has arrows: look through everything there is to do now. The arrow on the ground goes with the quest you pick."],
        },
      },
      {
        title: { pt: "Chaves de masmorra", en: "Dungeon keys" },
        lines: {
          pt: ["Use a chave na bolsa ou no quadro de objetivo e vá direto para a masmorra, de qualquer lugar. Na saída você volta para onde estava.", "No Labirinto, o seu grupo pode entrar de onde estiver, em até 25 segundos.", "As chaves caem cerca de duas vezes mais."],
          en: ["Use the key from the bag or from the goal card and go straight to the dungeon, from anywhere. On the way out you are back where you were.", "In the Maze, your party may follow from wherever they are, within 25 seconds.", "Keys fall about twice as often."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-wand-mana",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "O tiro da varinha treina magia", en: "Wand shots teach magic" },
    groups: [
      {
        title: { pt: "Varinhas e cajados", en: "Wands and rods" },
        lines: {
          pt: ["Cada tiro gasta um pouco de mana, e a mana gasta sobe o seu nível de magia. As mais fortes gastam mais: de 1 a 5.", "Sem mana sai só uma faísca fraca, que não treina."],
          en: ["Each shot spends a little mana, and the mana spent raises your magic level. Stronger ones spend more: from 1 to 5.", "Without mana only a weak spark comes out, and it teaches nothing."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-armed-hand",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "A arma na mão conta", en: "The weapon in hand counts" },
    groups: [
      {
        title: { pt: "Ataque básico", en: "Plain attack" },
        lines: {
          pt: ["Nos primeiros níveis o golpe dava quase o mesmo com ou sem arma. Agora é como no Tibia: quem manda é a arma, e o golpe cai entre o mínimo e o máximo dela.", "Trocar por uma varinha, arco ou espada melhor aparece na hora no número.", "Espada, machado, clava, arco, lança e adaga crescem com a skill: cada nível dá 2% de golpe, o dobro de antes.", "Varinhas e cajados têm dano próprio, que não depende de skill, e deixam as magias mais fortes.", "Sem arma só sobra o soco: fraco e só de perto."],
          en: ["In the first levels a blow was almost the same with or without a weapon. Now it goes as in Tibia: the weapon has the last word, and the blow falls between its least and its most.", "A better wand, bow or sword shows in the number at once.", "Swords, axes, clubs, bows, spears and daggers grow with the skill: each level gives 2% of blow, twice as before.", "Wands and rods have damage of their own, which no skill changes, and make spells stronger.", "Without a weapon there are only the fists: weak, and only from close by."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-trail-tree",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Uma árvore para cada trilha", en: "A tree for every trail" },
    groups: [
      {
        title: { pt: "Maestrias", en: "Masteries" },
        lines: {
          pt: ["Os bônus das maestrias agora vêm da sua trilha de magias. São 24 árvores: a da Praga fala de veneno, a da Proteção de bênçãos, a da Invocação de feras.", "Cada trilha guarda as próprias escolhas. As antigas saíram: escolha de novo, de graça.", "O quadro só mostra as armas e armaduras que a sua classe usa."],
          en: ["The gifts of the masteries now come from your trail of spells. There are 24 trees: Plague's speaks of venom, Protection's of blessings, Summoning's of beasts.", "Every trail keeps its own choices. The old ones are gone: choose again, for free.", "The board only shows the weapons and armour your calling uses."],
        },
      },
      {
        title: { pt: "Itens", en: "Items" },
        lines: {
          pt: ["24 anéis novos, um para cada trilha. Cada um cai de um monstro: o Apito das Feras, do Invocador, cai dos lobos.", "As grandes armas, da Ancestral em diante, seguem a sua trilha e dão metade desses bônus."],
          en: ["24 new rings, one for each trail. Each falls from one creature: the Beast Whistle, for the Summoner, falls from wolves.", "The great weapons, from Ancient on, follow your trail and give half of the same gifts."],
        },
      },
      {
        title: { pt: "Invocações", en: "Summons" },
        lines: {
          pt: ["Aliado invocado agora fica com você até morrer. Não existe mais tempo: a barra em cima dele é a vida.", "Cabem 4 aliados ao mesmo tempo. Os monstros também batem neles, e fora da luta eles se recuperam. Chamar de novo traz os mesmos inteiros.", "Eles saltam na presa quando atacam, e o dano deles aparece em verde-água. O seu continua vermelho.", "Presa, a primeira magia do Invocador, chama um lobo se você estiver sem feras, e a primeira mordida de cada fera vale por duas. O alvo marcado mostra uma pata.", "Presa, Corvos e Manada ficam mais fortes com cada fera ao lado. Vita também cura as feras.", "Lamento, Assombro e Nexus ficam mais fortes com cada fantasma do Espectro."],
          en: ["An ally you call now stays with you until it dies. There is no more clock: the bar over it is its health.", "There is room for 4 allies at once. Monsters strike them too, and out of a fight they recover. Called again, the same ones come back whole.", "They leap at the prey when they strike, and their damage shows in teal. Yours is still red.", "Presa, the Summoner's first spell, calls a wolf if you have no beasts, and the first bite of each beast counts twice. The marked target shows a paw.", "Presa, Corvos and Manada grow stronger with every beast beside you. Vita heals the beasts as well.", "Lamento, Assombro and Nexus grow stronger with every ghost of the Specter."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-blessings",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Bênçãos longas e loot dividido", en: "Long blessings and shared loot" },
    groups: [
      {
        title: { pt: "Curandeiro", en: "Healer" },
        lines: {
          pt: ["Bênçãos de verdade: Selo dá 20% mais dano e Égide 20% menos dano ao grupo todo por 1 minuto. Fênix faz a vida voltar por 30 segundos.", "Cada ponto na magia deixa a bênção mais longa: no grau 5, Selo e Égide duram 3 minutos.", "As curtas e fortes também duram mais, e crescem com os pontos: Barreira, Convicção, Bálsamo, Pureza e Amparo.", "As bênçãos atravessam portas, viagens e o fim da luta. Só a morte tira.", "Cada bênção tem a sua luz em volta de quem está com ela, e todos veem: laranja é força, azul é defesa, verde é vida."],
          en: ["True blessings: Seal gives the whole party 20% more damage and Aegis 20% less damage taken for 1 minute. Phoenix brings health back for 30 seconds.", "Each point in the spell makes the blessing longer: at rank 5, Seal and Aegis last 3 minutes.", "The short, strong ones last longer too, and grow with the points: Barrier, Conviction, Balm, Purity and Shelter.", "Blessings live through doors, journeys and the end of a fight. Only death takes them.", "Every blessing has its own light around whoever wears it, and everybody sees it: orange is strength, blue defence, green life."],
        },
      },
      {
        title: { pt: "Loot em grupo", en: "Loot in a party" },
        lines: {
          pt: ["O loot de cada monstro é um só, dividido entre quem do grupo está a até 10 passos. Ouro e poções vão metade para cada um.", "De um item único, um pega este, o outro pega o próximo. Equipamento, poções e materiais têm vez separada.", "O narrador mostra o que cada um recebeu."],
          en: ["What a monster leaves is there once, shared among the party within 10 steps. Gold and potions are split evenly.", "Of a single item, one takes this and the other takes the next. Gear, potions and materials each have their own turns.", "The narrator tells what each one got."],
        },
      },
      {
        title: { pt: "Consertos", en: "Fixes" },
        lines: {
          pt: ["O personagem mostra o capacete que você está usando, em qualquer classe: elmo, capuz, chapéu ou gorro de couro.", "No escuro das cavernas os monstros não têm mais olhos soltos flutuando, e o nível deles aparece.", "Na Bolsa, a descrição do item não fica mais espremida nem esconde os outros itens."],
          en: ["The character shows the headgear you wear, in any calling: helmet, hood, hat or leather cap.", "In the dark of the caves monsters no longer have loose eyes floating about, and their level shows.", "In the Bag, what is told of an item is no longer squeezed and no longer hides the others."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-whole-page",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "O mundo na tela inteira", en: "The world on the whole page" },
    groups: [
      {
        title: { pt: "Tela do computador", en: "The computer screen" },
        lines: {
          pt: ["O mapa ocupa a tela toda, e os painéis ficam nos cantos, com cores novas.", "A Bolsa e o equipamento abrem e fecham com V. A voz fica no botão Voz, embaixo à esquerda.", "As magias são quadradinhos. Passe o mouse para ver o que cada uma faz; o botão direito abre a página dela.", "A cor da borda diz o tipo: vermelho ataca, verde cura, azul defende, dourado reforça."],
          en: ["The map fills the whole page, and the panels stand in the corners, in new colours.", "The Bag and what you wear open and close with V. The voice is on the Voice button, at the bottom left.", "Spells are small squares. Rest the mouse on one to see what it does; the right button opens its page.", "The colour of the edge tells the kind: red strikes, green heals, blue defends, gold boosts."],
        },
      },
      {
        title: { pt: "Aliados", en: "Friends" },
        lines: {
          pt: ["Clique em um amigo do grupo, no mapa ou na lista, para escolher ele. A tecla C passa de um para o outro, e Esc solta.", "R, ou o botão Seguir, faz você andar atrás dele.", "O Curandeiro lança magias no amigo escolhido: Lumen e Radiante curam, Centelha protege, Sentença deixa ele mais forte.", "A trilha Proteção agora é de defesa e reforço: Selo e Templo fazem o grupo bater mais forte, Barreira protege todos, Amparo limpa e cura."],
          en: ["Click a friend of the party, on the map or in the list, to choose them. C goes from one to the next, and Esc lets go.", "R, or the Follow button, makes you walk after them.", "A Healer casts on the chosen friend: Lumen and Radiant heal, Spark protects, Sentence makes them stronger.", "The trail of Protection is now about defence and boosts: Seal and Temple make the party hit harder, Barrier covers everybody, Shelter cleans and heals."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-together-2",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Ritmo novo: turnos, passos e fôlego", en: "A new rhythm: turns, steps and breath" },
    groups: [
      {
        title: { pt: "Jogar junto", en: "Playing together" },
        lines: {
          pt: ["Corrigido: um monstro morto por um continuava vivo para o outro, e às vezes levantava de novo. Agora cai uma vez só, para todos.", "No grupo, quem está perto ganha o seu próprio prêmio, não importa quem deu o último golpe.", "O grupo fica pequeno no canto esquerdo do mapa. O Curandeiro clica no amigo para curar.", "Todos veem os mesmos monstros nos mesmos lugares, e quem chega depois já sabe quais estão mortos.", "Um monstro morto volta para todo mundo ao mesmo tempo, mesmo que quem o matou tenha saído.", "As magias, os golpes, os números de dano e os aliados dos amigos aparecem na sua tela.", "Fora das masmorras, cada monstro ataca um jogador só: quem ele viu primeiro. Se esse fugir ou cair, ele vira para o outro."],
          en: ["Fixed: a monster killed by one player stayed alive for the other, and sometimes got up again. Now it falls once, for everybody.", "In a party, whoever is near gets a prize of their own, no matter who struck last.", "The party sits small at the left edge of the map. A Healer clicks a friend to heal them.", "Everybody sees the same monsters in the same places, and whoever arrives later knows which ones are dead.", "A dead monster comes back for everybody at the same time, even if whoever killed it has left.", "The spells, blows, damage numbers and allies of your friends show on your screen.", "Outside the dungeons each monster attacks one player only: the first it saw. If that one runs or falls, it turns to the other."],
        },
      },
      {
        title: { pt: "Curandeiro da Luz", en: "The Healer of Light" },
        lines: {
          pt: ["As curas da Luz e da Proteção alcançam o grupo todo, até 8 passos: Aurora, Fênix, Milagre, Alvorada, Bálsamo, Ascensão, Égide, Pureza e Amparo.", "Lumen e Radiante ferem o monstro e curam o amigo mais ferido.", "Santuário e Templo dão metade do dano a todos do grupo que estiverem dentro.", "No Julgamento, Convicção faz o grupo todo bater 50% mais forte."],
          en: ["The heals of Light and Protection reach the whole party, up to 8 steps away: Aurora, Phoenix, Miracle, Daybreak, Balm, Ascension, Aegis, Purity and Shelter.", "Lumen and Radiant wound the monster and heal the most wounded friend.", "Inside Sanctuary and Temple everybody in the party takes half damage.", "In Judgement, Conviction makes the whole party hit 50% harder."],
        },
      },
      {
        title: { pt: "Luta e movimento", en: "Fighting and moving" },
        lines: {
          pt: ["A luta corre em turnos de 2 segundos: um golpe da arma e uma magia de ataque por turno. As curas não esperam o turno.", "Um anel dourado no seu pé enche até o próximo golpe. Aperte a magia antes e ela sai no próximo turno.", "Cada magia de ataque bate mais forte, porque agora sai uma por turno.", "Cada nível deixa você mais rápido: no nível 30 você anda ao dobro da velocidade do nível 1. Monstros de nível alto também correm mais.", "A vida e a mana voltam bem mais devagar sozinhas. Na cidade voltam mais rápido, e poções, magias e a fonte valem mais."],
          en: ["Fights run in turns of 2 seconds: one blow of the weapon and one attack spell each. Heals do not wait for the turn.", "A golden ring at your feet fills until the next blow. Press a spell early and it comes out on the next turn.", "Each attack spell strikes harder, as one comes out per turn now.", "Every level makes you faster: at level 30 you walk at twice the pace of level 1. Monsters of high levels run faster too.", "Health and mana come back by themselves much more slowly. They come back sooner in a city, and potions, spells and the fountain matter more."],
        },
      },
      {
        title: { pt: "Tamanhos", en: "Sizes" },
        lines: {
          pt: ["Orcs, trolls, gigantes e chefes têm altura que combina com a sua.", "Paliçadas, muralhas e casas ficaram mais altas, e os orcs ganharam cabanas de couro onde cabem."],
          en: ["Orcs, trolls, giants and bosses are now of a height that suits yours.", "Palisades, walls and houses are taller, and orcs have hide huts they fit into."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-new-look",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "O mundo inteiro de cara nova", en: "The whole world, looking new" },
    groups: [
      {
        title: { pt: "Tudo em 3D no computador", en: "All in 3D on a computer" },
        lines: {
          pt: ["Heróis, moradores e todas as criaturas têm corpo: andam, correm, atacam, sentem o golpe e caem no chão quando morrem.", "A armadura, o elmo, a arma e o escudo que você veste aparecem no personagem, nas cores de cada item.", "Casas, árvores, pedras, água e chão novos em todas as terras, nas cavernas e nas masmorras.", "O bestiário, as conversas e a caça AFK mostram os mesmos corpos do mapa.", "Janelas, botões, barras e espaços de item ganharam couro, madeira e latão, com letras mais fáceis de ler."],
          en: ["Heroes, townsfolk and every creature have a body: they walk, run, strike, flinch and fall when they die.", "The armour, helmet, weapon and shield you wear show on your character, in the colours of each item.", "New houses, trees, rocks, water and ground in every land, in caves and in dungeons.", "The bestiary, the talks and the AFK hunt show the same bodies as the map.", "Windows, buttons, bars and item slots are now leather, wood and brass, with letters that are easier to read."],
        },
      },
      {
        title: { pt: "O que não mudou", en: "What did not change" },
        lines: {
          pt: ["Mapa, missões, magias, níveis, itens e o seu personagem estão como você deixou.", "A roda do mouse aproxima e afasta a câmera; a distância de sempre continua sendo a normal.", "No celular o mapa continua com o visual clássico, que é mais leve. No computador ele também está em Menu, Visual."],
          en: ["Map, quests, spells, levels, items and your character are as you left them.", "The mouse wheel brings the camera closer or farther; the usual distance is still the normal one.", "On phones the map keeps the classic look, which is lighter. On a computer it is also under Menu, Look."],
        },
      },
    ],
  },
  {
    id: "2026-12-27-hunt-together",
    date: { pt: "27 de dezembro de 2026", en: "December 27, 2026" },
    title: { pt: "Caçar em grupo, agora direito", en: "Hunting together, done right" },
    groups: [
      {
        title: { pt: "Corrigido", en: "Fixed" },
        lines: {
          pt: ["Monstro atacado por dois não fica mais vivo com zero de vida: ele cai para os dois, com XP e loot para cada um.", "Dá para convidar uma pessoa específica: abra Jogadores, no alto da tela, ou clique com o botão direito nela.", "O convite avisa na tela se foi enviado, aceito ou por que não deu certo.", "Ninguém mais some e volta na lista por causa do relógio do computador."],
          en: ["A monster two people strike no longer stays alive at zero health: it falls for both, with XP and loot for each.", "You can invite one person in particular: open Players, at the top, or right-click them.", "The invitation tells you on screen whether it was sent, accepted, or why it failed.", "Nobody blinks in and out of the list any more because of a computer's clock."],
        },
      },
    ],
  },
  {
    id: "2026-12-26-your-bar",
    date: { pt: "26 de dezembro de 2026", en: "December 26, 2026" },
    title: { pt: "A barra é sua", en: "The bar is yours" },
    groups: [
      {
        title: { pt: "Duas fileiras, na ordem que você quiser", en: "Two rows, in the order you like" },
        lines: {
          pt: ["No computador há vinte espaços: F1 a F10 em cima, 1 a 0 embaixo. Poções, tocha, Retorno, Seguir e Guarda também ficam ali.", "Clique em Organizar, ou com o botão direito em um espaço. Arraste para mudar a ordem, troque a tecla ou inverta as fileiras.", "Os números da voz seguem a sua ordem. As letras antigas continuam valendo se você não usar a tecla para outra coisa.", "O botão Fugir saiu: para escapar, corra. F5 virou espaço da barra; para recarregar a página use Ctrl+F5."],
          en: ["On a computer there are twenty slots: F1 to F10 above, 1 to 0 below. Potions, torch, Recall, Follow and Guard live there too.", "Click Arrange, or right-click a slot. Drag to change the order, change the key or swap the rows.", "The numbers you say follow your order. The old letters still work unless you give the key other work.", "The Flee button is gone: to escape, run. F5 is now a slot of the bar; to reload the page use Ctrl+F5."],
        },
      },
      {
        title: { pt: "Caça AFK repaginada", en: "The AFK hunt, made anew" },
        lines: {
          pt: ["Tecla H. Você vê seu personagem lutando, cada vitória e derrota e tudo o que já ganhou até agora.", "Antes de enviar, a previsão mostra vitórias, ouro, XP e a chance do raro com as poções que você tem, e quantas faltam.", "Na volta, um clique envia de novo com o mesmo plano. As chances e os prêmios são os mesmos de antes."],
          en: ["Key H. You see your character fighting, each win and loss and all it has earned so far.", "Before sending, the forecast shows wins, gold, XP and the chance of the rare piece with the potions you have, and how many are missing.", "Back home, one click sends it again with the same plan. The odds and prizes are the same as before."],
        },
      },
      {
        title: { pt: "Mais fácil de ler na luta", en: "Easier to read in a fight" },
        lines: {
          pt: ["O alvo tem retrato e barra de vida.", "Com menos de 30% de vida, a borda do mapa fica vermelha.", "Passe o mouse em um botão para ver o que ele faz."],
          en: ["The target has a picture and a health bar.", "Under 30% health, the edge of the map turns red.", "Hover a button to see what it does."],
        },
      },
    ],
  },
  {
    id: "2026-12-26-dark-world",
    date: { pt: "26 de dezembro de 2026", en: "December 26, 2026" },
    title: { pt: "Um mundo mais sombrio", en: "A darker world" },
    groups: [
      {
        title: { pt: "Tudo redesenhado no computador", en: "All redrawn on the computer" },
        lines: {
          pt: ["As oito classes, os moradores e todas as criaturas ganharam corpos mais adultos, com metal, couro e pano de verdade.", "Cada região tem seu clima: praça de pedra com lampiões, cinzas em brasa, neve fria, mata escura.", "Janelas, barras e botões trocaram o roxo por ferro e pedra."],
          en: ["The eight classes, the townsfolk and every creature have grown-up bodies, with real metal, leather and cloth.", "Each region has a mood of its own: a stone square with lamps, glowing ash, cold snow, dark woods.", "Windows, bars and buttons traded purple for iron and stone."],
        },
      },
      {
        title: { pt: "Armadura treina peça por peça", en: "Armour trains piece by piece" },
        lines: {
          pt: ["Antes, com menos de 3 peças do mesmo tipo você não ganhava nada de maestria. Agora cada peça treina, e com 3 o treino é completo.", "Os bônus continuam pedindo 3 peças do mesmo tipo.", "O registro da luta mostra quanto cada maestria ganhou. O couro inicial também treina."],
          en: ["With fewer than 3 pieces of one kind you used to gain no mastery at all. Now each piece trains, and 3 give the full training.", "The gifts still ask for 3 pieces of one kind.", "The fight log shows how much each mastery gained. The first leather trains too."],
        },
      },
    ],
  },
  {
    id: "2026-12-26-every-level",
    date: { pt: "26 de dezembro de 2026", en: "December 26, 2026" },
    title: { pt: "Cada nível conta", en: "Every level counts" },
    groups: [
      {
        title: { pt: "A árvore mostra o caminho", en: "The tree shows the way" },
        lines: {
          pt: ["Toque em qualquer círculo das Maestrias: você vê o que já ganhou, o que cada nível dá e tudo o que abre até o fim.", "Nos ofícios aparecem os materiais, as ferramentas e as peças que a sua classe pode fazer em cada nível.", "Em Habilidades, cada barra diz quanto ela está valendo e quanto o próximo nível soma."],
          en: ["Tap any circle of the Masteries: you see what you have gained, what each level gives and all that opens up to the end.", "The crafts show the materials, the tools and the pieces your class can make at each level.", "Under Skills, each bar says what it is worth and what the next level adds."],
        },
      },
      {
        title: { pt: "Maestria vale em todo nível", en: "Mastery is worth it at every level" },
        lines: {
          pt: ["Antes só os níveis 5, 15 e 25 davam alguma coisa. Agora cada nível de arma soma 0,4% de dano, e cada nível de armadura ou escudo tira 0,15% do dano que você recebe.", "Vale para quem já treinou: os níveis que você tem já estão contando."],
          en: ["Only levels 5, 15 and 25 used to give anything. Now each weapon level adds 0.4% damage, and each level of armour or shield takes 0.15% off the damage you receive.", "It counts for those who have already trained: the levels you have are working."],
        },
      },
      {
        title: { pt: "Ofício é ofício, nível é nível", en: "A craft is a craft, a level is a level" },
        lines: {
          pt: ["Cortar lenha, minerar e colher não sobem mais o nível do personagem: treinam só o ofício. Abrir o mapa andando treina só a Cartografia.", "O nível do personagem vem de lutas, missões e descobertas, como mirantes, páginas e baús."],
          en: ["Cutting wood, mining and harvesting no longer raise the level of the character: they train the trade alone. Opening the map on foot trains Cartography alone.", "The level of the character comes from fights, quests and discoveries, such as lookouts, pages and chests."],
        },
      },
      {
        title: { pt: "Aviso ao subir", en: "A notice when you go up" },
        lines: {
          pt: ["Subiu uma habilidade, um ofício ou uma maestria? Aparece na tela o que mudou e o que abriu. Clique no aviso para ir direto a ela."],
          en: ["Did a skill, a craft or a mastery go up? The screen shows what changed and what opened. Click the notice to go straight to it."],
        },
      },
    ],
  },
  {
    id: "2026-12-26-who-asked",
    date: { pt: "26 de dezembro de 2026", en: "December 26, 2026" },
    title: { pt: "Quem pediu", en: "Who asked" },
    groups: [
      {
        title: { pt: "A história foi reescrita", en: "The story was rewritten" },
        lines: {
          pt: ["As 33 missões, as conversas, o diário perdido e as crônicas têm texto novo, mais sério: culpa, luto, cumplicidade e gente que fez coisa errada com um bom motivo.", "O fim de cada missão agora é contado. Ele fica guardado em História: toque no nome de uma missão terminada."],
          en: ["All 33 quests, the talks, the lost diary and the chronicles have new, more serious words: guilt, grief, complicity and people who did wrong for a good reason.", "The end of each quest is now told. It is kept under Story: tap the name of a finished quest."],
        },
      },
      {
        title: { pt: "Escolhas sem volta", en: "No way back" },
        lines: {
          pt: ["Sete missões terminam numa decisão sua. Ninguém diz qual é a certa, e o fim do Ato I lembra de todas.", "Clique na opção ou diga \"escolher um\", \"escolher dois\"."],
          en: ["Seven quests end with a decision of yours. Nobody says which one is right, and the end of Act I remembers them all.", "Click an option or say \"choose one\", \"choose two\"."],
        },
      },
      {
        title: { pt: "Casos", en: "Cases" },
        lines: {
          pt: ["Em Crônicas há casos para deduzir. Leia, compare quem mentiu e preencha as lacunas. O jogo não dá a resposta.", "Tudo o que você lê pelo mundo fica anotado ali."],
          en: ["Under Chronicles there are cases to work out. Read, compare who lied and fill in the blanks. The game does not give the answer.", "Everything you read around the world is noted there."],
        },
      },
      {
        title: { pt: "Vocação definitiva", en: "A calling for good" },
        lines: {
          pt: ["O botão de trocar vocação saiu. Para jogar com outra classe, crie outro personagem."],
          en: ["The button to change calling is gone. To play another class, make another character."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-empty-hands",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "De mãos vazias", en: "Empty hands" },
    groups: [
      {
        title: { pt: "Todos começam do zero", en: "Everybody starts anew" },
        lines: {
          pt: ["Os personagens antigos foram aposentados. Uma cópia ficou guardada no seu aparelho.", "Você começa só com a arma da sua classe: sem armadura, sem poção, sem ouro e com o Depot vazio.", "O Mercador agora vende as primeiras roupas e escudos."],
          en: ["The old characters have retired. A copy was kept on your device.", "You begin with the weapon of your calling and nothing else: no armour, no potion, no gold and an empty Depot.", "The Merchant now sells the first clothes and shields."],
        },
      },
      {
        title: { pt: "Lojistas na rua", en: "Shopkeepers in the street" },
        lines: {
          pt: ["Dez pessoas atendem na frente das suas lojas, cada uma com uma placa desenhada: mercador, poções, mapas, forja, oficina, caça, coleta, magias, depot e cura.", "Clique, encoste ou diga \"falar com o mercador\". A janela certa abre na hora."],
          en: ["Ten people serve in front of their shops, each with a painted sign: merchant, potions, maps, forge, workshop, hunt, gathering, spells, depot and healing.", "Click, walk into them or say \"talk to the merchant\". The right window opens at once."],
        },
      },
      {
        title: { pt: "Mapa com zoom", en: "A map with zoom" },
        lines: {
          pt: ["Roda do mouse, botões + e −, ou pinça no celular. Arraste para mover.", "As lojas aparecem no mapa com a placa delas, e a lista ao lado mostra onde cada uma fica.", "O mapa pequeno também tem + e −."],
          en: ["Mouse wheel, + and − buttons, or a pinch on a phone. Drag to move it.", "The shops show on the map with their signs, and the list beside it shows where each one is.", "The small map has + and − as well."],
        },
      },
      {
        title: { pt: "Magias raras e lendárias", en: "Rare and legendary spells" },
        lines: {
          pt: ["Quatro magias caras à venda com o Elias, para qualquer classe, na tecla Z: Gêmeo, Oásis, Cronos e Supernova. De 8 mil a 50 mil de ouro.", "Três magias que ninguém vende, na tecla X: Draco, Leviatã e Eternidade. Cada uma vem de uma missão difícil: com Greta no nível 14, Brisa no 20 e Elias no 25."],
          en: ["Four dear spells sold by Elias, for any calling, on the Z key: Gêmeo, Oásis, Cronos and Supernova. From 8 to 50 thousand gold.", "Three spells nobody sells, on the X key: Draco, Leviatã and Eternidade. Each comes from a hard quest: Greta at level 14, Brisa at 20 and Elias at 25."],
        },
      },
      {
        title: { pt: "Naturalista novo", en: "A new Naturalist" },
        lines: {
          pt: ["Trilha Metamorfose: vire lobo, urso, cervo e Quimera. Cada forma muda sua força, sua defesa e sua velocidade.", "Trilha Invocação: lobos, ursos e corvos lutam com você, até seis ao mesmo tempo. Presa manda todos saltarem no alvo.", "As raízes foram para a trilha Espinhos."],
          en: ["The Metamorphosis trail: turn into a wolf, a bear, a stag and the Chimera. Each body changes your strength, defence and speed.", "The Summoning trail: wolves, bears and ravens fight with you, up to six at once. Presa sends them all at the target.", "The roots went to the Thorns trail."],
        },
      },
      {
        title: { pt: "Todo mundo anda direito", en: "Everybody walks properly" },
        lines: {
          pt: ["Moradores e monstros que deslizavam agora dão passos."],
          en: ["Townsfolk and monsters that used to slide now take steps."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-large-world",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Mundo grande", en: "A larger world" },
    groups: [
      {
        title: { pt: "Um mundo maior", en: "A larger world" },
        lines: {
          pt: ["O mapa tem quatro vezes o tamanho de antes. São 10 regiões novas: Campos de Trigo, Lago das Garças, Colinas Ocas, Cavernas dos Anões, Planícies do Caos, Cânion Vermelho, Oásis, Gelo Partido, Cratera e Cemitério de Navios.", "Os monstros vivem em territórios, com espaço vazio entre eles. Perto da cidade moram os mais fracos.", "Mina, cripta, covil, templo e cidadela dobraram de tamanho em cada lado.", "Quatro lugares novos debaixo da terra: Esgotos da Cidade, Mina Funda, Túmulo do Gigante e Gruta de Gelo.", "O seu mapa escureceu de novo, menos as regiões que você já tinha desenhado ou conhecia inteiras. Itens, nível e missões continuam iguais."],
          en: ["The map is four times as large. There are 10 new lands: the Wheat Fields, Heron Lake, Hollow Hills, Dwarf Caves, Plains of Havoc, Red Canyon, the Oasis, the Broken Ice, the Crater and the Graveyard of Ships.", "Monsters live in territories, with empty land between them. The weakest live near the city.", "Mine, crypt, lair, temple and citadel are twice as large each way.", "Four new places under the ground: the City Drains, the Deep Mine, the Giant's Barrow and the Ice Cave.", "Your map is dark again, but for the lands you had drawn or knew in full. Items, level and quests are as they were."],
        },
      },
      {
        title: { pt: "Vila Segura virou cidade", en: "Safe Village is a city now" },
        lines: {
          pt: ["Castelo, templo, escola, mercado, oficinas, pousada, canal com pontes e quatro portões. O nome antigo ficou.", "Gente andando pelas ruas, e janelas e lampiões acesos à noite.", "Há uma estátua sem rosto na praça. Leia a placa."],
          en: ["A keep, a temple, a school, a market, workshops, an inn, a canal with bridges and four gates. The old name stayed.", "People walk the streets, and windows and lamps are lit at night.", "There is a statue without a face in the square. Read the plaque."],
        },
      },
      {
        title: { pt: "Monstros mais fortes", en: "Stronger monsters" },
        lines: {
          pt: ["Todos aguentam mais e batem mais forte, e a diferença cresce a partir do nível 5.", "Equipamento pesa mais: a partir do nível 12, quem luta com arma simples costuma perder para monstro do próprio nível.", "Chefes até o nível 17 também ficaram mais duros.", "Algumas magias fracas ganharam força, para nenhuma trilha ficar para trás."],
          en: ["All of them last longer and hit harder, and more so from level 5 on.", "Gear weighs more: from level 12 on, a plain weapon mostly loses to a monster of one's own level.", "Bosses up to level 17 are tougher too.", "Some weak spells gained strength, so that no trail is left behind."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-trails",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Trilhas", en: "Trails" },
    groups: [
      {
        title: { pt: "Trilhas e pontos", en: "Trails and points" },
        lines: {
          pt: ["Cada classe tem 24 magias, 8 em cada uma das três trilhas. Escolha uma e use só as dela.", "A barra tem 8 magias mais a cura: teclas 1 a 9.", "Cada nível dá 1 ponto. Uma magia sobe até o grau 5: mais força, menos espera, e área ou alvos a mais nos graus 3 e 5.", "Trocar de trilha é grátis fora de luta, e cada trilha guarda os seus pontos. O caminho antigo virou a trilha que você mais usava."],
          en: ["Each class has 24 spells, 8 in each of three trails. Pick one and use only its spells.", "The bar has 8 spells plus the heal: keys 1 to 9.", "Each level gives 1 point. A spell grows up to rank 5: more strength, less wait, and more area or targets at ranks 3 and 5.", "Changing trails is free out of a fight, and each trail keeps its own points. Your old bar became the trail you used most."],
        },
      },
      {
        title: { pt: "Luta", en: "Fighting" },
        lines: {
          pt: ["A magia vai para onde o mouse aponta. Prefere sempre no alvo? Menu, Mira.", "Tecla F: seguir o alvo ou lutar parado.", "Monstros aguentam mais e batem mais forte. Leve poções.", "A vida do monstro aparece em número sobre a cabeça.", "Dano e cura aparecem em manchas sobre o corpo.", "Cada nível de magia vale 1% a mais em magias e curas.", "Tempestade, Ciclone e Tornado agora andam sozinhos atrás dos monstros."],
          en: ["Spells go where the mouse points. Always at the target instead? Menu, Aim.", "Key F: follow the target or stand and fight.", "Monsters last longer and hit harder. Bring potions.", "A monster's health shows as a number over its head.", "Damage and heals show as stains on the body.", "Each magic level is worth 1% more on spells and heals.", "Tempestade, Ciclone and Tornado now walk after the monsters by themselves."],
        },
      },
      {
        title: { pt: "Treinar o escudo", en: "Training the shield" },
        lines: {
          pt: ["Todo escudo agora pode bloquear um golpe inteiro. Quanto maior o Shielding, mais ele bloqueia.", "Tecla G: em guarda. Você sofre 20% menos, bloqueia mais, bate 40% menos e treina escudo 3 vezes mais rápido.", "Escudo não para magia nem os golpes marcados no chão. Desses, saia."],
          en: ["Any shield can now stop a whole blow. The higher your Shielding, the more it stops.", "Key G: on guard. You take 20% less, block more, hit 40% softer and learn the shield 3 times faster.", "A shield does not stop spells or the blows marked on the ground. Step out of those."],
        },
      },
      {
        title: { pt: "Resto", en: "The rest" },
        lines: {
          pt: ["Queijo, dentes e outras coisas de vender ficam na bolsa Espólios. Um botão vende tudo na cidade.", "Cada magia tem som próprio. Cortar, minerar e colher também têm som e efeito.", "Quando um atributo muda, o número fica verde ou vermelho por alguns segundos.", "Paredes e chão ficaram fáceis de separar no escuro."],
          en: ["Cheese, teeth and other things to sell lie in the Spoils bag. One button sells it all in a city.", "Every spell has its own sound. Chopping, mining and picking have sounds and effects too.", "When a stat changes, its number turns green or red for a few seconds.", "Walls and floor are easy to tell apart in the dark."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-free",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "O Mundo Solto", en: "The World Unbound" },
    groups: [
      {
        title: { pt: "Luta livre", en: "Free combat" },
        lines: {
          pt: ["A luta não tem mais turnos. Você e os monstros andam, batem e fogem ao mesmo tempo.", "Clique em um monstro para atacar. Tab troca de alvo, 1 a 5 lançam as magias, Q e E são as poções, R foge.", "O chão vermelho avisa onde o golpe vai cair. Saia de cima.", "Cada tipo de monstro tem um jeito: há os que caçam em bando, os que fogem feridos, os que cercam e os que guardam distância. Alguns falam.", "Os monstros demoram mais para voltar."],
          en: ["Fights have no turns any more. You and the monsters walk, strike and flee at the same time.", "Click a monster to attack. Tab changes target, 1 to 5 cast the spells, Q and E are the potions, R flees.", "Red ground shows where a blow will land. Step off it.", "Each kind of monster has its ways: some hunt in packs, some flee when hurt, some surround you, some keep their distance. A few talk.", "Monsters take longer to come back."],
        },
      },
      {
        title: { pt: "96 magias novas", en: "96 new spells" },
        lines: {
          pt: ["Cada classe tem 12 magias novas: três para cada um dos quatro espaços da barra.", "Escolha um dos três estilos da classe ou misture. Trocar é grátis, fora de luta, na tecla K.", "As magias abrem com o nível, sem comprar. Basta dizer o nome: \"Flama\", \"Meteoro\", \"Vórtex\".", "Cada uma tem ícone e efeito próprios."],
          en: ["Every class has 12 new spells: three for each of the four places on the bar.", "Pick one of the three styles of the class, or mix them. Changing is free, out of a fight, on the K key.", "Spells open with your level, with nothing to buy. Just say the name: \"Flama\", \"Meteoro\", \"Vórtex\".", "Each has an icon and an effect of its own."],
        },
      },
      {
        title: { pt: "Visual novo no computador", en: "A new look on the computer" },
        lines: {
          pt: ["O mundo ganhou volume, sombra e luz, e a câmera ficou mais longe.", "Se o seu computador engasgar, o jogo baixa a qualidade sozinho. Em Menu você pode voltar para o visual clássico.", "A Vila Segura cresceu: muralha, quatro portões, praça, mercado e lago.", "O passo segue a lógica do Tibia: o nível, o tipo de chão e a pressa mudam a velocidade."],
          en: ["The world has depth, shadows and light, and the camera stands further away.", "If your computer struggles, the game lowers the quality by itself. Menu brings the classic look back.", "Safe Village grew: walls, four gates, a square, a market and a pond.", "Walking follows Tibia's logic: level, kind of ground and haste change your speed."],
        },
      },
      {
        title: { pt: "Explorar", en: "Exploring" },
        lines: {
          pt: ["O mapa começa escuro e se abre por onde você passa.", "Há mais três jeitos: comprar o mapa na cidade, ganhar em missão ou desenhar o seu com Cartografia, uma habilidade nova. Só o mapa desenhado mostra onde coletar.", "15 mirantes abrem uma região grande de uma vez. 12 páginas perdidas contam o que ninguém conta.", "Três pedaços de mapa rasgado formam um enigma. Ache o lugar e cave: há 45 baús enterrados."],
          en: ["The map starts dark and opens where you walk.", "There are three more ways: buy the map in a city, win it in a quest, or draw your own with Cartography, a new skill. Only a drawn map shows where to gather.", "15 lookouts open a wide stretch at once. 12 lost pages tell what nobody tells.", "Three pieces of a torn map make a riddle. Find the place and dig: 45 chests are buried."],
        },
      },
      {
        title: { pt: "Viver de coleta", en: "Living off the land" },
        lines: {
          pt: ["Há 172 pontos de coleta, muitos soltos pelo mundo. Os ricos rendem mais.", "Quando o golpe certo brilhar, aperte Espaço. Acertos seguidos rendem mais.", "Coletar também dá experiência de personagem e pode achar gemas, poeira e pedaços de mapa.", "Na cidade, em Coleta, mande o personagem coletar sozinho. É bem mais lento, vai até 10 horas e funciona com o jogo fechado."],
          en: ["There are 172 places to gather, many of them out in the wild. Rich ones give more.", "When the right moment shines, press Space. Hits in a row give more.", "Gathering also gives character experience and may turn up gems, dust and map pieces.", "In a city, under Gathering, send your character to gather alone. It is much slower, lasts up to 10 hours and works with the game closed."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-paths",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "O Caminho Muda Tudo", en: "The Path Changes Everything" },
    groups: [
      {
        title: { pt: "Elemental", en: "Elemental" },
        lines: {
          pt: ["Escolher Fogo, Raio ou Gelo agora muda o livro inteiro: as magias de ataque e o escudo viram daquele elemento, com nome, palavra e visual próprios.", "O que você já aprendeu vai junto quando troca de caminho.", "Quem segue um caminho atravessa a resistência dos monstros ao próprio elemento.", "As palavras antigas continuam valendo: dizer \"Flama\" no caminho do Gelo lança Cristal."],
          en: ["Choosing Fire, Lightning or Ice now changes the whole book: the attack spells and the shield turn to that element, with a name, words and a look of their own.", "What you already learned comes along when you change paths.", "Whoever walks a path goes through the monsters' resistance to that element.", "The old words still work: saying \"Flama\" on the path of Ice casts Cristal."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-act-1",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Ato I: O Nome Riscado", en: "Act I: The Struck Name" },
    groups: [
      {
        title: { pt: "Uma história com começo e fim", en: "A story with a beginning and an end" },
        lines: {
          pt: ["O Ato I tem 12 capítulos, do nível 1 ao rei da Cidadela Partida. Cada classe tem o seu motivo para estar aqui.", "Moradores, chefes e lugares têm história própria. Ela se abre conforme você joga, em Jornada, Crônicas.", "Todos os personagens recomeçaram do zero. Os antigos ficaram guardados."],
          en: ["Act I has 12 chapters, from level 1 to the king of the Broken Citadel. Every class has its own reason to be here.", "Townsfolk, bosses and places have a story of their own. It opens as you play, in Journey, Chronicles.", "Every character started again from nothing. The old ones were kept aside."],
        },
      },
      {
        title: { pt: "Quatro ilhas", en: "Four isles" },
        lines: {
          pt: ["O barco leva de uma ilha à outra: vá até o píer e diga \"navegar para Miragem\". A passagem fica mais cara com a distância.", "Toque a Pedra do Via de uma cidade e volte para lá com \"Via Vale\", \"Via Miragem\"... Custa metade da mana e 2 Poeiras.", "Porto Cinza e Último Porto são as duas cidades novas."],
          en: ["The ship sails between the isles: walk to the pier and say \"sail to Mirage\". The fare grows with the distance.", "Touch a city's Via Stone and return there with \"Via Vale\", \"Via Mirage\"... It costs half your mana and 2 Dust.", "Greyport and Last Port are the two new cities."],
        },
      },
      {
        title: { pt: "Combate e segredos", en: "Combat and secrets" },
        lines: {
          pt: ["Todo monstro atingido por um golpe em área agora revida.", "Resolver o mistério de um lugar aumenta em 50% a chance de loot ali, para sempre.", "O rei não tem só um final. Leia as lápides."],
          en: ["Every monster hit by an area attack now strikes back.", "Solving the mystery of a place raises its loot chance by 50%, for good.", "The king has more than one ending. Read the slabs."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-world",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Um Mundo Só", en: "One World" },
    groups: [
      {
        title: { pt: "Mapa contínuo", en: "One continuous map" },
        lines: {
          pt: ["As telas separadas acabaram: a câmera segue você por um mundo cinco vezes maior, com mar em volta, estradas, lagos e montanhas entre os lugares.", "Clique em qualquer ponto do mapa (tecla M) para andar até lá. O personagem para se um monstro entrar no caminho.", "Seus personagens, lápides e portais mudaram junto com os lugares."],
          en: ["The separate screens are gone: the camera follows you over a world five times as large, with the sea around it and roads, lakes and mountains between the places.", "Click anywhere on the map (key M) to walk there. The character stops if a monster gets in the way.", "Your characters, gravestones and portals moved along with the places."],
        },
      },
      {
        title: { pt: "Miragem, a cidade do deserto", en: "Mirage, the city of the desert" },
        lines: {
          pt: ["Fica a leste do Deserto dos Minotauros, com Depot, mercado, forja e três moradores novos. A última cidade em que você entrou é onde você renasce.", "Depois da primeira visita, a caravana leva de uma cidade à outra por 40 de ouro: \"viajar\"."],
          en: ["It lies east of the Minotaur Desert, with a Depot, a market, a forge and three new people. The last city you walked into is where you wake up.", "After the first visit the caravan rides between the cities for 40 gold: \"travel\"."],
        },
      },
      {
        title: { pt: "Debaixo da terra", en: "Under the ground" },
        lines: {
          pt: ["Pirâmide do Touro, Ruínas Caladas e Tocas dos Vermes têm andares ligados por escadas.", "A pirâmide e as ruínas escondem um mistério cada. As pistas estão nos livros de Miragem, nas paredes e nos túmulos.", "Por voz: \"ler\", \"puxar alavanca\", \"oferecer seda\", \"abrir tesouro\"."],
          en: ["The Bull Pyramid, the Hushed Ruins and the Worm Burrows have floors joined by stairs.", "The pyramid and the ruins hide a mystery each. The clues are in the books of Mirage, on the walls and on the graves.", "By voice: \"read\", \"pull lever\", \"offer silk\", \"open the hoard\"."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-area",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Golpes em Área", en: "Area Attacks" },
    groups: [
      {
        title: { pt: "Vários monstros de uma vez", en: "Several monsters at once" },
        lines: {
          pt: ["Magias de todas as classes agora atingem mais de um monstro: o alvo leva o golpe inteiro e os outros, uma parte. Quanto mais alta a magia, mais monstros.", "Machados atingem mais um monstro colado em você a cada golpe.", "Quem for ferido e sobreviver entra na luta: até dois vêm bater em você também. Quando o alvo cai, o próximo assume.", "No PC, passe o mouse sobre uma magia com o anel dourado para ver no mapa quem ela alcança."],
          en: ["Spells of every class now hit more than one monster: the target takes the whole blow and the others a share. The higher the spell, the more monsters.", "Axes hit one more monster beside you with each blow.", "Whoever is hurt and survives joins the fight: up to two come and strike you too. When the target falls, the next one takes over.", "On a computer, rest the mouse on a spell with the golden ring to see on the map whom it reaches."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-buffs",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Loot de Verdade", en: "Real Loot" },
    groups: [
      {
        title: { pt: "Drops novos", en: "New drops" },
        lines: {
          pt: ["Cada criatura agora deixa o que combina com ela. Feras, insetos e golens não carregam mais poção; orcs, magos e chefes ainda podem carregar.", "20 itens novos só para vender, do Queijo do rato à Lasca de Estrela da Cidadela.", "A barra de loot mostra tudo o que o monstro deixou: ouro, materiais e itens. A cor diz a raridade: verde é incomum, azul é raro, roxo é muito raro."],
          en: ["Each creature now leaves what suits it. Beasts, insects and golems no longer carry potions; orcs, mages and bosses still may.", "20 new goods just for selling, from the rat's Cheese to the Citadel's Star Splinter.", "The loot bar shows all the monster left: gold, materials and items. The colour tells the rarity: green is uncommon, blue is rare, purple is very rare."],
        },
      },
      {
        title: { pt: "Mais fácil de ver", en: "Easier to see" },
        lines: {
          pt: ["Seus efeitos ativos aparecem no canto esquerdo do mapa e os do monstro no direito, com o tempo que falta. Toque neles para ver os nomes.", "Cada item no chão e na mochila mostra por quanto vende na loja.", "Passe por cima do loot para pegar, ou toque nele no mapa."],
          en: ["Your active effects show in the left corner of the map and the monster's in the right, with the time left. Tap them for their names.", "Every item on the ground and in the bag shows what the shop pays for it.", "Walk over loot to take it, or tap it on the map."],
        },
      },
      {
        title: { pt: "Correção", en: "Fix" },
        lines: {
          pt: ["Dava para tomar poções sem parar enquanto o monstro esperava para bater. Agora cada poção custa uma ação do turno, como sempre devia ter sido."],
          en: ["One could drink potions endlessly while the monster waited to strike. Now each potion costs an action of the turn, as it always should have."],
        },
      },
    ],
  },
  {
    id: "2026-12-25-loot",
    date: { pt: "25 de dezembro de 2026", en: "December 25, 2026" },
    title: { pt: "Escolha o Seu Loot", en: "Choose Your Loot" },
    groups: [
      {
        title: { pt: "Loot no chão", en: "Loot on the ground" },
        lines: {
          pt: ["Os itens dos monstros agora caem no chão por 10 minutos. Pegue um por um ou toque em Pegar tudo. Por voz: \"pegar tudo\", \"pegar espada\", \"deixar tudo\".", "Ouro e materiais continuam indo direto para você.", "Prefere como era antes? Na bolsa, mude Loot para pegar tudo sozinho, ou diga \"loot automático\".", "Toque num item da mochila para jogar fora. Se errar, dá para pegar de volta."],
          en: ["Items now fall to the ground for 10 minutes. Take them one by one or tap Take all. By voice: \"take all\", \"take sword\", \"leave all\".", "Gold and materials still come straight to you.", "Prefer it as before? In the bag, switch Loot to automatic, or say \"auto loot\".", "Tap an item in the bag to throw it away. If it was a mistake, you can take it back."],
        },
      },
      {
        title: { pt: "Portal de volta", en: "A portal back" },
        lines: {
          pt: ["O Retorno agora deixa um portal aberto na vila por 10 minutos. Guarde suas coisas e volte para onde estava, uma vez.", "Sozinho numa masmorra com chave, ela espera por você: monstros vencidos, chave e baú continuam lá.", "Por voz: \"portal\" ou \"voltar para a masmorra\"."],
          en: ["Recall now leaves a portal open in the village for 10 minutes. Store your things and go back to where you were, once.", "Alone in a dungeon with a key, it waits for you: beaten monsters, key and chest stay as they were.", "By voice: \"portal\" or \"back to the dungeon\"."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-arrow",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Siga a Seta", en: "Follow the Arrow" },
    groups: [
      {
        title: { pt: "Missões no mapa", en: "Quests on the map" },
        lines: {
          pt: ["Uma seta dourada ao lado do personagem mostra o caminho da missão, mesmo passando por outras regiões.", "Monstros de uma missão ou tarefa de caça têm uma seta dourada sobre a cabeça. Os das metas da vila, uma prateada.", "Em História ou Caça, toque em Seguir para escolher a missão. Diga \"desligar seta\" ou \"ligar seta\"."],
          en: ["A golden arrow beside your character shows the way to the quest, even across regions.", "Monsters of a quest or hunt task have a golden arrow overhead. Those of the village goals, a silver one.", "In Story or Hunt, tap Follow to pick the quest. Say \"hide arrow\" or \"show arrow\"."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-workshop",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "A Oficina Cresceu", en: "The Workshop Grew" },
    groups: [
      {
        title: { pt: "Coleta e refino", en: "Gathering and refining" },
        lines: {
          pt: ["Cinco degraus de minério, madeira, fibra e pele, nos níveis 1, 8, 15, 25 e 35. São 30 pontos novos de coleta no mapa.", "Na oficina, o material bruto vira barra, tábua, tecido e couro. Cada degrau usa um pouco do anterior: ferro nunca perde o valor.", "O que você já tinha guardado continua valendo. Diga \"refinar tudo\"."],
          en: ["Five steps of ore, wood, fiber and hide, at levels 1, 8, 15, 25 and 35. There are 30 new gathering spots on the map.", "In the workshop raw material becomes bars, planks, cloth and leather. Each step uses some of the one below: iron never loses its worth.", "What you had stored still counts. Say \"refine all\"."],
        },
      },
      {
        title: { pt: "Criar e aprimorar", en: "Making and improving" },
        lines: {
          pt: ["Cinco ofícios até o nível 50: Ferraria, Carpintaria, Alfaiataria, Curtume e Encantamento.", "Picareta, machadinha, foice e faca, em cinco degraus: coleta até 50% mais rápida, e nunca se perdem.", "Desmonte peças que não servem e receba material.", "Peças de nível 15 em diante agora vão até +8 na forja. Armas da Maré podem ser criadas."],
          en: ["Five crafts up to level 50: Smithing, Woodwork, Tailoring, Tanning and Enchanting.", "Pickaxe, hatchet, sickle and knife, in five steps: up to 50% faster work, and never lost.", "Take apart what you cannot use and get material back.", "Pieces of level 15 and up now reach +8 in the forge. Tidal weapons can be made."],
        },
      },
      {
        title: { pt: "Marca de AFK", en: "AFK mark" },
        lines: {
          pt: ["Quem está numa masmorra AFK fica transparente, com uma placa AFK na cabeça. Os amigos também veem. A placa fica verde quando o prêmio está pronto."],
          en: ["Whoever is in an AFK dungeon turns faint, with an AFK sign overhead. Friends see it too. Yours turns green when the prize is ready."],
        },
      },
    ],
  },
  {
    id: "2026-12-24-road",
    date: { pt: "24 de dezembro de 2026", en: "December 24, 2026" },
    title: { pt: "Uma Estrada Mais Longa", en: "A Longer Road" },
    groups: [
      {
        title: { pt: "Níveis e monstros", en: "Levels and monsters" },
        lines: {
          pt: ["Do nível 8 em diante, subir de nível leva mais tempo: do 12 em diante, de 4 a 6 vezes mais experiência. Ninguém perde nível, e as missões pagam mais.", "Monstros do nível 12 em diante estão mais fortes: vista o equipamento da sua faixa."],
          en: ["From level 8 on, each level asks for more, up to six times as much experience. Nobody loses a level, and quests pay more.", "Monsters from level 12 on are stronger: wear the gear of your level."],
        },
      },
      {
        title: { pt: "Versões raras", en: "Rare ones" },
        lines: {
          pt: ["Um em cada 25 monstros volta raro, com brilho dourado e dois losangos ao lado do nível.", "É mais forte, dá o triplo de XP e ouro, e sempre deixa o melhor item dele."],
          en: ["One in 25 monsters comes back rare, with a golden glow and two diamonds beside its level.", "It is stronger, pays three times the XP and gold, and always leaves its best item."],
        },
      },
      {
        title: { pt: "Metas no Bestiário", en: "Bestiary goals" },
        lines: {
          pt: ["Com 75 mortes, 25% mais chance de itens daquele monstro.", "Com 150, você domina o monstro: +1 de ATK, MAG, ARQ e DEF para sempre. Um raro conta como cinco."],
          en: ["At 75 kills, 25% more chance of loot from that monster.", "At 150 you master it: +1 ATK, MAG, ARQ and DEF for good. A rare one counts as five."],
        },
      },
      {
        title: { pt: "Caçando em grupo", en: "Hunting together" },
        lines: {
          pt: ["O monstro cresce com o grupo. Para dois: 80% mais vida e 15% mais ataque.", "Cada um por perto ganha seus próprios itens, com 25% mais chance, não importa quem deu o último golpe."],
          en: ["The monster grows with the party. For two: 80% more health and 15% more attack.", "Everyone near gets loot of their own, with 25% more chance, whoever strikes last."],
        },
      },
    ],
  },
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
