import {
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
  Shape,
  CircleGeometry,
} from 'three';
import { PROJECT_PANES, PROJECTS } from '@/data/portfolioData';
import { Kit } from './Kit';
import type { Finishes } from './Kit';

/**
 * What stands at each stop. Fronts face +z, towards the road, on a plot of about 9 x 9.
 * `model` can be swapped for a .glb; `extra` is always drawn, because the stop's card
 * talks about it.
 */
export interface Landmark {
  model: Group;
  extra?: Group;
  /** Height, for the name above it */
  height: number;
  /** here: how close the car is to this stop, 0 to 1 */
  update?: (time: number, here: number) => void;
}

export interface LandmarkTools {
  finishes: Finishes;
}

const BLUE = '#4285F4';
const RED = '#EA4335';
const YELLOW = '#FBBC05';
const GREEN = '#34A853';
const GOOGLE = [BLUE, RED, YELLOW, GREEN] as const;

const plot = (color = '#e3e8ef', w = 9.4, d = 9) => new Kit().box(w, 0.1, d, color);

function heart(size: number) {
  const s = new Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-1.5, 0.1, -1, 1.1, -0.45, 1);
  s.bezierCurveTo(-0.15, 0.95, 0, 0.7, 0, 0.5);
  s.bezierCurveTo(0, 0.7, 0.15, 0.95, 0.45, 1);
  s.bezierCurveTo(1, 1.1, 1.5, 0.1, 0, -0.9);
  const bevel = { bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 };
  return new ExtrudeGeometry(s, { depth: 0.3, curveSegments: 8, ...bevel }).scale(size, size, size);
}

/** A stone campus with a clock tower */
function christ({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#cfe6cf');
  const stone = '#efe3cb';
  const roof = '#c0573f';
  kit.box(2, 0.04, 4.6, '#e9e2d3', 0, 0.1, 2.2);
  for (const side of [-1, 1]) {
    kit.box(3, 1.9, 2, stone, side * 2.4, 0.1, -1.6);
    kit.gable(3.3, 0.9, 2.4, roof, side * 2.4, 2, -1.6);
    kit.windows(5, 2, 2.7, 1.5, side * 2.4, 0.3, -0.6);
    kit.box(1, 2.4, 2.4, stone, side * 3.9, 0.1, -1.6);
    kit.spire(1.35, 0.9, roof, side * 3.9, 2.5, -1.6);
    kit.tube(0.09, 0.5, '#8a6a4f', side * 2.6, 0.1, 1.8).ball(0.55, '#5fae6b', side * 2.6, 1, 1.8);
    kit.person(side * 0.7, 2.9 + side * 0.5, side > 0 ? BLUE : YELLOW);
  }
  kit.box(1.9, 4.4, 1.9, stone, 0, 0.1, -1.4);
  kit.box(2.15, 0.18, 2.15, '#ffffff', 0, 3.1, -1.4);
  kit.spire(2.3, 1.7, roof, 0, 4.5, -1.4);
  kit.tube(0.035, 0.7, '#6b7280', 0, 6, -1.4);
  // porch
  kit.box(2.6, 0.25, 1.3, '#ffffff', 0, 1.7, 0.1).box(2.6, 0.16, 1.5, '#ffffff', 0, 0.1, 0.1);
  for (const x of [-1.1, -0.4, 0.4, 1.1]) kit.tube(0.1, 1.5, '#ffffff', x, 0.24, 0.6);
  kit.box(0.7, 1.2, 0.06, '#7a4b33', 0, 0.26, -0.42);
  // clock
  const face = (r: number, z: number) => new CircleGeometry(r, 24).translate(0, 3.85, z);
  kit.add(face(0.55, -0.43), '#ffffff', 'glow');
  kit.box(0.05, 0.4, 0.02, '#202124', 0, 3.85, -0.41, 'glow');
  kit.box(0.3, 0.05, 0.02, '#202124', 0.13, 3.83, -0.41, 'glow');
  return { model: kit.build(finishes), height: 6.7 };
}

/** A football ground with a big screen: three FIFA tournaments, six volunteers */
function ataraxia({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#dfe5ec', 9.4, 9);
  for (let i = 0; i < 8; i++) {
    kit.box(0.95, 0.06, 4.8, i % 2 ? '#4cb868' : '#3da558', -3.32 + i * 0.95, 0.1, 1);
  }
  const line = (w: number, d: number, x: number, z: number) =>
    kit.box(w, 0.02, d, '#ffffff', x, 0.16, z);
  line(7.2, 0.07, 0, -1.2);
  line(7.2, 0.07, 0, 3.2);
  for (const x of [-3.6, 0, 3.6]) line(0.07, 4.4, x, 1);
  for (const side of [-1, 1]) {
    line(0.07, 2, side * 2.6, 1);
    line(1, 0.07, side * 3.1, 0);
    line(1, 0.07, side * 3.1, 2);
    // goals
    for (const z of [0.4, 1.6]) kit.box(0.07, 0.75, 0.07, '#ffffff', side * 3.6, 0.16, z);
    kit.box(0.07, 0.07, 1.27, '#ffffff', side * 3.6, 0.88, 1);
    // floodlights
    for (const z of [-2, 4]) {
      kit.tube(0.07, 3.6, '#8b95a5', side * 4.3, 0.1, z, { sides: 6 });
      kit.box(0.7, 0.4, 0.14, '#ffffff', side * 4.3, 3.6, z, 'glow');
    }
  }
  const ring = [...Array(16)].map((_, i) => (i / 16) * Math.PI * 2);
  ring.forEach((a) => line(0.2, 0.07, Math.cos(a) * 0.75, 1 + Math.sin(a) * 0.75));
  kit.ball(0.14, '#ffffff', 0.5, 0.3, 1.4);
  // the stand, three rows of seats
  for (let row = 0; row < 3; row++) {
    kit.box(7, 0.35 * (row + 1), 0.6, '#c5cedb', 0, 0.1, -2.1 - row * 0.6);
    for (let i = 0; i < 16; i++) {
      const color = GOOGLE[(i * 3 + row) % 4];
      kit.box(0.26, 0.24, 0.24, color, -3.2 + i * 0.427, 0.1 + 0.35 * (row + 1), -2.1 - row * 0.6);
    }
  }
  // the screen
  for (const x of [-1.6, 1.6]) kit.box(0.14, 3.6, 0.14, '#5b6472', x, 0.1, -4);
  kit.box(4.4, 2.3, 0.2, '#20242c', 0, 2.4, -4);
  kit.box(4.1, 2, 0.05, '#0d3b1e', 0, 2.55, -3.88, 'glow');
  kit.box(0.05, 1.7, 0.03, '#63d48a', 0, 2.7, -3.84, 'glow');
  for (const [i, x] of [-1.4, -0.7, 0.7, 1.4].entries()) {
    kit.box(0.42, 0.9, 0.03, i < 2 ? '#ffffff' : '#63d48a', x, 3.05, -3.84, 'glow');
  }
  for (let i = 0; i < 6; i++) kit.person(-2.9 + i * 1.16, 4, GREEN);
  return { model: kit.build(finishes), height: 5.4 };
}

/** The foundation's house, with ten people at the door: one day of cases */
function agrasar({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#d3ecd3');
  kit.box(1.1, 0.04, 5.4, '#efe9dc', 0.6, 0.1, 1.8);
  kit.box(5, 2, 3.4, '#f6e9cf', 0, 0.1, -2.1);
  kit.gable(5.8, 1.7, 4.2, '#d9473a', 0, 2.1, -2.1);
  kit.box(0.85, 1.35, 0.08, '#7a4b33', 0.6, 0.12, -0.38);
  kit.box(1.5, 0.1, 0.8, '#ffffff', 0.6, 1.6, -0.1);
  kit.windows(1, 1, 1.7, 1.4, -1.35, 0.7, -0.38);
  kit.windows(1, 1, 1.1, 1.4, 1.9, 0.7, -0.38);
  for (const x of [-3.6, 3.7]) {
    kit.tube(0.1, 0.6, '#8a6a4f', x, 0.1, 1).ball(0.7, '#5fae6b', x, 1.25, 1);
  }
  kit.box(1.5, 0.45, 0.6, '#b98a5a', -2.4, 0.1, 1.7).person(-2.4, 1.1, '#5f6368');
  for (let i = 0; i < 10; i++) {
    const z = 0.2 + i * 0.42;
    kit.person(0.6 + Math.sin(i * 0.75) * 0.32, z, GOOGLE[i % 4]);
  }
  const model = kit.build(finishes);

  const extra = new Kit().add(heart(0.75), '#EA4335').build(finishes);
  return {
    model,
    extra,
    height: 6.4,
    update: (time) => {
      extra.position.set(0, 4.9 + Math.sin(time * 1.6) * 0.12, -2.1);
      extra.rotation.y = Math.sin(time * 0.7) * 0.5;
    },
  };
}

/** 600 answers were about 70% of the people asked */
const ASKED = 858;
const ANSWERED = 600;
const ACROSS = 33;

/** The office tower, and a plaza with one dot for everyone asked: 600 of them answer */
function lumax({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#dbe2ec');
  kit.box(6.6, 0.04, 4.7, '#f6f8fb', 0.6, 0.1, 1.9);
  kit.box(3.2, 6.6, 2.8, '#eef3fa', -1.5, 0.1, -2.5);
  kit.windows(6, 11, 2.9, 6, -1.5, 0.5, -1.1);
  kit.box(3.5, 0.2, 3.1, '#ffffff', -1.5, 6.7, -2.5);
  kit.box(1.6, 0.5, 1.2, '#c9d4e4', -1.5, 6.9, -2.7);
  kit.box(3.6, 2, 2.4, '#dfe8f4', 2, 0.1, -2.7);
  kit.windows(6, 3, 3.3, 1.7, 2, 0.3, -1.5);
  // headlamps, which is what the company makes
  for (const x of [1.2, 2.8]) {
    kit.tube(0.42, 0.3, '#5b6472', x, 2.1, -2.4, { sides: 14 });
    kit.ball(0.34, '#fff2b8', x, 2.45, -2.4, 'glow');
  }
  const model = kit.build(finishes);

  const dots = new InstancedMesh(
    new CircleGeometry(0.064, 8).rotateX(-Math.PI / 2),
    new MeshBasicMaterial(),
    ASKED,
  );
  // spread the answers over the plaza: 7 shares no factor with 858
  const place = new Matrix4();
  for (let i = 0; i < ASKED; i++) {
    const cell = (i * 7) % ASKED;
    const [column, row] = [cell % ACROSS, Math.floor(cell / ACROSS)];
    place.makeTranslation(-2.45 + column * 0.19, 0.16, -0.1 + row * 0.16);
    dots.setMatrixAt(i, place);
  }
  const quiet = new Color('#b4bfce');
  const answered = [new Color(BLUE), new Color(GREEN)];
  let lit = -1;
  const extra = new Group().add(dots);
  return {
    model,
    extra,
    height: 8.2,
    update: (_, here) => {
      const next = Math.round(here * ANSWERED);
      if (next === lit) return;
      lit = next;
      for (let i = 0; i < ASKED; i++) {
        dots.setColorAt(i, i < lit ? answered[i % 7 ? 0 : 1] : quiet);
      }
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    },
  };
}

const BROKERS = 30;

/** Builder floors going up, wired to 30 brokers */
function fusion({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#e6ddd0');
  const width = 4.2;
  for (let floor = 0; floor < 4; floor++) {
    const y = 0.1 + floor * 1.25;
    const done = floor < 2;
    kit.box(width + 0.4, 0.18, 3.6, '#f7f4ee', -0.6, y + 1.12, -2.1);
    if (done) {
      kit.box(width, 1.12, 3.2, floor ? '#d8a26b' : '#c4824a', -0.6, y, -2.1);
      kit.windows(5, 1, width - 0.3, 1.1, -0.6, y, -0.5);
    } else {
      for (const x of [-1.9, -0.65, 0.65, 1.9]) {
        for (const z of [-3.5, -0.75]) kit.box(0.17, 1.12, 0.17, '#b9b3a8', x - 0.6, y, z);
      }
      kit.box(1.1, 1.12, 1.1, '#cfc8bb', -0.6, y, -2.3);
    }
  }
  // crane
  kit.box(0.28, 7.2, 0.28, YELLOW, 2.9, 0.1, -3.2);
  kit.box(5.4, 0.22, 0.22, YELLOW, 1.3, 7.2, -3.2).box(0.8, 0.6, 0.5, '#5b6472', 3.7, 6.8, -3.2);
  kit.box(0.5, 0.55, 0.5, '#ffffff', 2.9, 6.55, -3);
  kit
    .box(0.04, 1.5, 0.04, '#5b6472', -0.6, 5.7, -3.2)
    .box(1.1, 0.12, 0.7, '#c4824a', -0.6, 5.6, -3.2);
  kit.box(1.2, 0.5, 0.8, '#c4824a', 2.7, 0.1, -0.7).box(1, 0.35, 0.7, '#d8a26b', 2.7, 0.6, -0.7);
  kit.person(1.9, 0.3, RED).person(2.5, 0.8, '#5f6368');
  const model = kit.build(finishes);

  const hub = [-0.6, 2.7, -0.3] as const;
  const spots = [...Array(BROKERS)].map((_, i) => {
    const row = i % 3;
    const angle = 0.22 + ((i + 0.5) / BROKERS) * (Math.PI - 0.44);
    const r = 3.3 + row * 0.62;
    return [Math.cos(angle) * r, 0.42, 0.1 + Math.sin(angle) * r * 0.86] as const;
  });
  const dots = new InstancedMesh(
    new IcosahedronGeometry(0.17, 1),
    new MeshBasicMaterial({ color: RED }),
    BROKERS,
  );
  spots.forEach((p, i) => dots.setMatrixAt(i, new Matrix4().makeTranslation(...p)));
  const wires = new LineSegments(
    new BufferGeometry().setAttribute(
      'position',
      new Float32BufferAttribute(
        spots.flatMap((p) => [...p, ...hub]),
        3,
      ),
    ),
    new LineBasicMaterial({ color: RED, transparent: true, opacity: 0.6 }),
  );
  return {
    model,
    extra: new Group().add(dots, wires),
    height: 8.2,
    update: (_, here) => {
      const wired = Math.round(here * BROKERS);
      dots.count = wired;
      wires.geometry.setDrawRange(0, wired * 2);
    },
  };
}

/** The campus tower, with his six projects in orbit */
function mastersUnion({ finishes }: LandmarkTools): Landmark {
  const kit = plot('#dde2e9');
  const dark = '#30353f';
  kit.box(6.4, 1.5, 3.6, dark, 0, 0.1, -1.8).windows(9, 1, 6, 1.3, 0, 0.25, 0.01);
  kit.box(6.7, 0.16, 3.9, YELLOW, 0, 1.6, -1.8);
  kit.box(3.4, 4.9, 2.8, '#3b414d', 0.3, 1.7, -2.1).windows(6, 7, 3.1, 4.5, 0.3, 1.9, -0.7);
  kit.box(0.22, 5.2, 3, YELLOW, -1.5, 1.7, -2.1);
  kit.box(3.7, 0.18, 3.1, YELLOW, 0.3, 6.6, -2.1);
  for (const x of [-3.4, 3.4]) {
    kit.tube(0.1, 0.6, '#8a6a4f', x, 0.1, 2.3).ball(0.65, '#5fae6b', x, 1.2, 2.3);
  }
  kit.box(2, 0.04, 3.8, '#f4f6f9', 0, 0.1, 2.2);
  kit
    .person(-0.5, 2.2, BLUE)
    .person(0.4, 2.6, RED)
    .person(1.6, 3, GREEN)
    .person(-1.9, 1.4, '#5f6368');

  const orbit = new Group();
  PROJECTS.forEach((project, i) => {
    const tile = new Kit().box(1.15, 0.8, 0.12, PROJECT_PANES[project.id].c2, 0, -0.4, 0, 'glow');
    tile
      .box(0.95, 0.09, 0.14, '#ffffff', 0, -0.25, 0, 'glow')
      .ball(0.13, '#ffffff', -0.35, 0.18, 0, 'glow');
    const mesh = tile.build(finishes);
    const angle = (i / PROJECTS.length) * Math.PI * 2;
    mesh.position.set(Math.sin(angle) * 3.3, Math.sin(i * 2.1) * 0.35, Math.cos(angle) * 3.3);
    mesh.rotation.y = angle;
    orbit.add(mesh);
  });
  orbit.position.set(0.3, 4.7, -2.1);
  return {
    model: kit.build(finishes),
    extra: new Group().add(orbit),
    height: 7.4,
    update: (time) => void (orbit.rotation.y = time * 0.35),
  };
}

/** In the order of STOPS. The last stop has its own file, googleTower.ts */
export const LANDMARKS = [christ, ataraxia, agrasar, lumax, fusion, mastersUnion] as const;
