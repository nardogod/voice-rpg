/**
 * The words spoken to cast each spell. The weakest spell of a family is a single word; stronger ones
 * add "Gran", then "Gran Vis". Every root is a word speech recognition already knows, picked to
 * sound unlike the others of the same branch. To rename a spell, change its line here.
 */
export const POWER_WORDS: Record<string, string> = {
  // Healing
  exura: "Vita",
  exura_heal: "Vita Gran",
  greater_heal: "Vita Gran Vis",
  salvation: "Vita Eterna",
  regrowth: "Vita Gran",
  bloom: "Vita Gran Vis",
  renew: "Fênix",
  // For the party: these pick who needs them most
  exura_sio: "Gênesis",
  exura_gran_sio: "Gênesis Gran",
  exura_vis_sio: "Gênesis Gran Vis",
  bastion: "Baluarte",
  glory: "Glória",
  purity: "Pureza",
  miracle: "Milagre",
  harmony: "Harmonia",
  springtime: "Primavera",
  // The way home, for everyone
  recall: "Retorno",
  // Light
  utevo_lux: "Lux",
  utevo_gran_lux: "Lux Gran",
  utevo_vis_lux: "Lux Gran Vis",
  // Weapons
  shield_slam: "Titan",
  crushing_blow: "Titan Gran",
  earthshaker: "Titan Gran Vis",
  heavy_strike: "Titan",
  reckless_swing: "Titan Gran",
  rampage: "Titan Gran Vis",
  bleed: "Rubra",
  blood_thirst: "Rubra Gran",
  execute: "Rubra Gran Vis",
  whirlwind: "Vórtex",
  fan_of_knives: "Vórtex",
  battle_cry: "Bravura",
  // Protection
  guard: "Égide",
  iron_wall: "Égide Gran",
  magic_shield: "Égide",
  ward: "Égide",
  shadow_veil: "Égide",
  // Elements
  fireball: "Flama",
  flame_wave: "Flama Gran",
  meteor: "Flama Gran Vis",
  explosive_arrow: "Flama",
  energy_beam: "Fulgor",
  chain_lightning: "Fulgor Gran",
  static_spark: "Faísca",
  storm_eye: "Trovoada",
  furnace: "Fornalha",
  sunfall: "Solaris",
  frostbite: "Geada",
  glacial_grip: "Nevasca",
  winter_crown: "Boreal Gran Vis",
  ice_spike: "Boreal",
  arcane_burst: "Arcana",
  // The first spells in the shape of each path. The shields keep the word of the Arcane Shield.
  fire_breath: "Labareda",
  ember_lance: "Brasa",
  eruption: "Vulcão",
  volt_orb: "Centelha",
  volt_lance: "Relâmpago",
  tempest: "Tempestade",
  ice_orb: "Cristal",
  ice_ray: "Ártico",
  avalanche: "Avalanche",
  flame_shield: "Égide",
  storm_shield: "Égide",
  ice_shield: "Égide",
  // Holy
  holy_bolt: "Lumen",
  judgement: "Lumen Gran",
  holy_strike: "Lumen",
  divine_light: "Aurora",
  // Death and poison
  life_drain: "Umbra",
  death_strike: "Umbra Gran",
  shadow_strike: "Umbra",
  assassinate: "Umbra Gran",
  death_dance: "Umbra Gran Vis",
  poison: "Cicuta",
  plague: "Cicuta Gran",
  envenom: "Cicuta",
  poison_arrow: "Cicuta",
  blind: "Eclipse",
  smoke_bomb: "Eclipse",
  // Levels 16 and 22
  living_rampart: "Égide Gran Vis",
  oath_hammer: "Lumen Gran",
  red_gale: "Vórtex Gran",
  last_breath: "Vórtex Gran Vis",
  white_silence: "Boreal Gran",
  falling_star: "Fulgor Gran Vis",
  black_bloom: "Cicuta Gran Vis",
  harvest: "Umbra Gran Vis",
  dawn_chorus: "Fênix Gran",
  noon_verdict: "Lumen Gran Vis",
  hungry_grove: "Liana Gran Vis",
  mountain_wakes: "Flora Gran Vis",
  widows_kiss: "Cicuta Gran",
  thousand_cuts: "Vórtex Gran",
  comet_arrow: "Flama Gran",
  end_of_the_hunt: "Oráculo Gran",
  hex: "Anátema",
  prism: "Prisma",
  prism_veil: "Prisma",
  shackles: "Nexus",
  // Nature
  thorn_lash: "Flora",
  wild_storm: "Flora Gran",
  vine_grip: "Liana",
  ancient_roots: "Liana Gran",
  snare: "Liana",
  // Bow
  double_shot: "Sagitta",
  arrow_rain: "Sagitta Gran",
  volley: "Sagitta Gran Vis",
  eagle_eye: "Áquila",
  expose_weakness: "Oráculo",
  prey_mark: "Oráculo",
  // The rules of their own
  mirror_wall: "Reflexo",
  bark_skin: "Reflexo",
  final_oath: "Juramento",
  guardian_light: "Santuário",
  blood_price: "Sacrifício",
  frenzy: "Frenesi",
  quick_hands: "Frenesi",
  inner_well: "Mantra",
  unravel: "Colapso",
  dark_pact: "Pacto",
  bound_shade: "Espectro",
  absolution: "Catarse",
  grove_beast: "Totem",
  vanish: "Miragem",
  hunting_hawk: "Falcão",
  steady_aim: "Horizonte",
};

/** What phones tend to write instead, when the sound alone does not settle it. */
const HEARD_AS: Record<string, string[]> = {
  vita: ["vida", "fita", "evita", "veeta", "vito", "rita"],
  lux: ["luz", "looks", "lucks", "luxe"],
  flama: ["fama", "flamma", "chama", "flamer"],
  titan: ["tita", "tighten", "titanic"],
  fulgor: ["full gore", "vulgar", "full gor"],
  egide: ["egito", "aegis", "ageed", "e gide"],
  lumen: ["lume", "loomen"],
  umbra: ["ombro", "sombra", "umbrella", "penumbra"],
  flora: ["floral", "floor a"],
  fenix: ["phoenix", "feniks"],
  cicuta: ["se cuta", "sicuta", "secute a"],
  aurora: ["a hora"],
  vortex: ["vortice", "vertex"],
  rubra: ["rubro", "rubrica"],
  sagitta: ["sagitario", "sagita", "sajita", "sagittarius"],
  aquila: ["aguia", "akila", "a killer"],
  oraculo: ["oracle", "o oraculo", "oracular"],
  anatema: ["anathema", "anna tema", "ana tema"],
  liana: ["leanna", "liane", "iliana"],
  faisca: ["fisca", "faiscas", "fire ska"],
  trovoada: ["trovoadas", "trovao"],
  fornalha: ["fornalhas", "for nalia"],
  solaris: ["solares", "solar is"],
  labareda: ["labaredas", "la bareda", "lavareda"],
  brasa: ["brasas", "braza", "brazza"],
  vulcao: ["volcano", "vulcoes", "vulcan"],
  centelha: ["sentelha", "centelhas", "cem telhas"],
  relampago: ["relampagos", "re lampago"],
  tempestade: ["tempestades", "tempest"],
  cristal: ["crystal", "cristais"],
  artico: ["arctic", "articulo", "articos"],
  avalanche: ["avalanches", "avalancha", "a valanche"],
  geada: ["jada", "gelada", "geadas"],
  nevasca: ["nevascas", "nevada"],
  boreal: ["aurora boreal", "borealis"],
  arcana: ["arcane", "arcano", "arcanna"],
  bravura: ["bravo"],
  prisma: ["prismas", "prism", "prima", "crisma"],
  genesis: ["genese", "genisis", "gene sis", "jenesis", "genesis"],
  baluarte: ["bulwark", "balu arte"],
  gloria: ["glory"],
  pureza: ["purity"],
  milagre: ["milagres", "milagro", "miracle"],
  harmonia: ["harmony", "armonia"],
  primavera: ["prima vera"],
  eclipse: ["eclipsi"],
  reflexo: ["reflexos", "reflex", "reflects"],
  juramento: ["juramentos", "jura mento"],
  santuario: ["sanctuary", "santuarios"],
  sacrificio: ["sacrifice", "sacrificios"],
  frenesi: ["frenzy", "frenezi", "freneze"],
  mantra: ["mantras", "manta"],
  colapso: ["collapse", "colapsa"],
  pacto: ["pact", "pactos", "impacto"],
  espectro: ["spectre", "espectros", "specter"],
  catarse: ["catharsis", "catarsi"],
  totem: ["totens", "tote"],
  miragem: ["mirage", "miragens", "viragem"],
  falcao: ["falcon", "falcoes", "falcom"],
  horizonte: ["horizon", "horizontes"],
};

const plain = (text: string) =>
  text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();

/** Two spellings of the same sound give the same key: "exura", "ezura" and "esura" all match. */
export function soundKey(text: string): string {
  return plain(text)
    .replace(/ /g, "")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/c(?=[eiy])/g, "s")
    .replace(/g(?=[eiy])/g, "j")
    .replace(/ch|sh/g, "x")
    .replace(/qu|[cq]/g, "k")
    .replace(/h/g, "")
    .replace(/[xz]/g, "s")
    .replace(/w/g, "v")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/[mn]$/, "");
}

/** Letters to add, drop or swap to turn one word into the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const GRAN = "gran|gram|grand|grande|grandes|grao|graos|gra|grana|granny|grant|green|brand|cran";
const VIS = "vis|viz|vez|vezes|ves|bis|vice|vi|visse|v|fis|this|veis";
const TIER = new RegExp(`^(.+?) (?:(${GRAN})(?: (${VIS}))?|(eterna|eterno|eternal|interna))$`);

const ROOTS = [...new Set(Object.values(POWER_WORDS).map((words) => plain(words).split(" ")[0]))];
const EXACT = new Map<string, string>();
for (const root of ROOTS) for (const form of [root, ...(HEARD_AS[root] ?? [])]) EXACT.set(soundKey(form), root);
const ROOT_KEYS = ROOTS.map((root) => [root, soundKey(root)] as const);

function rootOf(heard: string, loose: boolean): string | null {
  const key = soundKey(heard);
  const exact = EXACT.get(key);
  if (exact || !loose || key.length < 5) return exact ?? null;
  const near = ROOT_KEYS.map(([root, rootKey]) => [root, rootKey.length < 5 ? 9 : distance(key, rootKey)] as const).sort((a, b) => a[1] - b[1]);
  return near[0][1] <= 1 && near[1][1] > near[0][1] ? near[0][0] : null;
}

export interface SpokenPower { root: string; tier: 1 | 2 | 3 | "eterna" }

/**
 * Understands a whole utterance as power words. It never looks for them inside a longer sentence,
 * so talking near the phone does not cast anything. `loose` forgives one wrong letter.
 */
export function hearPower(text: string, loose = true): SpokenPower | null {
  let said = plain(text).replace(/^(?:lancar|conjurar|usar|cast|use) /, "");
  // "flama flama" is somebody repeating the word, not two spells.
  const half = said.slice(0, (said.length - 1) / 2);
  if (half && said === `${half} ${half}`) said = half;
  if (!said) return null;
  said = said.replace(/\b(granvis|gran ?vez|grandvis)\b/, "gran vis");
  const parts = said.match(TIER);
  if (parts) {
    const root = rootOf(parts[1], loose);
    if (root) return { root, tier: parts[4] ? "eterna" : parts[3] ? 3 : 2 };
  }
  const root = rootOf(said, loose);
  return root ? { root, tier: 1 } : null;
}

const tierOf = (words: string): SpokenPower["tier"] => (/ Eterna$/.test(words) ? "eterna" : / Gran Vis$/.test(words) ? 3 : / Gran$/.test(words) ? 2 : 1);
const powerOf = (spellId: string): SpokenPower | null => {
  const words = POWER_WORDS[spellId];
  return words ? { root: plain(words).split(" ")[0], tier: tierOf(words) } : null;
};

/** The spell of this list those words cast, if there is one. */
export function spellByPower<T extends { id: string }>(spells: readonly T[], text: string, loose = true): T | null {
  const said = hearPower(text, loose);
  if (!said) return null;
  return spells.find(({ id }) => {
    const power = powerOf(id);
    return power?.root === said.root && power.tier === said.tier;
  }) ?? null;
}

/** "Gênesis Gran" or "Gênesis Nardo": a heal for a friend, with the name when one was said. */
export function hearFriendHeal(text: string): { spellId: string; name?: string } | null {
  const said = plain(text).replace(/^(?:lancar|conjurar|usar|cast|use) /, "").split(" ");
  const raw = text.trim().split(/\s+/).slice(-said.length);
  for (let size = Math.min(3, said.length); size >= 1; size -= 1) {
    const rest = raw.slice(size).join(" ").replace(/^(?:em|no|na|para|on|to)\s+/i, "");
    const power = hearPower(said.slice(0, size).join(" "), rest === "");
    if (power?.root !== "genesis" || power.tier === "eterna") continue;
    return { spellId: ["exura_sio", "exura_gran_sio", "exura_vis_sio"][power.tier - 1], name: rest || undefined };
  }
  return null;
}

/** Whether a stronger spell starts with the same word, so the game waits to hear the rest. */
export function hasLongerPower(spells: readonly { id: string }[], spellId: string): boolean {
  const mine = powerOf(spellId);
  if (!mine || mine.tier === 3 || mine.tier === "eterna") return false;
  return spells.some(({ id }) => id !== spellId && powerOf(id)?.root === mine.root && powerOf(id)?.tier !== 1 && powerOf(id)?.tier !== mine.tier);
}

/** Picks, among the guesses for one phrase, the one that is a power word. */
export function pickGuess(guesses: string[]): string {
  if (guesses.length < 2 || hearPower(guesses[0], false)) return guesses[0] ?? "";
  return guesses.slice(1).find((guess) => hearPower(guess, false)) ?? guesses[0];
}

export const wordsFor = (spell: { id: string; name: string; namePt: string }, pt: boolean): string => POWER_WORDS[spell.id] ?? (pt ? spell.namePt : spell.name);
