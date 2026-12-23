import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import type { IUniform, Material, Texture, WebGLProgramParametersWithUniforms } from 'three';
import { buildingShape, facade, roofGear, treeShape, trimmed } from './blocks';
import { BLOCK, MAIN_ROADS, MAIN_WIDTH, PARKS, RIVER_WIDTH } from './mapLayout';
import type { Point } from './mapLayout';
import { GRID, GRID_ROTATION, fromGrid, inPark, parkPoint, riverLine, routeLine } from './ground';
import { around, fromBuilding, swing } from './finale';
import { balloonSpots } from './life';
import { seeded } from './seeded';
import { STOPS_3D, UNIT, toWorld } from './route';

/** The camera's path at the last stop */
const cameraPath = () => [...Array(12)].map((_, i) => around(swing(i * 1.9), 41));

/**
 * The last building has the skyline to itself: nothing rises behind it, and the ground
 * between it and the camera stays open.
 */
function tallest(at: Vector3, height: number) {
  const { ahead, aside } = fromBuilding(at);
  const reach = Math.hypot(ahead, aside);
  if (ahead > 0 && ahead < 52 && aside < 7 + ahead * 0.6) return Math.min(height, 1.3);
  if (reach < 34) return Math.min(height, 2.2);
  if (ahead < 0 && reach < 85) return Math.min(height, 3.2);
  return height;
}

const distance2 = (p: Vector3, line: readonly Vector3[]) =>
  line.reduce((best, q) => Math.min(best, (p.x - q.x) ** 2 + (p.z - q.z) ** 2), Infinity);

export interface CityUniforms {
  /** 0 flat map, 1 standing city */
  uGrow: IUniform<number>;
  uNight: IUniform<number>;
}

const GROW = /* glsl */ `
uniform float uGrow;
float rise(vec2 p){
  float late = fract(sin(dot(floor(p*4.), vec2(12.9898, 78.233)))*43758.5453)*.55;
  return smoothstep(late, late + .45, uGrow);
}`;

/** Lets every instance grow out of the ground, each at its own moment. */
export function growing<T extends Material>(material: T, uniforms: CityUniforms, more?: Patch): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GROW}`)
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position*rise(instanceMatrix[3].xz);',
      );
    more?.(shader);
  };
  material.customProgramCacheKey = () => `grow ${more ?? ''}`;
  return material;
}
type Patch = (shader: WebGLProgramParametersWithUniforms) => void;

export interface City {
  group: Group;
  /** Every building's paint */
  walls: MeshLambertMaterial;
  shadows: MeshBasicMaterial;
}

export function buildCity(uniforms: CityUniforms, soft: Texture, lite: boolean): City {
  const next = seeded(1911);
  const route = routeLine().filter((_, i) => i % 6 === 0);
  const river = riverLine();
  const mains = MAIN_ROADS.map(([a, b]) => [toWorld(a), toWorld(b)] as const);
  // the parked camera looks over this ground, so nothing tall stands on it
  const seats = STOPS_3D.map((s) => s.at.clone().addScaledVector(s.right, -8));
  const plots = STOPS_3D.map((s) => s.plot);
  const parkedAt = STOPS_3D.map((s) => s.at);
  const circling = cameraPath();
  const balloons = balloonSpots();

  const offMains = (p: Vector3, margin: number) =>
    mains.every(([a, b]) => {
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const off = Math.abs((b.x - a.x) * (a.z - p.z) - (a.x - p.x) * (b.z - a.z)) / length;
      return off > MAIN_WIDTH / UNIT / 2 + margin;
    });
  const clear = (p: Vector3, map: Point, road: number, margin: number) =>
    distance2(p, route) > road ** 2 &&
    distance2(p, river) > (RIVER_WIDTH / UNIT / 2 + margin) ** 2 &&
    distance2(p, plots) > 8.2 ** 2 &&
    !inPark(map, margin * 6) &&
    offMains(p, margin);

  interface Block {
    at: Vector3;
    size: Vector3;
    tint: Color;
  }
  const blocks: Block[] = [];
  const tints = ['#ffffff', '#f4f7fb', '#e9eef6', '#fbf1e4', '#f7e6dc', '#e6f0e9'].map(
    (c) => new Color(c),
  );
  const LOTS = 3;
  const lotW = (BLOCK.width - BLOCK.street) / LOTS;
  const lotH = (BLOCK.height - BLOCK.street) / 2;
  for (let i = GRID.x0; i < GRID.x1; i++) {
    for (let j = GRID.y0; j < GRID.y1; j++) {
      const district = next();
      for (let lot = 0; lot < LOTS * 2; lot++) {
        const [skip, wide, deep, tall, pick] = [next(), next(), next(), next(), next()];
        if (skip < 0.2) continue;
        const map = fromGrid([
          i * BLOCK.width + BLOCK.street + lotW * ((lot % LOTS) + 0.5),
          j * BLOCK.height + BLOCK.street + lotH * (Math.floor(lot / LOTS) + 0.5),
        ]);
        const at = toWorld(map);
        if (!clear(at, map, 5, 2.6) || distance2(at, seats) < 4.5 ** 2) continue;
        // nothing right in front of the camera on its circle
        if (distance2(at, circling) < 15 ** 2 && fromBuilding(at).ahead > 14) continue;
        const low = distance2(at, seats) < 15 ** 2 || distance2(at, balloons) < 5 ** 2;
        const height =
          0.9 +
          tall * (low ? 0.8 : 1.5) +
          (low ? 0 : district > 0.72 ? tall * 5.5 : district * 1.4);
        blocks.push({
          at,
          size: new Vector3(2.5 + wide * 1.1, tallest(at, height), 2.4 + deep * 1.2),
          tint: tints[Math.floor(pick * tints.length)],
        });
      }
    }
  }

  const upright = new Quaternion();
  const square = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), GRID_ROTATION);
  const matrix = new Matrix4();

  // a tall one steps in near the top, and stands on a wider ground floor
  const masses = blocks.flatMap((block) => {
    const { at, size, tint } = block;
    if (size.y < 4) return [block];
    const crown = new Vector3(size.x * 0.68, size.y, size.z * 0.68);
    const tower = new Vector3(size.x * 0.88, size.y - 0.9, size.z * 0.88);
    const podium = new Vector3(size.x * 1.04, 1.1, size.z * 1.04);
    return [crown, tower, podium].map((part) => ({ at, size: part, tint }));
  });
  const walls = new MeshLambertMaterial();
  const buildings = new InstancedMesh(
    buildingShape(),
    growing(walls, uniforms, facade),
    masses.length,
  );
  masses.forEach(({ at, size, tint }, i) => {
    buildings.setMatrixAt(i, matrix.compose(at, square, size));
    buildings.setColorAt(i, tint);
  });

  // about half the roofs carry something; the narrow tops of the tall ones only fit the tanks
  const onRoof = { plant: [] as Vector3[][], tanks: [] as Vector3[][] };
  blocks.forEach(({ at, size }, i) => {
    if (size.y < 4 && i % 5 < 2) onRoof.plant.push([at, size]);
    else if (i % 5 === 2) onRoof.tanks.push([at, size]);
  });
  const gear = (['plant', 'tanks'] as const).map((kind) => {
    const mesh = new InstancedMesh(
      roofGear(kind),
      growing(new MeshLambertMaterial({ vertexColors: true }), uniforms, trimmed),
      onRoof[kind].length,
    );
    onRoof[kind].forEach(([at, size], i) => mesh.setMatrixAt(i, matrix.compose(at, square, size)));
    return mesh;
  });

  // trees: thick in the parks, then along the river and the road
  const woods: { at: Vector3; size: number }[] = [];
  const plant = (map: Point, road = 2.6) => {
    const at = toWorld(map);
    const size = 0.75 + next() * 0.7;
    if (distance2(at, route) < road ** 2 || distance2(at, plots) < 6.6 ** 2) return;
    if (distance2(at, circling) < 9 ** 2) return;
    if (distance2(at, parkedAt) < 9 ** 2 || distance2(at, seats) < 9 ** 2) return;
    if (distance2(at, river) < (RIVER_WIDTH / UNIT / 2 + 0.7) ** 2 || !offMains(at, 0.9)) return;
    woods.push({ at, size });
  };
  PARKS.forEach(([, , w, h], park) => {
    for (let i = 0; i < (w * h) / 900; i++) plant(parkPoint(park, next(), next()));
  });
  const beside = (line: readonly Vector3[], every: number, off: number) =>
    line.forEach((p, i) => {
      if (i % every || i + 1 >= line.length) return;
      const q = line[i + 1];
      const length = Math.hypot(q.x - p.x, q.z - p.z);
      for (const side of [-1, 1]) {
        const o = side * (off + next() * 0.9);
        const map: Point = [
          (p.x - ((q.z - p.z) / length) * o) * UNIT + 800,
          (p.z + ((q.x - p.x) / length) * o) * UNIT + 500,
        ];
        if (next() > 0.35) plant(map);
      }
    });
  beside(route, 2, 3);
  beside(river, 2, 5.2);

  const shade = new Color();
  const trees = (['round', 'tall'] as const).map((kind) => {
    const mine = woods.filter((_, i) => (i % 4 === 3) === (kind === 'tall'));
    const mesh = new InstancedMesh(
      treeShape(kind, !lite),
      growing(new MeshLambertMaterial({ vertexColors: true }), uniforms),
      mine.length,
    );
    mine.forEach(({ at, size }, i) => {
      upright.setFromAxisAngle(new Vector3(0, 1, 0), i);
      mesh.setMatrixAt(i, matrix.compose(at, upright, new Vector3(size, size, size)));
      mesh.setColorAt(i, shade.setScalar(0.88 + ((i * 7) % 10) * 0.024));
    });
    return mesh;
  });

  // baked grounding shadows, leaning away from the sun
  const casts = [
    ...blocks.map(({ at, size }) => ({
      at,
      turn: square,
      w: size.x * 1.35 + size.y * 0.35,
      d: size.z * 1.35 + size.y * 0.25,
      lean: Math.min(size.y, 5) * 0.22,
    })),
    ...woods.map(({ at, size }) => ({
      at,
      turn: upright,
      w: size * 1.9,
      d: size * 1.9,
      lean: size * 0.25,
    })),
    ...STOPS_3D.map((s) => ({
      at: s.plot,
      turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), s.facing),
      w: 12.4,
      d: 12,
      lean: 0.3,
    })),
  ];
  const shadows = new InstancedMesh(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    growing(
      new MeshBasicMaterial({
        map: soft,
        color: '#24364f',
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
      uniforms,
    ),
    casts.length,
  );
  casts.forEach(({ at, turn, w, d, lean }, i) => {
    const place = new Vector3(at.x + lean, 0.02, at.z + lean * 0.7);
    shadows.setMatrixAt(i, matrix.compose(place, turn, new Vector3(w, 1, d)));
  });
  shadows.renderOrder = 1;

  const group = new Group().add(buildings, ...gear, ...trees, shadows);
  group.children.forEach((mesh) => (mesh.frustumCulled = false));
  return { group, walls, shadows: shadows.material };
}
