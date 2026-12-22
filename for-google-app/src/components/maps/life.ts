import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import type { IUniform, Material } from 'three';
import type { CityUniforms } from './city';
import { GRID, fromGrid, inPark, riverLine, routeLine } from './ground';
import { Kit } from './Kit';
import type { Finishes } from './Kit';
import { BLOCK, MAIN_ROADS, RIVER_WIDTH } from './mapLayout';
import type { Point } from './mapLayout';
import { seeded } from './seeded';
import { softPatch } from './textures';
import { STOPS_3D, UNIT, curve, rightOf, toU, toWorld } from './route';

const FORWARD = new Vector3(0, 0, 1);

/** Where the hot-air balloons float: [stop, how far to the right of the road, height] */
const BALLOONS = [
  [0.55, 12, 5.6],
  [3.5, -13, 6.2],
  [4.55, 15, 5.4],
] as const;
export const balloonSpots = () =>
  BALLOONS.map(([stop, off, height]) => {
    const u = toU(stop);
    return curve
      .getPointAt(u)
      .addScaledVector(rightOf(curve.getTangentAt(u)), off)
      .setY(height);
  });

interface Run {
  from: Vector3;
  to: Vector3;
  /** A main road: bigger cars, further from the middle */
  main: boolean;
}

const near2 = (p: Vector3, line: readonly Vector3[], within: number) =>
  line.some((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < within * within);

/** The stretches of road where a car can drive without going through anything. */
function openRuns(): Run[] {
  const route = routeLine().filter((_, i) => i % 5 === 0);
  const river = riverLine();
  const plots = STOPS_3D.map((s) => s.plot);
  const runs: Run[] = [];

  const walk = (a: Point, b: Point, main: boolean) => {
    const [from, to] = [toWorld(a), toWorld(b)];
    const steps = Math.ceil(from.distanceTo(to) / 1.5);
    const at = (i: number) => from.clone().lerp(to, i / steps);
    const blocked: boolean[] = [];
    let beside = 0;
    for (let i = 0; i <= steps; i++) {
      const p = at(i);
      const far = Math.abs(p.x) > 92 || Math.abs(p.z) > 66;
      const wet = !main && near2(p, river, RIVER_WIDTH / UNIT / 2 + 0.6);
      const green = !main && inPark([p.x * UNIT + 800, p.z * UNIT + 500], 4);
      const touches = near2(p, route, main ? 3 : 2);
      blocked[i] = far || wet || green || near2(p, plots, 7) || (touches && !main);
      // a main road may cross the route, but not run along it
      beside = touches ? beside + 1 : 0;
      if (beside > 7) for (let k = 0; k < beside; k++) blocked[i - k] = true;
    }
    let start = -1;
    for (let i = 0; i <= steps + 1; i++) {
      const open = i <= steps && !blocked[i];
      if (open && start < 0) start = i;
      if (open || start < 0) continue;
      const run = { from: at(start), to: at(i - 1), main };
      const middle = run.from.clone().lerp(run.to, 0.5);
      if (run.from.distanceTo(run.to) > 13 && (main || near2(middle, route, 34))) runs.push(run);
      start = -1;
    }
  };

  MAIN_ROADS.forEach(([a, b]) => walk(a, b, true));
  const { width, height, street } = BLOCK;
  for (let i = GRID.x0; i <= GRID.x1; i++) {
    const x = i * width + street / 2;
    walk(fromGrid([x, GRID.y0 * height]), fromGrid([x, GRID.y1 * height]), false);
  }
  for (let j = GRID.y0; j <= GRID.y1; j++) {
    const y = j * height + street / 2;
    walk(fromGrid([GRID.x0 * width, y]), fromGrid([GRID.x1 * width, y]), false);
  }
  return runs;
}

/** Moves each car along its run in the vertex shader, so traffic costs no work per frame. */
function driving<T extends Material>(material: T, uniforms: object): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uTime, uGrow; uniform vec3 uCar; attribute vec3 aRun;',
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `float along = fract(aRun.z + uTime*aRun.y);
        vec3 spot = (instanceMatrix*vec4(0., 0., along*aRun.x, 1.)).xyz;
        // out of sight at the ends of its road, and never through the red car
        float fits = smoothstep(0., .05, along)*smoothstep(1., .95, along)
          *smoothstep(1.9, 3.4, distance(spot.xz, uCar.xz))*smoothstep(.75, 1., uGrow);
        vec3 transformed = position*fits;
        transformed.z += along*aRun.x;`,
      );
  };
  material.customProgramCacheKey = () => 'traffic';
  return material;
}

/** A beam of light on its side: bright at the lamp, nothing at the far end */
export function headlightBeams(length: number, wide: number, apart: number, y: number, z: number) {
  const cones = [-1, 1].map((side) => {
    const cone = new ConeGeometry(wide, length, 10, 1, true)
      .rotateX(-Math.PI / 2)
      .translate(side * apart, y, z + length / 2);
    const { position } = cone.attributes;
    const shade = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const k = 1 - (position.getZ(i) - z) / length;
      shade.fill(Math.max(0, k), i * 3, i * 3 + 3);
    }
    cone.setAttribute('color', new BufferAttribute(shade, 3));
    return cone;
  });
  return cones;
}

export interface LifeUniforms extends CityUniforms {
  uTime: IUniform<number>;
  uCar: IUniform<Vector3>;
}

const TINTS = ['#ffffff', '#cfd6e0', '#5a6b85', '#f2c200', '#3b6fd4', '#c9473c', '#2e8b57'];

/** What moves in the city by itself: traffic, birds, clouds and a few balloons. */
export class CityLife {
  readonly group = new Group();
  /** Colours that change between day and night, for the scene's palette */
  readonly tones: { lamps: Color; birds: Color; clouds: Color };
  private flocks: { pivot: Group; pace: number; height: number }[] = [];
  private birds = new Group();
  private clouds: InstancedMesh;
  private cloudShade: InstancedMesh;
  private drift: { x: number; y: number; z: number; size: number; pace: number }[] = [];
  private balloons: { model: Group; home: Vector3; phase: number }[];
  private pose = new Object3D();

  constructor(uniforms: LifeUniforms, finishes: Finishes, lite: boolean) {
    const next = seeded(77);

    /* cars and autos */
    const runs = openRuns();
    const mains = runs.filter((r) => r.main);
    const streets = runs
      .filter((r) => !r.main)
      .map((run) => ({ run, order: next() }))
      .sort((a, b) => a.order - b.order)
      .slice(0, lite ? 22 : 46)
      .map(({ run }) => run);
    const fleet = [
      ...mains.flatMap((run) => {
        const length = run.from.distanceTo(run.to);
        const count = Math.max(1, Math.round(length / (lite ? 30 : 17)));
        return [...Array(count)].map((_, i) => ({ run, back: i % 2 === 1 }));
      }),
      ...streets.map((run) => ({ run, back: next() < 0.5 })),
    ];

    const vehicle = new Kit()
      .box(0.98, 0.42, 2.2, '#ffffff', 0, 0.2, 0)
      .box(0.86, 0.36, 1.15, '#3a4454', 0, 0.62, -0.1)
      .box(0.84, 0.05, 1.05, '#ffffff', 0, 0.96, -0.1)
      .build(finishes).children[0] as Mesh;
    const lamps = new Kit()
      .box(0.8, 0.12, 0.05, '#fff2c4', 0, 0.42, 1.12, 'glow')
      .box(0.8, 0.12, 0.05, '#ff4a3a', 0, 0.42, -1.12, 'glow')
      .build(finishes).children[0] as Mesh;
    const lampLook = new MeshBasicMaterial({ vertexColors: true });
    const bodies = new InstancedMesh(
      vehicle.geometry,
      driving(new MeshLambertMaterial({ vertexColors: true }), uniforms),
      fleet.length,
    );
    const lights = new InstancedMesh(lamps.geometry, driving(lampLook, uniforms), fleet.length);
    const travel = new Float32Array(fleet.length * 3);
    const matrix = new Matrix4();
    const tint = new Color();
    fleet.forEach(({ run, back }, i) => {
      const [a, b] = back ? [run.to, run.from] : [run.from, run.to];
      const way = b.clone().sub(a);
      const length = way.length();
      way.normalize();
      const size = run.main ? 0.78 : 0.4;
      // they keep to the left here
      const lane = rightOf(way).multiplyScalar(run.main ? -0.75 : -0.2);
      const turn = new Quaternion().setFromUnitVectors(FORWARD, way);
      matrix.compose(a.clone().add(lane), turn, new Vector3(size, size, size));
      bodies.setMatrixAt(i, matrix);
      lights.setMatrixAt(i, matrix);
      bodies.setColorAt(i, tint.set(TINTS[Math.floor(next() * TINTS.length)]));
      const speed = (run.main ? 2.6 : 1.3) + next() * 1.2;
      travel.set([length / size, speed / length, next()], i * 3);
    });
    for (const mesh of [bodies, lights]) {
      mesh.geometry.setAttribute('aRun', new InstancedBufferAttribute(travel, 3));
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }

    /* birds: two loose V's that circle wherever the car is */
    const wing = new BufferGeometry();
    wing.setAttribute(
      'position',
      new Float32BufferAttribute(
        [0, 0, 0.16, 0.62, 0, -0.1, 0, 0, -0.1, 0, 0, 0.16, 0, 0, -0.1, -0.62, 0, -0.1],
        3,
      ),
    );
    const feather = new MeshBasicMaterial({ side: DoubleSide });
    feather.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `vec3 transformed = position;
          // a few beats, then a glide
          float own = instanceMatrix[3].x*3. + instanceMatrix[3].z;
          float beat = sin(uTime*9. + own)*smoothstep(-.3, .5, sin(uTime*.8 + own*.4));
          transformed.y += abs(position.x)*(.22 + beat*.55);
          // small, and gone before one can fly into the picture
          vec4 bird = modelViewMatrix*vec4(instanceMatrix[3].xyz, 1.);
          transformed *= .62*smoothstep(13., 17., -bird.z);`,
        );
    };
    feather.customProgramCacheKey = () => 'birds';
    for (const [reach, height, pace, count] of [
      [10, 8.6, 0.24, 7],
      [6.5, 5.6, -0.33, 5],
    ] as const) {
      const flock = new InstancedMesh(wing, feather, count);
      for (let i = 0; i < count; i++) {
        const row = Math.ceil(i / 2);
        const side = i % 2 ? 1 : -1;
        flock.setMatrixAt(
          i,
          matrix.makeTranslation(side * row * 0.85, Math.sin(i * 4) * 0.2, -row * 0.8),
        );
      }
      flock.frustumCulled = false;
      flock.position.set(reach, 0, 0);
      // they fly the way the circle turns
      flock.rotation.y = pace > 0 ? Math.PI : 0;
      const pivot = new Group().add(flock);
      this.birds.add(pivot);
      this.flocks.push({ pivot, pace, height });
    }
    this.group.add(this.birds);

    /* clouds, high enough to be under the camera only on the way down and in the overview */
    const puff = new Kit();
    for (const [x, y, z, r] of [
      [0, 0, 0, 1.3],
      [1.35, -0.15, 0.2, 0.95],
      [-1.4, -0.2, -0.1, 1],
      [0.5, 0.35, -0.5, 0.95],
      [-2.3, -0.4, 0.2, 0.6],
      [2.25, -0.4, 0, 0.6],
    ]) {
      puff.ball(r, '#ffffff', x, y, z);
    }
    const cloudLook = new MeshLambertMaterial();
    const count = lite ? 7 : 11;
    const puffGeometry = (puff.build(finishes).children[0] as Mesh).geometry;
    puffGeometry.deleteAttribute('color');
    this.clouds = new InstancedMesh(puffGeometry, cloudLook, count);
    this.cloudShade = new InstancedMesh(
      new PlaneGeometry(6.4, 4.4).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        map: softPatch(true),
        color: '#24364f',
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
      count,
    );
    for (let i = 0; i < count; i++) {
      this.drift.push({
        x: -95 + (190 / count) * (i + next() * 0.6),
        y: 17 + next() * 7,
        // never between the camera and the last building
        z: i % 4 === 0 ? -72 - next() * 8 : 2 + next() * 50,
        size: 1.3 + next() * 1.1,
        pace: 0.5 + next() * 0.5,
      });
    }
    for (const mesh of [this.clouds, this.cloudShade]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.cloudShade.renderOrder = 1;

    /* balloons */
    const palettes = [
      ['#4285F4', '#ffffff'],
      ['#EA4335', '#FBBC05'],
      ['#34A853', '#ffffff'],
    ];
    this.balloons = balloonSpots().map((home, i) => {
      const kit = new Kit();
      for (let k = 0; k < 8; k++) {
        const gore = new SphereGeometry(1.35, 3, 9, (k * Math.PI) / 4, Math.PI / 4);
        // drawn in towards the basket
        const { position } = gore.attributes;
        for (let v = 0; v < position.count; v++) {
          const y = position.getY(v);
          const pinch = y < 0 ? 1 + (y / 1.35) * 0.42 : 1;
          position.setXYZ(
            v,
            position.getX(v) * pinch,
            y < 0 ? y * 1.25 : y,
            position.getZ(v) * pinch,
          );
        }
        kit.add(gore, palettes[i][k % 2]);
      }
      kit.box(0.5, 0.36, 0.5, '#a9713f', 0, -2.5, 0);
      for (const a of [-0.2, 0.2]) {
        for (const b of [-0.2, 0.2]) kit.box(0.025, 0.65, 0.025, '#6b7280', a, -2.2, b);
      }
      const model = kit.build(finishes);
      this.group.add(model);
      return { model, home, phase: i * 2.1 };
    });

    this.tones = { lamps: lampLook.color, birds: feather.color, clouds: cloudLook.color };
  }

  /** calm: 1 leaves the sky to the fireworks */
  update(time: number, dt: number, car: Vector3, grow: number, calm: number) {
    const up = Math.max(0, Math.min(1, (grow - 0.6) / 0.4));
    const flying = up * (1 - Math.min(1, calm * 1.6));
    this.birds.visible = flying > 0.01;
    this.birds.position.lerp(car, 1 - Math.exp(-0.7 * dt)).setY(0);
    this.flocks.forEach(({ pivot, pace, height }, i) => {
      pivot.rotation.y = time * pace + i * 2.4;
      pivot.position.y = height + Math.sin(time * 0.5 + i) * 0.35 + (1 - flying) * 9;
      pivot.scale.setScalar(Math.max(0.01, flying));
    });

    this.clouds.visible = this.cloudShade.visible = flying > 0.01;
    this.drift.forEach(({ x, y, z, size, pace }, i) => {
      const at = ((((x + time * pace + 105) % 210) + 210) % 210) - 105;
      const edge = Math.min(1, (105 - Math.abs(at)) / 14);
      this.pose.position.set(at, y, z);
      this.pose.scale.setScalar(Math.max(0.001, size * edge * flying));
      this.pose.updateMatrix();
      this.clouds.setMatrixAt(i, this.pose.matrix);
      // on the ground, away from the sun
      this.pose.position.set(at + y * 0.5, 0.05, z + y * 0.55);
      this.pose.updateMatrix();
      this.cloudShade.setMatrixAt(i, this.pose.matrix);
    });
    this.clouds.instanceMatrix.needsUpdate = true;
    this.cloudShade.instanceMatrix.needsUpdate = true;

    this.balloons.forEach(({ model, home, phase }) => {
      model.visible = up > 0.01;
      model.position.set(
        home.x + Math.sin(time * 0.09 + phase) * 1.6,
        home.y + Math.sin(time * 0.4 + phase) * 0.35,
        home.z + Math.cos(time * 0.07 + phase) * 1.6,
      );
      model.rotation.y = time * 0.08 + phase;
      model.scale.setScalar(Math.max(0.001, up));
    });
  }
}
