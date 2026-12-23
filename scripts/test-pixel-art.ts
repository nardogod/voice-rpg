import { ITEMS, MONSTERS, SCREENS } from "../src/game/content/data.ts";
import { createInitialState, slotForItem } from "../src/game/helpers.ts";
import { MONSTER_ART, buildCharacter, buildMonster } from "../src/game/art/pixelSprites.ts";
import { PALETTE, onPalette } from "../src/game/art/palette.ts";
import { textPix } from "../src/game/art/pixelFont.ts";
import { buildItemIcon } from "../src/game/art/itemIcons.ts";
import { SPELL_ART_IDS, buildSpellIcon } from "../src/game/art/spellArt.ts";
import { buildGround } from "../src/game/art/pixelTiles.ts";
import { allGameSpells } from "../src/game/player/skillTree.ts";
import type { Direction, EquipmentState } from "../src/game/types.ts";

let failed = 0;

function assert(ok: boolean, describe: string, detail?: unknown) {
  if (ok) {
    console.log(`PASS  ${describe}`);
    return;
  }
  failed += 1;
  console.error(`FAIL  ${describe}`);
  if (detail !== undefined) console.error("      got:", JSON.stringify(detail));
}

const same = (a: { data: unknown[] }, b: { data: unknown[] }) => a.data.every((entry, i) => entry === b.data[i]);
const bare: EquipmentState = { head: null, armor: null, legs: null, boots: null, weapon: null, shield: null };
const directions: Direction[] = ["south", "north", "east", "west"];

const invisible: string[] = [];
for (const item of Object.values(ITEMS)) {
  const slot = slotForItem(item);
  if (!slot || slot === ("ring" as string)) continue;
  for (const facing of directions) {
    const worn = buildCharacter({ ...bare, [slot]: item }, facing, "idle");
    if (same(worn, buildCharacter(bare, facing, "idle"))) invisible.push(`${item.id}:${facing}`);
  }
}
assert(invisible.length === 0, "every wearable item shows on the character in all four directions", invisible);

const gear = createInitialState("knight", true, "pt", "guardian").player.equipment;
for (const facing of directions) {
  assert(
    !same(buildCharacter(gear, facing, "stepA"), buildCharacter(gear, facing, "idle")),
    `walking ${facing} changes the sprite`,
  );
}

const uneven = Object.entries(MONSTER_ART).filter(([, art]) =>
  art.frames.some((rows) => rows.length !== art.frames[0].length || rows.some((row) => row.length !== art.frames[0][0].length)),
);
assert(uneven.length === 0, "monster frames share one size", uneven.map(([id]) => id));
assert(!same(buildMonster("rat", 0, false), buildMonster("rat", 0, true)), "monsters turn to face the player");
assert(Object.keys(MONSTERS).every((id) => MONSTER_ART[id]), "every monster has its own art");
assert(buildMonster("not_a_monster", 0, false).w > 0, "an unknown monster from the network still draws");
const ground = buildGround();
assert(same(ground, buildGround()), "the ground is the same for every player and visit");
assert(SCREENS.every(({ col, row }) => buildGround(col, row).data.every((color) => color !== null)), "no screen has holes in the ground");

const icons = Object.values(ITEMS).map((item) => ({ id: item.id, pix: buildItemIcon(item.visual) }));
const painted = (pix: Pix) => pix.data.filter(Boolean).length;
assert(icons.every(({ id, pix }) => painted(pix) > (id.endsWith("_coin") || id.endsWith("_ring") ? 30 : 80)), "every item has an icon");
assert(new Set(PALETTE).size === 64 && PALETTE.every((color) => onPalette(color) === color), "the shared palette has 64 colours and keeps its own");
const paintedLook = (pix: { data: (string | null)[] }) => pix.data.map((color) => (color ? onPalette(color) : "")).join();
const beasts = Object.keys(MONSTERS);
assert(new Set(beasts.map((id) => paintedLook(buildMonster(id, 0, false)))).size === beasts.length, "no two monsters look the same on the shared palette");
assert(beasts.every((id) => paintedLook(buildMonster(id, 0, false)) !== paintedLook(buildMonster(id, 1, false))), "every monster moves while it stands");
const area = (id: string) => painted(buildItemIcon(ITEMS[id].visual));
assert(area("dwarf_ring") * 3 < area("leather_boots") && area("health_potion") < area("steel_armor"), "items keep their proportions");
const coins = [1, 5, 50, 100].map((qty) => painted(buildItemIcon(ITEMS.gold_coin.visual, qty)));
assert(coins.every((size, i) => i === 0 || size > coins[i - 1]), "a bigger stack of coins is a bigger pile");
assert(coins[0] < 100, "a single coin is small");
const spells = allGameSpells().map(({ id }) => buildSpellIcon(id));
assert(allGameSpells().every(({ id }) => SPELL_ART_IDS.includes(id)), "no spell uses the placeholder picture");
assert(
  spells.every((pix, i) => spells.every((other, j) => i === j || !same(pix, other))),
  "every spell has its own icon",
);
assert(!same(spells[0], buildSpellIcon("unknown")), "known spells do not use the placeholder icon");

const width = (text: string) => textPix(text, "#ffffff").w;
assert(width("ÇÃÉÍÓÚÊ") === width("CAEIOUE"), "accents do not change the text width");
assert(!same(textPix("Ã", "#ffffff"), textPix("A", "#ffffff")), "accents are drawn");

if (failed > 0) {
  console.error(`\n${failed} pixel art tests failed`);
  process.exit(1);
}
console.log("\nAll pixel art tests passed");
