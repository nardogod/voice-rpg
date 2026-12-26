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

/** Bricks, planks and tiles, in pixels as large as those of the characters. The kind of each face comes with the shape. */
export const PAINT = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
PAINT.onBeforeCompile = (s) => {
  s.uniforms.heroAt = heroAt;
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float kind;varying float vK;varying vec3 vO,vF;varying vec3 vP;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvK=kind;vO=position;vF=normal;${WORLD}`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying float vK;varying vec3 vO,vF;${PEEK_DECL}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float speck(vec2 q){return h2(floor(q))*.5+h2(floor(q/2.)+9.)*.3+h2(floor(q/5.)+4.)*.2;}
float pattern(float k,vec2 p){vec2 q=floor(p*26.);
 if(k<.5)return .95+.1*h2(q);
 if(k<1.5){float r=floor(q.y/6.);float x=q.x+mod(r,2.)*6.+floor(h2(vec2(r,3.))*4.);vec2 e=vec2(mod(x,12.),mod(q.y,6.));if(e.x<1.||e.y<1.)return .62;float t=.86+.22*h2(vec2(floor(x/12.),r))+.12*speck(q);return e.y>4.?t*1.12:e.y<2.?t*.88:t;}
 if(k<2.5){float r=floor(q.x/5.);if(mod(q.x,5.)<1.)return .62;return .84+.18*h2(vec2(r,2.))+.2*(h2(vec2(q.x,floor(q.y/7.+r)))-.3);}
 if(k<3.5)return .9+.16*speck(q);
 if(k<4.5){float r=floor(q.y/5.);float x=q.x+mod(r,2.)*3.;vec2 e=vec2(mod(x,6.),mod(q.y,5.));float t=.82+.26*h2(vec2(floor(x/6.),r));if(e.y<1.)return t*.58;if(e.x<1.)return t*.74;return e.y>3.?t*1.14:t;}
 if(k<5.5)return .82+.34*speck(q);
 float o=floor(h2(vec2(floor(q.x/11.),1.))*5.);float r=floor((q.y+o)/9.);vec2 e=vec2(mod(q.x+r*5.,11.),mod(q.y+o,9.));float t=.8+.3*h2(vec2(floor((q.x+r*5.)/11.),r))+.2*(speck(q)-.4);return e.x<1.||e.y<1.?t*.62:e.y>7.?t*1.2:t;}`)
    .replace("#include <color_fragment>", `#include <color_fragment>\n${PEEK}vec3 an=abs(vF);diffuseColor.rgb*=pattern(floor(vK+.5),an.y>.85?vO.xz:an.x>an.z?vec2(vO.z,vO.y*(an.y>.2?1.35:1.)):vec2(vO.x,vO.y*(an.y>.2?1.35:1.)));`);
};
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
export function liquid(kind: "sea" | "pond" | "beyond" | "lava"): THREE.MeshBasicMaterial {
  const material = new THREE.MeshBasicMaterial({ transparent: kind !== "lava", depthWrite: kind === "lava" });
  material.customProgramCacheKey = () => `liquid${kind}`;
  const shades = { pond: ["vec3(.30,.46,.52)", "vec3(.055,.16,.22)", "vec3(.028,.10,.15)", "vec3(.016,.06,.095)"], sea: ["vec3(.30,.46,.52)", "vec3(.075,.22,.32)", "vec3(.042,.15,.235)", "vec3(.024,.10,.17)"], beyond: ["vec3(.80,.62,.98)", "vec3(.32,.20,.56)", "vec3(.20,.12,.42)", "vec3(.13,.07,.31)"], lava: ["vec3(1.,.86,.36)", "vec3(1.,.42,.06)", "vec3(.80,.16,.03)", "vec3(.40,.05,.02)"] }[kind];
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
varying vec2 vW;uniform float clock;float w1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float w2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(w1(i),w1(i+vec2(1,0)),f.x),mix(w1(i+vec2(0,1)),w1(i+vec2(1,1)),f.x),f.y);}`)
      .replace("#include <map_fragment>", `vec2 q=floor(vW*vec2(24.,16.))/vec2(24.,16.);float t=clock*${kind === "lava" ? "0.4" : "1."};float a=w2(q*vec2(1.5,${kind === "lava" ? "1.6" : "4.2"})+vec2(t*.35,t*.12))*.6+w2(q*vec2(3.1,${kind === "lava" ? "3.4" : "8."})-vec2(t*.3,0.))*.4;diffuseColor.rgb=a>.74?${shades[0]}:a>.6?${shades[1]}:a>.4?${shades[2]}:${shades[3]};${kind === "lava" ? "" : "diffuseColor.a=a>.74?.96:.86;"}`);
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
export function plant(list: { shape: THREE.BufferGeometry; x: number; y: number; z: number; turn?: number; size?: number }[], tint?: (r: number, g: number, b: number) => [number, number, number]): THREE.BufferGeometry | null {
  if (list.length === 0) return null;
  const [pos, col, kin]: number[][] = [[], [], []];
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  for (const { shape, x, y, z, turn = 0, size = 1 } of list) {
    m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(size, size, size));
    const { position, color, kind } = shape.attributes;
    for (let i = 0; i < position.count; i += 1) { v.fromBufferAttribute(position, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); col.push(...(tint ? tint(color.getX(i), color.getY(i), color.getZ(i)) : [color.getX(i), color.getY(i), color.getZ(i)])); kin.push(kind.getX(i)); }
  }
  return finish(pos, col, kin);
}
