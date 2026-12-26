import type { Stuff } from "./carve";

/** What the body of each creature and thing is made of, where it is not plain skin or stone. */
export const FUR: Record<string, Stuff> = {
  rat: "hair", bear: "hair", troll: "hair", minotaur: "hair", architect: "hair", bull_king: "hair", gravel_mole: "hair", ash_hound: "hair", void_hound: "hair", dune_harpy: "hair", rust_moth: "hair", sun_moth: "hair", bridge_ogre: "skin",
  quarry_golem: "stone", slag_giant: "stone", broken_sentinel: "stone", hourglass: "stone", drowned_bell: "iron", bronze_scarab: "iron", coral_knight: "stone", giant_spider: "hair", rime_weaver: "bone", pearl_widow: "bone", ditch_crab: "bone", glass_stag: "bone", bandaged_king: "cloth", bog_candle: "bone",
  necromancer: "cloth", hollow_priest: "cloth", bell_ringer: "cloth", mute_wraith: "cloth", last_confessor: "cloth", velvet_vampire: "cloth", eclipse_lord: "cloth", nameless_king: "cloth", powder_keg: "wood", dragon: "leather", frost_hydra: "leather", tide_serpent: "leather", snake: "leather", mire_toad: "leather",
  oak: "leaf", spruce: "leaf", palm: "leaf", cactus: "leaf", flax: "leaf", dead: "wood", torch: "wood", chest: "wood", shelf: "wood", lever: "iron", gate: "wood", bell: "iron", brazier: "iron", crystal: "bone",
};
/** What their flat pieces are made of, where they are not cloth. */
export const SHEET: Record<string, Stuff> = { quarry_golem: "stone", slag_giant: "stone", broken_sentinel: "stone", hourglass: "stone", drowned_bell: "iron", vault_bat: "leather", dragon: "leather", sand_ray: "leather", bog_candle: "bone", tide_serpent: "leather", living_lantern: "iron", elder_lantern: "iron", glass_stag: "bone", mirror_twin: "bone" };
