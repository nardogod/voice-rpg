import { TILE_GRID, MAP_W, MAP_H } from "../src/game/content/data";
const c:Record<string,number>={}; for (const r of TILE_GRID) for (const t of r) c[t]=(c[t]??0)+1; console.log(MAP_W,MAP_H,c);
