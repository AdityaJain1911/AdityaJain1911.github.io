import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
} from 'three';
import type { Texture } from 'three';
import { clamp, smooth } from '@/components/hero/heroState';
import { BUILT } from './finale';
import { Kit } from './Kit';
import type { Finishes } from './Kit';
import { softPatch } from './textures';

export const GOOGLE_COLORS = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'] as const;
const [BLUE, RED, YELLOW, GREEN] = GOOGLE_COLORS;
const FLOOR = 1.15;
const BASE = 0.12;

/** width, depth, x, z, floors on the plan. 62% of each comes to a whole floor, more or less. */
const BLOCKS = [
  [3.6, 3.4, -2, -2.6, 16, BLUE],
  [3.4, 3.2, 1.8, -2.7, 13, RED],
  [2.8, 2.6, 2.4, 0.3, 8, YELLOW],
  [4.2, 2.8, -1.5, 0.7, 5, GREEN],
] as const;

/** The whole plan, up to the last outline */
export const PLAN_HEIGHT = BLOCKS[0][4] * FLOOR + BASE;

/** Floors standing in a block. Each one goes up quickly, then waits for the next. */
function standing(built: number, floors: number) {
  const line = built * floors;
  return Math.floor(line) + smooth(clamp((line % 1) / 0.7));
}

/** See-through walls: printed up to the floor being built, a fading dot screen above it. */
function printed(uniforms: TowerUniforms) {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec2 aPlan; varying vec2 vWall; varying float vFloors;',
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `#include <begin_vertex>
        vWall = vec2(abs(normal.x) > .5 ? position.z : position.x, aPlan.x);
        vFloors = aPlan.y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        uniform float uBuilt, uNight, uGlow;
        varying vec2 vWall; varying float vFloors;
        float chance(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        float line = uBuilt*vFloors;
        float top = floor(line) + smoothstep(0., .7, fract(line));
        float level = vWall.y;
        float soft = fwidth(level);
        float solid = 1. - smoothstep(top - soft, top + soft, level);

        // the print: a screen of round dots, thinning out over the floors still to come
        vec2 grid = vec2(vWall.x, level*${FLOOR.toFixed(2)})*4.6;
        float blur = clamp(max(fwidth(grid.x), fwidth(grid.y))*1.2, .06, 1.);
        float ahead = clamp((level - top)/(vFloors*.4), 0., 1.);
        float size = mix(.4, .1, ahead);
        float dotted = 1. - smoothstep(size - blur*.5, size + blur*.5, length(fract(grid) - .5));
        float above = dotted*(1. - ahead)*(.26 + .3*uGlow);

        // rooms light up a moment after their floor is in place
        vec2 room = vec2(vWall.x/.56 + 50., level);
        vec2 at = fract(room);
        float pane = step(.16, at.x)*step(at.x, .84)*step(.24, at.y)*step(at.y, .8);
        float r = chance(floor(room) + vFloors);
        float lit = pane*step(r, .74)*smoothstep(.3, 1.3, top - floor(level) - r*2.6);
        lit *= .18 + .82*uNight;
        float slab = 1. - smoothstep(.05, .05 + soft*1.5, min(at.y, 1. - at.y));

        float wall = uBuilt + .16*dotted + .22*slab - .16*pane;
        diffuseColor.a = mix(above, clamp(wall + lit*.5, 0., .95), solid);
        totalEmissiveRadiance += diffuseColor.rgb*(.12 + .5*uGlow)*(1. - lit);
        totalEmissiveRadiance += vec3(1., .74, .38)*lit*solid*.95;`,
      );
  };
  material.customProgramCacheKey = () => 'printed-tower';
  return material;
}

interface TowerUniforms {
  uBuilt: { value: number };
  uNight: { value: number };
  /** Its own light, once he is there */
  uGlow: { value: number };
}

/** What the scene tells the building on every frame */
export interface TowerState {
  built: number;
  night: number;
  /** 0 to 1: the car is here and it is night */
  dream: number;
}

/**
 * The stop he hopes for: four see-through blocks that go up as he arrives and stop at 62%,
 * because it is a hope, not a claim. No logo, only the colours.
 */
export function googleTower(finishes: Finishes, signFace: Texture) {
  const uniforms: TowerUniforms = {
    uBuilt: { value: BUILT[0] },
    uNight: { value: 0 },
    uGlow: { value: 0 },
  };
  const model = new Group();

  // the plaza, the people waiting, and the sign
  const ground = new Kit().box(9.4, 0.1, 9, '#dbe8fb');
  ground.box(9.4, 0.14, 0.12, BLUE, 0, 0.1, 4.44).box(9.4, 0.14, 0.12, GREEN, 0, 0.1, -4.44);
  ground.box(0.12, 0.14, 8.8, RED, 4.64, 0.1, 0).box(0.12, 0.14, 8.8, YELLOW, -4.64, 0.1, 0);
  ground.box(1.7, 0.04, 2.3, '#ffffff', -1.5, 0.1, 3.3);
  const door = [-1.5, 2.1] as const;
  ground.box(1.5, 1, 0.1, '#ffe3a3', door[0], 0.12, door[1] + 0.05, 'glow');
  ground.box(0.06, 1, 0.14, '#5b6472', door[0], 0.12, door[1] + 0.07);
  ground.box(2.3, 0.12, 1, '#ffffff', door[0], 1.16, door[1] + 0.45);
  ground.box(2.1, 0.03, 0.8, '#fff1c9', door[0], 1.12, door[1] + 0.45, 'glow');
  for (const side of [-1, 1]) {
    ground.tube(0.05, 1.06, '#ffffff', door[0] + side * 1.02, 0.1, door[1] + 0.85, { sides: 6 });
  }
  const crowd = [
    [-2.75, 3.1, BLUE],
    [-2.35, 3.5, '#5f6368'],
    [-0.35, 3.2, RED],
    [0.1, 3.6, GREEN],
    [0.35, 3.05, YELLOW],
    [-3.3, 3.75, '#8a5a9e'],
  ] as const;
  crowd.forEach(([x, z, color]) => ground.person(x, z, color));
  for (const [x, z, size] of [
    [-4, 2.6, 1],
    [-4.05, 0.2, 0.8],
    [1.35, 2.5, 0.75],
    [4.15, 1.9, 0.7],
    [4.2, -4, 0.9],
  ] as const) {
    ground.tube(0.09, 0.6 * size, '#8a6a4f', x, 0.1, z, { sides: 6 });
    ground.ball(0.55 * size, '#5fae6b', x, 0.1 + 1.05 * size, z);
  }
  for (const x of [2, 4.1]) ground.box(0.12, 1.7, 0.12, '#5b6472', x, 0.1, 3.5);
  ground.box(3, 1.5, 0.14, '#20242c', 3.05, 1.3, 3.5);
  model.add(ground.build(finishes));

  // the outline of the whole plan
  const plan = new Kit();
  for (const [w, d, x, z, floors, color] of BLOCKS) {
    const h = floors * FLOOR;
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        plan.box(0.07, h, 0.07, color, x + (a * w) / 2, BASE, z + (b * d) / 2, 'glow');
      }
      for (let level = Math.ceil(floors * BUILT[1]) + 1; level <= floors; level++) {
        const y = BASE + level * FLOOR - 0.03;
        plan.box(0.05, 0.05, d, color, x + (a * w) / 2, y, z, 'glow');
        plan.box(w, 0.05, 0.05, color, x, y, z + (a * d) / 2, 'glow');
      }
    }
  }
  const outlineLook = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  model.add(plan.build({ ...finishes, glow: outlineLook }));

  // the walls: one mesh a block, so three.js can sort them from back to front
  const walls = printed(uniforms);
  for (const [w, d, x, z, floors, color] of BLOCKS) {
    const box = new BoxGeometry(w, floors * FLOOR, d).translate(0, (floors * FLOOR) / 2, 0);
    // the four sides only: the top floor is a slab of its own
    box.setDrawRange(0, 36);
    const index = [...box.index!.array].filter((_, i) => i < 12 || i >= 24);
    box.setIndex(index);
    box.setDrawRange(0, index.length);
    const { position } = box.attributes;
    const { r, g, b } = new Color(color);
    const colors = new Float32Array(position.count * 3);
    const planned = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      colors.set([r, g, b], i * 3);
      planned.set([position.getY(i) / FLOOR, floors], i * 2);
    }
    box.setAttribute('color', new BufferAttribute(colors, 3));
    box.setAttribute('aPlan', new BufferAttribute(planned, 2));
    const mesh = new Mesh(box, walls);
    mesh.position.set(x, BASE, z);
    mesh.renderOrder = 4;
    model.add(mesh);
  }

  // floor slabs, seen through the walls
  const floors = BLOCKS.flatMap(([w, d, x, z, count, color]) =>
    [...Array(Math.ceil(count * BUILT[1]) + 1)].map((_, level) => ({
      w,
      d,
      x,
      z,
      count,
      color,
      level,
    })),
  );
  const slabs = new InstancedMesh(
    new BoxGeometry(1, 0.09, 1),
    new MeshLambertMaterial(),
    floors.length,
  );
  slabs.frustumCulled = false;
  floors.forEach(({ color }, i) =>
    slabs.setColorAt(i, new Color(color).lerp(new Color('#ffffff'), 0.55)),
  );
  model.add(slabs);

  // a garden on the two lower roofs
  const garden = (block: (typeof BLOCKS)[number], trees: readonly (readonly number[])[]) => {
    const [w, d, x, z, count] = block;
    const kit = new Kit().box(w - 0.24, 0.1, d - 0.24, '#7cc98a');
    trees.forEach(([tx, tz, size]) => {
      kit.tube(0.06, 0.35 * size, '#8a6a4f', tx, 0.1, tz, { sides: 5 });
      kit.ball(0.36 * size, '#3f9a58', tx, 0.1 + 0.6 * size, tz);
    });
    kit.box(0.7, 0.16, 0.24, '#c08a55', 0.1, 0.1, d / 2 - 0.45);
    const group = kit.build(finishes);
    group.position.set(x, 0, z);
    model.add(group);
    return { group, count };
  };
  const gardens = [
    garden(BLOCKS[3], [
      [-1.6, -0.7, 1.2],
      [-1.1, 0.5, 0.9],
      [-0.3, -0.6, 1],
      [0.8, -0.3, 1.25],
      [1.6, 0.6, 0.95],
    ]).group,
    garden(BLOCKS[2], [
      [-0.8, -0.6, 1],
      [0.75, -0.4, 1.2],
      [0.7, 0.6, 0.8],
    ]).group,
  ];
  const roofs = [BLOCKS[3][4], BLOCKS[2][4]];

  // light from the door on the ground
  const spill = new Mesh(
    new PlaneGeometry(4.6, 4.4).rotateX(-Math.PI / 2).translate(door[0], 0.17, 3.2),
    new MeshBasicMaterial({
      map: softPatch(true),
      color: '#ffcf7d',
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      opacity: 0,
    }),
  );
  spill.renderOrder = 3;

  const board = new Mesh(new PlaneGeometry(2.8, 1.3), new MeshBasicMaterial({ map: signFace }));
  board.position.set(3.05, 2.05, 3.59);

  const place = new Matrix4();
  let last = -1;
  return {
    model,
    extra: new Group().add(board, spill),
    /** Top of the tallest block right now */
    roof: () => BASE + standing(uniforms.uBuilt.value, BLOCKS[0][4]) * FLOOR,
    beamAt: [BLOCKS[0][2], BLOCKS[0][3]] as const,
    update({ built, night, dream }: TowerState) {
      uniforms.uBuilt.value = built;
      uniforms.uNight.value = night;
      uniforms.uGlow.value = dream;
      outlineLook.opacity = 0.4 + 0.4 * night;
      spill.material.opacity = 0.75 * night;
      if (Math.abs(built - last) < 0.0005) return;
      last = built;
      floors.forEach(({ w, d, x, z, count, level }, i) => {
        const top = standing(built, count);
        // the highest slab rides up with the floor under it
        const y = Math.min(level, top);
        const there = level < top + 1 ? 1 : 0;
        place.makeScale((w - 0.08) * there, there, (d - 0.08) * there);
        place.setPosition(x, BASE + y * FLOOR, z);
        slabs.setMatrixAt(i, place);
      });
      slabs.instanceMatrix.needsUpdate = true;
      gardens.forEach((group, i) => {
        const grown = smooth(clamp((built - 0.52) / 0.09));
        group.visible = grown > 0.01;
        group.scale.set(1, Math.max(grown, 0.01), 1);
        group.position.y = BASE + 0.04 + standing(built, roofs[i]) * FLOOR;
      });
    },
  };
}
export type GoogleTower = ReturnType<typeof googleTower>;
