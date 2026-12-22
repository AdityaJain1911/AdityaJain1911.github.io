import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { growing } from './city';
import type { CityUniforms } from './city';
import { Kit } from './Kit';
import type { Finishes } from './Kit';
import { STOPS_3D, curve, rightOf } from './route';
import { softPatch } from './textures';

const UP = new Vector3(0, 1, 0);
const EVERY = 4.4;
const HEAD = 2.02;

/** Lamp posts along his road. The light is painted: a cone and a pool, no real lamps. */
export class Streetlights {
  readonly group = new Group();
  readonly bulbs: Color;
  private cones: MeshBasicMaterial;
  private pools: MeshBasicMaterial;

  constructor(uniforms: CityUniforms, finishes: Finishes) {
    const count = Math.floor(curve.getLength() / EVERY);
    const spots: Matrix4[] = [];
    for (let i = 0; i <= count; i++) {
      const u = i / count;
      const at = curve.getPointAt(u);
      const side = i % 2 ? 1 : -1;
      // not in front of a landmark, nor of the parked car
      if (STOPS_3D.some((s) => s.at.distanceTo(at) < (side > 0 ? 5 : 3.6))) continue;
      const right = rightOf(curve.getTangentAt(u));
      const turn = new Quaternion().setFromAxisAngle(
        UP,
        Math.atan2(-right.x * side, -right.z * side),
      );
      at.addScaledVector(right, side * 1.95);
      spots.push(new Matrix4().compose(at, turn, new Vector3(1, 1, 1)));
    }

    // built facing +z, over the road
    const post = new Kit()
      .tube(0.045, 2.1, '#59616e', 0, 0, 0, { sides: 6 })
      .box(0.05, 0.05, 0.6, '#59616e', 0, 2.08, 0.27)
      .build(finishes).children[0] as Mesh;
    const bulb = new Kit().box(0.15, 0.05, 0.3, '#ffffff', 0, HEAD, 0.5, 'glow').build(finishes)
      .children[0] as Mesh;
    const cone = new ConeGeometry(0.95, HEAD, 14, 1, true).translate(0, HEAD / 2, 0.5);
    const { position } = cone.attributes;
    const shade = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) shade.fill(position.getY(i) / HEAD, i * 3, i * 3 + 3);
    cone.setAttribute('color', new BufferAttribute(shade, 3));

    const bulbLook = new MeshBasicMaterial();
    const light = {
      color: '#ffd48a',
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      opacity: 0,
    } as const;
    this.bulbs = bulbLook.color;
    this.cones = new MeshBasicMaterial({ ...light, vertexColors: true });
    this.pools = new MeshBasicMaterial({ ...light, map: softPatch(true) });

    const pool = new PlaneGeometry(4, 4).rotateX(-Math.PI / 2).translate(0, 0.04, 0.6);
    for (const [geometry, material] of [
      [post.geometry, new MeshLambertMaterial({ vertexColors: true })],
      [bulb.geometry, bulbLook],
      [cone, this.cones],
      [pool, this.pools],
    ] as const) {
      const mesh = new InstancedMesh(geometry, growing(material, uniforms), spots.length);
      spots.forEach((spot, i) => mesh.setMatrixAt(i, spot));
      mesh.frustumCulled = false;
      if (material === this.pools) mesh.renderOrder = 2;
      if (material === this.cones) mesh.renderOrder = 3;
      this.group.add(mesh);
    }
  }

  update(night: number) {
    this.cones.opacity = night * 0.2;
    this.pools.opacity = night * 0.5;
    this.cones.visible = this.pools.visible = night > 0.01;
  }
}
