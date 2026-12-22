import {
  AdditiveBlending,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
} from 'three';
import type { BufferGeometry, Object3D, Texture, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit } from './Kit';
import { headlightBeams } from './life';
import { softPatch } from './textures';
import type { Finishes } from './Kit';

const WHEEL = 0.25;

/** A side view, front to the right, pushed out to a width and turned to face +z. */
function sideView(points: readonly (readonly [number, number])[], width: number, bevel: number) {
  const shape = new Shape();
  points.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
  shape.closePath();
  return new ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
  })
    .translate(0, 0, -(width / 2 - bevel))
    .rotateY(-Math.PI / 2);
}

/** A little red map car with a street camera on its roof. About 2.6 long, facing +z. */
export class Car {
  readonly group = new Group();
  /** What leans and hops: the drawn car, or the car.glb that stands in for it */
  readonly body = new Group();
  /** The part a car.glb replaces */
  readonly model: Group;
  private drawnWheels: Object3D[] = [];
  private wheels = this.drawnWheels;
  private pool: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private beams: Mesh<BufferGeometry, MeshBasicMaterial>;

  constructor(finishes: Finishes, soft: Texture) {
    const kit = new Kit();
    const red = '#EA4335';
    kit.add(
      sideView(
        [
          [-1.2, 0.3],
          [1.18, 0.3],
          [1.24, 0.5],
          [1.14, 0.7],
          [0.52, 0.8],
          [-1.16, 0.84],
          [-1.24, 0.6],
        ],
        1.16,
        0.07,
      ),
      red,
    );
    const cabin = [
      [-1.04, 0.84],
      [0.6, 0.82],
      [0.16, 1.24],
      [-0.86, 1.26],
    ] as const;
    kit.add(sideView(cabin, 1.02, 0.05), '#26303f');
    kit.box(0.98, 0.07, 1.02, '#ffffff', 0, 1.29, -0.35);
    for (const x of [-0.5, 0.5]) kit.box(0.05, 0.42, 0.09, red, x, 0.87, -0.32);
    kit
      .box(1.08, 0.12, 0.08, '#eef1f5', 0, 0.3, 1.27)
      .box(1.08, 0.12, 0.08, '#eef1f5', 0, 0.3, -1.28);
    for (const side of [-1, 1]) {
      kit.box(0.24, 0.13, 0.06, '#fff4cc', side * 0.4, 0.54, 1.27, 'glow');
      kit.box(0.24, 0.12, 0.06, '#ff5b4a', side * 0.42, 0.62, -1.28, 'glow');
      kit.box(0.12, 0.09, 0.07, red, side * 0.64, 0.86, 0.42);
    }
    // the street camera
    kit.tube(0.045, 0.4, '#5b6472', 0, 1.35, -0.4, { sides: 6 });
    kit.ball(0.19, '#ffffff', 0, 1.86, -0.4);
    ['#4285F4', '#FBBC05', '#34A853', '#EA4335'].forEach((color, i) => {
      const a = (i / 4) * Math.PI * 2;
      kit.ball(0.075, color, Math.sin(a) * 0.15, 1.87, -0.4 + Math.cos(a) * 0.15, 'glow');
    });
    this.model = kit.build(finishes);

    const wheel = new Kit()
      .add(new CylinderGeometry(WHEEL, WHEEL, 0.2, 14).rotateZ(Math.PI / 2), '#23262d')
      .add(new CylinderGeometry(0.13, 0.13, 0.22, 5).rotateZ(Math.PI / 2), '#d6dce5')
      .build(finishes).children[0] as Mesh;
    for (const x of [-0.53, 0.53]) {
      for (const z of [-0.76, 0.76]) {
        const mesh = new Mesh(wheel.geometry, wheel.material);
        mesh.position.set(x, WHEEL, z);
        this.drawnWheels.push(mesh);
        this.model.add(mesh);
      }
    }

    const flat = (w: number, d: number) => new PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    const shade = { map: soft, transparent: true, depthWrite: false } as const;
    const shadow = new Mesh(
      flat(1.75, 3.2),
      new MeshBasicMaterial({ ...shade, color: '#0b1524', opacity: 0.42 }),
    );
    shadow.position.set(0.08, 0.03, 0);
    shadow.renderOrder = 2;
    this.pool = new Mesh(
      flat(4.6, 7.5),
      new MeshBasicMaterial({
        ...shade,
        map: softPatch(true),
        color: '#ffe2a0',
        opacity: 0,
        blending: AdditiveBlending,
      }),
    );
    this.pool.position.set(0, 0.04, 4.2);
    this.pool.renderOrder = 3;
    this.beams = new Mesh(
      mergeGeometries(headlightBeams(5.5, 0.95, 0.4, 0.58, 1.28)),
      new MeshBasicMaterial({
        vertexColors: true,
        color: '#ffe9b8',
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        opacity: 0,
      }),
    );
    this.beams.renderOrder = 3;
    this.body.add(this.model);
    this.group.add(shadow, this.pool, this.beams, this.body);
  }

  /** Turns these wheels instead of the drawn ones. Returns a way back. */
  rollOn(wheels: Object3D[]) {
    if (wheels.length) this.wheels = wheels;
    return () => {
      this.wheels = this.drawnWheels;
    };
  }

  /** travelled: how far the car moved this frame, for the wheels */
  place(at: Vector3, tangent: Vector3, travelled: number, lean: number, night: number, hop = 0) {
    this.group.position.copy(at);
    this.body.position.y = hop;
    this.group.rotation.set(0, Math.atan2(tangent.x, tangent.z), 0);
    this.body.rotation.z = lean;
    this.wheels.forEach((wheel) => (wheel.rotation.x += travelled / WHEEL));
    this.pool.material.opacity = night * 0.42;
    this.beams.material.opacity = night * 0.3;
    this.pool.visible = this.beams.visible = night > 0.01;
  }
}
