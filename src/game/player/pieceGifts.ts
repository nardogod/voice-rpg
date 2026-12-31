import type { BranchId, Perk, PerkKind } from "../types";
import type { Pair } from "./talents";

/**
 * What the pieces are for. The helmet keeps its bearer alive, each calling in its own way: a guardian closes his wounds, a
 * mage pays with mana, an assassin drinks from the weak spot. The legs carry the strength of the calling: here is its side
 * of each pair, and the other comes from the trail (pieces.ts). The boots are the pace: feet, dodges and waits.
 */
const gift = (kind: PerkKind, value: number, pt: string, en: string): Perk => ({ kind, value, name: { pt, en } });
type Four<T> = [T, T, T, T];
export const HEAD_GIFTS: Record<BranchId, Four<Pair>> = {
  guardian: [
    [gift("scar", 8, "Ferida que Fecha", "Closing Wound"), gift("block", 2, "Viseira Baixa", "Lowered Visor")],
    [gift("stand", 8, "Último de Pé", "Last One Standing"), gift("regen", 1, "Fôlego de Ferro", "Iron Breath")],
    [gift("scar", 14, "Carne de Muralha", "Rampart Flesh"), gift("feast", 3, "Vitória que Cura", "Healing Victory")],
    [gift("ward", 15, "Milagre do Elmo", "Miracle of the Helm"), gift("stand", 15, "Não Passarão", "None Shall Pass")],
  ],
  berserker: [
    [gift("leech", 1, "Gosto de Sangue", "Taste of Blood"), gift("feast", 3, "Banquete", "Feast")],
    [gift("gore", 2, "Golpe que Alimenta", "Feeding Blow"), gift("stand", 8, "Dor Surda", "Dull Pain")],
    [gift("scar", 12, "Cicatriz Quente", "Hot Scar"), gift("feast", 5, "Fome de Guerra", "War Hunger")],
    [gift("leech", 2, "Beber a Batalha", "Drink the Battle"), gift("stand", 15, "Recusar a Morte", "Refuse to Die")],
  ],
  elemental: [
    [gift("soak", 8, "Véu de Mana", "Veil of Mana"), gift("verse", 0.5, "Palavra que Cura", "Mending Word")],
    [gift("feast", 3, "Cinzas do Inimigo", "Ashes of the Foe"), gift("soak", 10, "Mente sobre a Carne", "Mind over Flesh")],
    [gift("verse", 0.8, "Fluxo Vital", "Vital Flow"), gift("guard", 2.5, "Coroa Arcana", "Arcane Crown")],
    [gift("soak", 15, "Corpo de Energia", "Body of Energy"), gift("ward", 15, "Fênix", "Phoenix")],
  ],
  curse: [
    [gift("seep", 8, "Praga que Nutre", "Nourishing Plague"), gift("soak", 6, "Dívida em Mana", "Debt in Mana")],
    [gift("feast", 3, "Colher Almas", "Reap Souls"), gift("leech", 1, "Beijo de Vampiro", "Vampire's Kiss")],
    [gift("seep", 14, "Parasita Mestre", "Master Parasite"), gift("verse", 0.8, "Sussurro Vital", "Vital Whisper")],
    [gift("soak", 12, "Pacto Azul", "Blue Pact"), gift("ward", 15, "Morte Adiada", "Death Postponed")],
  ],
  classic: [
    [gift("heal", 4, "Auréola", "Halo"), gift("verse", 0.5, "Oração Constante", "Constant Prayer")],
    [gift("soak", 8, "Escudo da Alma", "Shield of the Soul"), gift("regen", 1, "Paz Interior", "Inner Peace")],
    [gift("verse", 1, "Salmo Vivo", "Living Psalm"), gift("guard", 2.5, "Mitra Sagrada", "Holy Mitre")],
    [gift("heal", 8, "Mão do Céu", "Hand of Heaven"), gift("ward", 15, "Anjo da Guarda", "Guardian Angel")],
  ],
  naturalist: [
    [gift("regen", 1, "Seiva", "Sap"), gift("seep", 8, "Raiz que Bebe", "Drinking Root")],
    [gift("scar", 8, "Casca que Refaz", "Regrowing Bark"), gift("feast", 3, "Ciclo da Vida", "Cycle of Life")],
    [gift("seep", 12, "Flor Carnívora", "Carnivorous Flower"), gift("guard", 2.5, "Coroa de Galhos", "Crown of Branches")],
    [gift("scar", 15, "Primavera", "Spring"), gift("verse", 1, "Canto da Mata", "Song of the Woods")],
  ],
  assassin: [
    [gift("gore", 2, "Ponto Vital", "Vital Point"), gift("feast", 3, "Contrato Pago", "Contract Paid")],
    [gift("seep", 8, "Veneno Doce", "Sweet Venom"), gift("leech", 1, "Lâmina Sedenta", "Thirsty Blade")],
    [gift("gore", 3, "Roubar o Fôlego", "Steal the Breath"), gift("stand", 10, "Encurralado", "Cornered")],
    [gift("feast", 6, "Noite Farta", "Plentiful Night"), gift("ward", 15, "Morte Fingida", "Feigned Death")],
  ],
  hunter: [
    [gift("feast", 3, "Carne de Caça", "Game Meat"), gift("regen", 1, "Vida ao Ar Livre", "Life Outdoors")],
    [gift("gore", 2, "Tiro Certeiro", "True Shot"), gift("stand", 8, "Instinto de Presa", "Instinct of Prey")],
    [gift("leech", 1, "Flecha Farpada", "Barbed Arrow"), gift("feast", 5, "Troféu Fresco", "Fresh Trophy")],
    [gift("scar", 15, "Remédio do Mato", "Bush Remedy"), gift("ward", 15, "Sobrevivente", "Survivor")],
  ],
};
export const LEGS_GIFTS: Record<BranchId, Four<Perk>> = {
  guardian: [gift("thorns", 2, "Placas com Farpas", "Barbed Plates"), gift("hold", 8, "Peso do Aço", "Weight of Steel"), gift("mob", 6, "Cercado e Feliz", "Surrounded and Glad"), gift("stun", 5, "Passo do Titã", "Titan's Step")],
  berserker: [gift("open", 5, "Primeira Pancada", "First Strike"), gift("fury", 6, "Sangue nos Olhos", "Blood in the Eyes"), gift("mob", 7, "No Meio Deles", "In Their Midst"), gift("fury", 10, "À Beira do Abismo", "On the Brink")],
  elemental: [gift("spell", 2, "Base Firme", "Firm Stance"), gift("area", 5, "Explosão Larga", "Wide Burst"), gift("open", 6, "Abertura", "Opening"), gift("spell", 4, "Canal Aberto", "Open Channel")],
  curse: [gift("mob", 5, "Contágio de Medo", "Contagious Fear"), gift("hold", 10, "Pernas de Chumbo", "Legs of Lead"), gift("open", 6, "Mau Presságio", "Ill Omen"), gift("spell", 4, "Voz do Além", "Voice from Beyond")],
  classic: [gift("aid", 6, "Mãos Estendidas", "Outstretched Hands"), gift("bless", 10, "Joelhos em Prece", "Bended Knees"), gift("open", 5, "Primeira Luz", "First Light"), gift("spell", 4, "Verbo Forte", "Strong Word")],
  naturalist: [gift("open", 5, "Bote", "Pounce"), gift("bless", 10, "Raiz Longa", "Long Root"), gift("mob", 6, "Estouro", "Stampede"), gift("spell", 4, "Força da Terra", "Strength of the Earth")],
  assassin: [gift("crit", 2, "Ângulo Certo", "Right Angle"), gift("open", 8, "Surpresa", "Surprise"), gift("hunt", 8, "Terminar o Serviço", "Finish the Job"), gift("crit", 4, "Golpe Perfeito", "Perfect Blow")],
  hunter: [gift("crit", 2, "Joelho no Chão", "Knee on the Ground"), gift("open", 6, "Tiro de Longe", "Far Shot"), gift("single", 5, "Alvo Escolhido", "Chosen Target"), gift("crit", 4, "Mira Estável", "Steady Aim")],
};
export const BOOTS_GIFTS: Record<BranchId, Four<Pair>> = {
  guardian: [
    [gift("loose", 15, "Passo Pesado", "Heavy Step"), gift("pace", 3, "Marcha", "March")],
    [gift("quick", 2, "Pronto de Novo", "Ready Again"), gift("hold", 8, "Fincar o Pé", "Dig In")],
    [gift("loose", 25, "Imparável", "Unstoppable"), gift("spur", 10, "Avançar a Linha", "Advance the Line")],
    [gift("flow", 0.5, "Ritmo de Guerra", "Rhythm of War"), gift("pace", 5, "Marcha Forçada", "Forced March")],
  ],
  berserker: [
    [gift("spur", 10, "Próximo!", "Next!"), gift("pace", 3, "Investida", "Charge")],
    [gift("speed", 2, "Pés Ligeiros", "Quick Feet"), gift("loose", 15, "Romper Correntes", "Break Chains")],
    [gift("spur", 18, "Corrida Sangrenta", "Bloody Run"), gift("flow", 0.5, "Sem Pausa", "No Pause")],
    [gift("speed", 4, "Vendaval", "Gale"), gift("evade", 4, "Dança Bruta", "Brutal Dance")],
  ],
  elemental: [
    [gift("quick", 2, "Conjurar Andando", "Casting on the Move"), gift("flee", 10, "Passo de Emergência", "Emergency Step")],
    [gift("pace", 3, "Pés de Vapor", "Feet of Steam"), gift("evade", 3, "Miragem", "Mirage")],
    [gift("flow", 0.5, "Reação em Cadeia", "Chain Reaction"), gift("quick", 3, "Fluxo Rápido", "Quick Flow")],
    [gift("flee", 20, "Rastro de Luz", "Trail of Light"), gift("mana", 2, "Solo de Mana", "Ground of Mana")],
  ],
  curse: [
    [gift("loose", 15, "Meio Fantasma", "Half a Ghost"), gift("quick", 2, "Verso Curto", "Short Verse")],
    [gift("flee", 10, "Fugir da Cova", "Flee the Grave"), gift("pace", 3, "Deslizar", "Glide")],
    [gift("flow", 0.5, "Alma por Tempo", "Soul for Time"), gift("evade", 3, "Névoa", "Mist")],
    [gift("quick", 4, "Boca Ligeira", "Quick Tongue"), gift("loose", 30, "Intangível", "Intangible")],
  ],
  classic: [
    [gift("quick", 2, "Procissão", "Procession"), gift("loose", 15, "Passo Bento", "Blessed Step")],
    [gift("pace", 3, "Socorro Veloz", "Swift Rescue"), gift("mana", 1, "Peregrino", "Pilgrim")],
    [gift("quick", 3, "Reza Breve", "Brief Prayer"), gift("flee", 15, "Asas nos Pés", "Winged Feet")],
    [gift("evade", 5, "Providência", "Providence"), gift("mana", 2, "Chão Sagrado", "Hallowed Ground")],
  ],
  naturalist: [
    [gift("pace", 3, "Pé no Mato", "Foot in the Woods"), gift("spur", 10, "Perseguir", "Pursue")],
    [gift("loose", 15, "Cipó Solto", "Loose Vine"), gift("quick", 2, "Estação Curta", "Short Season")],
    [gift("pace", 4, "Trilha dos Lobos", "Trail of Wolves"), gift("evade", 3, "Passo de Cervo", "Deer's Step")],
    [gift("flow", 0.8, "Natureza Viva", "Living Nature"), gift("spur", 20, "Matilha em Corrida", "Pack on the Run")],
  ],
  assassin: [
    [gift("evade", 3, "Pé de Gato", "Cat's Foot"), gift("pace", 3, "Sola Macia", "Soft Sole")],
    [gift("spur", 12, "Sumir na Rua", "Lost in the Street"), gift("quick", 2, "Truque Pronto", "Ready Trick")],
    [gift("evade", 4, "Intocável", "Untouchable"), gift("flow", 0.5, "Um Atrás do Outro", "One After Another")],
    [gift("spur", 22, "Já no Próximo", "On to the Next"), gift("speed", 4, "Dança das Facas", "Dance of Knives")],
  ],
  hunter: [
    [gift("pace", 3, "Rastreador", "Tracker"), gift("evade", 3, "Rolar", "Roll")],
    [gift("speed", 2, "Tiro Andando", "Shot on the Move"), gift("flee", 10, "Manter Distância", "Keep Away")],
    [gift("pace", 4, "Pé de Vento", "Foot of Wind"), gift("spur", 15, "Atrás da Presa", "After the Prey")],
    [gift("speed", 4, "Passo e Flecha", "Step and Arrow"), gift("flow", 0.8, "Caçada sem Fim", "Endless Hunt")],
  ],
};
