import { MAPS } from "../src/game/content/maps.ts";
for (const [id,m] of Object.entries(MAPS)) m.forEach((l,i)=>{ if(l.length!==m[0].length) console.log(id,i,l.length,m[0].length)});
