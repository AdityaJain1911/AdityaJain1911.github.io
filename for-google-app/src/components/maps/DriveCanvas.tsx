'use client';

import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { webglFailed } from '@/lib/sceneFlags';
import { DriveScene } from './DriveScene';
import type { DriveSceneProps } from './DriveScene';
import { engine } from './sound';
import { FOV } from './World';

interface DriveCanvasProps extends DriveSceneProps {
  /** False pauses the loop: off screen, once the first frames are drawn */
  running: boolean;
}

export default function DriveCanvas({ running, ...scene }: DriveCanvasProps) {
  const [slow, setSlow] = useState(false);

  // the loop drives the engine's hum, so a paused one has to end it
  useEffect(() => {
    if (!running) engine(0);
  }, [running]);

  return (
    <Canvas
      aria-hidden
      dpr={slow ? 1 : [1, 1.5]}
      gl={{ powerPreference: 'high-performance', antialias: true }}
      // measured when the box changes, not when the page scrolls: by default a scroll holds the
      // first measurement back until it pauses, and until then nothing is drawn
      resize={{ scroll: false, debounce: 0 }}
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: FOV, near: 1, far: 900 }}
      flat
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        // unmounting also loses the context, on purpose: only report a live canvas
        canvas.addEventListener(
          'webglcontextlost',
          () => canvas.isConnected && webglFailed.set(true),
        );
      }}
    >
      {/* slow graphics draw fewer pixels */}
      <PerformanceMonitor onDecline={() => setSlow(true)} />
      <DriveScene {...scene} />
    </Canvas>
  );
}
