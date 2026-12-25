import { REGIONS } from "../src/game/content/data.ts";
import { songOf, trackFor } from "../src/game/audio/music.ts";
import { TRACKS, type Track, type TrackId } from "../src/game/audio/tracks.ts";
import { MAP_H, MAP_W, zoneAt } from "../src/game/content/world.ts";

let failed = 0;
function assert(ok: boolean, describe: string, got?: unknown) {
  if (ok) return console.log(`PASS  ${describe}`);
  failed += 1;
  console.error(`FAIL  ${describe}`, got === undefined ? "" : JSON.stringify(got));
}

const zones = new Set<string>();
for (let y = 0; y < MAP_H; y += 1) for (let x = 0; x < MAP_W; x += 1) zones.add(zoneAt(x, y));
assert([...zones].every((zone) => trackFor(zone as never, false) in TRACKS) && zones.size >= REGIONS.length, "every region has its own tune", [...zones]);
assert(trackFor("lair", true) === "boss" && trackFor("forest", false) === "forest", "a boss changes the music");

const tunes = new Set<string>();
for (const id of Object.keys(TRACKS) as TrackId[]) {
  const { bars, chords } = songOf(id);
  const track: Track = TRACKS[id];
  const uneven = bars.map((bar, i) => [i + 1, bar.reduce((sum, note) => sum + note.beats, 0)]).filter(([, beats]) => beats !== track.meter);
  assert(uneven.length === 0, `${id}: every bar has ${track.meter} beats`, uneven);
  assert(bars.length >= 12 && bars.length % 4 === 0 && chords.length === bars.length, `${id}: one chord for each of its bars`, [bars.length, chords.length]);
  assert(track.pattern.length === track.meter * 2, `${id}: the backing fills the bar`);
  assert(bars.flat().every((note) => note.midi === null || (note.midi >= 57 && note.midi <= 84)), `${id}: the tune stays in a comfortable range`);
  // A strong beat that clashes with its chord by a semitone is almost always a typing mistake.
  const clash = bars.flatMap((bar, i) => {
    const first = bar[0].midi;
    return first !== null && chords[i].some((tone) => [1, 11].includes((((first - tone) % 12) + 12) % 12)) ? [[i + 1, first]] : [];
  });
  assert(clash.length <= 2, `${id}: the bars start in tune with their chords`, clash);
  tunes.add(track.melody);
}
assert(tunes.size === Object.keys(TRACKS).length, "no tune is used twice");
if (failed > 0) process.exit(1);
console.log("\nAll music tests passed");
