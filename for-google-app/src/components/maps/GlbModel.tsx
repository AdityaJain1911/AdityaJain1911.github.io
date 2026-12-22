'use client';

import { Component, useEffect, useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Box3, Group, Vector3 } from 'three';
import type { Mesh, Object3D } from 'three';
import { DRACO_PATH } from './models';
import { disposeTree } from './World';

interface GlbModelProps {
  url: string;
  /** The longer side of its footprint, in world units */
  size: number;
  /** Where it goes */
  slot: Object3D;
  /** The drawn model it stands in for */
  replaces: Object3D;
  /** Gives it the city's materials, and returns a way to let it go. Must be stable. */
  dress: (scene: Group) => () => void;
}

/** Swaps a drawn model for a .glb once it has loaded. Until then the drawn one stays. */
export function GlbModel({ url, size, slot, replaces, dress }: GlbModelProps) {
  const { scene } = useGLTF(url, DRACO_PATH);

  const { gl, camera, scene: world } = useThree();

  useLayoutEffect(() => {
    const undress = dress(scene);
    const restore = swap(slot, replaces, scene, size);
    // ready before it is first seen, like everything else in the drive
    gl.compile(world, camera);
    return () => {
      restore();
      undress();
    };
  }, [scene, size, slot, replaces, dress, gl, camera, world]);

  useEffect(() => keep(url, scene), [scene, url]);

  return null;
}

const leaving = new Map<string, number>();

/**
 * useGLTF keeps every file it loads, so the drive gives the memory back when it leaves.
 * A moment later, because in development React unmounts and remounts everything once.
 */
function keep(url: string, scene: Group) {
  window.clearTimeout(leaving.get(url));
  return () => {
    const release = () => {
      disposeTree(scene);
      useGLTF.clear(url);
    };
    leaving.set(url, window.setTimeout(release));
  };
}

function swap(slot: Object3D, drawn: Object3D, scene: Group, size: number) {
  const holder = fit(scene, size);
  slot.add(holder);
  drawn.visible = false;
  return () => {
    holder.remove(scene);
    slot.remove(holder);
    drawn.visible = true;
  };
}

/** Scaled to the footprint, centred, standing on the ground, and casting no shadows. */
function fit(scene: Group, size: number): Group {
  const box = new Box3().setFromObject(scene);
  const extent = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  const scale = size / (Math.max(extent.x, extent.z) || 1);
  scene.traverse((object) => {
    (object as Mesh).castShadow = false;
    (object as Mesh).receiveShadow = false;
  });
  const holder = new Group().add(scene);
  holder.scale.setScalar(scale);
  holder.position.set(-middle.x * scale, -box.min.y * scale, -middle.z * scale);
  return holder;
}

/** A missing or broken file leaves the drawn model in place. */
export class ModelBoundary extends Component<{ children: ReactNode }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}
