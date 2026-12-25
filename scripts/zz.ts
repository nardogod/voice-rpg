import { duel } from "./battle-sim"; import { BRANCHES } from "../src/game/content/data"; import type { BranchId } from "../src/game/types";
const B:[string,number][]=[["bell_ringer",9],["necromancer",10],["orc_warlord",12],["dragon",14],["bull_king",14],["eclipse_lord",20],["nameless_king",30]];
console.log(B.map(x=>x[0]).join(" "));
for (const b of Object.keys(BRANCHES) as BranchId[]) for(let k=0;k<3;k++) console.log(b.padEnd(10),k,B.map(([id,l])=>[0,3].map(up=>{let w=0,s=0;for(let q=0;q<4;q++){const r=duel(b,[k,k,k,k],Math.min(30,l+up),[id],q*7+1,{kite:!["guardian","berserker","assassin"].includes(b),potions:5,limit:400});if(r.won){w++;s+=r.seconds}}return `${w}/4 ${w?Math.round(s/w):0}s`}).join(" ")).join(" | "));
