// Builds the three miniature models for #maps into public/models/, compressed with Draco.
// No Blender needed. See src/components/maps/models.ts for how the map uses them.
//
// Usage: node scripts/assets/models.mjs <path to the gltf-transform command>
//        (npm install @gltf-transform/cli in any folder; it isn't a dependency of the page)
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { CylinderGeometry, Scene, Shape, TorusGeometry } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Sculpt, arch, bend, fromTriangles, outline, slab } from './sculpt.mjs';

const FOUR = ['#4285F4', '#EA4335', '#FBBC05', '#34A853'];
const [BLUE, RED, YELLOW, GREEN] = FOUR;

/* ---------- car.glb: 2.6 long, facing +z ---------- */

const WHEEL = 0.27;
const AXLE = 0.76;

function car() {
  const s = new Sculpt();
  /** Side views are drawn with the front to the right, then turned to face +z */
  const side = (shape, width, options) => slab(shape, width, options).rotateY(-Math.PI / 2);

  // the shell, with a real cut for each wheel
  const shell = new Shape();
  shell.moveTo(-1.18, 0.24);
  for (const z of [-AXLE, AXLE]) {
    shell.lineTo(z - 0.35, 0.24);
    shell.absarc(z, WHEEL, 0.35, Math.PI + 0.08, -0.08, true);
    shell.lineTo(z + 0.35, 0.24);
  }
  shell.lineTo(1.2, 0.24);
  shell.bezierCurveTo(1.32, 0.3, 1.32, 0.56, 1.25, 0.68);
  shell.bezierCurveTo(1.16, 0.82, 0.84, 0.85, 0.62, 0.88);
  shell.lineTo(-1.1, 0.92);
  shell.bezierCurveTo(-1.29, 0.9, -1.31, 0.6, -1.28, 0.42);
  shell.bezierCurveTo(-1.27, 0.3, -1.24, 0.25, -1.18, 0.24);
  // narrower towards both ends, and leaning in a little above the waist
  const taper = (p) => void (p.x *= 1 - 0.17 * Math.abs(p.z / 1.3) ** 3.2);
  const plan = (p) => {
    taper(p);
    p.x *= 1 - 0.1 * Math.max(0, (p.y - 0.62) / 0.3) ** 2;
  };
  s.add(bend(side(shell, 1.26, { bevel: 0.1, rounds: 3, curve: 7 }), 0.26, plan), RED, 'paint');

  // the glasshouse, one dark glossy piece under a painted roof
  const lean = (p) => {
    taper(p);
    p.x *= 1 - 0.36 * Math.max(0, p.y - 0.88);
  };
  const cabin = new Shape();
  cabin.moveTo(-1.12, 0.86);
  cabin.lineTo(0.7, 0.86);
  cabin.bezierCurveTo(0.52, 1.02, 0.36, 1.2, 0.18, 1.31);
  cabin.bezierCurveTo(0.02, 1.38, -0.62, 1.4, -0.84, 1.36);
  cabin.bezierCurveTo(-1.02, 1.31, -1.1, 1.1, -1.12, 0.86);
  s.add(
    bend(side(cabin, 1.1, { bevel: 0.08, rounds: 3, curve: 6 }), 0.32, lean),
    '#1d2735',
    'paint',
  );
  const roof = new Shape();
  roof.moveTo(0.2, 1.31);
  roof.bezierCurveTo(0.02, 1.385, -0.62, 1.405, -0.9, 1.345);
  roof.lineTo(-0.9, 1.4);
  roof.bezierCurveTo(-0.62, 1.46, 0.02, 1.44, 0.2, 1.36);
  roof.closePath();
  s.add(
    bend(side(roof, 1.08, { bevel: 0.022, rounds: 2, curve: 6 }), 0.32, lean),
    '#ffffff',
    'paint',
  );
  // pillars
  const pillar = (a, b, wide) =>
    outline([
      [a[0] - wide, a[1]],
      [a[0] + wide, a[1]],
      [b[0] + wide, b[1]],
      [b[0] - wide, b[1]],
    ]);
  for (const [a, b, wide] of [
    [[-0.26, 0.86], [-0.3, 1.37], 0.045],
    [[-0.99, 0.86], [-0.84, 1.35], 0.075],
  ]) {
    s.add(bend(side(pillar(a, b, wide), 1.125, { bevel: 0.01 }), 0.3, lean), RED, 'paint');
  }

  // light bars and round lamps, front and back
  const disc = (r, deep, x, y, z, color, finish) =>
    s.add(
      toCreasedNormals(new CylinderGeometry(r, r, deep, 20), 0.6)
        .rotateX(Math.PI / 2)
        .translate(x, y, z),
      color,
      finish,
    );
  s.box(0.86, 0.17, 0.05, '#1b2230', 0, 0.5, 1.265, { bevel: 0.02, finish: 'paint' });
  s.box(0.82, 0.15, 0.05, '#1b2230', 0, 0.54, -1.285, { bevel: 0.02, finish: 'paint' });
  for (const x of [-0.31, 0.31]) {
    disc(0.095, 0.06, x, 0.585, 1.275, '#ffffff', 'clay');
    disc(0.075, 0.07, x, 0.585, 1.278, '#fff0bd', 'glow');
    disc(0.062, 0.07, x, 0.615, -1.295, '#ff5546', 'glow');
  }
  s.box(0.34, 0.025, 0.03, '#fff0bd', 0, 0.572, 1.288, { bevel: 0.006, finish: 'glow' });
  s.box(0.44, 0.03, 0.03, '#ff5546', 0, 0.6, -1.31, { bevel: 0.006, finish: 'glow' });

  // sills, bumpers and plates in pale clay
  s.box(0.92, 0.09, 0.1, '#e9edf3', 0, 0.23, 1.21, { bevel: 0.03 });
  s.box(0.92, 0.09, 0.1, '#e9edf3', 0, 0.23, -1.21, { bevel: 0.03 });
  s.box(0.3, 0.09, 0.02, '#ffffff', 0, 0.36, 1.292, { bevel: 0.01 });
  s.box(0.3, 0.09, 0.02, '#ffffff', 0, 0.38, -1.3, { bevel: 0.01 });
  for (const x of [-0.625, 0.625]) {
    // four small colours along the sill: the only trim
    FOUR.forEach((color, i) =>
      s.box(0.03, 0.045, 0.17, color, x, 0.3, 0.28 - i * 0.185, { bevel: 0 }),
    );
    // handle, seams and mirror
    const out = Math.sign(x);
    s.box(0.025, 0.03, 0.14, '#f3f5f8', out * 0.625, 0.7, -0.16, { bevel: 0.01 });
    s.box(0.012, 0.4, 0.012, '#a32a20', out * 0.627, 0.38, -0.36, { bevel: 0 });
    s.box(0.012, 0.4, 0.012, '#a32a20', out * 0.624, 0.38, 0.4, { bevel: 0 });
    s.box(0.14, 0.09, 0.09, RED, out * 0.62, 0.9, 0.44, { bevel: 0.03, finish: 'paint' });
  }

  // the rack: two rails, two bars, and the little street camera
  for (const x of [-0.38, 0.38]) {
    s.box(0.035, 0.035, 0.98, '#39424f', x, 1.47, -0.36, { bevel: 0.015, step: 2 });
    for (const z of [-0.78, 0.06]) s.box(0.035, 0.12, 0.05, '#39424f', x, 1.36, z, { bevel: 0 });
  }
  for (const z of [-0.66, -0.08]) {
    s.box(0.86, 0.03, 0.06, '#5b6472', 0, 1.495, z, { bevel: 0.013, step: 2 });
  }
  s.box(0.3, 0.05, 0.66, '#5b6472', 0, 1.515, -0.37, { bevel: 0.02, step: 2 });
  s.tube(0.04, 0.09, '#39424f', 0, 1.55, -0.37, { sides: 10 });
  s.ball(0.125, '#ffffff', 0, 1.74, -0.37);
  FOUR.forEach((color, i) => {
    const a = (i / 4) * Math.PI * 2;
    const [x, z] = [Math.sin(a) * 0.095, -0.37 + Math.cos(a) * 0.095];
    s.ball(0.053, color, x, 1.75, z, { detail: 1, finish: 'glow' });
  });

  // wheels turn, so each is its own node
  const pivots = {};
  for (const [name, x, z] of [
    ['wheel_fl', 0.5, AXLE],
    ['wheel_fr', -0.5, AXLE],
    ['wheel_bl', 0.5, -AXLE],
    ['wheel_br', -0.5, -AXLE],
  ]) {
    pivots[name] = [x, WHEEL, z];
    const out = Math.sign(x);
    const put = (g, color) => s.add(g.translate(x, WHEEL, z), color, 'clay', name);
    put(
      new TorusGeometry(WHEEL - 0.085, 0.085, 7, 20).scale(1, 1, 1.15).rotateY(Math.PI / 2),
      '#23272f',
    );
    put(new CylinderGeometry(0.175, 0.175, 0.12, 20).rotateZ(Math.PI / 2), '#3a414d');
    for (let i = 0; i < 5; i++) {
      const spoke = new CylinderGeometry(0.022, 0.034, 0.17, 6).translate(0, 0.09, 0);
      put(spoke.rotateX((i / 5) * Math.PI * 2).translate(out * 0.065, 0, 0), '#eef1f5');
    }
    put(
      new CylinderGeometry(0.045, 0.045, 0.05, 12)
        .rotateZ(Math.PI / 2)
        .translate(out * 0.075, 0, 0),
      '#ffffff',
    );
    put(
      new TorusGeometry(0.165, 0.016, 4, 20).rotateY(Math.PI / 2).translate(out * 0.06, 0, 0),
      '#eef1f5',
    );
  }
  // dark inside the wheel cuts
  for (const z of [-AXLE, AXLE]) {
    s.add(
      new CylinderGeometry(0.25, 0.25, 0.8, 14).rotateZ(Math.PI / 2).translate(0, WHEEL + 0.1, z),
      '#171b22',
    );
  }
  return { sculpt: s, options: { pivots, reach: 1, depth: 0.75 } };
}

/* ---------- landmark-christ.glb: a 9.4 x 9 plot, front to +z ---------- */

function christ() {
  const s = new Sculpt();
  const stone = '#efe2c8';
  const pale = '#fbf5e8';
  const warm = '#e2d0ae';
  const roof = '#c65f45';

  s.box(9.4, 0.1, 9, '#cfe6cf', 0, 0, 0, { bevel: 0.03, step: 1 });
  s.box(2.5, 0.04, 4.5, '#efe8d8', 0, 0.09, 2.2, { bevel: 0.015, step: 0.6 });
  s.box(7.6, 0.04, 0.7, '#efe8d8', 0, 0.09, 1.55, { bevel: 0.015, step: 0.6 });

  /** A wall with a row of arches, dark behind them */
  const arcade = (x, z, width, height, count, opening, tall) => {
    const wall = outline([
      [-width / 2, 0],
      [width / 2, 0],
      [width / 2, height],
      [-width / 2, height],
    ]);
    const pitch = width / count;
    const middles = Array.from({ length: count }, (_, i) => -width / 2 + pitch * (i + 0.5));
    middles.forEach((at) => wall.holes.push(arch(opening, tall, at, 0.07)));
    s.add(slab(wall, 0.22, { bevel: 0, curve: 6 }).translate(x, 0.1, z), stone);
    return middles.map((at) => x + at);
  };

  for (const side of [-1, 1]) {
    const x = side * 2.75;
    // two floors, with an arcade in front of the lower one
    s.box(3.3, 2.5, 1.9, stone, x, 0.1, -1.95, { step: 0.7 });
    arcade(x, -0.62, 3.3, 1.35, 4, 0.56, 1.08);
    s.box(3.42, 0.1, 0.62, pale, x, 1.45, -0.8, { bevel: 0.03, step: 1.6 });
    s.box(3.3, 0.09, 0.8, warm, x, 0.1, -0.78, { bevel: 0.02 });
    for (let i = 0; i < 4; i++) {
      const at = x - 1.2375 + i * 0.825;
      s.pane(0.4, 0.86, '#ffffff', at, 0.19, -0.99, 'window');
      // upper windows: an arched frame, a sill and a pane
      const frame = new Shape(arch(0.48, 0.78).getPoints(4));
      frame.holes.push(arch(0.34, 0.66, 0, 0.05));
      s.add(slab(frame, 0.08, { bevel: 0, curve: 4 }).translate(at, 1.66, -0.98), pale);
      s.pane(0.36, 0.7, '#ffffff', at, 1.7, -0.985, 'window');
      s.box(0.58, 0.05, 0.13, pale, at, 1.6, -0.95, { bevel: 0 });
    }
    s.box(3.5, 0.13, 2.1, pale, x, 2.58, -1.95, { bevel: 0.035, step: 1.6 });
    // a hipped tile roof
    s.add(hipRoof(3.6, 2.2, 0.85, 1.5).translate(x, 2.7, -1.95), roof);
    s.box(1.5, 0.07, 0.1, '#d97a5f', x, 3.52, -1.95, { bevel: 0.03 });
    // the outer pavilion
    s.box(0.95, 2.95, 2.25, stone, side * 4.1, 0.1, -1.95, { step: 1 });
    s.box(1.1, 0.13, 2.4, pale, side * 4.1, 3.02, -1.95, { bevel: 0.035, step: 1.6 });
    s.add(hipRoof(1.15, 2.45, 0.75, 0, 1.2).translate(side * 4.1, 3.14, -1.95), roof);
    s.pane(0.32, 1.1, '#ffffff', side * 4.1, 1.5, -0.815, 'window');
    s.pane(0.32, 0.8, '#ffffff', side * 4.1, 0.4, -0.815, 'window');

    s.tree(side * 3.7, 2.7, 1.12);
    s.tree(side * 2.35, 3.55, 0.85);
    s.box(2.1, 0.26, 0.28, '#79bd83', side * 2.7, 0.1, 0.62, { bevel: 0.1, step: 1 });
    s.tube(0.03, 0.95, '#5b6472', side * 1.5, 0.1, 2.5, { sides: 8 });
    s.ball(0.1, '#fff2c6', side * 1.5, 1.12, 2.5, { finish: 'glow', detail: 2 });
  }

  // the clock tower, narrower at each stage
  const tz = -1.75;
  s.box(2.1, 4.1, 2.1, stone, 0, 0.1, tz, { step: 0.5 });
  for (const [x, z] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    s.box(0.24, 4.15, 0.24, pale, x * 1, 0.1, tz + z, { bevel: 0.04, step: 1.4 });
  }
  s.box(2.42, 0.16, 2.42, pale, 0, 4.2, tz, { bevel: 0.05, step: 1.2 });
  s.box(2.26, 0.1, 2.26, warm, 0, 2.95, tz, { bevel: 0.03 });
  // belfry: an open arch on each side
  for (let turn = 0; turn < 4; turn++) {
    const wall = outline([
      [-0.86, 0],
      [0.86, 0],
      [0.86, 1.02],
      [-0.86, 1.02],
    ]);
    for (const x of [-0.4, 0.4]) wall.holes.push(arch(0.5, 0.82, x, 0.06));
    const g = slab(wall, 0.2, { bevel: 0, curve: 5 }).translate(0, 0, 0.76);
    s.add(g.rotateY((turn * Math.PI) / 2).translate(0, 4.36, tz), stone);
  }
  s.box(1.3, 0.9, 1.3, '#7d6650', 0, 4.36, tz, { bevel: 0.03 });
  s.box(1.96, 0.14, 1.96, pale, 0, 5.36, tz, { bevel: 0.04, step: 1.2 });
  s.add(hipRoof(2, 2, 1.25, 0).translate(0, 5.5, tz), roof);
  s.ball(0.08, '#f3c75a', 0, 6.76, tz, { detail: 2 });
  s.tube(0.018, 0.3, '#f3c75a', 0, 6.8, tz, { sides: 6 });
  // clocks on three sides: ten past ten
  for (const turn of [0, Math.PI / 2, -Math.PI / 2]) {
    const place = (g) => g.translate(0, 3.62, 0).rotateY(turn).translate(0, 0, tz);
    const face = (r, deep, z) =>
      toCreasedNormals(new CylinderGeometry(r, r, deep, 24), 0.6)
        .rotateX(Math.PI / 2)
        .translate(0, 0, z);
    s.add(place(face(0.52, 0.1, 1.07)), '#b98d4f');
    s.add(place(face(0.45, 0.12, 1.075)), '#fffdf6', 'glow');
    const hand = (long, wide, angle) =>
      slab(
        outline([
          [-wide, -0.05],
          [wide, -0.05],
          [wide * 0.5, long],
          [-wide * 0.5, long],
        ]),
        0.02,
        { bevel: 0 },
      )
        .rotateZ(-angle)
        .translate(0, 0, 1.15);
    s.add(place(hand(0.34, 0.022, Math.PI / 3)), '#2b2f36', 'glow');
    s.add(place(hand(0.23, 0.03, -Math.PI / 3 + 0.09)), '#2b2f36', 'glow');
    for (let i = 0; i < 4; i++) {
      const tick = slab(
        outline([
          [-0.012, 0.36],
          [0.012, 0.36],
          [0.012, 0.41],
          [-0.012, 0.41],
        ]),
        0.015,
        { bevel: 0 },
      );
      s.add(place(tick.rotateZ((i / 4) * Math.PI * 2).translate(0, 0, 1.142)), '#8b7a5e', 'glow');
    }
  }

  // the portico: five steps, three arches, a pediment
  for (let i = 0; i < 5; i++) {
    s.box(3 - i * 0.12, 0.09, 1.95 - i * 0.24, pale, 0, 0.1 + i * 0.085, 0.42 - i * 0.12, {
      bevel: 0.015,
      step: 3,
    });
  }
  const front = outline([
    [-1.3, 0],
    [1.3, 0],
    [1.3, 1.75],
    [-1.3, 1.75],
  ]);
  front.holes.push(
    arch(0.74, 1.46, 0, 0.08),
    arch(0.46, 1.2, -0.82, 0.08),
    arch(0.46, 1.2, 0.82, 0.08),
  );
  s.add(slab(front, 0.26, { bevel: 0.03, curve: 8 }).translate(0, 0.52, 0.52), stone);
  s.box(2.5, 1.7, 0.14, warm, 0, 0.52, -0.62, { bevel: 0.02 });
  for (const x of [-1.2, 1.2]) s.box(0.2, 1.72, 1.1, stone, x, 0.52, -0.08, { bevel: 0.03 });
  for (const x of [-0.47, 0.47, -1.17, 1.17]) {
    s.turned(
      [
        [0.12, 0],
        [0.12, 0.08],
        [0.082, 0.12],
        [0.07, 0.95],
        [0.115, 1.02],
        [0.115, 1.09],
      ],
      pale,
      x,
      0.52,
      0.72,
      { sides: 10 },
    );
  }
  s.box(2.86, 0.14, 1.5, pale, 0, 2.26, 0, { bevel: 0.035, step: 1.6 });
  s.add(
    slab(
      outline([
        [-1.42, 0],
        [1.42, 0],
        [0, 0.72],
      ]),
      1.36,
      { bevel: 0.03 },
    ).translate(0, 2.39, 0),
    stone,
  );
  s.add(
    slab(
      outline([
        [-1.08, 0.09],
        [1.08, 0.09],
        [0, 0.62],
      ]),
      0.03,
      { bevel: 0 },
    ).translate(0, 2.39, 0.69),
    warm,
  );
  s.ball(0.12, '#f3c75a', 0, 2.64, 0.7, { detail: 2 });
  // the door, lit from inside
  const door = new Shape(arch(0.62, 1.25).getPoints(7));
  s.add(slab(door, 0.06, { bevel: 0.01, curve: 7 }).translate(0, 0.52, -0.53), '#7d4f36');
  s.box(0.02, 1, 0.02, '#5d3826', 0, 0.54, -0.49, { bevel: 0.004 });

  s.person(-0.62, 2.7, YELLOW)
    .person(0.55, 3.3, BLUE)
    .person(0.92, 3.15, GREEN)
    .person(-0.2, 0.75, RED, 0.35);
  return { sculpt: s, options: { reach: 2.2, depth: 0.72 } };
}

/** Four slopes up to a ridge along x (or, with `along`, along z) */
function hipRoof(w, d, h, ridge, along = 0) {
  const [x, z] = [w / 2, d / 2];
  const [rx, rz] = [ridge / 2, along / 2];
  const eave = [
    [-x, 0, z],
    [x, 0, z],
    [x, 0, -z],
    [-x, 0, -z],
  ];
  const top = [
    [-rx, h, rz],
    [rx, h, rz],
    [rx, h, -rz],
    [-rx, h, -rz],
  ];
  const positions = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    positions.push(...eave[i], ...eave[j], ...top[j], ...eave[i], ...top[j], ...top[i]);
  }
  positions.push(...eave[0], ...eave[2], ...eave[1], ...eave[0], ...eave[3], ...eave[2]);
  return fromTriangles(positions);
}

/* ---------- landmark-mu.glb: a 9.4 x 9 plot, front to +z ---------- */

function mastersUnion() {
  const s = new Sculpt();
  const coal = '#4a5261';
  const deep = '#3a414e';
  const pale = '#f1f3f6';
  const lit = '#ffd48a';
  const [cx, cz] = [0.3, -2.1];

  s.box(9.4, 0.1, 9, '#dde2e9', 0, 0, 0, { bevel: 0.03, step: 0.9 });
  for (let i = 0; i < 5; i++)
    s.box(1.9, 0.035, 0.7, '#f4f6f9', 0, 0.09, 0.75 + i * 0.8, { bevel: 0, step: 1 });

  // the podium: a lit lobby behind glass, between charcoal walls
  s.box(6.5, 0.1, 3.7, pale, 0, 0.09, -1.8, { bevel: 0.03, step: 1.2 });
  s.box(6.3, 1.4, 1.5, deep, 0, 0.15, -2.85, { step: 0.6 });
  s.box(0.5, 1.4, 3.3, coal, -2.95, 0.15, -1.85, { step: 0.5 });
  s.box(0.5, 1.4, 3.3, coal, 2.95, 0.15, -1.85, { step: 0.5 });
  s.pane(5.4, 1.32, lit, 0, 0.18, -2.08, 'glow');
  s.box(5.4, 0.03, 1.85, '#fff0cc', 0, 1.47, -1.15, { bevel: 0.005, finish: 'glow' });
  s.box(1.3, 0.36, 0.32, '#ffffff', -1.3, 0.19, -1.5, { bevel: 0.05 });
  for (const [x, c] of [
    [-1.3, BLUE],
    [0.7, RED],
    [1.7, GREEN],
  ])
    s.person(x, -1.75, c, 0.19);
  s.pane(5.4, 1.3, '#3d4b61', 0, 0.18, -0.32, 'glass');
  for (let i = 0; i <= 6; i++)
    s.box(0.05, 1.34, 0.08, deep, -2.7 + i * 0.9, 0.17, -0.32, { bevel: 0 });
  s.box(6.75, 0.2, 3.95, coal, 0, 1.55, -1.8, { bevel: 0.05, step: 0.9 });
  s.box(6.8, 0.06, 4, YELLOW, 0, 1.52, -1.8, { bevel: 0.025, step: 2 });
  // a canopy over the door
  s.box(1.9, 0.09, 1.1, coal, 0, 1.2, 0.2, { bevel: 0.03 });
  s.box(1.94, 0.035, 1.14, YELLOW, 0, 1.18, 0.2, { bevel: 0.012 });
  for (const x of [-0.8, 0.8]) s.tube(0.035, 1.08, deep, x, 0.12, 0.62, { sides: 8 });
  for (const x of [-0.46, 0.46]) s.box(0.04, 0.95, 0.05, YELLOW, x, 0.18, -0.27, { bevel: 0.01 });

  // the tower: floors of warm light inside a glass skin
  const floors = 7;
  const tall = 0.68;
  const [w, d] = [3.1, 2.6];
  const base = 1.75;
  for (let f = 0; f <= floors; f++) {
    const y = base + f * tall;
    s.box(w + 0.02, 0.09, d + 0.02, pale, cx, y - 0.045, cz, { bevel: 0, step: 1 });
    if (f === floors) break;
    s.box(w - 0.06, 0.02, d - 0.06, '#f3c883', cx, y + 0.04, cz, {
      bevel: 0,
      step: 4,
      finish: 'glow',
    });
    // the core, and a few desks and people, different on every floor
    s.box(w - 0.9, tall - 0.1, 0.5, '#ffdf9f', cx, y + 0.045, cz - 0.7, {
      bevel: 0,
      step: 4,
      finish: 'glow',
    });
    for (let i = 0; i < 4; i++) {
      const at = cx - 1.1 + i * 0.72 + ((f * 7 + i * 3) % 5) * 0.03;
      const z = cz + 0.55 + ((f + i) % 2) * 0.32;
      s.box(0.44, 0.13, 0.2, '#fff8ea', at, y + 0.055, z, { bevel: 0 });
      if ((f * 3 + i * 5) % 4 === 0) continue;
      const color = [...FOUR, '#5f6368'][(f * 2 + i * 3) % 5];
      s.tube(0.055, 0.24, color, at + 0.05, y + 0.055, z - 0.2, { top: 0.03, sides: 6 });
      s.ball(0.058, '#e2b08c', at + 0.05, y + 0.34, z - 0.2, { detail: 0 });
    }
  }
  const height = floors * tall;
  const skin = { finish: 'glass' };
  s.box(w + 0.1, height - 0.06, d + 0.1, '#3a4a63', cx, base + 0.02, cz, {
    bevel: 0.05,
    step: 3,
    ...skin,
  });
  // charcoal fins
  for (let i = 0; i <= 6; i++) {
    const x = cx - w / 2 + (i * w) / 6;
    s.box(0.07, height, 0.16, coal, x, base, cz + d / 2 + 0.08, { bevel: 0.018, step: 1.7 });
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 4; i++) {
      const z = cz - d / 2 + (i * d) / 4;
      s.box(0.16, height, 0.07, coal, cx + side * (w / 2 + 0.08), base, z, { bevel: 0, step: 1.2 });
    }
  }
  s.box(w + 0.2, height, 0.16, deep, cx, base, cz - d / 2 - 0.08, { step: 1.4 });
  // the service tower beside it, with one yellow edge
  s.box(0.62, height + 0.75, 2.3, coal, cx - w / 2 - 0.48, base - 0.1, cz - 0.1, { step: 0.55 });
  s.box(0.09, height + 0.75, 0.12, YELLOW, cx - w / 2 - 0.48, base - 0.1, cz + 1.08, {
    bevel: 0.025,
  });
  for (let f = 0; f < floors; f++) {
    s.box(0.3, 0.055, 0.03, lit, cx - w / 2 - 0.48, base + 0.36 + f * tall, cz + 1.055, {
      bevel: 0,
      finish: 'glow',
    });
  }
  // the roof: a frame, a garden and plant
  const top = base + height;
  s.box(w + 0.34, 0.12, d + 0.4, coal, cx, top - 0.01, cz, { bevel: 0.04 });
  s.box(w + 0.38, 0.045, d + 0.44, YELLOW, cx, top + 0.02, cz, { bevel: 0.018, step: 2 });
  s.box(w - 0.3, 0.06, d - 0.3, '#8fcf9b', cx, top + 0.1, cz, { bevel: 0.02 });
  s.box(1, 0.36, 0.8, '#c3cad4', cx - 0.75, top + 0.14, cz - 0.6, { bevel: 0.04 });
  s.tube(0.17, 0.05, '#5b6472', cx - 0.95, top + 0.5, cz - 0.6, { sides: 14 });
  s.tube(0.17, 0.05, '#5b6472', cx - 0.52, top + 0.5, cz - 0.6, { sides: 14 });
  for (const [x, z, r] of [
    [0.5, 0.5, 0.24],
    [0.95, 0.2, 0.3],
    [0.3, -0.5, 0.26],
    [-0.6, 0.6, 0.22],
  ]) {
    s.ball(r, '#6cb87a', cx + x, top + 0.14 + r * 0.7, cz + z, { squash: 0.85, detail: 1 });
  }

  s.tree(-3.5, 2.3, 1.08).tree(3.5, 2.3, 1.08).tree(-3.9, 0.7, 0.8).tree(3.95, 0.6, 0.8);
  for (const side of [-1, 1]) {
    s.box(1.7, 0.2, 0.5, '#f4f6f9', side * 2.3, 0.1, 3.4, { bevel: 0.05 });
    s.box(1.5, 0.16, 0.32, '#79bd83', side * 2.3, 0.26, 3.4, { bevel: 0.07 });
    s.box(0.12, 0.42, 0.12, coal, side * 1.35, 0.1, 1.6, { bevel: 0.02 });
    s.box(0.13, 0.05, 0.13, lit, side * 1.35, 0.44, 1.6, { bevel: 0.01, finish: 'glow' });
  }
  s.person(-0.5, 2.2, BLUE)
    .person(0.4, 2.6, RED)
    .person(1.7, 2.9, GREEN)
    .person(-1.9, 1.4, '#5f6368');
  return { sculpt: s, options: { reach: 2, depth: 0.6 } };
}

/* ---------- out ---------- */

// GLTFExporter was written for the browser
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
  async readAsDataURL(blob) {
    const text = Buffer.from(await blob.arrayBuffer()).toString('base64');
    this.result = `data:${blob.type};base64,${text}`;
    this.onloadend?.();
  }
};

const [tool, only] = process.argv.slice(2);
if (!tool) {
  console.error('Usage: node scripts/assets/models.mjs <path to gltf-transform> [name]');
  process.exit(1);
}
const target = path.resolve(import.meta.dirname, '../../public/models');
await mkdir(target, { recursive: true });
const work = await mkdtemp(path.join(tmpdir(), 'models-'));

const MODELS = { car, 'landmark-christ': christ, 'landmark-mu': mastersUnion };
for (const [name, make] of Object.entries(MODELS)) {
  if (only && only !== name) continue;
  const { sculpt, options } = make();
  const triangles = sculpt.triangles();
  const scene = new Scene();
  scene.name = name;
  scene.add(...sculpt.build(options).children);
  const raw = path.join(work, `${name}.glb`);
  const file = path.join(target, `${name}.glb`);
  await writeFile(raw, Buffer.from(await new GLTFExporter().parseAsync(scene, { binary: true })));
  // "draco" only, not "optimize": that would join the wheels to the body
  execFileSync(tool, ['draco', raw, file, '--method', 'edgebreaker', '--quantize-color', '10']);
  const kb = ((await stat(file)).size / 1000).toFixed(0);
  console.log(`${name}.glb  ${triangles} triangles  ${kb} KB`);
}
await rm(work, { recursive: true });
