'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group, PerspectiveCamera } from 'three';
import { useIsDark } from '@/lib/theme';
import { driveState } from './driveState';
import { GlbModel, ModelBoundary } from './GlbModel';
import { MODELS, modelUrl } from './models';
import type { ModelFile } from './models';
import { World } from './World';

export interface DriveSceneProps {
  /** The page font's resolved family, for the names on the map */
  family: string;
  /** The .glb files that exist; everything else is drawn */
  models: readonly ModelFile[];
  /** Fraction of the width to push the scene right, to make room for the card */
  aside: number;
  /** Phones: a lighter city */
  lite: boolean;
  /** Reduced motion: finished pictures instead of a drive */
  still: boolean;
  /** True once the first frames are drawn, false again when the scene leaves */
  onReady: (ready: boolean) => void;
}

export function DriveScene({ family, models, aside, lite, still, onReady }: DriveSceneProps) {
  const { gl, scene, camera } = useThree();
  const dark = useIsDark();
  const frames = useRef(0);
  const world = useMemo(() => new World({ family, lite, still }), [family, lite, still]);

  const dressers = useMemo(() => {
    const dress = MODELS.map(({ file, slot }) => [file, (m: Group) => world.dress(slot, m)]);
    return Object.fromEntries(dress) as Record<ModelFile, (model: Group) => () => void>;
  }, [world]);

  useEffect(() => {
    world.enter(scene);
    // what is hidden for now too: compiled later, it would stop the drive for a moment
    gl.compile(scene, camera);
    return () => {
      scene.fog = null;
      scene.background = null;
      world.dispose();
    };
  }, [world, scene, gl, camera]);

  // the drawing buffer is only readable right after drawing, so draw one on request
  useEffect(() => {
    const view = camera as PerspectiveCamera;
    driveState.snapshot = () => {
      const pushed = view.view?.enabled;
      if (pushed) view.clearViewOffset();
      gl.render(scene, camera);
      return gl.domElement;
    };
    return () => {
      driveState.snapshot = null;
    };
  }, [gl, scene, camera]);

  useFrame(({ clock, size, gl: { domElement } }, delta) => {
    world.update({
      camera: camera as PerspectiveCamera,
      width: size.width,
      height: size.height,
      time: clock.elapsedTime,
      dt: Math.min(delta, 0.1),
      dark,
      aside,
      pixels: domElement.height,
    });
    if (++frames.current === 3) onReady(true);
  });

  useEffect(() => () => onReady(false), [onReady]);

  return (
    <>
      <primitive object={world.group} dispose={null} />
      {MODELS.filter(({ file }) => models.includes(file)).map(({ file, slot, size }) => (
        <ModelBoundary key={file}>
          <Suspense fallback={null}>
            <GlbModel
              url={modelUrl(file)}
              size={size}
              slot={world.slot(slot)}
              replaces={slot === 'car' ? world.car.model : world.landmarks[slot].model}
              dress={dressers[file]}
            />
          </Suspense>
        </ModelBoundary>
      ))}
    </>
  );
}
