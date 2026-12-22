import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Points,
  PointsMaterial,
} from 'three';
import type { Vector3 } from 'three';
import { softPatch } from './textures';

interface Light {
  /** When it was lit, from performance.now() */
  at: number;
  x: number;
  z: number;
  top: number;
  phase: number;
}

const MOST = 40;
const RISE_MS = 7000;

// kept outside the scene, so the lights stay for the whole visit even when it unmounts
const lights: Light[] = [];

/** A lantern goes up over the last stop. Returns how many are up there. */
export function leaveLight(): number {
  if (lights.length >= MOST) lights.shift();
  const angle = Math.random() * Math.PI * 2;
  // round the building, not through it
  const away = 6 + Math.random() * 4.5;
  lights.push({
    at: performance.now(),
    x: Math.cos(angle) * away,
    z: Math.sin(angle) * away,
    top: 8 + Math.random() * 11,
    phase: Math.random() * Math.PI * 2,
  });
  return lights.length;
}

/** Draws every light left so far. */
export class Lanterns {
  readonly group = new Group();
  private paper = new InstancedMesh(
    new CylinderGeometry(0.36, 0.24, 0.72, 8),
    new MeshBasicMaterial({ color: '#FFB15C', fog: false }),
    MOST,
  );
  private places = new Float32Array(MOST * 3).fill(-999);
  private glow: Points<BufferGeometry, PointsMaterial>;
  private pose = new Object3D();

  constructor(spot: Vector3) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(this.places, 3));
    this.glow = new Points(
      geometry,
      new PointsMaterial({
        size: 3.2,
        map: softPatch(true),
        color: '#FF9A3C',
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        fog: false,
      }),
    );
    // they move without telling three.js how far, so it must not guess they are off screen
    this.paper.frustumCulled = false;
    this.glow.frustumCulled = false;
    this.group.position.copy(spot);
    this.group.add(this.paper, this.glow);
  }

  /** still: they hang where they would end up */
  update(time: number, night: number, still: boolean) {
    this.group.visible = lights.length > 0;
    if (!lights.length) return;
    const now = performance.now();
    this.paper.count = lights.length;
    lights.forEach(({ at, x, z, top, phase }, i) => {
      const risen = still ? 1 : 1 - (1 - Math.min(1, (now - at) / RISE_MS)) ** 3;
      this.pose.position.set(
        x + Math.sin(time * 0.5 + phase) * 0.35 * risen,
        0.8 + (top - 0.8) * risen + Math.sin(time * 0.8 + phase) * 0.25 * risen,
        z,
      );
      this.pose.rotation.y = phase;
      this.pose.updateMatrix();
      this.paper.setMatrixAt(i, this.pose.matrix);
      this.pose.position.toArray(this.places, i * 3);
    });
    this.paper.instanceMatrix.needsUpdate = true;
    this.glow.geometry.attributes.position.needsUpdate = true;
    this.glow.material.opacity = 0.3 + 0.6 * night;
  }
}
