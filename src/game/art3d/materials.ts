import * as THREE from "three";
import { tone } from "./sparks";

/** Where the hero stands: trees, roofs and rock in front of him let him show through. */
export const heroAt = { value: new THREE.Vector2(-99, -99) };
export const clock = { value: 0 };
/** How strongly those who walk stand out from the ground: more where the land is grim. */
export const rimOf = { value: 0 };
export const PEEK_DECL = "varying vec3 vP;uniform vec2 heroAt;";
export const PEEK = "float ahead=vP.z-heroAt.y;if(ahead>.35&&ahead<6.&&vP.y>.25&&length(vec2(vP.x-heroAt.x,(vP.y-ahead*1.15-.9)*.72))<1.35&&mod(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5),2.)<1.)discard;";
export const WORLD = "\n#ifdef USE_INSTANCING\nvP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;\n#else\nvP=(modelMatrix*vec4(position,1.)).xyz;\n#endif\n";

const PAINTED = `
float p1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(p1(i),p1(i+vec2(1,0)),f.x),mix(p1(i+vec2(0,1)),p1(i+vec2(1,1)),f.x),f.y);}
float pf(vec2 p){return pn(p)*.5+pn(p*2.1+7.)*.3+pn(p*4.3+3.)*.2;}
`;
/** Whoever walks behind a wall is seen through it. */
const THROUGH = "{float ahead=vP.z-heroAt.y;if(ahead>.3&&ahead<6.&&vP.y>.25){float near=length(vec2(vP.x-heroAt.x,(vP.y-ahead*1.15-.9)*.72));float thin=smoothstep(1.6,.95,near)*.72;vec2 g=mod(floor(gl_FragCoord.xy),4.);float order=mod(g.x*2.+g.y*3.+floor(g.y*.5),4.)*.25+.12*mod(g.x+g.y,2.);if(thin>order+.05)discard;}}";
/** Walls, roofs and wood in broad strokes. With `kinds`, each face says what it is made of; without, it is a model that brings its own colours. */
function stuff(kinds: boolean): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: kinds });
  material.customProgramCacheKey = () => `stuff${kinds}`;
  material.onBeforeCompile = (s) => {
    s.uniforms.heroAt = heroAt;
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${kinds ? "attribute float kind;" : ""}varying float vK;varying vec3 vO,vF;varying vec3 vP;`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvK=${kinds ? "kind" : "0."};vO=position;vF=normal;${WORLD}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying float vK;varying vec3 vO,vF;${PEEK_DECL}${PAINTED}
float pattern(float k,vec2 p){float dust=pf(p*3.2),fine=pf(p*11.);
 if(k<.5)return .88+.22*dust;
 if(k<1.5){float r=floor(p.y/.2);float x=p.x+mod(r,2.)*.21+p1(vec2(r,3.))*.1;vec2 id=vec2(floor(x/.42),r),e=vec2(fract(x/.42)*.42,fract(p.y/.2)*.2);float d=min(min(e.x,.42-e.x),min(e.y,.2-e.y))+(fine-.5)*.018;float t=.78+.34*p1(id)+.18*(fine-.5);t*=1.+(1.-smoothstep(.015,.05,d))*(e.y>.1?.2:-.16);return mix(.44,t,smoothstep(.004,.02,d));}
 if(k<2.5){float r=floor(p.x/.17);float e=fract(p.x/.17)*.17;float vein=pn(vec2(p.x*26.+r*9.,p.y*2.6));float t=.74+.26*p1(vec2(r,2.))+.26*(vein-.5);return mix(.42,t,smoothstep(.0,.016,min(e,.17-e)));}
 if(k<3.5)return .9+.2*dust-.16*smoothstep(.5,.75,pf(p*1.4+3.));
 if(k<4.5){float r=floor(p.y/.2);float x=p.x+mod(r,2.)*.12+p1(vec2(r,8.))*.05;float id=floor(x/.24);float h=p1(vec2(id,r));float ey=fract(p.y/.2),ex=fract(x/.24);float t=.66+.42*h+.14*(fine-.5);t*=.72+.42*ey;float rim=smoothstep(.0,.1,ey-.06*abs(ex-.5)*2.);return mix(.36,t,rim)*mix(.7,1.,smoothstep(.0,.08,min(ex,1.-ex)));}
 if(k<5.5)return .78+.42*dust;
 float bands=pf(vec2(p.x*.8,p.y*2.4));float t=.80+.46*floor(bands*5.+fine*.8)/5.+.16*(dust-.5);float crack=1.-smoothstep(.0,.03,abs(pn(p*1.6+20.)-.5));return t*(1.-.35*crack);}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${THROUGH}{vec3 an=abs(vF);float k=floor(vK+.5);diffuseColor.rgb*=pattern(k,an.y>.85?vO.xz:an.x>an.z?vec2(vO.z,vO.y*(an.y>.2?1.35:1.)):vec2(vO.x,vO.y*(an.y>.2?1.35:1.)));vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,${kinds ? "1." : ".9"});c*=${kinds ? "1." : "(.92+.16*pf(vP.xz*1.4+vP.y*1.9))"};c*=mix(.56,1.04,smoothstep(-.05,.5,vP.y));diffuseColor.rgb=c;}`);
  };
  return material;
}
export const PAINT = stuff(true);
/** For the models of houses, barrels and stones. */
export const MODEL = stuff(false);
/** Numbers of the patterns above. */
export const BRICK = 1, PLANK = 2, PLASTER = 3, TILE = 4, EARTH = 5, ROCK = 6;
export const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });

const drawings = new WeakMap<THREE.Texture, { seen: THREE.MeshLambertMaterial; shade: THREE.MeshDepthMaterial }>();
/** A drawing that stands in the world. `sways` for trees: the wind bends the top. */
/** `rimmed` for whoever walks: a dark outline and light on the shoulders, so nobody is lost on dark stone. */
export function inked(map: THREE.Texture, sways: boolean, peek: boolean, rimmed = false): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, alphaToCoverage: true });
  material.userData.whole = { value: 0 };
  material.customProgramCacheKey = () => `inked${sways}${peek}${rimmed}`;
  material.onBeforeCompile = (s) => {
    s.uniforms.heroAt = heroAt; s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;uniform float clock;").replace("#include <begin_vertex>", `#include <begin_vertex>\n${WORLD}${sways ? "float bend=position.y*position.y*.035;transformed.x+=bend*sin(clock*1.4+vP.x*.7+vP.z*1.3)+bend*.4*sin(clock*3.7+vP.x*2.);" : ""}`);
    if (rimmed) {
      s.uniforms.rim = rimOf;
      s.uniforms.whole = material.userData.whole;
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float rim,whole;").replace("#include <opaque_fragment>", `if(rim>0.){vec2 px=1./vec2(textureSize(map,0));float ink=0.,up=1.-texture2D(map,vMapUv+vec2(0.,px.y*5.)).a;for(int i=0;i<4;i++){vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);ink=max(ink,1.-texture2D(map,vMapUv+o*px*2.).a);}outgoingLight=outgoingLight*(1.+.06*rim)+up*rim*vec3(.16,.12,.07);outgoingLight=mix(outgoingLight,vec3(.012,.010,.012),ink*rim*.9*(1.-whole));}\n#include <opaque_fragment>`);
    }
    if (peek) s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${PEEK_DECL}`).replace("#include <map_fragment>", `#include <map_fragment>\n${PEEK}`);
  };
  return material;
}
/** Draws nothing itself; it only throws the shadow of a drawing. */
export const UNSEEN = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
export function shadeOf(map: THREE.Texture): THREE.MeshDepthMaterial {
  let both = drawings.get(map);
  if (!both) drawings.set(map, (both = { seen: new THREE.MeshLambertMaterial(), shade: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide }) }));
  return both.shade;
}

/** Water of the sea, with the light sliding over it; `beyond` for the other side of the world, and lava. */
export type LiquidKind = "sea" | "pond" | "beyond" | "lava" | "honey" | "ink" | "blood" | "oil" | "clouds" | "spores" | "cinders" | "nothing";
export function liquid(kind: LiquidKind): THREE.MeshBasicMaterial {
  const thick = kind === "lava" || kind === "honey";
  const material = new THREE.MeshBasicMaterial({ transparent: !thick, depthWrite: thick });
  material.customProgramCacheKey = () => `liquid${kind}`;
  const shades = { pond: ["vec3(.30,.46,.52)", "vec3(.055,.16,.22)", "vec3(.028,.10,.15)", "vec3(.016,.06,.095)"], sea: ["vec3(.42,.62,.64)", "vec3(.085,.30,.36)", "vec3(.05,.21,.28)", "vec3(.03,.14,.21)"], beyond: ["vec3(.80,.62,.98)", "vec3(.32,.20,.56)", "vec3(.20,.12,.42)", "vec3(.13,.07,.31)"], lava: ["vec3(1.,.86,.36)", "vec3(1.,.42,.06)", "vec3(.80,.16,.03)", "vec3(.40,.05,.02)"], honey: ["vec3(1.,.90,.52)", "vec3(1.,.66,.14)", "vec3(.86,.46,.05)", "vec3(.52,.24,.02)"],
    ink: ["vec3(.62,.66,.90)", "vec3(.10,.10,.20)", "vec3(.05,.05,.11)", "vec3(.02,.02,.06)"], blood: ["vec3(1.,.62,.55)", "vec3(.55,.06,.10)", "vec3(.36,.03,.06)", "vec3(.20,.01,.03)"], oil: ["vec3(.95,.72,.30)", "vec3(.24,.16,.08)", "vec3(.13,.09,.05)", "vec3(.06,.04,.03)"],
    clouds: ["vec3(1.,1.,1.)", "vec3(.72,.86,.96)", "vec3(.48,.70,.90)", "vec3(.28,.52,.80)"], spores: ["vec3(.66,1.,.80)", "vec3(.12,.36,.26)", "vec3(.07,.20,.20)", "vec3(.06,.07,.16)"], cinders: ["vec3(1.,.70,.26)", "vec3(.62,.20,.05)", "vec3(.26,.07,.04)", "vec3(.10,.04,.04)"], nothing: ["vec3(.86,.74,1.)", "vec3(.10,.06,.20)", "vec3(.04,.02,.10)", "vec3(.01,.005,.03)"] }[kind];
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vW;uniform float clock;float w1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float w2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(w1(i),w1(i+vec2(1,0)),f.x),mix(w1(i+vec2(0,1)),w1(i+vec2(1,1)),f.x),f.y);}`)
      .replace("#include <map_fragment>", `vec2 q=vW;float t=clock*${thick ? "0.4" : "1."};float a=w2(q*vec2(1.5,${thick ? "1.6" : "4.2"})+vec2(t*.35,t*.12))*.6+w2(q*vec2(3.1,${thick ? "3.4" : "8."})-vec2(t*.3,0.))*.4;diffuseColor.rgb=mix(mix(mix(${shades[3]},${shades[2]},smoothstep(.30,.46,a)),${shades[1]},smoothstep(.54,.66,a)),${shades[0]},smoothstep(.74,.80,a)*.5);${thick ? "" : "diffuseColor.a=.88+.08*smoothstep(.73,.77,a);"}`);
  };
  return material;
}

type Piece = [geometry: THREE.BufferGeometry, color: string, kind: number, x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number, sx?: number, sy?: number, sz?: number];
/** Small pieces with a colour and a pattern each, joined in one shape. */
export function join(pieces: readonly Piece[]): THREE.BufferGeometry {
  const [pos, col, kin]: number[][] = [[], [], []];
  const m = new THREE.Matrix4();
  for (const [geo, hex, kind, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx] of pieces) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    const c = tone(hex);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 1) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); kin.push(kind); }
  }
  return finish(pos, col, kin);
}
export function finish(pos: number[], col: number[], kin: number[]): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute("kind", new THREE.Float32BufferAttribute(kin, 1));
  out.computeVertexNormals();
  return out;
}
/** Several finished shapes, each moved to its place, as one. */
export function plant(list: { shape: THREE.BufferGeometry; x: number; y: number; z: number; turn?: number; size?: number; /** Taller than it was made. */ tall?: number }[], tint?: (r: number, g: number, b: number) => [number, number, number]): THREE.BufferGeometry | null {
  if (list.length === 0) return null;
  const [pos, col, kin]: number[][] = [[], [], []];
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  for (const { shape, x, y, z, turn = 0, size = 1, tall = 1 } of list) {
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size * tall, size));
    const { position, color, kind } = shape.attributes;
    for (let i = 0; i < position.count; i += 1) { v.fromBufferAttribute(position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(...(tint ? tint(color.getX(i), color.getY(i), color.getZ(i)) : [color.getX(i), color.getY(i), color.getZ(i)])); kin.push(kind.getX(i)); }
  }
  return finish(pos, col, kin);
}
