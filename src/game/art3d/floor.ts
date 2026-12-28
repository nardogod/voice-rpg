import * as THREE from "three";
import { GROUND_OF } from "./relics";
import { VIEW_H, VIEW_W, isDeep, isRoom, isTurned, zoneAt } from "../content/data";
import { openSoil, rockTheme } from "../art/figures/scene";
import type { Climate } from "../art/grim";
import { hash } from "../art/pixelArt";
import { tone } from "./sparks";

/**
 * The ground, painted by the graphics card in broad strokes: every tile only says its colour and what it is
 * laid with, and the edges between them wander the way a brush would.
 */
export const NOISE = `
float g1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 g2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g1(i),g1(i+vec2(1,0)),f.x),mix(g1(i+vec2(0,1)),g1(i+vec2(1,1)),f.x),f.y);}
float gf(vec2 p){return gn(p)*.5+gn(p*2.1+7.)*.28+gn(p*4.3+3.)*.22;}
`;
type Lay = "plain" | "cobble" | "grass" | "flags" | "ripple";
const SOIL: Record<string, [color: string, lay: Lay]> = {
  grass: ["#566c1f", "grass"], dirt: ["#73553a", "plain"], cobble: ["#735740", "cobble"], ash: ["#5e4c34", "plain"], sand: ["#b8925a", "ripple"], snow: ["#9fadba", "ripple"], basalt: ["#4c464a", "plain"], mud: ["#5c5224", "plain"],
  bog: ["#3e4a2c", "plain"], cave: ["#635a58", "plain"], crypt: ["#6a6670", "flags"], planks: ["#7a5838", "plain"], lava: ["#3a2420", "plain"], mirror: ["#5a4a80", "plain"], water: ["#8a7a50", "plain"], rock: ["#635a58", "plain"],
};
/** The same soil is another one in other lands. */
const LOCAL: Partial<Record<ReturnType<typeof rockTheme>, Record<string, string>>> = {
  desert: { cave: "#94713f", crypt: "#b08e5c", cobble: "#b8854a", dirt: "#a8804c", grass: "#8a8a3c" }, ice: { cave: "#6d8294", crypt: "#7c94a8", cobble: "#93a0aa", dirt: "#7c7468", grass: "#6d8a5c" },
  ember: { cave: "#54403a", crypt: "#584a4a", dirt: "#5e463a" }, eclipse: { cave: "#4c4468", crypt: "#544c78", cobble: "#6a6288" }, glass: { cave: "#5c8088", crypt: "#6c949c", sand: "#b8b48c" }, reef: { cave: "#7c6a5c", sand: "#ccb084" },
};

function maps(left: number, top: number): [colors: THREE.DataTexture, lays: THREE.DataTexture] {
  const [w, h] = [VIEW_W + 4, VIEW_H + 4];
  const [colors, lays] = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)];
  const color = new THREE.Color();
  const room = isRoom(top);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) {
    let [x, y] = [left + i - 2, top + j - 2];
    if (room) [x, y] = [Math.max(left, Math.min(left + VIEW_W - 1, x)), Math.max(top, Math.min(top + VIEW_H - 1, y))];
    const soil = openSoil(x, y) ?? "dirt";
    const [plain, lay] = SOIL[soil] ?? SOIL.dirt;
    color.copy(tone(LOCAL[rockTheme(x, y)]?.[soil] ?? plain));
    const drift = 0.94 + hash(x, y, 141) * 0.12;
    const at = (j * w + i) * 4;
    const srgb = color.clone().multiplyScalar(drift).convertLinearToSRGB();
    colors[at] = Math.min(255, srgb.r * 255); colors[at + 1] = Math.min(255, srgb.g * 255); colors[at + 2] = Math.min(255, srgb.b * 255);
    colors[at + 3] = 255;
    const slot = { plain: -1, cobble: 0, grass: 1, flags: 2, ripple: 3 }[lay];
    if (slot >= 0) lays[at + slot] = 255;
  }
  return [colors, lays].map((data) => { const map = new THREE.DataTexture(data, w, h); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; return map; }) as [THREE.DataTexture, THREE.DataTexture];
}

export type Floor = THREE.MeshLambertMaterial & { sheets: THREE.DataTexture[] };
export function floorOf3(left: number, top: number, climate: Climate | null): Floor {
  const material = new THREE.MeshLambertMaterial() as Floor;
  const [colors, lays] = (material.sheets = maps(left, top));
  const beyond = isTurned(top);
  const under = isRoom(top) || isDeep(top);
  // How grim the air is only cools the ground a little: whoever plays has to see where to step.
  const cloud = climate?.cloud ?? 0;
  const wash = !beyond && GROUND_OF[zoneAt(left + 9, top + 6)] ? GROUND_OF[zoneAt(left + 9, top + 6)]! : under ? [0.98, 0.96, 1] : [1 - cloud * 0.04, 1 - cloud * 0.03, 1 - cloud * 0.02];
  material.customProgramCacheKey = () => `floor3${beyond}`;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { colors: { value: colors }, lays: { value: lays }, soilAt: { value: new THREE.Vector4(left - 2.5, top - 2.5, VIEW_W + 4, VIEW_H + 4) }, wash: { value: new THREE.Vector3(...wash) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;varying float vH;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;vH=position.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vW;varying float vH;uniform sampler2D colors,lays;uniform vec4 soilAt;uniform vec3 wash;${NOISE}
// Stones of a street: x how far from the joint, y which stone, z which way its edge looks.
vec3 stones(vec2 w){vec2 p=(w+.08*vec2(gn(w*2.6),gn(w*2.6+40.)))*vec2(1.9,2.1),n=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 r=g+.12+.76*g2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=8.;vec2 side=vec2(0.);for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j));vec2 r=g+.12+.76*g2(n+g)-f;vec2 k=r-mr;if(dot(k,k)>.0001){float d=dot(.5*(mr+r),normalize(k));if(d<md){md=d;side=normalize(k);}}}
 return vec3(md,g1(n+mg),dot(side,vec2(-.6,-.8)));}`).replace("#include <map_fragment>", `#include <map_fragment>
 {vec2 w=vW;vec2 bend=(vec2(gf(w*1.7),gf(w*1.7+31.))-.5)*.95+(vec2(gn(w*7.),gn(w*7.+13.))-.5)*.16;
 vec2 uv=(w+bend-soilAt.xy)/soilAt.zw;
 vec3 base=texture2D(colors,uv).rgb;base=pow(base,vec3(2.2));vec4 lay=texture2D(lays,uv);
 float big=gf(w*.32+9.),mid=gf(w*1.25+3.),fine=gf(w*5.);
 // Broad flat strokes, one tone beside the other.
 float stroke=floor(mid*5.+fine*.9)/5.;
 vec3 c=base*(.80+.30*big+.22*(stroke-.45)+.12*(fine-.5));
 float grass=smoothstep(.42,.60,lay.g+(fine-.5)*.35);
 vec3 turf=base*(.62+.62*big);turf=mix(turf,turf*vec3(1.28,1.10,.62),smoothstep(.46,.66,gf(w*.42+50.))*.55);turf*=.90+.2*smoothstep(.45,.55,gf(w*.8+12.));
 float blade=gn(vec2(w.x*22.+gn(w*3.)*3.,w.y*7.));turf*=.90+.22*blade;
 c=mix(c,turf,grass);
 float paved=smoothstep(.40,.62,lay.r+(gf(w*3.)-.5)*.5);
 if(paved>9.){vec3 st=stones(w);float worn=smoothstep(.62,.8,gf(w*.7+77.));float joint=smoothstep(.02,.085,st.x);float bevel=1.-smoothstep(.05,.2,st.x);
  vec3 r=base*(.82+.36*st.y)*(.93+.16*fine);r=mix(r,r*vec3(1.10,.98,.82),step(.7,fract(st.y*7.)));r*=1.+bevel*st.z*.30;
  vec3 gap=base*vec3(.42,.40,.34);gap=mix(gap,vec3(.10,.13,.04),smoothstep(.5,.7,gf(w*.6+31.))*.7);
  r=mix(gap,r,joint);r=mix(r,base*vec3(.72,.62,.50)*(.8+.4*fine),worn*.75);c=mix(c,r,paved);
   c*=1.-.0*smoothstep(.15,.42,lay.r+(gf(w*3.)-.5)*.5)*(1.-paved);}
 if(lay.b>.05){vec2 p=w*1.02+.5;float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 id=floor(p),e=abs(fract(p)-.5);float d=.5-max(e.x,e.y)+(fine-.5)*.03;float h=g1(id+3.);
  vec3 r=base*(.80+.34*h)*(.92+.18*fine);r*=1.+(1.-smoothstep(.02,.09,d))*(fract(p.y)<.5?.22:-.18);r=mix(base*.34,r,smoothstep(.012,.04,d));
  float crack=1.-smoothstep(.0,.02,abs(gn(w*1.9+h*9.)-.5));r*=1.-.4*crack*step(.72,h);c=mix(c,r,smoothstep(.4,.6,lay.b));}
 if(lay.a>.05){float rip=sin(w.y*7.+gf(w*1.1)*9.+w.x*1.2);c=mix(c,base*(.93+.10*big+.055*rip+.07*(fine-.5)),smoothstep(.35,.65,lay.a));}
 // Flat stones pressed into the earth, close together where the town paved its streets
 float earth=(1.-grass)*(1.-smoothstep(.2,.6,lay.b))*(1.-smoothstep(.2,.6,lay.a));
 if(earth>.02){float want=mix(.12,.62,paved)-.28*smoothstep(.5,.75,gf(w*.4+60.))*paved;vec2 grid=w*mix(.95,1.12,step(.5,paved)),n=floor(grid);float edge=1.,who=0.,shade=1.;vec2 off;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 id=n+vec2(float(i),float(j));float h=g1(id+21.);if(h>want)continue;vec2 r2=g2(id+4.);vec2 q=grid-id-.22-.56*r2;float a=r2.x*3.14;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;float rad=.17+.26*g1(id+33.);q/=rad*vec2(1.,.62+.28*r2.y);float d=length(q)+(gn(w*6.+id)-.5)*.14;if(d<edge){edge=d;who=g1(id+7.);off=q;}
   vec2 q2=grid-vec2(.03,.05)-id-.22-.56*r2;q2=mat2(cos(a),sin(a),-sin(a),cos(a))*q2;q2/=rad*vec2(1.,.62+.28*r2.y);shade=min(shade,length(q2));}
  c=mix(c,c*.45,(1.-smoothstep(.94,1.10,shade))*earth);
  float pale=mix(.42,1.,smoothstep(.02,.12,dot(base,vec3(.3,.59,.11))));vec3 slab=pale*mix(vec3(.235,.175,.105),vec3(.36,.285,.185),who)*(.86+.24*fine);slab*=1.+.16*smoothstep(.55,.95,edge)*step(off.y,0.);
  c=mix(c,slab,(1.-smoothstep(.93,1.0,edge))*earth);}
 // A few pebbles on bare earth
 float bare=1.-max(max(grass,paved),max(lay.b,0.));vec2 cell=floor(w*1.7);vec2 at=(cell+.25+.5*g2(cell+5.))/1.7;float has=step(.80,g1(cell+8.))*step(.6,bare);float rr=.04+.05*g1(cell+2.);float pd=length((w-at)*vec2(1.,1.35));
 c=mix(c,c*.55,has*(1.-smoothstep(rr,rr+.035,length((w-at-vec2(.018,.025))*vec2(1.,1.35)))));c=mix(c,base*1.32*(.9+.2*fine),has*(1.-smoothstep(rr-.012,rr,pd)));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.95)*wash;
 ${beyond ? "c=vec3(c.g*.62+c.b*.3,c.r*.3+c.b*.22,c.g*.5+c.r*.28+c.b*.45+.02);" : ""}
 c*=mix(.42,1.,smoothstep(-.42,-.04,vH+(fine-.5)*.08));
 diffuseColor.rgb=c;}`);
  };
  return material;
}
