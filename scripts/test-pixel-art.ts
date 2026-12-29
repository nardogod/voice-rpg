import { KIN_OF } from "../src/game/content/depths.ts";
import { ECHO_OF } from "../src/game/content/creatures4.ts";
import { ITEMS, MONSTERS } from "../src/game/content/data.ts";
import { createInitialState } from "./kitted.ts";
import { slotForItem } from "../src/game/helpers.ts";
import { CREATURES, creature } from "../src/game/art/figures/creatures.ts";
import { dressed, type Pose } from "../src/game/art/figures/dress.ts";
import { EMPTY } from "../src/game/art/figures/brush.ts";
import { screenFloor } from "../src/game/art/figures/scene.ts";
import { fxDuration, spellPower } from "../src/game/art/fx.ts";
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
const look = (gear: EquipmentState, facing: Direction, pose: Pose, girl = false) => { const { w, h, c } = dressed(gear, facing, pose, 0, { branch: "guardian", girl }); return `${w},${h},${c.join()}`; };
const seen = (id: string, frame: number, west: boolean) => { const { w, h, c } = creature(id, frame, west); return `${w},${h},${c.join()}`; };
const bare: EquipmentState = { head: null, armor: null, legs: null, boots: null, weapon: null, shield: null };
const directions: Direction[] = ["south", "north", "east", "west"];

const invisible: string[] = [];
for (const item of Object.values(ITEMS)) {
  const slot = slotForItem(item);
  if (!slot || slot === ("ring" as string)) continue;
  for (const facing of directions) {
    if (look({ ...bare, [slot]: item }, facing, "idle") === look(bare, facing, "idle")) invisible.push(`${item.id}:${facing}`);
  }
}
assert(invisible.length === 0, "every wearable item shows on the character in all four directions", invisible);

const gear = { ...createInitialState("knight", true, "pt", "guardian").player.equipment, weapon: ITEMS.club };
for (const facing of directions) {
  assert(
    look(gear, facing, "stepA") !== look(gear, facing, "idle"),
    `walking ${facing} changes the sprite`,
  );
}

assert(directions.every((facing) => look(gear, facing, "swing1") !== look(gear, facing, "swing3")), "a blow swings the weapon");
assert(directions.every((facing) => look(bare, facing, "idle", true) !== look(bare, facing, "idle")), "a girl and a boy look different from every side");
assert(seen("rat", 0, false) !== seen("rat", 0, true), "monsters turn to face the player");
assert(Object.keys(MONSTERS).every((id) => CREATURES[ECHO_OF[id] ?? KIN_OF[id] ?? id]), "every monster has its own art");
assert(creature("not_a_monster", 0, false).w > 0, "an unknown monster from the network still draws");
const ground = buildGround();
assert(same(ground, buildGround()), "the ground is the same for every player and visit");
assert([[0, 0], [2, 2], [4, 4], [6, 4], [0, 6], [1, 12], [6, 15]].every(([col, row]) => buildGround(col, row).data.every((color) => color !== null)), "no piece of land has holes in the ground");

const icons = Object.values(ITEMS).map((item) => ({ id: item.id, pix: buildItemIcon(item.visual) }));
const painted = (pix: Pix) => pix.data.filter(Boolean).length;
assert(icons.every(({ id, pix }) => painted(pix) > (id.endsWith("_coin") || id.endsWith("_ring") ? 30 : 80)), "every item has an icon");
assert(new Set(PALETTE).size === 64 && PALETTE.every((color) => onPalette(color) === color), "the shared palette has 64 colours and keeps its own");
const beasts = Object.keys(MONSTERS);
assert(new Set(beasts.map((id) => seen(id, 0, false))).size === beasts.length, "no two monsters look the same");
assert(beasts.every((id) => creature(id, 0, false).eyes.length > 0), "every monster has eyes to show in the dark", beasts.filter((id) => creature(id, 0, false).eyes.length === 0));
const floor = screenFloor(0, 0);
assert(floor.c.every((color) => color !== EMPTY), "the painted floor has no holes");
assert(screenFloor(0, 0).c.join() === floor.c.join(), "the painted floor is the same for everybody");
const tiers = [1, 6, 12, 22].map((level) => spellPower({ level }));
assert(tiers.join() === "0,1,2,3" && tiers.every((tier, i) => i === 0 || fxDuration("fire_burst", tier) > fxDuration("fire_burst", tiers[i - 1])), "stronger spells look stronger", tiers);
assert(beasts.every((id) => seen(id, 0, false) !== seen(id, 1, false) && seen(id, 2, false) !== seen(id, 3, false)), "every monster moves while it stands and while it walks");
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
