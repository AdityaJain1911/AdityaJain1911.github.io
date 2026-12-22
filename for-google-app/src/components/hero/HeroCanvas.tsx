'use client';

import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { BeadScene } from './BeadScene';
import type { BeadSceneProps } from './BeadScene';

interface HeroCanvasProps extends BeadSceneProps {
  /** False pauses the loop, for example once the map has covered the stage */
  running: boolean;
  /** The GPU gave up: show the page without 3D */
  onLost: () => void;
}

export default function HeroCanvas({ running, onLost, ...scene }: HeroCanvasProps) {
  const [slow, setSlow] = useState(false);

  return (
    <Canvas
      aria-hidden
      dpr={slow ? 1 : [1, 1.5]}
      gl={{ powerPreference: 'high-performance', antialias: true }}
      // measured when the box changes, not when the page scrolls: by default a scroll holds the
      // first measurement back until it pauses, and until then nothing is drawn
      resize={{ scroll: false, debounce: 0 }}
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: 36, position: [0, 0, 10], near: 0.1, far: 90 }}
      flat
      linear
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        // unmounting also loses the context, on purpose: only report a live canvas
        canvas.addEventListener('webglcontextlost', () => canvas.isConnected && onLost());
      }}
    >
      {/* slow graphics draw fewer pixels */}
      <PerformanceMonitor onDecline={() => setSlow(true)} />
      <BeadScene {...scene} />
    </Canvas>
  );
}
