import type { BranchId, Perk, PerkKind } from "../types";

/**
 * What the masteries give, by the trail of spells the character follows: a healer of Protection learns to bless for longer,
 * and one of Judgement to strike whole groups. For every trail three pairs from the weapon and three from the clothes.
 */
export type Pair = [Perk, Perk];
export interface Talents { weapon: [Pair, Pair, Pair]; body: [Pair, Pair, Pair] }
const gift = (kind: PerkKind, value: number, pt: string, en: string): Perk => ({ kind, value, name: { pt, en } });
export const TALENTS: Record<BranchId, [Talents, Talents, Talents]> = {
  guardian: [
    // Muralha
    {
      weapon: [[gift("block", 3, "Parede Firme", "Firm Wall"), gift("single", 6, "Martelo Pesado", "Heavy Hammer")], [gift("hold", 20, "Golpe que Prende", "Holding Blow"), gift("bless", 20, "Juramento Longo", "Long Oath")], [gift("thorns", 5, "Escudo de Espinhos", "Shield of Thorns"), gift("stun", 5, "Punho do Titã", "Titan's Fist")]],
      body: [[gift("guard", 4, "Pele de Pedra", "Skin of Stone"), gift("regen", 1, "Fôlego de Sentinela", "Sentinel's Breath")], [gift("block", 4, "Muralha Viva", "Living Wall"), gift("guard", 4, "Pés na Terra", "Feet in the Earth")], [gift("guard", 6, "Inabalável", "Unshaken"), gift("bless", 30, "Vigília sem Fim", "Endless Vigil")]],
    },
    // Sentença
    {
      weapon: [[gift("leech", 2, "Luz que Volta", "Returning Light"), gift("spell", 4, "Mão do Juiz", "Hand of the Judge")], [gift("area", 8, "Aurora Larga", "Wide Dawn"), gift("single", 8, "Veredito Duro", "Hard Verdict")], [gift("hunt", 15, "Sentença Final", "Final Sentence"), gift("area", 12, "Fim dos Tempos", "End of Days")]],
      body: [[gift("regen", 1, "Fé Calma", "Calm Faith"), gift("guard", 3, "Escudo da Fé", "Shield of Faith")], [gift("mana", 1, "Devoção", "Devotion"), gift("leech", 2, "Martírio", "Martyrdom")], [gift("bless", 25, "Fervor Longo", "Long Fervour"), gift("guard", 5, "Corpo Sagrado", "Hallowed Body")]],
    },
    // Comando
    {
      weapon: [[gift("area", 6, "Varredura Ampla", "Broad Sweep"), gift("hold", 15, "Ordem de Parar", "Order to Halt")], [gift("quick", 4, "Voz de Comando", "Voice of Command"), gift("area", 8, "Estandarte Alto", "High Standard")], [gift("hold", 25, "Cerco", "Siege"), gift("area", 12, "Terra que Treme", "Trembling Earth")]],
      body: [[gift("pace", 5, "Marcha", "March"), gift("guard", 3, "Linha de Frente", "Front Line")], [gift("thorns", 3, "Reflexo de Aço", "Steel Reflex"), gift("regen", 1, "Descanso da Tropa", "Rest of the Troop")], [gift("guard", 5, "Formação Fechada", "Closed Ranks"), gift("pace", 8, "Marcha Forçada", "Forced March")]],
    },
  ],
  berserker: [
    // Sangria
    {
      weapon: [[gift("dot", 15, "Corte Fundo", "Deep Cut"), gift("leech", 2, "Sede de Sangue", "Thirst for Blood")], [gift("area", 7, "Rasgo Largo", "Wide Tear"), gift("dot", 20, "Hemorragia Aberta", "Open Haemorrhage")], [gift("fury", 16, "Sangue Quente", "Hot Blood"), gift("dot", 30, "Carnificina", "Carnage")]],
      body: [[gift("regen", 1, "Cicatrizes", "Scars"), gift("leech", 2, "Beber da Ferida", "Drink the Wound")], [gift("fury", 10, "Dor que Alimenta", "Pain that Feeds"), gift("guard", 3, "Couro Curtido", "Tanned Hide")], [gift("leech", 3, "Não Morre Hoje", "Not Dying Today"), gift("guard", 5, "Carne Dura", "Hard Flesh")]],
    },
    // Carrasco
    {
      weapon: [[gift("single", 6, "Machado Certeiro", "True Axe"), gift("hunt", 10, "Cheiro de Medo", "Smell of Fear")], [gift("stun", 4, "Esmagar", "Crush"), gift("quick", 4, "Braço Solto", "Loose Arm")], [gift("hunt", 18, "Guilhotina", "Guillotine"), gift("single", 12, "Um Golpe Só", "One Blow")]],
      body: [[gift("pace", 5, "Perseguição", "Pursuit"), gift("guard", 3, "Capuz do Carrasco", "Headsman's Hood")], [gift("fury", 10, "Olhos Vermelhos", "Red Eyes"), gift("regen", 1, "Sangue Frio", "Cold Blood")], [gift("leech", 3, "Pagamento", "Payment"), gift("guard", 5, "Sem Remorso", "No Remorse")]],
    },
    // Tormenta
    {
      weapon: [[gift("area", 6, "Giro Largo", "Wide Spin"), gift("basic", 5, "Braço de Vento", "Arm of Wind")], [gift("pace", 6, "Ímpeto", "Rush"), gift("area", 8, "Trovoada", "Thunder")], [gift("area", 12, "Olho do Furacão", "Eye of the Storm"), gift("quick", 7, "Sem Parar", "Without Rest")]],
      body: [[gift("guard", 3, "Pele de Chuva", "Rainskin"), gift("pace", 5, "Pé de Vento", "Foot of Wind")], [gift("leech", 2, "Vento Quente", "Hot Wind"), gift("regen", 1, "Calmaria", "Lull")], [gift("fury", 12, "Tempestade Interna", "Inner Storm"), gift("guard", 5, "Contra o Vento", "Against the Wind")]],
    },
  ],
  elemental: [
    // Fogo
    {
      weapon: [[gift("dot", 15, "Brasa Viva", "Live Ember"), gift("spell", 4, "Chama Azul", "Blue Flame")], [gift("area", 8, "Labareda Larga", "Wide Blaze"), gift("dot", 20, "Fogo que Gruda", "Clinging Fire")], [gift("area", 12, "Boca do Vulcão", "Mouth of the Volcano"), gift("dot", 30, "Tudo em Cinzas", "All to Ashes")]],
      body: [[gift("mana", 1, "Fogueira Interna", "Inner Hearth"), gift("guard", 3, "Manto de Fumaça", "Cloak of Smoke")], [gift("thorns", 3, "Manto em Chamas", "Burning Mantle"), gift("regen", 1, "Calor do Corpo", "Body Heat")], [gift("quick", 6, "Pavio Curto", "Short Fuse"), gift("guard", 5, "Pele de Carvão", "Coalskin")]],
    },
    // Raio
    {
      weapon: [[gift("single", 6, "Alta Voltagem", "High Voltage"), gift("quick", 4, "Faísca Rápida", "Quick Spark")], [gift("area", 8, "Céu Carregado", "Charged Sky"), gift("stun", 4, "Choque", "Shock")], [gift("quick", 7, "Velocidade da Luz", "Speed of Light"), gift("spell", 7, "Raio Puro", "Pure Lightning")]],
      body: [[gift("mana", 1, "Bateria", "Battery"), gift("pace", 5, "Passo Elétrico", "Electric Step")], [gift("guard", 3, "Para-raios", "Lightning Rod"), gift("pace", 6, "Corrente", "Current")], [gift("mana", 2, "Gerador", "Dynamo"), gift("guard", 5, "Campo Magnético", "Magnetic Field")]],
    },
    // Gelo
    {
      weapon: [[gift("hold", 15, "Frio que Prende", "Holding Cold"), gift("spell", 4, "Gelo Limpo", "Clear Ice")], [gift("area", 8, "Nevasca Larga", "Wide Blizzard"), gift("hold", 20, "Congelar até o Osso", "Frozen to the Bone")], [gift("hunt", 15, "Estilhaçar", "Shatter"), gift("area", 12, "Era do Gelo", "Ice Age")]],
      body: [[gift("guard", 3, "Casaco de Neve", "Coat of Snow"), gift("mana", 1, "Água Parada", "Still Water")], [gift("bless", 25, "Espelho Longo", "Long Mirror"), gift("regen", 1, "Sono de Inverno", "Winter Sleep")], [gift("guard", 6, "Geleira", "Glacier"), gift("mana", 2, "Degelo", "Thaw")]],
    },
  ],
  curse: [
    // Praga
    {
      weapon: [[gift("dot", 15, "Veneno Espesso", "Thick Venom"), gift("area", 6, "Contágio", "Contagion")], [gift("dot", 20, "Febre", "Fever"), gift("hold", 15, "Pernas Fracas", "Weak Legs")], [gift("dot", 30, "Pandemia", "Pandemic"), gift("area", 10, "Ar Podre", "Foul Air")]],
      body: [[gift("regen", 1, "Hospedeiro", "Host"), gift("mana", 1, "Bruxa do Pântano", "Bog Witch")], [gift("bless", 25, "Simbiose Longa", "Long Symbiosis"), gift("guard", 3, "Pele de Sapo", "Toadskin")], [gift("guard", 5, "Imune", "Immune"), gift("leech", 2, "Parasita", "Parasite")]],
    },
    // Pacto
    {
      weapon: [[gift("leech", 3, "Dízimo Maior", "Greater Tithe"), gift("spell", 4, "Tinta de Sangue", "Ink of Blood")], [gift("fury", 12, "Preço da Dor", "Price of Pain"), gift("leech", 3, "Beijo Frio", "Cold Kiss")], [gift("spell", 7, "Letra Miúda", "Small Print"), gift("hunt", 15, "Ceifa", "Reaping")]],
      body: [[gift("regen", 1, "Vida Emprestada", "Borrowed Life"), gift("guard", 3, "Cláusula de Defesa", "Clause of Defence")], [gift("bless", 25, "Contrato Longo", "Long Contract"), gift("leech", 2, "Juros", "Interest")], [gift("leech", 3, "Dívida Cobrada", "Debt Collected"), gift("guard", 5, "Alma Vendida", "Sold Soul")]],
    },
    // Espectro
    {
      weapon: [[gift("pet", 10, "Fantasma Bravo", "Angry Ghost"), gift("hold", 15, "Pavor", "Dread")], [gift("stay", 25, "Voz dos Mortos", "Voice of the Dead"), gift("area", 8, "Lamento Largo", "Wide Wail")], [gift("pet", 20, "Rei da Legião", "King of the Legion"), gift("hold", 25, "Mão da Cova", "Hand from the Grave")]],
      body: [[gift("mana", 1, "Vela Acesa", "Lit Candle"), gift("guard", 3, "Meio Corpo", "Half a Body")], [gift("pace", 5, "Passo Etéreo", "Ethereal Step"), gift("regen", 1, "Sem Sangue", "Bloodless")], [gift("stay", 30, "Eles Não Vão Embora", "They Do Not Leave"), gift("guard", 5, "Quase um Fantasma", "Almost a Ghost")]],
    },
  ],
  classic: [
    // Luz
    {
      weapon: [[gift("aid", 10, "Mãos Quentes", "Warm Hands"), gift("spell", 4, "Luz que Fere", "Wounding Light")], [gift("quick", 4, "Reza Curta", "Short Prayer"), gift("aid", 14, "Manhã Clara", "Clear Morning")], [gift("aid", 20, "Milagre Diário", "Daily Miracle"), gift("bless", 30, "Chama que Não Apaga", "Undying Flame")]],
      body: [[gift("heal", 5, "Corpo Leve", "Light Body"), gift("mana", 1, "Água Benta", "Holy Water")], [gift("regen", 1, "Sol da Tarde", "Afternoon Sun"), gift("guard", 3, "Véu Branco", "White Veil")], [gift("heal", 10, "Fonte Viva", "Living Spring"), gift("mana", 2, "Fé que Transborda", "Overflowing Faith")]],
    },
    // Proteção
    {
      weapon: [[gift("bless", 20, "Bênção Longa", "Long Blessing"), gift("spell", 4, "Centelha Forte", "Strong Spark")], [gift("aid", 12, "Guardião do Grupo", "Keeper of the Party"), gift("quick", 5, "Resposta Pronta", "Ready Answer")], [gift("bless", 40, "Juramento Eterno", "Eternal Vow"), gift("aid", 18, "Abrigo", "Shelter")]],
      body: [[gift("guard", 3, "Manto Costurado", "Stitched Mantle"), gift("mana", 1, "Vigília", "Vigil")], [gift("regen", 1, "Porta Fechada", "Closed Door"), gift("guard", 4, "Pedra de Altar", "Altar Stone")], [gift("guard", 5, "Templo no Corpo", "Temple in the Body"), gift("mana", 2, "Sino da Manhã", "Morning Bell")]],
    },
    // Julgamento
    {
      weapon: [[gift("single", 6, "Dedo Apontado", "Pointed Finger"), gift("area", 6, "Clarão Largo", "Wide Flash")], [gift("bless", 25, "Convicção Longa", "Long Conviction"), gift("spell", 5, "Palavra Dura", "Hard Word")], [gift("area", 12, "Dia do Juízo", "Day of Judgement"), gift("hunt", 15, "Sem Perdão", "No Pardon")]],
      body: [[gift("mana", 1, "Ira Santa", "Holy Wrath"), gift("guard", 3, "Toga de Juiz", "Judge's Robe")], [gift("leech", 2, "Penitência", "Penance"), gift("regen", 1, "Consciência Limpa", "Clear Conscience")], [gift("guard", 5, "Acima do Erro", "Above Error"), gift("quick", 6, "Sentença Rápida", "Swift Sentence")]],
    },
  ],
  naturalist: [
    // Espinhos
    {
      weapon: [[gift("dot", 15, "Espinho Fundo", "Deep Thorn"), gift("thorns", 3, "Roseira Brava", "Wild Briar")], [gift("hold", 20, "Raiz Teimosa", "Stubborn Root"), gift("dot", 20, "Seiva Venenosa", "Poison Sap")], [gift("dot", 30, "Jardim Cruel", "Cruel Garden"), gift("area", 10, "Mato Alto", "Tall Weeds")]],
      body: [[gift("thorns", 3, "Casca Grossa", "Thick Bark"), gift("regen", 1, "Broto", "Sprout")], [gift("bless", 25, "Casca que Dura", "Lasting Bark"), gift("guard", 3, "Tronco", "Trunk")], [gift("thorns", 6, "Ouriço", "Hedgehog"), gift("heal", 8, "Primavera no Sangue", "Spring in the Blood")]],
    },
    // Metamorfose
    {
      weapon: [[gift("form", 8, "Garra Afiada", "Sharp Claw"), gift("single", 6, "Faro", "Scent")], [gift("bless", 25, "Pele de Fera", "Beast's Hide"), gift("stun", 4, "Peso do Urso", "Weight of the Bear")], [gift("form", 16, "Fera Completa", "Whole Beast"), gift("single", 10, "Presa Quente", "Warm Prey")]],
      body: [[gift("regen", 1, "Lamber as Feridas", "Lick the Wounds"), gift("guard", 3, "Pelo Grosso", "Thick Fur")], [gift("pace", 6, "Quatro Patas", "Four Paws"), gift("guard", 3, "Banha de Inverno", "Winter Fat")], [gift("guard", 5, "Couro de Urso", "Bearskin"), gift("leech", 2, "Fome", "Hunger")]],
    },
    // Invocação
    {
      weapon: [[gift("pet", 10, "Matilha Unida", "United Pack"), gift("spell", 4, "Chamado", "The Call")], [gift("stay", 25, "Fiel", "Faithful"), gift("pet", 12, "Dentes Novos", "New Teeth")], [gift("pet", 20, "Alfa", "Alpha"), gift("area", 10, "Estouro da Manada", "Stampede")]],
      body: [[gift("mana", 1, "Amigo dos Bichos", "Friend of Beasts"), gift("guard", 3, "Cão de Guarda", "Guard Dog")], [gift("regen", 1, "Dormir na Toca", "Sleep in the Den"), gift("stay", 20, "Laço Forte", "Strong Bond")], [gift("guard", 5, "No Meio do Bando", "Amid the Herd"), gift("mana", 2, "Lua Cheia", "Full Moon")]],
    },
  ],
  assassin: [
    // Veneno
    {
      weapon: [[gift("dot", 15, "Lâmina Molhada", "Wet Blade"), gift("area", 6, "Frasco Quebrado", "Broken Vial")], [gift("dot", 20, "Dose Dupla", "Double Dose"), gift("quick", 4, "Mão Ligeira", "Quick Hand")], [gift("dot", 30, "Sem Antídoto", "No Antidote"), gift("hunt", 15, "Último Gole", "Last Sip")]],
      body: [[gift("pace", 5, "Sapato Macio", "Soft Shoe"), gift("guard", 3, "Lenço no Rosto", "Masked Face")], [gift("regen", 1, "Antídoto Próprio", "Own Antidote"), gift("leech", 2, "Sangue Amargo", "Bitter Blood")], [gift("pace", 8, "Já Foi Embora", "Already Gone"), gift("guard", 5, "Corpo Acostumado", "Hardened Body")]],
    },
    // Sombra
    {
      weapon: [[gift("single", 6, "Ponto Fraco", "Weak Spot"), gift("hunt", 10, "Pelas Costas", "From Behind")], [gift("quick", 5, "Piscar de Olhos", "Blink of an Eye"), gift("single", 8, "Punhal Longo", "Long Dagger")], [gift("hunt", 18, "Trabalho Limpo", "Clean Work"), gift("spell", 7, "Noite Fechada", "Black Night")]],
      body: [[gift("pace", 5, "Telhado", "Rooftop"), gift("guard", 3, "Capa Escura", "Dark Cloak")], [gift("leech", 2, "Roubar a Vida", "Steal Life"), gift("bless", 25, "Véu Longo", "Long Veil")], [gift("guard", 5, "Vulto", "Shade"), gift("pace", 8, "Sem Rastro", "No Trace")]],
    },
    // Lâminas
    {
      weapon: [[gift("area", 6, "Leque Aberto", "Open Fan"), gift("basic", 5, "Fio Novo", "Fresh Edge")], [gift("quick", 4, "Dedos Rápidos", "Fast Fingers"), gift("area", 8, "Chuva de Aço", "Rain of Steel")], [gift("area", 12, "Enxame Maior", "Greater Swarm"), gift("basic", 8, "Dança sem Fim", "Endless Dance")]],
      body: [[gift("pace", 5, "Pé Leve", "Light Foot"), gift("guard", 3, "Desviar", "Dodge")], [gift("leech", 2, "Corte Limpo", "Clean Cut"), gift("pace", 6, "Giro", "Spin")], [gift("guard", 5, "Lâmina contra Lâmina", "Blade on Blade"), gift("quick", 6, "Sempre em Movimento", "Always Moving")]],
    },
  ],
  hunter: [
    // Precisão
    {
      weapon: [[gift("single", 6, "Olho Firme", "Steady Eye"), gift("basic", 5, "Corda Nova", "New String")], [gift("hunt", 10, "Presa Ferida", "Wounded Prey"), gift("single", 8, "Respirar e Soltar", "Breathe and Loose")], [gift("single", 12, "Uma Flecha Basta", "One Arrow Will Do"), gift("hunt", 18, "Tiro Final", "Final Shot")]],
      body: [[gift("guard", 3, "Atrás do Arco", "Behind the Bow"), gift("pace", 5, "Trilha Conhecida", "Known Trail")], [gift("mana", 1, "Paciência", "Patience"), gift("bless", 25, "Calma Longa", "Long Calm")], [gift("pace", 8, "Nunca Alcançado", "Never Caught"), gift("guard", 5, "Couro de Caça", "Hunting Leather")]],
    },
    // Armadilha
    {
      weapon: [[gift("hold", 15, "Nó Apertado", "Tight Knot"), gift("dot", 15, "Farpa Suja", "Dirty Barb")], [gift("area", 8, "Estilhaços", "Shrapnel"), gift("hold", 20, "Dentes de Ferro", "Iron Teeth")], [gift("hold", 30, "Sem Saída", "No Way Out"), gift("dot", 30, "Estacas", "Stakes")]],
      body: [[gift("pace", 5, "Pisar Leve", "Tread Lightly"), gift("guard", 3, "Camuflagem", "Camouflage")], [gift("regen", 1, "Esperar", "Waiting"), gift("mana", 1, "Isca", "Bait")], [gift("guard", 5, "Dono do Terreno", "Lord of the Ground"), gift("pace", 8, "Rota de Fuga", "Escape Route")]],
    },
    // Tempestade
    {
      weapon: [[gift("area", 6, "Flechas Soltas", "Loose Arrows"), gift("pet", 10, "Falcão Treinado", "Trained Falcon")], [gift("quick", 4, "Mão na Aljava", "Hand in the Quiver"), gift("area", 8, "Céu de Penas", "Sky of Feathers")], [gift("area", 12, "Dilúvio de Flechas", "Deluge of Arrows"), gift("pet", 20, "Olho do Falcão", "Falcon's Eye")]],
      body: [[gift("pace", 5, "Vento nas Costas", "Wind at the Back"), gift("mana", 1, "Ar da Serra", "Mountain Air")], [gift("guard", 3, "Rajada Contrária", "Headwind"), gift("regen", 1, "Brisa Mansa", "Soft Breeze")], [gift("pace", 8, "Leve como Pena", "Light as a Feather"), gift("guard", 5, "No Olho do Vento", "In the Eye of the Wind")]],
    },
  ],
};

/**
 * The gift of level 50, for the calling and its trail. One side is new to the game: a spell that comes for free now
 * and then (`echo`), and a breath that saves once a minute (`ward`). The other goes further on the road already taken.
 */
export const MASTERS: Record<BranchId, (trail: 0 | 1 | 2) => { weapon: Pair; body: Pair }> = {
  guardian: () => ({ weapon: [gift("echo", 10, "Martelo que Ressoa", "Ringing Hammer"), gift("block", 5, "Baluarte Eterno", "Eternal Bulwark")], body: [gift("ward", 25, "Último Bastião", "The Last Bastion"), gift("thorns", 8, "Armadura Viva", "Living Armour")] }),
  berserker: () => ({ weapon: [gift("echo", 10, "Golpe Repetido", "The Blow Again"), gift("fury", 15, "Fúria sem Fundo", "Bottomless Fury")], body: [gift("ward", 20, "Hoje Não", "Not Today"), gift("leech", 3, "Sangue por Sangue", "Blood for Blood")] }),
  elemental: () => ({ weapon: [gift("echo", 12, "Eco Arcano", "Arcane Echo"), gift("spell", 8, "Foco Absoluto", "Absolute Focus")], body: [gift("ward", 25, "Casulo", "Cocoon"), gift("mana", 3, "Poço sem Fundo", "Bottomless Well")] }),
  curse: (trail) => ({ weapon: [gift("echo", 12, "Maldição Repetida", "The Curse Again"), trail === 2 ? gift("pet", 20, "Corte dos Mortos", "Court of the Dead") : gift("dot", 22, "Praga Antiga", "Old Plague")], body: [gift("ward", 20, "Pacto de Reserva", "The Spare Pact"), gift("leech", 3, "Fome", "Hunger")] }),
  classic: (trail) => ({ weapon: [gift("echo", 12, "Prece Ouvida", "A Prayer Heard"), trail === 2 ? gift("spell", 8, "Sentença", "Sentence") : gift("aid", 20, "Mãos Abertas", "Open Hands")], body: [gift("ward", 25, "Graça", "Grace"), gift("bless", 25, "Bênção sem Fim", "Endless Blessing")] }),
  naturalist: (trail) => ({ weapon: [gift("echo", 12, "Estação que Volta", "The Season Returns"), trail === 2 ? gift("pet", 20, "Voz da Matilha", "Voice of the Pack") : trail === 1 ? gift("form", 12, "Fera Inteira", "The Whole Beast") : gift("dot", 22, "Raiz Funda", "Deep Root")], body: [gift("ward", 25, "Casca Grossa", "Thick Bark"), trail === 2 ? gift("stay", 30, "Sangue da Terra", "Blood of the Land") : gift("thorns", 8, "Roseira Brava", "Wild Briar")] }),
  assassin: () => ({ weapon: [gift("echo", 10, "Duas Vezes", "Twice"), gift("crit", 8, "Ponto Vital", "Vital Point")], body: [gift("ward", 20, "Dobra da Sombra", "Fold of Shadow"), gift("pace", 8, "Passo sem Som", "Soundless Step")] }),
  hunter: () => ({ weapon: [gift("echo", 10, "Flecha Gêmea", "Twin Arrow"), gift("crit", 8, "Olho de Falcão", "Eye of the Hawk")], body: [gift("ward", 20, "Fôlego de Caçada", "Hunter's Breath"), gift("speed", 8, "Mão Leve", "Light Hand")] }),
};
