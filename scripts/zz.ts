import { FIELD } from "./battle-sim"; console.log(FIELD);
import { TILE_GRID } from "../src/game/content/data";
for(let y=2;y<42;y++) console.log(String(y).padStart(3), TILE_GRID[y].slice(0,64).map(t=>({water:"~",sand:".",grass:",",dark_grass:"_",dirt:"-",tree:"T",dead_tree:"t",cave_wall:"#",cave_floor:"c",wall:"W",cobble:"=",house:"H",palisade:"P"} as any)[t]??"?").join(""));
