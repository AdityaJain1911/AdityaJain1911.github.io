import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  RingGeometry,
} from 'three';
import { STOPS } from '@/data/portfolioData';
import { Kit } from './Kit';
import type { Finishes } from './Kit';
import { STOPS_3D } from './route';

const LASTS = 1.5;

/** The small welcome at a stop: a flag springs up, a ring runs out, the building bounces. */
export class Arrival {
  readonly group = new Group();
  private flag = new Group();
  private cloth: Mesh<BufferGeometry, MeshBasicMaterial>;
  private ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private stop = -1;
  private since = 0;
  private up = 0;

  constructor(finishes: Finishes) {
    const pole = new Kit()
      .tube(0.035, 2.1, '#8b95a5', 0, 0, 0, { sides: 6 })
      .ball(0.075, '#ffffff', 0, 2.14, 0)
      .build(finishes);
    // four strips, so the cloth can wave
    const strips = 5;
    const points: number[] = [];
    for (let i = 0; i < strips; i++) {
      const [a, b] = [i / strips, (i + 1) / strips];
      const edge = (k: number, end: number) => [k * 1.05, 2.02 - 0.29 + end * 0.29 * (1 - k), 0];
      points.push(...edge(a, 1), ...edge(a, -1), ...edge(b, 1));
      points.push(...edge(b, 1), ...edge(a, -1), ...edge(b, -1));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    this.cloth = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }));
    this.flag.add(pole, this.cloth);

    this.ring = new Mesh(
      new RingGeometry(0.86, 1, 56).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({ transparent: true, depthWrite: false }),
    );
    this.ring.renderOrder = 3;
    this.group.add(this.flag, this.ring);
    this.group.visible = false;
  }

  /**
   * at: the stop the car is parked at, or -1. Returns how far its landmark is stretched
   * upwards right now, around 0.
   */
  update(at: number, time: number, dt: number, night: number): number {
    if (at >= 0 && at !== this.stop) {
      this.stop = at;
      this.since = 0;
      this.up = 0;
      const { at: spot, right, tangent } = STOPS_3D[at];
      this.group.position.copy(spot);
      // on the landmark's side, a little ahead of the car
      this.flag.position.copy(right).multiplyScalar(2.05).addScaledVector(tangent, 2.1);
      this.flag.rotation.y = Math.atan2(-right.x, -right.z) + 0.35;
      this.cloth.material.color = new Color(STOPS[at].c);
      this.ring.material.color = new Color(STOPS[at].c);
      this.ring.material.blending = night > 0.5 ? AdditiveBlending : NormalBlending;
    }
    this.since += dt;
    this.up += ((at >= 0 ? 1 : 0) - this.up) * (1 - Math.exp(-dt * 7));
    if (at < 0 && this.up < 0.02) this.stop = -1;
    this.group.visible = this.stop >= 0;
    if (!this.group.visible) return 0;

    const t = this.since;
    const spring = Math.exp(-3.6 * t) * Math.sin(t * 11);
    this.flag.scale.set(1, Math.max(0.01, this.up * (1 + spring * 0.5)), 1);
    const { position } = this.cloth.geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      position.setZ(i, Math.sin(time * 6 - x * 5) * 0.13 * x);
    }
    position.needsUpdate = true;

    const k = Math.min(1, t / LASTS);
    this.ring.visible = k < 1;
    const out = 1 - (1 - k) ** 3;
    this.ring.scale.setScalar(1.6 + out * 5);
    this.ring.position.y = 0.07;
    this.ring.material.opacity = (1 - k) * 0.9;
    return spring * 0.11;
  }
  /** The stop it is playing at */
  get at() {
    return this.stop;
  }
}
