import { fromOldMap as old } from "./old-map.ts";
import { ITEMS } from "../src/game/content/data.ts";
import { applyDeathPenalty, formatDeathReport } from "../src/game/player/death.ts";
import { nearbyGravestone, recoverGravestone } from "../src/game/player/gravestone.ts";
import { createInitialState } from "./kitted.ts";
import { addInventoryItem, applyEquip } from "../src/game/helpers.ts";
import { parseCommand } from "../src/game/voice/parser.ts";
import {
  applyPersistedProgress,
  loadAccount,
  SAVE_KEY,
  saveGameProgress,
} from "../src/game/player/storage.ts";
import { switchClass } from "../src/game/combat/vocations.ts";
import {
  ensureGuardianClub,
  unequipIllegalWeapon,
  weaponAllowedFor,
  weaponRestrictionMessage,
} from "../src/game/combat/weapons.ts";
import { freeCap } from "../src/game/player/capacity.ts";
import type { GameState, VocationId } from "../src/game/types.ts";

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

const memory = new Map<string, string>();
const fakeStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memory.set(key, value);
  },
};
Object.defineProperty(globalThis, "localStorage", { value: fakeStorage, configurable: true });

const weapons = Object.values(ITEMS).filter((item) => item.kind === "weapon");
assert(weapons.length >= 22, "catalog includes the full weapon list", weapons.length);
for (const weapon of weapons) {
  assert(Boolean(weapon.weaponFamily), `${weapon.id} has a weapon family`, weapon.weaponFamily);
  assert(
    Array.isArray(weapon.allowedVocations) && weapon.allowedVocations.length > 0,
    `${weapon.id} has explicit allowed vocations`,
    weapon.allowedVocations,
  );
}
const vocationWeapons: Record<VocationId, string[]> = {
  mage: ["wand"],
  healer: ["rod"],
  knight: ["sword", "axe"],
  archer: ["bow", "spear"],
};
for (const weapon of weapons) {
  for (const vocation of Object.keys(vocationWeapons) as VocationId[]) {
    const allowed = vocationWeapons[vocation].includes(weapon.weaponFamily ?? "") && !(weapon.beast && vocation === "healer");
    const player = createInitialState(vocation, true, "pt", vocation === "knight" ? "berserker" : undefined).player;
    assert(
      weaponAllowedFor(player, weapon) === allowed,
      `${vocation} ${allowed ? "can" : "cannot"} use ${weapon.id}`,
    );
  }
  const guardianPlayer = createInitialState("knight", true, "pt", "guardian").player;
  const guardianAllowed = weapon.weaponFamily === "club" || weapon.weaponFamily === "sword";
  assert(
    weaponAllowedFor(guardianPlayer, weapon) === guardianAllowed,
    `guardian ${guardianAllowed ? "can" : "cannot"} use ${weapon.id}`,
  );
}

const onTrail = (player: GameState["player"], trail: number) => ({ ...player, progress: { ...player.progress, arts: [trail] } });
const mage = createInitialState("mage", true, "pt");
const healer = createInitialState("healer", true, "pt");
const knight = createInitialState("knight", true, "pt");
const archer = createInitialState("archer", true, "pt");
const berserker = createInitialState("knight", true, "pt", "berserker");

assert(ITEMS.vorpal_sword?.weaponFamily === "sword", "Espada Vorpal is a catalog sword");
assert(
  ITEMS.vorpal_sword.allowedVocations?.includes("knight") === true &&
    ITEMS.vorpal_sword.allowedVocations.length === 1,
  "Espada Vorpal is restricted to knights",
);
assert(!weaponAllowedFor(mage.player, ITEMS.vorpal_sword), "mage cannot use Espada Vorpal");
assert(weaponAllowedFor(berserker.player, ITEMS.vorpal_sword), "berserker can use Espada Vorpal");
assert(weaponAllowedFor(knight.player, ITEMS.vorpal_sword), "guardian can use Espada Vorpal");
assert(weaponAllowedFor(knight.player, ITEMS.iron_sword), "guardian can use Espada de Ferro");
assert(!weaponAllowedFor(knight.player, ITEMS.hand_axe), "guardian cannot use Hand Axe");
assert(weaponAllowedFor(knight.player, ITEMS.club), "guardian can use Club");
assert(weaponAllowedFor(knight.player, ITEMS.studded_club), "guardian can use Studded Club");
assert(weaponAllowedFor(knight.player, ITEMS.mace), "guardian can use Mace");

assert(
  applyEquip(mage.player, ITEMS.iron_sword).equipment.weapon?.id === mage.player.equipment.weapon?.id,
  "mage cannot equip a sword",
);
assert(
  applyEquip(healer.player, ITEMS.apprentice_wand).equipment.weapon?.id === healer.player.equipment.weapon?.id,
  "healer cannot equip a wand",
);
assert(
  applyEquip(knight.player, ITEMS.training_bow).equipment.weapon?.id === knight.player.equipment.weapon?.id,
  "knight cannot equip a bow",
);
assert(
  applyEquip(archer.player, ITEMS.hand_axe).equipment.weapon?.id === archer.player.equipment.weapon?.id,
  "archer cannot equip an axe",
);
assert(applyEquip(mage.player, ITEMS.wand_of_vortex).equipment.weapon?.id === "wand_of_vortex", "mage can equip a wand");
assert(applyEquip(healer.player, ITEMS.moonlight_rod).equipment.weapon?.id === "moonlight_rod", "healer can equip a rod");
assert(applyEquip(berserker.player, ITEMS.club).equipment.weapon?.id !== "club", "berserker cannot equip a club");
assert(applyEquip(onTrail(berserker.player, 1), ITEMS.iron_sword).equipment.weapon?.id === "iron_sword", "berserker can equip a sword");
assert(applyEquip(onTrail(knight.player, 1), ITEMS.iron_sword).equipment.weapon?.id === "iron_sword", "guardian can equip a sword");
assert(applyEquip(knight.player, ITEMS.hand_axe).equipment.weapon?.id === knight.player.equipment.weapon?.id, "guardian cannot equip an axe");
assert(applyEquip(onTrail(knight.player, 2), ITEMS.mace).equipment.weapon?.id === "mace", "guardian can equip a mace");
assert(applyEquip(onTrail(archer.player, 1), ITEMS.training_spear).equipment.weapon?.id === "training_spear", "archer can equip a spear");
assert(applyEquip(berserker.player, ITEMS.brass_shield).equipment.shield == null, "berserker still cannot equip a shield");

assert(
  weaponRestrictionMessage("elemental", "pt") === "Elementalista só usa varinhas.",
  "mage restriction message is explicit",
);
assert(
  weaponRestrictionMessage("guardian", "pt") === "Guardião só usa clavas e espadas.",
  "guardian restriction message is explicit",
);
assert(
  weaponRestrictionMessage("berserker", "pt") === "Berserker só usa espadas e machados.",
  "a Berserker has no clubs",
);
assert(
  weaponRestrictionMessage("classic", "pt").includes("cajados"),
  "healer restriction message mentions rods",
);
assert(
  weaponRestrictionMessage("hunter", "pt").includes("arcos e lanças") && weaponRestrictionMessage("assassin", "pt").includes("adagas"),
  "archer restriction message mentions ranged weapons",
);

const mageWithSword: GameState = {
  ...mage,
  player: {
    ...mage.player,
    inventory: addInventoryItem(mage.player.inventory, ITEMS.iron_sword, 1),
  },
};
const lockedSwitch = switchClass(
  {
    ...knight,
    player: {
      ...knight.player,
      inventory: addInventoryItem(knight.player.inventory, ITEMS.iron_sword, 1),
      equipment: { ...knight.player.equipment, weapon: ITEMS.iron_sword },
      equippedWeapon: ITEMS.iron_sword,
    },
  },
  "mage",
  "elemental",
  "pt",
  false,
);
assert(!lockedSwitch.ok, "village vocation switch is permanently locked when the test flag is off");
assert(createInitialState("mage", true, "pt", "elemental").player.equippedWeapon?.id === "apprentice_wand", "new mage characters start with the apprentice wand");
assert(
  mage.player.equipment.weapon?.allowedVocations?.includes("mage") === true,
  "mage never starts holding an illegal weapon",
);
assert(
  mageWithSword.player.inventory.some((entry) => entry.item.id === "iron_sword"),
  "incompatible sword stays in the mage backpack",
);

const illegalMage = unequipIllegalWeapon(
  {
    ...mageWithSword.player,
    equipment: { ...mageWithSword.player.equipment, weapon: ITEMS.iron_sword },
    equippedWeapon: ITEMS.iron_sword,
  },
  mageWithSword.depot,
);
assert(illegalMage.player.equipment.weapon == null, "illegal equipped weapon is stripped");
assert(
  illegalMage.player.inventory.some((entry) => entry.item.id === "iron_sword"),
  "stripped illegal weapon stays in the backpack",
);

const guardianCreated = createInitialState("knight", true, "pt", "guardian");
assert(guardianCreated.player.equipment.weapon === null && guardianCreated.player.equipment.shield !== null, "new guardian characters start with a shield and no weapon", guardianCreated.player.equipment.weapon?.id);
assert(
  !switchClass(berserker, "knight", "guardian", "pt", false).ok,
  "berserker cannot switch into guardian when the test flag is off",
);

const strippedGuardian = unequipIllegalWeapon(
  {
    ...knight.player,
    equipment: { ...knight.player.equipment, weapon: ITEMS.hand_axe },
    equippedWeapon: ITEMS.hand_axe,
    inventory: addInventoryItem(knight.player.inventory, ITEMS.hand_axe, 1),
  },
  knight.depot,
);
assert(strippedGuardian.player.equipment.weapon === null && strippedGuardian.player.equipment.shield !== null, "reload-style cleanup leaves the shield alone in hand");
assert(
  strippedGuardian.player.inventory.some((entry) => entry.item.id === "hand_axe"),
  "guardian axe returns to the backpack",
);
assert(ensureGuardianClub(onTrail({ ...knight.player, equipment: { ...knight.player.equipment, weapon: null }, equippedWeapon: null }, 2)).equipment.weapon?.weaponFamily === "club", "guardian with no weapon receives a starter club");

const doomed: GameState = {
  ...knight,
  player: {
    ...knight.player,
    ...old(12, 7),
    xp: 40,
    inventory: addInventoryItem(knight.player.inventory, ITEMS.health_potion, 2),
  },
};
const alwaysDrop = applyDeathPenalty(doomed, () => 0);
assert(alwaysDrop.report.x === old(12, 7).x && alwaysDrop.report.y === old(12, 7).y, "death report stores the death coordinates");
assert(alwaysDrop.report.drops.length > 0, "death still drops backpack or equipped items", alwaysDrop.report.drops);
assert(alwaysDrop.state.gravestones.length === 1, "dropped loot spawns one gravestone");
assert(
  alwaysDrop.state.gravestones[0].x === old(12, 7).x && alwaysDrop.state.gravestones[0].y === old(12, 7).y,
  "gravestone sits on the death tile",
);
assert(
  alwaysDrop.state.gravestones[0].items.length > 0,
  "gravestone stores the dropped stacks",
  alwaysDrop.state.gravestones[0].items,
);
for (const drop of alwaysDrop.report.drops) {
  const stillHeld = alwaysDrop.state.player.inventory.find((entry) => entry.item.id === drop.itemId)?.qty ?? 0;
  const onGrave =
    alwaysDrop.state.gravestones[0].items.find((entry) => entry.item.id === drop.itemId)?.qty ?? 0;
  assert(onGrave >= drop.qty, `${drop.itemId} remains recoverable on the gravestone`, { stillHeld, onGrave, drop });
}
assert(
  formatDeathReport(alwaysDrop.report, "pt").includes(
    `Você morreu em (${old(12, 7).x}, ${old(12, 7).y})! Seus itens caídos ficaram na sua lápide — volte lá para recuperar.`,
  ),
  "Portuguese death message names the gravestone coordinates",
  formatDeathReport(alwaysDrop.report, "pt"),
);

const neverDrop = applyDeathPenalty(doomed, () => 0.99);
assert(neverDrop.report.drops.length === 0, "safe death rolls drop nothing");
assert(neverDrop.state.gravestones.length === 0, "no gravestone appears when nothing drops");
assert(
  formatDeathReport(neverDrop.report, "pt").includes(`Você morreu em (${old(12, 7).x}, ${old(12, 7).y}).`),
  "death coordinates still appear when nothing drops",
);

const aliveNear: GameState = {
  ...alwaysDrop.state,
  player: { ...alwaysDrop.state.player, dead: false, hp: alwaysDrop.state.player.maxHp, ...old(12, 8) },
};
assert(nearbyGravestone(aliveNear)?.id === alwaysDrop.state.gravestones[0].id, "adjacent tiles can recover the gravestone");
const recovered = recoverGravestone(aliveNear, "pt");
assert(recovered.ok, "adjacent recovery succeeds", recovered.message);
assert(recovered.state.gravestones.length === 0, "empty gravestone is removed after full recovery");
for (const drop of alwaysDrop.report.drops) {
  assert(
    recovered.state.player.inventory.some((entry) => entry.item.id === drop.itemId),
    `${drop.itemId} returns to the backpack`,
  );
}

const farAway: GameState = {
  ...alwaysDrop.state,
  player: { ...alwaysDrop.state.player, dead: false, hp: 10, ...old(5, 8) },
};
assert(!recoverGravestone(farAway, "pt").ok, "recovery is blocked when the player is far from the gravestone");

let heavy = alwaysDrop.state.player;
while (freeCap(heavy) >= ITEMS.chain_armor.weight) {
  heavy = { ...heavy, inventory: addInventoryItem(heavy.inventory, ITEMS.chain_armor, 1) };
}
const stuffed: GameState = {
  ...alwaysDrop.state,
  player: { ...heavy, dead: false, hp: 10, ...old(12, 7) },
};
const partial = recoverGravestone(stuffed, "pt");
assert(partial.state.gravestones.length === 1, "Cap overflow leaves remaining loot on the gravestone", partial);
assert(
  partial.state.gravestones[0].items.length > 0,
  "uncollected gravestone items stay stored",
  partial.state.gravestones[0].items,
);

const secondDeath = applyDeathPenalty(
  {
    ...alwaysDrop.state,
    player: {
      ...alwaysDrop.state.player,
      dead: false,
      hp: 8,
      ...old(13, 7),
      inventory: addInventoryItem(alwaysDrop.state.player.inventory, ITEMS.health_potion, 2),
    },
  },
  () => 0,
);
assert(secondDeath.state.gravestones.length === 2, "a second death keeps the first gravestone", secondDeath.state.gravestones);

saveGameProgress({
  ...alwaysDrop.state,
  started: true,
  player: { ...alwaysDrop.state.player, dead: false, hp: 10 },
});
const saved = loadAccount();
assert((saved.profiles[0]?.gravestones.length ?? 0) === 1, "gravestones persist in the character profile", saved.profiles[0]);
const reloaded = applyPersistedProgress(createInitialState("knight", true, "pt"));
assert(reloaded.gravestones.length === 1, "gravestones survive a reload", reloaded.gravestones);
assert(
  reloaded.gravestones[0].x === old(12, 7).x && reloaded.gravestones[0].y === old(12, 7).y,
  "reloaded gravestone keeps the death coordinates",
);
assert(reloaded.gravestones[0].items.length > 0, "reloaded gravestone keeps the dropped loot");

memory.set(
  SAVE_KEY,
  JSON.stringify({ season: 2,
    version: 2,
    accountName: "Conta Local",
    activeProfileId: "mage-illegal",
    profiles: [
      {
        id: "mage-illegal",
        name: "Mago",
        vocation: "mage",
        branch: "elemental",
        level: 1,
        xp: 0,
        hp: 30,
        mana: 40,
        inventory: [
          { id: "gold_coin", qty: 20 },
          { id: "iron_sword", qty: 1 },
          { id: "apprentice_wand", qty: 1 },
        ],
        equipment: {
          head: null,
          armor: null,
          legs: null,
          boots: null,
          weapon: "iron_sword",
          shield: null,
          ring: null,
        },
        gold: 20,
        depot: [],
        hunt: null,
        huntReport: null,
        gravestones: [],
      },
    ],
  }),
);
const cleanedLoad = applyPersistedProgress(createInitialState("mage", true, "pt"));
assert(cleanedLoad.player.equipment.weapon?.id !== "iron_sword", "reload unequips an illegal saved weapon");
assert(
  cleanedLoad.player.inventory.some((entry) => entry.item.id === "iron_sword"),
  "illegal saved weapon returns to the backpack",
);

assert(
  parseCommand("recuperar lápide", {
    lang: "pt",
    vocation: "knight",
    inventory: knight.player.inventory,
  })?.type === "recover_gravestone",
  "voice command recuperar lápide maps to gravestone recovery",
);

if (failed > 0) {
  console.error(`\n${failed} gravestone/weapon test(s) failed`);
  process.exit(1);
}

console.log("\nAll gravestone/weapon tests passed");
