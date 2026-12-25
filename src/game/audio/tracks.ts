/**
 * The soundtrack, written as text. Melodies are bars split by "|", notes are "name:beats" (one beat
 * when left out) and "-" is a rest. Every tune was written for this game.
 */
export type Voice = "flute" | "harp" | "lute" | "reed" | "bell" | "strings" | "horn";
export type Drum = "none" | "soft" | "march" | "sand" | "war" | "heart";

export interface Track {
  name: string;
  bpm: number;
  /** Beats per bar. */
  meter: number;
  lead: Voice;
  /** Who plays the broken chords under the tune. */
  backing: Voice;
  /** Chord tones by eighth note: 0 is the root, 1 the third, 2 the fifth, 3 the octave; "." is silence. */
  pattern: string;
  drum: Drum;
  pad: boolean;
  chords: string;
  melody: string;
}

const SONGS = {
  village: {
    name: "Fonte da Vila", bpm: 92, meter: 4, lead: "flute", backing: "harp", pattern: "02132312", drum: "none", pad: true,
    chords: "G D Em C G D C D Em Bm C G Am G D G",
    melody: `B4 D5 G5:1.5 A5:.5|F#5:2 E5 D5|G5 E5 B4:1.5 D5:.5|E5:3 -|D5 B4 G4 B4|A4:1.5 B4:.5 D5:2|C5 E5 D5 C5|A4:3 -
      |E5 G5 B5:1.5 A5:.5|F#5:2 D5 F#5|G5 E5 C5 E5|D5:3 B4|C5 E5 A5:1.5 G5:.5|G5 D5 B4 D5|A4 D5 F#5:.5 E5:.5 D5|G4:3 -`,
  },
  meadows: {
    name: "Campos Verdes", bpm: 112, meter: 3, lead: "lute", backing: "harp", pattern: "021232", drum: "soft", pad: false,
    chords: "C F C G Am F G G F C Dm Am F G C C",
    melody: `G4 C5 E5|F5:1.5 E5:.5 D5|E5:2 C5|D5:3|C5 E5 A5|A5:1.5 G5:.5 F5|G5:2 E5|D5:2 -
      |A4 C5 F5|E5:1.5 D5:.5 C5|D5 F5 A5|G5:2 E5|F5 E5 D5|B4:1.5 C5:.5 D5|C5:3|-:3`,
  },
  caves: {
    name: "Ecos de Picareta", bpm: 76, meter: 4, lead: "bell", backing: "lute", pattern: "0..2.1..", drum: "none", pad: true,
    chords: "Dm Dm Bb A Dm Gm A Dm Gm Dm Bb F Gm Dm A Dm",
    melody: `D5:2 - F5|E5:1.5 D5:.5 A4:2|Bb4:2 D5 -|C#5:3 -|D5:2 - A5|G5:1.5 F5:.5 D5:2|E5:2 C#5 -|D5:3 -
      |G4:2 Bb4 D5|F5:2 E5 D5|Bb4:2 - D5|C5:3 -|Bb4 D5 G5:2|F5:1.5 E5:.5 D5:2|C#5 E5 A4:2|D5:3 -`,
  },
  havoc: {
    name: "Ossos ao Vento", bpm: 84, meter: 4, lead: "reed", backing: "lute", pattern: "0.23.2.1", drum: "heart", pad: true,
    chords: "Em Em D C Em G D B Am Em C D Am C B Em",
    melody: `E4 G4 B4:2|A4:1.5 G4:.5 E4:2|F#4 A4 D5:2|C5:1.5 B4:.5 G4:2|E5:2 D5 B4|D5:1.5 B4:.5 G4:2|A4 B4 A4 F#4|D#4:3 -
      |A4 C5 E5:2|D5:1.5 B4:.5 G4:2|E4 G4 C5 B4|A4:3 -|C5 B4 A4:2|G4 E4 G4 C5|B4:1.5 A4:.5 F#4 D#4|E4:3 -`,
  },
  forest: {
    name: "Trilha dos Lobos", bpm: 100, meter: 6, lead: "flute", backing: "lute", pattern: "0.23.20.23.2", drum: "soft", pad: false,
    chords: "Am G F E Am C G Am F C Dm E",
    melody: `A4:1.5 B4:.5 C5 E5:2 D5|B4:1.5 C5:.5 D5 G4:3|A4 C5 F5 E5:2 C5|B4:2 G#4 E4:3|A4:1.5 B4:.5 C5 E5:2 A5|G5:2 E5 C5:2 E5|D5:1.5 C5:.5 B4 G4 B4 D5|C5:1.5 B4:.5 A4 A4:3
      |F5:2 A5 G5 F5 E5|E5:2 G5 E5 D5 C5|D5 F5 A4 D5 C5 A4|B4:2 G#4 B4 D5 G#4`,
  },
  mine: {
    name: "Canção dos Anões", bpm: 88, meter: 4, lead: "horn", backing: "lute", pattern: "0.0.2.1.", drum: "march", pad: false,
    chords: "Gm Gm F Eb Gm Cm D Gm Eb Bb Cm Gm Eb F D Gm",
    melody: `G4 G4 Bb4 D5|C5:1.5 Bb4:.5 G4:2|A4 A4 C5 F4|G4:3 -|G4 G4 Bb4 D5|Eb5:1.5 D5:.5 C5:2|D5 C5 A4 F#4|G4:3 -
      |Bb4:2 Eb5 D5|D5:1.5 C5:.5 Bb4:2|C5 Eb5 D5 C5|Bb4 A4 G4:2|G4 Bb4 Eb5:2|C5 A4 F4 A4|D5:1.5 C5:.5 A4 F#4|G4:3 -`,
  },
  swamp: {
    name: "Névoa Baixa", bpm: 72, meter: 6, lead: "reed", backing: "harp", pattern: "0..2..3..1..", drum: "none", pad: true,
    chords: "Cm Ab Fm G Cm Eb Ab G Fm Cm Ab G",
    melody: `G4:2 C5 Eb5:3|C5:2 Bb4 Ab4:3|F4:2 Ab4 C5:2 Bb4|B4:3 -:3|C5:2 D5 Eb5:2 G5|Bb4:2 Eb5 G4:3|Ab4:2 C5 Eb5 D5 C5|D5:3 B4:3
      |Ab4:2 C5 F5:3|Eb5:2 D5 C5:3|Eb5 C5 Ab4 C5:2 Ab4|G4:3 -:3`,
  },
  crypt: {
    name: "O Sono da Guarda", bpm: 60, meter: 4, lead: "strings", backing: "bell", pattern: "0...3...", drum: "heart", pad: true,
    chords: "Bm G Em F# Bm D Em F# G D Em Bm G Em F# Bm",
    melody: `B4:2 D5 C#5|B4:1.5 A4:.5 G4:2|E4:2 G4 B4|A#4:3 -|D5:2 F#5 E5|D5:1.5 C#5:.5 A4:2|G4 B4 E5:2|C#5:3 -
      |B4:2 D5 G5|F#5:1.5 E5:.5 D5:2|E5:2 B4 G4|F#4:3 -|G4 B4 D5:2|E5 D5 B4 G4|A#4:2 C#5 F#4|B4:3 -`,
  },
  mirage: {
    name: "Lanternas de Miragem", bpm: 100, meter: 4, lead: "lute", backing: "harp", pattern: "0.12.312", drum: "sand", pad: true,
    chords: "Em F Em Dm Am G F E Am Em F G Dm Am F E",
    melody: `E5 G5 B4:2|A4 C5 F5:2|G5:1.5 E5:.5 B4:2|D5 F5 A4:2|C5 E5 A5:2|G5:1.5 D5:.5 B4:2|A4 C5 F5 C5|G#4:3 -
      |E5 A5 C5:2|B4 E5 G5:2|F5:1.5 A5:.5 C5:2|D5 B4 G4:2|F4 A4 D5:2|E5:1.5 C5:.5 A4:2|C5 A4 F4 A4|E4:3 -`,
  },
  pyramid: {
    name: "O Sono do Touro", bpm: 76, meter: 4, lead: "horn", backing: "lute", pattern: "0..20.3.", drum: "heart", pad: true,
    chords: "Dm Bb Dm A Gm Dm Eb A Dm F Gm Dm Eb Bb A Dm",
    melody: `D4:2 F4 A4|Bb4:1.5 D5:.5 F5:2|D5 A4 F4:2|E4:3 -|G4:2 Bb4 D5|F5:1.5 D5:.5 A4:2|G4 Bb4 Eb5:2|C#5:3 -
      |D5:2 F5 A5|C5:1.5 A4:.5 F4:2|G4 Bb4 D5 Bb4|A4:3 -|Eb5:2 Bb4 G4|F4 Bb4 D5:2|E5 C#5 A4:2|D4:3 -`,
  },
  ruins: {
    name: "Quatro Nomes", bpm: 64, meter: 4, lead: "flute", backing: "strings", pattern: "0...2.3.", drum: "none", pad: true,
    chords: "Em C Am B Em G D B C G Am Em C Am B Em",
    melody: `B4:3 G4|C5:2 E5 G4|A4:1.5 C5:.5 E5:2|D#5:3 -|E5:2 G5 B4|D5:1.5 B4:.5 G4:2|F#4 A4 D5:2|B4:3 -
      |G4:2 C5 E5|D5 B4 G4:2|E5:1.5 C5:.5 A4:2|B4:3 -|C5:2 G4 E4|A4 C5 E5:2|F#5 D#5 B4:2|E5:3 -`,
  },
  burrows: {
    name: "Debaixo da Areia", bpm: 96, meter: 4, lead: "reed", backing: "bell", pattern: "0.2.0.3.", drum: "soft", pad: false,
    chords: "Am Dm Am E F C Dm E Am G F C Dm Am E Am",
    melody: `A4 C5 A4 E4|D4 F4 A4:2|C5 B4 A4 E4|G#4:3 -|F4 A4 C5:2|E5 C5 G4:2|F4 D4 F4 A4|B4:3 -
      |A4 E5 C5 A4|B4 D5 G4:2|A4 C5 F4:2|G4:3 -|D5 A4 F4 D4|E4 A4 C5:2|B4 G#4 E4:2|A4:3 -`,
  },
  belfry: {
    name: "O Sino que Não Para", bpm: 66, meter: 4, lead: "bell", backing: "strings", pattern: "0...2.1.", drum: "heart", pad: true,
    chords: "Cm Cm Ab G Cm Fm Ab G Eb Bb Ab Cm Fm Cm G Cm",
    melody: `C5:3 G4|Eb5:2 D5 C5|C5:1.5 Eb5:.5 Ab4:2|G4:3 -|G5:2 Eb5 C5|Ab4:2 C5 F5|Eb5:1.5 D5:.5 C5 Ab4|B4:3 -
      |G4:2 Bb4 Eb5|D5:1.5 F5:.5 Bb4:2|C5 Ab4 C5 Eb5|G5:3 -|F5:1.5 Eb5:.5 C5:2|Eb5 C5 G4:2|D5 B4 G4 B4|C5:3 -`,
  },
  maze: {
    name: "Paredes que Mudam", bpm: 84, meter: 4, lead: "reed", backing: "lute", pattern: "0.21.23.", drum: "sand", pad: true,
    chords: "Dm Dm Eb Dm Gm Dm Eb A Dm F Gm Eb Dm Gm A Dm",
    melody: `D5:2 A4 F4|A4:1.5 G4:.5 F4:2|G4 Bb4 Eb5:2|D5:3 -|Bb4:2 D5 G5|F5:1.5 E5:.5 D5:2|Eb5 D5 Bb4 G4|A4:3 -
      |F5:2 D5 A4|C5:1.5 A4:.5 F4:2|G4 Bb4 D5 G5|Eb5:3 -|D5:.5 E5:.5 F5 D5 A4|Bb4 G4 D5:2|C#5 E5 A4:2|D5:3 -`,
  },
  desert: {
    name: "Caravana de Salim", bpm: 104, meter: 4, lead: "reed", backing: "lute", pattern: "0.232.31", drum: "sand", pad: false,
    chords: "E E F E Am G F E Dm Am F E Dm F E E",
    melody: `E4 F4 G#4 B4|A4:.5 B4:.5 A4 G#4:2|A4 C5 A4 F4|G#4:1.5 F4:.5 E4:2|C5 B4 C5 E5|D5:1.5 B4:.5 G4:2|A4:.5 G4:.5 F4 A4 C5|B4:3 -
      |D5:1.5 E5:.5 F5 D5|C5 B4 A4:2|F5 E5 C5 A4|B4:.5 A4:.5 G#4 E4:2|D4 F4 A4 D5|C5 A4 F4 A4|G#4 F4 E4 G#4|E4:3 -`,
  },
  warroad: {
    name: "Tambores ao Longe", bpm: 94, meter: 4, lead: "horn", backing: "strings", pattern: "0.0.0.2.", drum: "war", pad: false,
    chords: "Am Am G F Am Em F E Dm Am G Am Dm F E Am",
    melody: `A4:2 E4 A4|C5:1.5 B4:.5 A4:2|B4 G4 D5:2|C5:3 -|A4:2 C5 E5|G5:1.5 E5:.5 B4:2|A4 C5 F5 C5|B4:3 -
      |D5:2 F5 E5|C5:1.5 D5:.5 E5:2|D5 B4 G4 B4|A4:3 -|F4 A4 D5:2|C5 A4 F4 A4|G#4:1.5 A4:.5 B4 E4|A4:3 -`,
  },
  fortress: {
    name: "Sala do Trono Orc", bpm: 108, meter: 4, lead: "horn", backing: "reed", pattern: "00.02.0.", drum: "war", pad: true,
    chords: "Dm Dm Eb Dm Gm Dm Eb A Dm F Eb Dm Gm Bb A Dm",
    melody: `D4 D4 F4 A4|G4:1.5 F4:.5 D4:2|Eb4 G4 Bb4 G4|A4:3 -|Bb4:1.5 A4:.5 G4 Bb4|A4 F4 D4:2|G4 Bb4 Eb5 D5|C#5:3 -
      |D5:2 A4 F4|C5:1.5 A4:.5 F4:2|G4 Bb4 G4 Eb4|D4:3 -|G4 Bb4 D5:2|F5:1.5 D5:.5 Bb4:2|A4 C#5 E5 C#5|D5:3 -`,
  },
  lair: {
    name: "Brasa Antiga", bpm: 66, meter: 4, lead: "strings", backing: "bell", pattern: "0.2.3.2.", drum: "heart", pad: true,
    chords: "Cm Cm Db Cm Fm Cm Db G Ab Eb Fm Cm Db Bbm G Cm",
    melody: `C5:2 G4 C5|Eb5:1.5 D5:.5 C5:2|Db5:2 F5 Ab5|G5:3 -|F5:1.5 Eb5:.5 C5 Ab4|G4:2 C5 Eb5|F5 Db5 Ab4 F4|B4:3 -
      |C5 Eb5 Ab5:2|G5:1.5 F5:.5 Eb5:2|C5:2 Ab4 F4|G4:3 -|Ab4 Db5 F5:2|Db5:1.5 C5:.5 Bb4:2|B4 D5 F5 D5|C5:3 -`,
  },
  ashlands: {
    name: "Passo de Fornalha", bpm: 88, meter: 4, lead: "horn", backing: "bell", pattern: "0..02..3", drum: "heart", pad: true,
    chords: "Em Em C B Em Am C B G D Am Em C Am B Em",
    melody: `E4:3 G4|B4:1.5 A4:.5 G4:2|C5:2 E5 C5|B4:3 -|G4 B4 E5:2|C5:1.5 B4:.5 A4:2|G4:2 E4 G4|F#4:3 -
      |B4:2 D5 G5|A4:2 F#4 D4|E4 A4 C5:2|B4:3 -|E5:1.5 D5:.5 C5 G4|A4:2 C5 E5|D#5 B4 F#4:2|E4:3 -`,
  },
  glacier: {
    name: "Neve Sem Eco", bpm: 58, meter: 3, lead: "bell", backing: "harp", pattern: "0.2.3.", drum: "none", pad: true,
    chords: "F#m D A E F#m Bm D E A E Bm F#m D Bm E F#m",
    melody: `C#5:3|A4:2 F#4|E5:2 C#5|B4:3|F#4 A4 C#5|D5:2 B4|A4:2 F#4|G#4:3
      |C#5 E5 A5|G#5:2 E5|F#5:2 D5|C#5:3|A4 D5 F#5|D5:2 B4|G#4:2 B4|F#4:3`,
  },
  sanctum: {
    name: "O Sol Engolido", bpm: 64, meter: 4, lead: "strings", backing: "bell", pattern: "0..3..2.", drum: "heart", pad: true,
    chords: "Gm Eb Cm D Gm Bb Ab D Eb Bb Cm Gm Ab Cm D Gm",
    melody: `D5:3 Bb4|G4:2 Bb4 Eb5|C5:1.5 D5:.5 Eb5:2|D5:3 -|G5:2 F5 D5|F5:1.5 D5:.5 Bb4:2|C5:2 Ab4 Eb4|F#4:3 -
      |G4 Bb4 Eb5:2|D5:2 F5 D5|Eb5 C5 G4:2|Bb4:3 -|Ab4 C5 Eb5 Ab5|G5:2 Eb5 C5|A4 D5 F#5:2|G5:3 -`,
  },
  reef: {
    name: "Mar de Areia", bpm: 70, meter: 3, lead: "flute", backing: "harp", pattern: "0.2.3.", drum: "soft", pad: true,
    chords: "Bm G D A Bm Em G F# D A Bm G Em G F# Bm",
    melody: `F#4:2 B4|D5:2 B4|A4 F#4 D4|E4:3|B4 D5 F#5|G5:2 E5|D5 B4 G4|A#4:3
      |A4 D5 F#5|E5:2 C#5|D5 B4 F#4|G4:3|E4 G4 B4|D5:2 G5|F#5 C#5 A#4|B4:3`,
  },
  garden: {
    name: "Nada Cresce, Nada Morre", bpm: 76, meter: 4, lead: "bell", backing: "harp", pattern: "0.23.23.", drum: "none", pad: true,
    chords: "Ab Fm Db Eb Cm Fm Db Eb Ab Eb Fm Cm Db Ab Eb Ab",
    melody: `C5:2 Eb5 Ab5|G5:1.5 F5:.5 C5:2|Db5 F5 Ab5 F5|Eb5:3 -|G4 C5 Eb5:2|F5:1.5 Eb5:.5 C5:2|Ab4 Db5 F5 Db5|Bb4:3 -
      |Eb5 Ab5 C5:2|Bb4 Eb5 G5:2|F5 C5 Ab4 F4|G4:3 -|F4 Ab4 Db5:2|Eb5:1.5 C5:.5 Ab4:2|Bb4 G4 Eb5 Bb4|Ab4:3 -`,
  },
  citadel: {
    name: "O Nome Raspado", bpm: 60, meter: 4, lead: "horn", backing: "strings", pattern: "0...2.3.", drum: "heart", pad: true,
    chords: "Dm Bb Gm A Dm F C Dm Bb F Gm A Dm Bb A Dm",
    melody: `D4:2 F4 A4|Bb4:3 A4|G4:1.5 A4:.5 Bb4 D5|C#5:3 -|D5:2 A4 F4|C5:1.5 A4:.5 F4:2|E4 G4 C5:2|D5:3 -
      |F5:2 D5 Bb4|A4:1.5 C5:.5 F5:2|D5 Bb4 G4:2|A4:3 -|F4 A4 D5 F5|D5:2 Bb4 F4|E4 A4 C#5:2|D5:3 -`,
  },
  boss: {
    name: "O Último Golpe", bpm: 132, meter: 4, lead: "horn", backing: "lute", pattern: "02320232", drum: "war", pad: true,
    chords: "Am F G E Am F Dm E F G Am C F G E Am",
    melody: `A4 C5 E5:1.5 D5:.5|C5 A4 F4 A4|B4 D5 G5:1.5 F5:.5|E5:3 -|A5:1.5 G5:.5 E5 C5|A4 C5 F5:2|D5 F5 A5 F5|G#5:3 -
      |A5:2 F5 C5|B4 D5 G5:2|E5:1.5 D5:.5 C5 A4|G4 C5 E5 G5|F5 E5 C5 A4|D5:1.5 E5:.5 G5 D5|E5 G#4 B4 E5|A4:3 -`,
  },
} satisfies Record<string, Track>;

/** The other side plays the songs of this one from the last bar to the first, slower and in another voice. */
const beyond = (song: Track, name: string, lead: Voice): Track => ({
  ...song, name, lead, bpm: Math.round(song.bpm * 0.8), drum: "heart", pad: true,
  chords: song.chords.trim().split(/\s+/).reverse().join(" "),
  melody: song.melody.split("|").map((bar) => bar.trim()).filter(Boolean).reverse().join("|"),
});
export const TRACKS = {
  ...SONGS,
  greyport: { ...beyond(SONGS.village, "Farol sem Barco", "strings"), drum: "none" as const },
  lastport: { ...beyond(SONGS.mirage, "O Último Cais", "flute"), drum: "none" as const },
  turned_vale: beyond(SONGS.meadows, "O Vale de Trás para Frente", "bell"),
  turned_mirage: beyond(SONGS.desert, "Miragem de uma Miragem", "strings"),
  turned_eclipse: beyond(SONGS.glacier, "Antes do Eclipse", "horn"),
  turned_broken: beyond(SONGS.citadel, "O Nome Dito", "harp"),
} satisfies Record<string, Track>;


export type TrackId = keyof typeof TRACKS;

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchClass = (name: string) => STEPS[name[0]] + (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0);

export interface Note { midi: number | null; beats: number }

export function parseMelody(melody: string): Note[][] {
  return melody.split("|").map((bar) =>
    bar.trim().split(/\s+/).map((token) => {
      const [name, length] = token.split(":");
      const beats = length === undefined ? 1 : Number(length);
      if (name === "-") return { midi: null, beats };
      const octave = Number(name.slice(-1));
      return { midi: 12 * (octave + 1) + pitchClass(name), beats };
    }),
  );
}

/** Root, third, fifth and octave of each chord, from the C below middle C. */
export function parseChords(chords: string): number[][] {
  return chords.trim().split(/\s+/).map((chord) => {
    const minor = chord.endsWith("m");
    const root = 48 + ((pitchClass(chord) + 12) % 12);
    const low = root > 55 ? root - 12 : root;
    return [low, low + (minor ? 3 : 4), low + 7, low + 12];
  });
}
