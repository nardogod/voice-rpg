import * as THREE from "three";
import { VIEW_H, VIEW_W } from "../content/data";
import { openSoil } from "../art/figures/scene";
import type { Climate } from "../art/grim";
import { clock, heroAt, PEEK, PEEK_DECL, WORLD } from "./materials";

/**
 * The grim look: old stone, moss, slate and lamplight (art/grim.ts says where). The stone and the grass are
 * painted by the graphics card, so they never repeat.
 */

/** The colours of a cheerful town after a hundred years of rain: darker, greyer, a little colder, and the reds rusty. */
export function weather(r: number, g: number, b: number): [number, number, number] {
  const grey = r * 0.3 + g * 0.59 + b * 0.11;
  const keep = 0.66;
  const [x, y, z] = [r, g, b].map((v) => grey + (v - grey) * keep);
  // Darks sink and lights stay, so carved stone keeps its shape.
  return [x, y * 0.95, z * 0.93].map((v) => Math.min(1, v ** 1.25 * 0.72)) as [number, number, number];
}

/** The desert: the colours only lose their polish. */
export const sunbaked = (r: number, g: number, b: number): [number, number, number] => { const grey = r * 0.3 + g * 0.59 + b * 0.11; return [r, g, b].map((v, i) => (grey + (v - grey) * 0.78) * [0.82, 0.78, 0.74][i]) as [number, number, number]; };

const NOISE = `
float g1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 g2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(g1(i),g1(i+vec2(1,0)),f.x),mix(g1(i+vec2(0,1)),g1(i+vec2(1,1)),f.x),f.y);}
float gf(vec2 p){return gn(p)*.5+gn(p*2.1+7.)*.28+gn(p*4.3+3.)*.22;}
`;

/** Which of the tiles here are stone, which grass and which keep the soil that was painted, one dot a tile. */
function soilMap(left: number, top: number): THREE.DataTexture {
  const [w, h] = [VIEW_W + 2, VIEW_H + 2];
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const soil = openSoil(left + i - 1, top + j - 1); data[(j * w + i) * 4 + (soil === "cobble" ? 0 : soil === "grass" ? 1 : 2)] = 255; data[(j * w + i) * 4 + 3] = 255; }
  const map = new THREE.DataTexture(data, w, h);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

/** The ground of one piece of land. */
export function gloomFloor(left: number, top: number, climate: Climate): THREE.MeshLambertMaterial & { soil: THREE.DataTexture } {
  const material = new THREE.MeshLambertMaterial() as THREE.MeshLambertMaterial & { soil: THREE.DataTexture };
  const soil = (material.soil = soilMap(left, top));
  material.customProgramCacheKey = () => "gloomFloor";
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { soil: { value: soil }, soilAt: { value: new THREE.Vector4(left - 1.5, top - 1.5, VIEW_W + 2, VIEW_H + 2) }, tone: { value: new THREE.Vector3(...climate.tone) }, paving: { value: new THREE.Vector3(...(climate.stone ?? [1, 1, 1])) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vW;uniform sampler2D soil;uniform vec4 soilAt;uniform vec3 tone,paving;${NOISE}
vec3 stones(vec2 w,float dirt){
 vec2 bent=w+.09*vec2(gn(w*3.1),gn(w*3.1+40.));
 vec2 p=bent*vec2(1.62,1.78),n=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.);float md=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 r=g+.08+.84*g2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=8.;vec2 side=vec2(0.);
 for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j));vec2 r=g+.08+.84*g2(n+g)-f;vec2 k=r-mr;if(dot(k,k)>.0001){float d=dot(.5*(mr+r),normalize(k));if(d<md){md=d;side=normalize(k);}}}
 vec2 id=n+mg;float a=g1(id),b=g1(id+17.);
 float rough=gf(w*11.),grit=g1(floor(w*46.));
 float edge=md+(rough-.5)*.05;
 vec3 c=mix(vec3(.265,.262,.245),vec3(.375,.36,.325),a);
 c=mix(c,vec3(.33,.255,.20),smoothstep(.35,.95,dirt*.75+b*.4)*.75);
 c*=.88+.22*rough+.05*(grit-.5);
 float slope=1.-smoothstep(.02,.17,edge);
 float lit=dot(side,normalize(vec2(-.6,-.8)));
 c*=1.+slope*lit*.68;
 c+=slope*max(0.,lit)*vec3(.045,.043,.036);
 float line=abs(gn(w*2.3+id*3.7)-.5);
 c*=1.-.34*step(.86,b)*(1.-smoothstep(.0,.028,line))*step(.1,edge);
 float pit=smoothstep(.70,.82,gn(w*7.+id*5.));c*=1.-.13*pit;
 float crack=1.-smoothstep(.024,.066,edge);
 vec3 deep=mix(vec3(.105,.10,.098),vec3(.14,.108,.08),dirt);
 float moss=smoothstep(.55,.74,gf(w*.55+31.));
 c=mix(c,deep,crack);
 c=mix(c,vec3(.13,.155,.065)*(.7+.7*grit),moss*(1.-smoothstep(.03,.15,edge+.05*(grit-.5)))*.6);
 return c;}
vec3 turf(vec2 w){
 float big=gf(w*.9+5.);vec2 q=floor(w*vec2(38.,24.));
 float blade=g1(vec2(q.x,floor((w.y*24.+g1(vec2(q.x,3.))*6.)/6.)));
 vec3 c=mix(vec3(.082,.118,.048),vec3(.185,.235,.085),smoothstep(.25,.75,big));
 c*=.62+.75*blade*(.6+.4*fract((w.y*24.+g1(vec2(q.x,3.))*6.)/6.));
 c=mix(c,vec3(.20,.155,.10)*(.7+.5*g1(q)),smoothstep(.60,.74,gf(w*1.7+60.))*.8);
 return c;}`).replace("#include <map_fragment>", `#include <map_fragment>
 {vec2 w=(floor(vW*vec2(48.,48.))+.5)/48.;
 vec4 kind=texture2D(soil,(w-soilAt.xy)/soilAt.zw);
 float ragged=(gf(w*5.)-.5)*.55+(g1(floor(w*24.))-.5)*.16;
 float dirt=smoothstep(.50,.70,gf(w*.42+11.));
 vec3 rock=pow(pow(stones(w,dirt),vec3(1.95))*paving,vec3(1./1.95));
 float muck=smoothstep(.69,.77,gf(w*.8+77.)+.08*(g1(floor(w*30.))-.5));
 rock=mix(rock,vec3(.175,.125,.088)*(.65+.7*gf(w*13.)),muck*.62);
 float g=smoothstep(.46,.54,kind.g+ragged);
 float rim=smoothstep(.22,.46,kind.g+ragged)*(1.-g);
 vec3 c=mix(rock,rock*.55+vec3(.02,.028,.008),rim);
 c=mix(c,turf(w),g);
 vec2 cell=floor(w*2.6);vec2 at=(cell+.2+.6*g2(cell+9.))/2.6;float leaf=step(.95,g1(cell+3.));
 vec2 d=(w-at)*mat2(.8,.6,-.6,.8);float on=leaf*step(length(d*vec2(1.,2.1)),.052);
 c=mix(c,mix(vec3(.34,.16,.05),vec3(.42,.28,.08),g1(cell+5.)),on);
 c*=1.-.35*leaf*(1.-on)*step(length((w-at-vec2(.02,.025))*vec2(1.,1.8)),.06);
 c=mix(pow(c*vec3(1.0,1.015,1.04),vec3(1.95)),c*.50,g);
 vec3 soilC=diffuseColor.rgb;float mean=dot(soilC,vec3(.3,.59,.11));
 soilC=mix(vec3(mean),soilC,.72)*tone*(.78+.44*gf(w*.7+90.))*(.93+.14*gf(w*9.));
 soilC*=1.-.22*smoothstep(.62,.8,gf(w*1.9+140.));
 diffuseColor.rgb=mix(soilC,c,1.-smoothstep(.45,.55,kind.b+ragged*.6));}`);
  };
  return material;
}

/** Walls, roofs and wood of the grim look: finer, worn at the edges, dark at the foot and mossy where the rain stays. */
const worn = (moss: number) => {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  material.customProgramCacheKey = () => `worn${moss}`;
  material.onBeforeCompile = (s) => {
  s.uniforms.heroAt = heroAt;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float kind;varying float vK;varying vec3 vO,vF;varying vec3 vP;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvK=kind;vO=position;vF=normal;${WORLD}`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying float vK;varying vec3 vO,vF;${PEEK_DECL}${NOISE}
float lay(vec2 e,vec2 size,float t){vec2 a=min(e,size-e);if(min(a.x,a.y)<1.)return t*.34;float up=e.y>size.y-3.||e.x<2.?1.26:e.y<3.||e.x>size.x-2.?.74:1.;return t*up;}
float worn(float k,vec2 p){vec2 q=floor(p*44.);float dust=gf(p*9.);
 if(k<.5)return .78+.34*dust+.12*(g1(q)-.5);
 if(k<1.5){float r=floor(q.y/9.);float x=q.x+mod(r,2.)*9.+floor(g1(vec2(r,3.))*5.);float id=floor(x/18.);return lay(vec2(mod(x,18.),mod(q.y,9.)),vec2(18.,9.),.66+.5*g1(vec2(id,r))+.3*(dust-.5)+.12*(g1(q)-.5));}
 if(k<2.5){float r=floor(q.x/8.);float e=mod(q.x,8.);if(e<1.)return .34;float vein=gn(vec2(q.x*.9+r*9.,q.y*.11));return (.66+.34*g1(vec2(r,2.))+.46*(vein-.5))*(e<2.?1.22:e>6.?.78:1.);}
 if(k<3.5){float stain=smoothstep(.45,.8,gf(p*2.2+3.));float chip=smoothstep(.70,.74,gn(p*5.+20.));return (.94+.22*dust-.1)*(1.-.26*stain)*(1.-.34*chip);}
 if(k<4.5){float r=floor(q.y/9.);float x=q.x+mod(r,2.)*5.+floor(g1(vec2(r,8.))*2.);float id=floor(x/10.);float e=mod(q.y,9.);float h=g1(vec2(id,r));float ex=mod(x,10.);float t=.58+.62*h+.22*(dust-.5);if(e<1.+floor(h*2.))return t*.3;if(ex<1.)return t*.42;return t*(e>6.?1.24:e<4.?.82:1.)*(ex<3.?1.1:ex>8.?.86:1.);}
 if(k<5.5)return .70+.6*dust;
 return .62+.62*dust+.16*(g1(q)-.5);}`)
    .replace("#include <color_fragment>", `#include <color_fragment>\n${PEEK}{vec3 an=abs(vF);vec2 uv=an.y>.85?vO.xz:an.x>an.z?vec2(vO.z,vO.y*(an.y>.2?1.35:1.)):vec2(vO.x,vO.y*(an.y>.2?1.35:1.));float k=floor(vK+.5);diffuseColor.rgb*=worn(k,uv);
 float damp=smoothstep(.56,.74,gf(uv*1.6+vec2(k*7.))-.12*step(k,.5)-(k>2.5&&k<3.5?.1:0.)+.10*step(vP.y,.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.115,.04)*(.7+.6*g1(floor(uv*44.))),damp*${moss.toFixed(2)}*step(.5,k)*(k>1.5&&k<2.5?.4:1.));
 diffuseColor.rgb*=mix(.46,1.,smoothstep(-.05,.62,vP.y));}`);
  };
  return material;
};
export const WORN = worn(0.62);
/** The same walls where it never rains. */
export const DRY = worn(0);

let soft: THREE.Texture | null = null;
/** The dark where a wall meets the ground, which no sun reaches. */
export function footings(list: { x: number; z: number; w: number; d: number; turn?: number }[]): THREE.InstancedMesh | null {
  if (list.length === 0) return null;
  if (!soft) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d")!;
    const image = c.createImageData(64, 64);
    for (let i = 0; i < 4096; i += 1) { const [u, v] = [Math.abs((i % 64) - 31.5) / 32, Math.abs(Math.floor(i / 64) - 31.5) / 32]; const t = Math.min(1, Math.max(0, (1 - (u ** 4 + v ** 4) ** 0.25) / 0.38)); image.data[i * 4 + 3] = 255 * t * t * (3 - 2 * t); }
    c.putImageData(image, 0, 0);
    soft = new THREE.CanvasTexture(canvas);
  }
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: 0x050407, transparent: true, opacity: 0.68, depthWrite: false }), list.length);
  const [m, up, q] = [new THREE.Matrix4(), new THREE.Vector3(0, 1, 0), new THREE.Quaternion()];
  list.forEach(({ x, z, w, d, turn = 0 }, i) => mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.03, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(w, 1, d))));
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  return mesh;
}

let halo: THREE.Texture | null = null;
/** The light that hangs in the damp air around a lamp or a window. */
export function halos(list: { x: number; y: number; z: number; size: number; power: number }[]): THREE.InstancedMesh | null {
  if (list.length === 0) return null;
  if (!halo) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, alpha] of [[0, 1], [0.08, 0.72], [0.22, 0.34], [0.5, 0.1], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${alpha})`);
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128);
    halo = new THREE.CanvasTexture(canvas);
  }
  const material = new THREE.MeshBasicMaterial({ map: halo, color: "#ff9a3c", transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
  material.customProgramCacheKey = () => "halo";
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float clock;varying float vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat seed=instanceMatrix[3].x*3.1+instanceMatrix[3].z;vB=.88+.08*sin(clock*2.3+seed)+.05*sin(clock*7.1+seed*2.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vB;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a*=vB;");
  };
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, list.length);
  const m = new THREE.Matrix4();
  list.forEach(({ x, y, z, size, power }, i) => { mesh.setMatrixAt(i, m.makeScale(size, size * 1.35, 1).setPosition(x, y, z)); mesh.setColorAt(i, new THREE.Color(power, power, power)); });
  mesh.renderOrder = 9;
  mesh.frustumCulled = false;
  return mesh;
}
