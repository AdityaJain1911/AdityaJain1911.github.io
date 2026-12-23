import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
} from 'three';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The shapes the city repeats. A building is a unit box stretched to size, which would
 * stretch its rounded corners and its parapet too. So each corner of these shapes has two
 * parts: `position`, which stretches, and `trim`, which stays in city units.
 */

const CORNER = 0.2;
const CORNER_STEPS = 2;
const PARAPET = 0.2;

/** [up the building (0 or 1), height from there, out from the wall, shade] */
type Ring = readonly [up: number, dy: number, out: number, shade: number];
const WALL: readonly (readonly [Ring, Ring])[] = [
  [
    [0, 0, 0, 1],
    [1, -PARAPET, 0, 1],
  ],
  [
    [1, -PARAPET, 0, 0.72],
    [1, -PARAPET, 0.06, 0.8],
  ],
  [
    [1, -PARAPET, 0.06, 1],
    [1, 0, 0.06, 1],
  ],
  [
    [1, 0, 0.06, 1.04],
    [1, 0, -0.07, 1.04],
  ],
  [
    [1, 0, -0.07, 0.86],
    [1, -0.13, -0.07, 0.72],
  ],
  [
    [1, -0.13, -0.07, 0.74],
    [1, -0.13, -0.5, 0.95],
  ],
];

export function buildingShape(): BufferGeometry {
  const outline: { x: number; z: number; nx: number; nz: number }[] = [];
  for (const [quarter, [x, z]] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ].entries()) {
    for (let i = 0; i <= CORNER_STEPS; i++) {
      const angle = (quarter + i / CORNER_STEPS) * (Math.PI / 2);
      outline.push({ x: x / 2, z: z / 2, nx: Math.cos(angle), nz: Math.sin(angle) });
    }
  }
  const position: number[] = [];
  const trim: number[] = [];
  const normal: number[] = [];
  const shade: number[] = [];
  const index: number[] = [];
  for (const [from, to] of WALL) {
    const first = position.length / 3;
    const [rise, run] = [to[0] + to[1] * 0.01 - from[0] - from[1] * 0.01, to[2] - from[2]];
    const flat = run !== 0;
    for (const [up, dy, out, tone] of [from, to]) {
      for (const p of outline) {
        const r = CORNER + out;
        position.push(p.x, up, p.z);
        trim.push(-Math.sign(p.x) * CORNER + p.nx * r, dy, -Math.sign(p.z) * CORNER + p.nz * r);
        // ledges face up or down, walls face out, and the back of the parapet faces in
        if (flat) normal.push(0, run < 0 ? 1 : -1, 0);
        else normal.push(p.nx * Math.sign(rise), 0, p.nz * Math.sign(rise));
        shade.push(tone);
      }
    }
    const n = outline.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = [first + i, first + ((i + 1) % n)];
      index.push(a, a + n, b, b, a + n, b + n);
    }
  }
  // the middle of the roof
  const last = position.length / 3 - outline.length;
  for (let i = 1; i < outline.length - 1; i++) index.push(last, last + i + 1, last + i);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(position, 3));
  shape.setAttribute('trim', new Float32BufferAttribute(trim, 3));
  shape.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  shape.setAttribute('shade', new Float32BufferAttribute(shade, 1));
  shape.setIndex(index);
  return shape;
}

const tinted = (geometry: BufferGeometry, tone: (y: number, ny: number) => Color) => {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const { position, normal } = flat.attributes;
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    tone(position.getY(i), normal.getY(i)).toArray(colors, i * 3);
  }
  return flat.setAttribute('color', new BufferAttribute(colors, 3));
};
const plain = (geometry: BufferGeometry, color: string) => {
  const one = new Color(color);
  return tinted(geometry, () => one);
};

/** What stands on a roof: air conditioning and a stair hut, or a pair of water tanks */
export function roofGear(kind: 'plant' | 'tanks'): BufferGeometry {
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number) =>
    plain(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), color);
  const drum = (r: number, h: number, color: string, x: number, y: number, z: number) =>
    plain(new CylinderGeometry(r, r, h, 10).translate(x, y + h / 2, z), color);
  const parts =
    kind === 'plant'
      ? [
          box(0.8, 0.42, 0.62, '#eef1f6', -0.3, 0, -0.3),
          box(0.86, 0.06, 0.68, '#ffffff', -0.3, 0.42, -0.3),
          ...[-0.05, 0.47].flatMap((x) => [
            box(0.42, 0.24, 0.42, '#cfd6e0', x + 0.1, 0.04, 0.42),
            drum(0.15, 0.03, '#59626f', x + 0.1, 0.28, 0.42),
          ]),
        ]
      : [-0.26, 0.26].flatMap((x) => [
          box(0.44, 0.16, 0.44, '#b9c1cd', x, 0, 0),
          drum(0.21, 0.36, '#a9b4c3', x, 0.16, 0),
          drum(0.09, 0.06, '#8f9bac', x, 0.52, 0),
        ]);
  const gear = mergeGeometries(parts);
  // it all hangs from one point in the middle of the roof
  const spots = gear.attributes.position;
  const trim = new Float32Array(spots.count * 3);
  for (let i = 0; i < spots.count; i++) {
    trim.set([spots.getX(i), spots.getY(i) - 0.13, spots.getZ(i)], i * 3);
    spots.setXYZ(i, 0, 1, 0);
  }
  return gear.setAttribute('trim', new BufferAttribute(trim, 3));
}

/** Round crowns, darker underneath where the sky doesn't reach */
export function treeShape(kind: 'round' | 'tall', fine: boolean): BufferGeometry {
  const blobs =
    kind === 'round'
      ? [
          [0, 1.2, 0, 0.56],
          [0.32, 1.02, 0.16, 0.38],
          [-0.3, 1.08, 0.18, 0.36],
          [0.02, 1.04, -0.34, 0.38],
        ]
      : [
          [0, 1.05, 0, 0.42],
          [0.04, 1.5, 0.02, 0.32],
        ];
  const low = new Color('#3f8f58');
  const high = new Color('#74c885');
  const trunk = plain(new CylinderGeometry(0.06, 0.1, 0.8, 6).translate(0, 0.4, 0), '#8a6a4f');
  const crowns = blobs.map(([x, y, z, r], i) =>
    tinted(
      new IcosahedronGeometry(r, fine && !i ? 2 : 1)
        .scale(1, kind === 'tall' ? 1.25 : 1, 1)
        .translate(x, y, z),
      (at) => {
        const t = Math.min(1, Math.max(0, (at - 0.65) / 0.95));
        return low.clone().lerp(high, t);
      },
    ),
  );
  return mergeGeometries([trunk, ...crowns]);
}

type Shader = WebGLProgramParametersWithUniforms;

/** Keeps the trim at city size, whatever the size of the building */
export function trimmed(shader: Shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 trim;')
    .replace(
      'vec3 transformed = position*',
      /* glsl */ `vec3 stretch = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec3 transformed = (position + trim/stretch)*`,
    );
}

/**
 * Walls and windows, drawn in the shader. Every building picks one of three fronts and fits
 * a whole number of windows into it. Walls are darker near the street, as if baked. By day
 * the glass reflects the sky; at night some windows are lit.
 */
export function facade(shader: Shader) {
  trimmed(shader);
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      '#include <common>\nattribute float shade; varying vec3 vWall; varying vec3 vSide; varying vec3 vSize; varying float vShade; varying float vPick;',
    )
    .replace(
      '#include <beginnormal_vertex>',
      /* glsl */ `#include <beginnormal_vertex>
      vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vWall = position*vSize + trim;
      vSide = normal;
      vShade = shade;
      vPick = fract(sin(dot(floor(instanceMatrix[3].xz*8.), vec2(12.9898, 78.233)))*43758.5453);
      // three divides by the size on the way out, for shapes that stretch: these normals don't
      objectNormal *= vSize;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      '#include <common>\nuniform float uNight; varying vec3 vWall; varying vec3 vSide; varying vec3 vSize; varying float vShade; varying float vPick;',
    )
    .replace(
      '#include <emissivemap_fragment>',
      /* glsl */ `#include <emissivemap_fragment>
      float up = vWall.y;
      float top = vSize.y - ${PARAPET.toFixed(2)};
      float soft = mix(.7, 1., smoothstep(0., 1.1, up));
      if (abs(vSide.y) < .5) soft *= mix(.88, 1., smoothstep(0., .3, abs(top - up)));
      diffuseColor.rgb *= soft*vShade;
      float front = max(abs(vSide.x), abs(vSide.z));
      if (front > .995 && up < top) {
        bool side = abs(vSide.x) > .5;
        float wide = (side ? vSize.z : vSize.x) - .5;
        float along = (side ? vWall.z : vWall.x)/wide + .5;
        // 0 single windows, 1 bands of glass, 2 tall strips
        float kind = vPick < .5 ? 0. : vPick < .78 ? 1. : 2.;
        float bays = max(2., floor(wide/(kind < .5 ? .5 : .4)));
        float floors = max(1., floor((top - .3)/.56));
        vec2 q = vec2(along*bays, (up - .22)/(top - .3)*floors);
        vec2 f = fract(q);
        vec2 gap = kind < .5 ? vec2(.23, .24) : kind < 1.5 ? vec2(.035, .27) : vec2(.2, .07);
        vec2 aa = max(fwidth(q), vec2(1e-4));
        vec2 edge = smoothstep(gap - aa*.5, gap + aa*.5, f)*(1. - smoothstep(1. - gap - aa*.5, 1. - gap + aa*.5, f));
        float inside = step(0., along)*step(along, 1.)*step(0., q.y)*step(q.y, floors);
        float far = smoothstep(.3, .8, max(aa.x, aa.y));
        float cover = (1. - 2.*gap.x)*(1. - 2.*gap.y);
        float pane = mix(edge.x*edge.y, cover, far)*inside;
        vec2 cell = floor(q) + floor(vPick*97.) + (side ? 31. : 0.) + (vSide.x + vSide.z > 0. ? 17. : 0.);
        float luck = fract(sin(dot(cell, vec2(41.3, 289.1)))*43758.5453);
        // a sill's shadow along the top of the glass, and the sky in the rest
        float recess = mix(smoothstep(1. - gap.y - .16, 1. - gap.y, f.y), .2, far);
        vec3 glass = mix(vec3(.5, .63, .82), vec3(.62, .74, .9), clamp(up/7., 0., 1.) + luck*.35);
        glass *= 1. - recess*.3;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(glass, vec3(.13, .17, .27), uNight), pane*.82);
        float lit = mix(step(.55, luck), .4, far);
        totalEmissiveRadiance += vec3(1., .69, .33)*pane*lit*uNight*(.55 + luck*.4);
      }`,
    );
}
