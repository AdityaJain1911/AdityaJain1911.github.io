import {
  BufferGeometry,
  Float32BufferAttribute,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
} from 'three';
import type { IUniform } from 'three';
import { PANE_H, PANE_W, STUDIO_GLSL } from './shaders';

// a loader doesn't add the basePath
const STUDIO = '/for/google/glass/studio.webp';

const CORNER = 0.3;
/** Half the thickness, and how far in from the rim the rounding reaches */
const HALF = 0.15;
const ROUND = 0.21;
/** The cards curve gently, as if cut from a glass cylinder of this radius. */
const BEND = 5.2;

/** The studio the glass reflects, seen all the way round (scripts/assets/glass.mjs) */
export function studioTexture() {
  const texture = new TextureLoader().load(STUDIO);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  return texture;
}

/** The card's outline, moved in from the rim. Extra points on the long sides follow the bend. */
function outline(inset: number) {
  const w = PANE_W / 2 - CORNER;
  const h = PANE_H / 2 - CORNER;
  const r = CORNER - inset;
  const points: [number, number][] = [];
  const corners = [
    [w, h],
    [-w, h],
    [-w, -h],
    [w, -h],
  ];
  corners.forEach(([x, y], k) => {
    for (let i = 0; i <= 10; i++) {
      const a = ((k + i / 10) * Math.PI) / 2;
      points.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
    const [nx, ny] = corners[(k + 1) % 4];
    const a = ((k + 1) * Math.PI) / 2;
    const steps = k % 2 ? 6 : 16;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      points.push([x + (nx - x) * t + Math.cos(a) * r, y + (ny - y) * t + Math.sin(a) * r]);
    }
  });
  return points;
}

/** A closed slab with a rounded rim, built in rings: over the rim, then in to the middle.
    `flat` keeps each point's place before the bend, which is where the shader does its sums. */
export function createSlabGeometry() {
  const rings: { points: [number, number][]; z: number }[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    rings.push({ points: outline(ROUND * (1 - Math.cos(a))), z: HALF * Math.sin(a) });
  }
  const inner = rings[8].points;
  for (const k of [0.8, 0.55, 0.28, 0]) {
    rings.push({ points: inner.map(([x, y]) => [x * k, y * k]), z: HALF });
  }

  const count = inner.length;
  const position: number[] = [];
  const flat: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const start = flat.length / 3;
    for (const { points, z } of rings) {
      for (const [x, y] of points) {
        const a = x / BEND;
        const r = BEND + z * side;
        position.push(Math.sin(a) * r, y, Math.cos(a) * r - BEND);
        flat.push(x, y, z * side);
        uv.push(x / PANE_W + 0.5, y / PANE_H + 0.5);
      }
    }
    for (let ring = 0; ring < rings.length - 1; ring++) {
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count;
        const a = start + ring * count + i;
        const b = start + ring * count + j;
        const [c, d] = [a + count, b + count];
        if (side > 0) index.push(a, b, d, a, d, c);
        else index.push(a, d, b, a, c, d);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('flat3', new Float32BufferAttribute(flat, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

const vertexShader = /* glsl */ `
attribute vec3 flat3;
varying vec3 vFlat, vWorld;
varying mat3 vTurn;
void main(){
  vFlat = flat3;
  vec4 w = modelMatrix*vec4(position, 1.);
  vWorld = w.xyz;
  // the card's own turn and size, so a direction can go back and forth
  vTurn = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
  gl_Position = projectionMatrix*viewMatrix*w;
}`;

/** Thick glass. Each ray bends at the front, crosses the slab, and bends again at the back,
    a little differently for red, green and blue. What it then sees is the blurred copy of the
    scene; what bounces off is the studio. */
const fragmentShader = /* glsl */ `
varying vec3 vFlat, vWorld;
varying mat3 vTurn;
uniform mat4 projectionMatrix;
uniform sampler2D uRT, uTex;
uniform vec3 uA, uB;
uniform float uV, uF, uO, uHov;

const vec2 SIZE = vec2(${(PANE_W / 2).toFixed(4)}, ${(PANE_H / 2).toFixed(4)});
const float CORNER = ${CORNER.toFixed(4)}, HALF = ${HALF.toFixed(4)}, ROUND = ${ROUND.toFixed(4)}, BEND = ${BEND.toFixed(4)};

float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }

/** Outwards direction and distance to the rim */
vec3 rim(vec2 p){
  vec2 q = abs(p) - SIZE + CORNER, s = sign(p);
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - CORNER;
  vec2 n = q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.);
  return vec3(n*s, d);
}
/** The rounded face: its normal, and its height above the middle of the slab */
vec4 face(vec2 p){
  vec3 r = rim(p);
  float t = clamp(1. + r.z/ROUND, 0., .995), s = sqrt(1. - t*t);
  return vec4(normalize(vec3(r.xy*t/ROUND, s/HALF)), s*HALF);
}
vec3 bend(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x*c + v.z*s, v.y, v.z*c - v.x*s); }

${STUDIO_GLSL}

/** One ray through the slab. Gives the direction it leaves in. */
vec3 cross3(vec3 v, vec4 near, float ior, out vec2 through, out float len, out bool mirror){
  vec3 r = refract(v, near.xyz, 1./ior);
  len = (near.w + HALF)/max(-r.z, .25);
  through = vFlat.xy + r.xy*len;
  vec4 far = face(through);
  vec3 back = vec3(far.xy, -far.z), o = refract(r, -back, ior);
  // past the critical angle the back is a mirror
  mirror = dot(o, o) < .01;
  return mirror ? reflect(r, -back) : o;
}
/** Where on the screen a ray that leaves the card in this direction ends up */
vec2 landing(vec3 w){
  vec4 clip = projectionMatrix*viewMatrix*vec4(vWorld + w*2.1, 1.);
  return clip.xy/max(clip.w, .1)*.5 + .5;
}
vec3 blurred(vec2 uv, float turn, float spread, float lod){
  vec3 sum = vec3(0.);
  for(int k = 0; k < 6; k++){
    float t = turn + float(k)*2.39996;
    vec2 s = uv + vec2(cos(t), sin(t))*sqrt(float(k) + .5)*spread*vec2(.7, 1.);
    sum += textureLod(uRT, clamp(s, .002, .998), lod).rgb;
  }
  return sum/6.;
}

void main(){
  float side = vFlat.z < 0. ? -1. : 1., a = vFlat.x/BEND;
  vec3 view = normalize(vWorld - cameraPosition);
  // into the card's own space, before the bend, with the near face always towards +z
  vec3 v = bend(view*vTurn, -a);
  v.z *= side;
  vec4 near = face(vFlat.xy);
  vec3 n = near.xyz;
  float facing = clamp(-dot(v, n), 0., 1.), fresnel = .04 + .96*pow(1. - facing, 5.);
  float edge = smoothstep(-ROUND, -.01, rim(vFlat.xy).z);

  vec2 through;
  float path;
  bool mirror;
  vec3 o = cross3(v, near, 1.45, through, path, mirror);
  vec3 w = vTurn*bend(vec3(o.xy, o.z*side), a);
  float turn = h21(gl_FragCoord.xy)*.7;
  vec3 seen, inner;
  if(edge < .001){
    // the flat middle doesn't split the colours, so one ray does for all three
    seen = blurred(landing(w), turn, .0095, 2.8);
    inner = studio(w, 1.5)*.07;
  } else {
    float spread = mix(.0095, .0015, edge), lod = mix(2.8, .5, edge);
    for(int i = 0; i < 3; i++){
      // more spread than real glass, which would need a prism to show it
      vec2 p;
      float len;
      o = cross3(v, near, 1.4 + float(i)*.05, p, len, mirror);
      w = vTurn*bend(vec3(o.xy, o.z*side), a);
      seen[i] = blurred(landing(w), turn, spread, lod)[i];
      inner[i] = studio(w, 1.5)[i]*(mirror ? .95 : .07);
    }
  }

  // the colour is in the glass: more of it where the light travels further
  vec3 tint = mix(vec3(1.), uA*1.25 + .1, clamp(path*1.5, 0., .7));
  // a little darker than what is behind it, so the writing always stands out
  vec3 c = seen*tint*mix(.74, 1.25, edge);
  c += uA*mix(.08, .24, smoothstep(-SIZE.y, SIZE.y, vFlat.y)) + uB*pow(edge, 3.)*.34;

  // the polished front, and what shines through from behind. Over the flat middle both stay
  // faint, because the writing is there.
  vec3 m = reflect(v, n);
  vec3 bounce = studio(vTurn*bend(vec3(m.xy, m.z*side), a), mix(1.6, .6, edge));
  vec3 sheen = inner*mix(uB, vec3(1.), .4) + bounce*fresnel*mix(1.05, 3.4, edge);
  c += sheen/(1. + sheen*mix(6., 0., edge)) + uHov*.05;
  c = c/(1. + max(max(c.r, max(c.g, c.b)) - .85, 0.)*.6);

  // the writing sits on the back face, so it shifts against the reflections. It goes on last:
  // it has to stay the brightest thing on the card.
  if(side > 0.){
    float smear = clamp(uV, -1., 1.)*.05 + (1. - uF)*.012;
    vec2 at = through/(SIZE*2.) + .5;
    vec3 ink = vec3(0.);
    for(int i = 0; i < 7; i++){
      float t = (float(i) - 3.)/3.;
      float q = texture2D(uTex, at + vec2(t*smear, 0.)).a;
      ink += q*vec3(smoothstep(1.1, -.6, t), 1. - abs(t)*.55, smoothstep(-1.1, .6, t));
    }
    ink /= vec3(3.95, 5.2, 3.95);
    c = mix(c, vec3(1.), clamp(ink, 0., 1.)*mix(.55, 1., uF));
  }

  c = mix(vec3(.03, .045, .1), c, mix(.72, 1., uF));
  gl_FragColor = vec4(c, uO);
}`;

export const slabMaterial = (uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader,
    uniforms,
  });
