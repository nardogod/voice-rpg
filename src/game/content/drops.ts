import { ITEMS } from "./items";
import { shortOf, stavesOf } from "./twins";
import { DEPTHS, WORLD_LORDS } from "./depths";
import { CAVE_LORDS } from "./caveLords";
import { charmOf, piecesOf, potionFor } from "./realmGear";
import { REALMS } from "./realms";
import type { DropDef } from "../types";

/**
 * What each creature leaves, besides gold and its material. The rule is Tibia's: a creature leaves what it
 * is or what it carries. Beasts, insects, plants and things of stone have no pockets, so no potions fall
 * from them. What sells is common, plain gear is uncommon, good gear is rare, and the piece that only
 * that creature has is the reason to hunt it.
 */
const COMMON = 0.3;
const UNCOMMON = 0.1;
const RARE = 0.04;
const VERY_RARE = 0.015;
/** The piece that belongs to one creature alone. */
const OWN = 0.05;
/** The ring that belongs to one trail of spells (signatures.ts). */
const RELIC = 0.03;

type Row = [itemId: string, chance: number, most?: number];
const TABLE: Record<string, Row[]> = {
  rat: [["cheese", COMMON], ["ratcatcher_hood", OWN]],
  snake: [["sticky_gland", COMMON], ["serpent_ring", OWN]],
  thistle_imp: [["spore_sack", COMMON], ["thistle_sling", OWN], ["sniper_bow", RARE], ["briar_ring", RELIC]],
  goblin: [["worn_tool", COMMON], ["torch", UNCOMMON], ["health_potion", 0.06], ["leather_helmet", UNCOMMON], ["training_spear", UNCOMMON]],
  wolf: [["raw_meat", COMMON], ["leather_boots", RARE], ["whistle_ring", RELIC]],
  mire_toad: [["sticky_gland", COMMON], ["mud_boots", OWN], ["plague_ring", RELIC]],
  ditch_crab: [["hard_shell", COMMON], ["ditch_buckler", OWN]],
  troll: [["raw_meat", 0.2], ["health_potion", 0.06], ["studded_club", UNCOMMON], ["wooden_shield", UNCOMMON], ["leather_legs", UNCOMMON]],
  walking_cap: [["spore_sack", COMMON], ["spore_hat", OWN]],
  bear: [["raw_meat", 0.45, 2], ["leather_armor", OWN], ["pelt_ring", RELIC]],
  rotworm: [["sticky_gland", COMMON], ["mace", OWN]],
  dwarf: [["worn_tool", COMMON], ["torch", 0.15], ["health_potion", 0.06], ["dwarf_ring", OWN], ["iron_sword", RARE], ["chain_armor", RARE], ["miner_helmet", OWN]],
  vault_bat: [["dusty_wing", COMMON], ["vault_fang", OWN]],
  gravel_mole: [["raw_meat", COMMON], ["mole_mitts", OWN]],
  bog_candle: [["cold_wax", COMMON], ["torch", UNCOMMON], ["candle_rod", OWN], ["dawnlight_ring", RELIC]],
  skeleton: [["rusty_medal", COMMON], ["iron_sword", UNCOMMON], ["brass_shield", RARE], ["rib_shield", OWN], ["ringer_key", 0.08]],
  reed_stalker: [["raw_meat", COMMON], ["reed_spear", OWN], ["wolf_dagger", RARE], ["snare_ring", RELIC]],
  orc_spearman: [["orc_tooth", COMMON], ["raw_meat", UNCOMMON], ["health_potion", 0.05], ["hunter_bow", OWN], ["raider_legs", OWN], ["eye_ring", RELIC]],
  dwarf_soldier: [["worn_tool", COMMON], ["health_potion", 0.08], ["dwarven_axe", OWN], ["brass_shield", UNCOMMON], ["chain_armor", OWN], ["dwarf_ring", RARE], ["deep_hammer", OWN]],
  rust_moth: [["dusty_wing", COMMON], ["rust_cloak", OWN]],
  ghoul: [["rusty_medal", COMMON], ["runic_wand", RARE], ["grave_shroud", OWN], ["ringer_key", 0.1], ["shadow_ring", RELIC]],
  orc: [["orc_tooth", COMMON], ["raw_meat", UNCOMMON], ["health_potion", 0.06], ["dwarven_axe", OWN], ["warband_boots", OWN]],
  bandaged_king: [["rusty_medal", COMMON], ["dwarf_ring", OWN], ["linen_robe", OWN], ["maze_key", 0.08], ["shelter_ring", RELIC]],
  living_lantern: [["cold_wax", COMMON], ["wand_of_vortex", RARE], ["lantern_wand", OWN], ["ringer_key", 0.12], ["spark_ring", RELIC]],
  orc_shaman: [["orc_tooth", COMMON], ["strong_mana_potion", 0.1], ["wand_of_vortex", OWN], ["snakebite_rod", OWN]],
  minotaur: [["heavy_buckle", COMMON], ["raw_meat", 0.2, 2], ["health_potion", 0.06], ["dwarven_axe", OWN], ["steel_boots", RARE], ["maze_axe", OWN], ["maze_key", 0.08], ["headsman_ring", RELIC]],
  bronze_scarab: [["hard_shell", COMMON, 2], ["scarab_shield", OWN]],
  war_drummer: [["orc_tooth", COMMON], ["strong_health_potion", 0.06], ["iron_sword", UNCOMMON], ["drum_shield", OWN], ["banner_ring", RELIC]],
  orc_berserker: [["orc_tooth", COMMON], ["strong_health_potion", 0.08], ["hatchet", UNCOMMON], ["steel_helmet", RARE], ["vorpal_sword", RARE], ["gash_ring", RELIC]],
  giant_spider: [["spider_jaw", COMMON], ["dwarven_axe", RARE], ["runic_wand", RARE], ["dwarf_ring", UNCOMMON], ["weaver_shoes", OWN], ["fang_ring", RELIC]],
  dune_harpy: [["dune_feather", COMMON], ["harpy_hood", OWN], ["edge_ring", RELIC]],
  powder_keg: [["worn_gear", COMMON], ["torch", 0.2], ["keg_axe", OWN]],
  cyclops: [["heavy_buckle", COMMON], ["raw_meat", COMMON, 2], ["strong_health_potion", 0.06], ["tower_shield", RARE], ["steel_legs", RARE], ["boulder_shield", OWN], ["maze_key", 0.1]],
  quarry_golem: [["worn_gear", COMMON], ["tower_shield", RARE], ["steel_helmet", RARE], ["quarry_legs", OWN], ["rampart_ring", RELIC]],
  sand_ray: [["dune_feather", COMMON], ["ray_dagger", OWN], ["maze_key", 0.08], ["feather_ring", RELIC]],
  choir_of_teeth: [["black_candle", COMMON], ["strong_mana_potion", 0.06], ["choir_wand", OWN], ["ringer_key", 0.12]],
  velvet_vampire: [["black_candle", COMMON], ["strong_health_potion", 0.1], ["arcane_robe", RARE], ["velvet_robe", OWN], ["pact_ring", RELIC]],
  bridge_ogre: [["heavy_buckle", COMMON, 2], ["strong_health_potion", 0.08], ["steel_legs", RARE], ["toll_belt_legs", OWN], ["gale_band", RELIC]],
  ember_newt: [["ember_heart", COMMON], ["ember_rod", OWN], ["kindling_ring", RELIC]],
  cinder_bones: [["rusty_medal", 0.4, 2], ["steel_sword", RARE], ["cinder_sword", OWN]],
  ash_hound: [["ember_heart", 0.25], ["raw_meat", COMMON], ["hound_boots", OWN]],
  rime_weaver: [["spider_jaw", COMMON], ["dwarf_ring", OWN], ["rime_legs", OWN], ["rime_ring", RELIC]],
  slag_giant: [["ember_heart", COMMON], ["strong_health_potion", 0.08], ["steel_legs", OWN], ["slag_maul", OWN]],
  mute_wraith: [["black_candle", COMMON], ["strong_mana_potion", 0.08], ["arcane_hat", OWN], ["hush_ring", OWN], ["specter_ring", RELIC]],
  elder_lantern: [["cold_wax", 0.5, 3], ["strong_mana_potion", 0.1], ["wand_of_dragonbreath", RARE], ["seven_lights", OWN]],
  frost_hydra: [["ice_fang", COMMON], ["raw_meat", COMMON, 3], ["steel_armor", RARE], ["hydra_armor", OWN]],
  hollow_priest: [["black_candle", 0.4, 2], ["strong_mana_potion", 0.15], ["moonlight_rod", RARE], ["hollow_hat", OWN], ["gavel_ring", RELIC]],
  coral_knight: [["black_pearl", 0.25], ["strong_health_potion", 0.12], ["coral_helm", OWN], ["reef_mail", 0.03], ["tidal_blade", 0.02], ["verdict_ring", RELIC]],
  drowned_bell: [["black_pearl", 0.25], ["sunken_ring", OWN], ["reef_shield", 0.03], ["reef_hood", 0.03], ["tidal_rod", 0.02]],
  tide_serpent: [["black_pearl", 0.25], ["ice_fang", UNCOMMON], ["serpent_spear", OWN], ["reef_coat", 0.03], ["tidal_bow", 0.02]],
  pearl_widow: [["black_pearl", 0.35, 2], ["spider_jaw", COMMON], ["pearl_hat", OWN], ["reef_robe", 0.03], ["tidal_wand", 0.02]],
  glass_stag: [["mirror_shard", 0.25], ["raw_meat", 0.2, 3], ["antler_bow", OWN], ["reef_legs", 0.03], ["tidal_dagger", 0.02]],
  mirror_twin: [["mirror_shard", COMMON], ["strong_health_potion", 0.1], ["strong_mana_potion", 0.1], ["twin_ring", OWN], ["reef_greaves", 0.03], ["tidal_mace", 0.02]],
  thorn_gardener: [["mirror_shard", 0.2], ["spore_sack", 0.4, 3], ["strong_health_potion", 0.12], ["gardener_rod", OWN], ["reef_trousers", 0.03], ["tidal_axe", 0.02]],
  sun_moth: [["dusty_wing", 0.4, 3], ["mirror_shard", 0.2], ["moth_robe", OWN], ["reef_boots", 0.03], ["tidal_spear", 0.02]],
  hourglass: [["mirror_shard", COMMON], ["worn_gear", 0.4, 3], ["hourglass_boots", OWN], ["reef_shoes", 0.03], ["reef_slippers", 0.03]],
  void_hound: [["star_splinter", 0.2], ["void_hood", OWN]],
  broken_sentinel: [["star_splinter", 0.25], ["worn_gear", 0.4, 3], ["sentinel_shield", OWN]],
  star_eater: [["star_splinter", 0.35, 2], ["starless_wand", OWN]],
  last_confessor: [["black_candle", 0.5, 3], ["star_splinter", 0.2], ["great_mana_potion", 0.06], ["great_health_potion", 0.04], ["confessor_legs", OWN]],

  // Bosses carry supplies and always leave something worth the fight.
  bell_ringer: [["strong_health_potion", 1, 2], ["black_candle", 1, 2], ["tolling_ring", 0.3], ["steel_helmet", 0.2], ["arcane_hat", 0.2]],
  necromancer: [["strong_mana_potion", 1, 2], ["black_candle", 1, 3], ["ringer_key", 0.5], ["arcane_hat", 0.2], ["grave_rod", 0.15], ["arcane_robe", 0.1]],
  orc_warlord: [["orc_tooth", 1, 5], ["strong_health_potion", 0.8, 2], ["warlord_helmet", 0.3], ["warlord_ring", 0.15]],
  bull_king: [["heavy_buckle", 1, 3], ["strong_health_potion", 0.8, 2], ["maze_axe", 0.25], ["horn_ring", 0.3]],
  echo_rat: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_sword", RARE], ["turned_bow", RARE]],
  echo_wolf: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_axe", RARE], ["turned_spear", RARE]],
  echo_goblin: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_mace", RARE], ["turned_dagger", RARE]],
  echo_troll: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_bow", RARE], ["turned_wand", RARE]],
  echo_bear: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_spear", RARE], ["turned_rod", RARE]],
  echo_orc: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_dagger", RARE], ["turned_sword", RARE]],
  echo_giant_spider: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_wand", RARE], ["turned_axe", RARE]],
  echo_skeleton: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_rod", RARE], ["turned_mace", RARE]],
  echo_minotaur: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_sword", RARE], ["turned_bow", RARE]],
  echo_bronze_scarab: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_axe", RARE], ["turned_spear", RARE]],
  echo_dune_harpy: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_mace", RARE], ["turned_dagger", RARE]],
  echo_cyclops: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_bow", RARE], ["turned_wand", RARE]],
  echo_ash_hound: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_spear", RARE], ["turned_rod", RARE]],
  echo_rime_weaver: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_dagger", RARE], ["turned_sword", RARE]],
  echo_slag_giant: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_wand", RARE], ["turned_axe", RARE]],
  echo_coral_knight: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_rod", RARE], ["turned_mace", RARE]],
  echo_glass_stag: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_sword", RARE], ["turned_bow", RARE]],
  echo_mirror_twin: [["echo_shard", COMMON], ["great_health_potion", 0.08], ["great_mana_potion", 0.08], ["turned_axe", RARE], ["turned_spear", RARE]],
  echo_dragon: [["echo_shard", 1, 4], ["great_health_potion", 1, 3], ["ember_promise", 0.3], ["turned_sword", 0.15], ["turned_bow", 0.15], ["turned_wand", 0.15]],
  echo_orc_warlord: [["echo_shard", 1, 3], ["great_health_potion", 0.8, 2], ["fifth_isle_band", 0.3], ["turned_axe", 0.15], ["turned_mace", 0.15]],
  echo_bull_king: [["echo_shard", 1, 3], ["great_health_potion", 0.8, 2], ["oathless_nose_ring", 0.3], ["turned_spear", 0.15], ["turned_dagger", 0.15]],
  echo_eclipse_lord: [["echo_shard", 1, 4], ["great_mana_potion", 1, 3], ["noon_amulet", 0.3], ["turned_rod", 0.15], ["turned_wand", 0.15]],
  // The four halls below, and the fifth isle.
  honey_drone: [["wild_honey", COMMON], ["sting_dagger", OWN]],
  wax_soldier: [["wild_honey", COMMON], ["cold_wax", UNCOMMON], ["wax_shield", OWN], ["brass_shield", RARE]],
  royal_larva: [["wild_honey", 0.45, 2], ["royal_silk", OWN]],
  hive_queen: [["wild_honey", 1, 6], ["strong_health_potion", 1, 2], ["queen_drop", 0.25], ["basalt_armor", 0.12], ["talon_coat", 0.12], ["vesper_robe", 0.12]],
  jade_frog: [["wish_coin", COMMON], ["jade_leap", OWN]],
  mirror_eel: [["wish_coin", 0.25], ["raw_meat", COMMON, 2], ["eel_wand", OWN]],
  well_drowned: [["wish_coin", COMMON, 2], ["strong_health_potion", 0.08], ["bucket_mace", OWN], ["maze_key", 0.08]],
  cistern_keeper: [["wish_coin", 1, 8], ["strong_health_potion", 1, 3], ["sluice_charm", 0.25], ["ancient_armor", 0.12], ["ancient_robe", 0.12], ["ancient_helmet", 0.12]],
  magma_crab: [["ember_heart", 0.25], ["pincer_shield", OWN], ["vein_boots", 0.03], ["vein_greaves", 0.03], ["vein_mace", 0.02], ["vein_axe", 0.02]],
  lava_wisp: [["ember_heart", 0.25], ["sunrise_ring", OWN], ["kiln_hat", 0.03], ["kiln_robe", 0.03], ["kiln_slippers", 0.03], ["vein_wand", 0.02], ["vein_rod", 0.02]],
  cinder_smith: [["ember_heart", COMMON], ["strong_health_potion", 0.1], ["quench_hammer", OWN], ["vein_plate", 0.03], ["vein_helm", 0.03], ["soot_coat", 0.03], ["soot_legs", 0.03], ["vein_sword", 0.02], ["vein_spear", 0.02]],
  core_worm: [["ember_heart", 1, 5], ["great_health_potion", 0.6], ["core_ember", 0.25], ["vein_plate", 0.15], ["soot_coat", 0.15], ["kiln_robe", 0.15], ["vein_bow", 0.12], ["vein_dagger", 0.12], ["vein_sword", 0.12]],
  angler: [["lit_lure", 0.25], ["lure_rod", OWN], ["tidal_rod", 0.02], ["tidal_axe", 0.02]],
  abyss_ray: [["lit_lure", 0.2], ["black_pearl", 0.2], ["ray_cloak", OWN], ["tidal_dagger", 0.02], ["tidal_bow", 0.02]],
  pressure_diver: [["lit_lure", 0.2], ["worn_gear", 0.4, 3], ["strong_health_potion", 0.12], ["diver_harpoon", OWN], ["tidal_mace", 0.02], ["tidal_blade", 0.02]],
  the_bottom: [["lit_lure", 1, 5], ["great_health_potion", 1, 2], ["great_mana_potion", 0.8, 2], ["bottom_eye", 0.25], ["meteor_armor", 0.1], ["nightfall_coat", 0.1], ["starwoven_robe", 0.1]],
  storm_ram: [["raw_meat", 0.4, 3], ["star_splinter", 0.18], ["ram_helm", OWN], ["rib_boots", 0.02]],
  bolt_raptor: [["raw_meat", COMMON, 2], ["star_splinter", 0.18], ["flash_bow", OWN], ["amber_boots", 0.02]],
  amber_bear: [["amber_chip", COMMON], ["bear_axe", OWN], ["amber_legs", 0.025], ["amber_hood", 0.025]],
  sap_golem: [["amber_chip", COMMON, 2], ["sap_legs", OWN], ["amber_coat", 0.025]],
  empty_villager: [["table_silver", 0.25], ["great_mana_potion", 0.06], ["empty_gloves", OWN], ["named_slippers", 0.025], ["named_skirt", 0.025]],
  hungry_house: [["table_silver", COMMON, 2], ["great_health_potion", 0.06], ["front_door", OWN], ["named_hat", 0.025], ["named_robe", 0.025]],
  marrow_hound: [["star_splinter", 0.22], ["marrow_fang", OWN], ["rib_greaves", 0.025]],
  rib_colossus: [["star_splinter", COMMON, 2], ["fallen_rib", OWN], ["rib_plate", 0.03], ["rib_helm", 0.03]],
  eraser: [["star_splinter", COMMON, 2], ["great_mana_potion", 0.08], ["red_ruler", OWN], ["named_robe", 0.03], ["amber_coat", 0.03]],
  unfinished_dragon: [["star_splinter", 0.35, 2], ["ember_heart", 0.5, 3], ["great_health_potion", 0.08], ["draft_rod", OWN], ["rib_plate", 0.03], ["rib_helm", 0.03]],
  // The Necropolis. The ones below level thirty carry the last work of the forge; those further down, something of their own.
  gold_scarab: [["funeral_gold", 0.18], ["hard_shell", COMMON, 2], ["gilded_shell", OWN], ["reef_greaves", 0.03]],
  wrapped_servant: [["funeral_gold", 0.18], ["strong_mana_potion", 0.1], ["servant_linen", OWN], ["reef_robe", 0.03], ["reef_trousers", 0.03]],
  sand_jackal: [["raw_meat", COMMON, 2], ["funeral_gold", 0.15], ["jackal_tooth", OWN], ["reef_coat", 0.03], ["tidal_bow", 0.02]],
  jackal_guard: [["funeral_gold", 0.24], ["strong_health_potion", 0.12], ["door_halberd", OWN], ["reef_mail", 0.03], ["tidal_axe", 0.02], ["tidal_blade", 0.02]],
  sun_falcon: [["dune_feather", COMMON, 3], ["funeral_gold", 0.18], ["falcon_bow", OWN], ["reef_hood", 0.03], ["tidal_spear", 0.02]],
  sun_priest: [["funeral_gold", 0.25], ["great_mana_potion", 0.06], ["sun_disc", OWN], ["starwoven_hat", 0.025], ["tidal_wand", 0.02]],
  stone_colossus: [["funeral_gold", COMMON, 2], ["block_maul", OWN], ["meteor_legs", 0.025], ["meteor_helmet", 0.025]],
  sphinx: [["funeral_gold", COMMON, 2], ["great_health_potion", 0.06], ["sphinx_claw", OWN], ["meteor_armor", 0.02], ["nightfall_coat", 0.02], ["starwoven_robe", 0.02]],
  grave_robber: [["funeral_gold", COMMON, 3], ["strong_health_potion", 0.12], ["robber_boots", OWN], ["tidal_dagger", 0.02]],
  crypt_asp: [["funeral_gold", 0.15], ["sticky_gland", COMMON, 3], ["asp_rod", OWN], ["reef_slippers", 0.03], ["tidal_rod", 0.02]],
  black_scarab: [["funeral_gold", 0.2], ["hard_shell", COMMON, 3], ["night_greaves", OWN], ["meteor_boots", 0.025]],
  handmaiden: [["funeral_gold", COMMON, 2], ["great_mana_potion", 0.06], ["queens_veil", OWN], ["starwoven_legs", 0.025], ["starwoven_boots", 0.025]],
  embalmer: [["funeral_gold", COMMON, 3], ["great_health_potion", 0.08], ["embalmer_hook", OWN], ["nightfall_hood", 0.025], ["nightfall_legs", 0.025]],
  living_jar: [["funeral_gold", COMMON, 3], ["great_mana_potion", 0.08], ["jar_lid", OWN], ["starwoven_hat", 0.025]],
  shadow_vizier: [["funeral_gold", COMMON, 3], ["great_mana_potion", 0.1], ["vizier_robe", OWN], ["nightfall_boots", 0.025]],
  heart_eater: [["funeral_gold", COMMON, 3], ["great_health_potion", 0.1], ["eater_spine", OWN], ["meteor_shield", 0.025]],
  unnamed_king: [["funeral_gold", 0.4, 4], ["great_health_potion", 0.1], ["lineless_axe", OWN], ["dawn_ring", 0.02]],
  architect: [["heavy_buckle", 1, 4], ["strong_health_potion", 1, 3], ["steel_armor", 0.3], ["arcane_robe", 0.3], ["tanned_coat", 0.3], ["warlord_ring", 0.12]],
  dragon: [["raw_meat", 1, 6], ["ember_heart", 1, 3], ["strong_health_potion", 0.8, 3], ["steel_armor", 0.35], ["elven_bow", 0.25], ["dragon_tear", 0.12], ["warlord_ring", 0.12]],
  eclipse_lord: [["black_candle", 1, 5], ["great_health_potion", 0.5], ["strong_mana_potion", 1, 4], ["steel_armor", 0.4], ["eclipse_spear", 0.3], ["warlord_ring", 0.25], ["eclipse_eye", 0.15]],
  nameless_king: [["star_splinter", 1, 5], ["great_health_potion", 1, 3], ["great_mana_potion", 1, 2], ["warlord_ring", 0.4], ["nameless_crown", 0.25]],
};

// Keys of the dungeons, and what their lords and the great ones of the open world leave.
const LEFT: Partial<Record<string, Row[]>> = {};
/** A lord leaves what its kind leaves, more often, but never the piece that is the reason to hunt that kind. */
const inherited = (of: string, times: number): Row[] => TABLE[of].filter(([item, chance]) => chance !== OWN && chance !== RELIC && !/_key$|_potion$/.test(item)).map(([item, chance, most]): Row => [item, Math.min(1, chance * times), most]);
for (const { id, key, lord, treasure } of DEPTHS) {
  for (const from of key.from) TABLE[from] = [...TABLE[from], [`${id}_key`, 0.07]];
  TABLE[lord.id] = [...inherited(lord.of, 3), [lord.level < 12 ? "strong_health_potion" : "great_health_potion", 1, lord.level < 12 ? 1 : 2], [treasure.id, 0.08]];
}
/**
 * The realms: each piece lies with one kind of beast, so that whoever wants it knows whom to hunt. The first wardrobe
 * is shared out among those of the open land, the finer one among those of the far end and of the hall.
 */
for (const realm of REALMS) {
  const open = realm.beasts.filter(({ part }) => part !== "hall").sort((a, b) => a.level - b.level);
  const late = realm.beasts.filter(({ part }) => part === "three" || part === "hall").sort((a, b) => a.level - b.level);
  const chanceOf = (id: string) => (/_(plate|leather|cloth)_/.test(id) ? 0.028 : /_(shield|ring)$/.test(id) ? 0.025 : 0.02);
  for (const beast of realm.beasts) {
    const sharp = beast.type === "humanoid" || beast.type === "undead" || beast.type === "giant";
    TABLE[beast.id] = [[realm.spoil.id, 0.26, 2], [sharp ? potionFor(beast.level, "health") : potionFor(beast.level, "mana"), 0.06]];
  }
  piecesOf(realm, "low").forEach((id, i) => TABLE[open[i % open.length].id].push([id, chanceOf(id)]));
  piecesOf(realm, "high").forEach((id, i) => TABLE[late[i % late.length].id].push([id, chanceOf(id)]));
  const fine = piecesOf(realm, "high");
  TABLE[realm.boss.id] = [[realm.spoil.id, 1, 5], [potionFor(realm.boss.level, "health"), 1, 3], [potionFor(realm.boss.level, "mana"), 1, 2], [charmOf(realm), 0.2], ...fine.filter((id) => /_armor$|_ring$/.test(id)).map((id): Row => [id, 0.1])];
  // What a lord leaves: the best blades of the realm.
  LEFT[realm.lord.id] = [[realm.spoil.id, 1, 8], [potionFor(realm.lord.level, "health"), 1, 4], [potionFor(realm.lord.level, "mana"), 1, 4], ...fine.filter((id) => !/_(plate|leather|cloth)_/.test(id)).map((id): Row => [id, 0.1])];
}
/** Who owns a cave leaves what the strongest of its cave leave, more often. The rest is in the chest beside it. */
const RICHEST: Record<string, string> = { tomb: "sphinx", undertomb: "unnamed_king", queens: "handmaiden", scarabs: "black_scarab", hive: "royal_larva", quarry: "cyclops", cistern: "well_drowned", furnace: "slag_giant", icecave: "frost_hydra", veins: "cinder_smith", trench: "pressure_diver", greenhouse: "mirror_twin", roots: "rib_colossus" };
for (const { id, cave, level } of CAVE_LORDS) TABLE[id] = [...inherited(RICHEST[cave] ?? REALMS.find((realm) => cave === `${realm.id}_hall`)!.beasts.filter(({ part }) => part === "hall").at(-1)!.id, 4), [level < 30 ? (level < 14 ? "strong_health_potion" : "great_health_potion") : potionFor(level, "health"), 1, 2], [level < 30 ? (level < 14 ? "strong_mana_potion" : "great_mana_potion") : potionFor(level, "mana"), 1, 2]];
/** The mask stays with the name, the heart with the man. */
TABLE.pharaoh_name.push(["pharaoh_mask", 0.08], ["sphinx_claw", 0.06]);
TABLE.pharaoh_man.push(["light_heart", 0.08]);
/** Six sets of the end of the road wait with the lord of the fifth isle, besides what its kind leaves. */
const HOARD: Partial<Record<string, Row[]>> = { missing_name: [["rib_plate", 0.1], ["amber_coat", 0.1], ["named_robe", 0.1], ["turned_sword", 0.06], ["turned_wand", 0.06], ["turned_bow", 0.06]] };
for (const { id, of, level, treasure } of WORLD_LORDS) TABLE[id] = LEFT[id] ? [...LEFT[id]!, [treasure.id, 0.2]] : [...inherited(of, 6), [level < 12 ? "strong_health_potion" : "great_health_potion", 1, 3], [treasure.id, 0.2], ...(HOARD[id] ?? []), ...DEPTHS.filter((depth) => Math.abs(depth.level - level) <= 5).map((depth): Row => [`${depth.id}_key`, 0.5])];

/** Good gear is a find, not the pay of the day: from rare on it falls half as often, and the bosses are no longer a shop. */
const SCARCE = 0.5;
const GEAR = new Set(["weapon", "helmet", "armor", "legs", "boots", "shield", "ring", "amulet"]);
for (const rows of Object.values(TABLE)) for (const row of rows) if (GEAR.has(ITEMS[row[0]]?.kind) && row[1] < UNCOMMON + 0.001) row[1] *= SCARCE;
/**
 * Most of those that fall leave only their gold: a thing on the ground has to be news. Bosses and lords keep what they
 * have, and so do keys, which already open a longer road. Gear is thinner still, so that a wand found is worth keeping
 * for a friend, the workshop is worth the wood, and the halls are where one goes for a blade; the first beasts are kinder.
 */
const THIN = { gear: 0.25, first: 0.4, rest: 0.33 };
const GREAT = new Set([...REALMS.flatMap(({ boss, lord }) => [boss.id, lord.id]), ...DEPTHS.map(({ lord }) => lord.id), ...WORLD_LORDS.map(({ id }) => id as string)]);
/** Those met before level six. The table is read before the monsters exist, so they are named here. */
const EARLY = new Set(["rat", "snake", "thistle_imp", "goblin", "wolf", "mire_toad", "ditch_crab", "troll", "walking_cap", "bear", "rotworm", "dwarf", "vault_bat", "gravel_mole", "bog_candle", "skeleton", "reed_stalker"]);
for (const [id, rows] of Object.entries(TABLE)) if (!GREAT.has(id) && !rows.some(([, chance]) => chance === 1)) for (const row of rows) if (!/_key$/.test(row[0])) row[1] *= GEAR.has(ITEMS[row[0]]?.kind) ? (EARLY.has(id) ? THIN.first : THIN.gear) : THIN.rest;
/** The blade of a lord is the story of the week, not the pay of the visit: about one in fifty. What else they hold stays. */
const LORDLY = 0.4;
for (const [id, rows] of Object.entries(TABLE)) if (GREAT.has(id) || rows.some(([, chance]) => chance === 1)) for (const row of rows) if (ITEMS[row[0]]?.kind === "weapon") row[1] *= LORDLY;
/** A bow or a rod shares its chance with its twins: the short bow, and the four staves. */
for (const rows of Object.values(TABLE)) for (const row of [...rows]) {
  const [id, chance] = row;
  const short = shortOf(id), staves = stavesOf(id);
  if (short) { row[1] = chance * 0.6; rows.push([short, chance * 0.4]); }
  if (staves.length) { row[1] = chance * 0.5; for (const staff of staves) rows.push([staff, chance * 0.125]); }
}

export const DROPS: Record<string, DropDef[]> = Object.fromEntries(
  Object.entries(TABLE).map(([id, rows]) => [id, rows.map(([itemId, chance, most]) => ({ itemId, chance, ...(most ? { most } : {}) }))]),
);

/** How a player speaks of a chance. The names and the colours go together all over the game. */
export type DropGrade = "common" | "uncommon" | "rare" | "veryRare";
export const gradeOf = (chance: number): DropGrade => (chance >= 0.08 ? "common" : chance >= 0.024 ? "uncommon" : chance > VERY_RARE / 2.5 ? "rare" : "veryRare");
export const GRADES: Record<DropGrade, { pt: string; en: string; color: string }> = {
  common: { pt: "comum", en: "common", color: "#d8d0e4" },
  uncommon: { pt: "incomum", en: "uncommon", color: "#7be08a" },
  rare: { pt: "raro", en: "rare", color: "#5ab0ff" },
  veryRare: { pt: "muito raro", en: "very rare", color: "#d08aff" },
};

/** Pieces that fall from a creature this time. `luck` never touches what is certain anyway. */
export function rollDrops(templateId: string, luck: number, random: () => number): { itemId: string; qty: number; chance: number }[] {
  return DROPS[templateId].flatMap((drop) =>
    random() < drop.chance * luck ? [{ itemId: drop.itemId, qty: 1 + Math.floor(random() * (drop.most ?? 1)), chance: drop.chance }] : [],
  );
}
