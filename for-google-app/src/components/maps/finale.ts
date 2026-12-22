import { Vector3 } from 'three';
import { STOPS_3D } from './route';

/**
 * The arrival at the last stop, in seconds after the car pulls up. The page (captions, card,
 * lost signal) and the 3D scene (building, fireworks, camera) both read it, so they agree.
 */
export const FINALE = {
  /** Night falls from 0; then the floors go up */
  build: [1, 3.8],
  /** One caption after the other */
  lines: [3.8, 5],
  fireworks: 6.4,
  /** The captions leave and the stop's card comes in */
  card: 7.8,
  /** The finished picture has held for a good three seconds: the signal goes */
  end: 11.8,
} as const;

/** How much of the building stands before he gets there, and after. It is a hope, so never 1 */
export const BUILT = [0.35, 0.62] as const;

const { plot, right, tangent } = STOPS_3D[STOPS_3D.length - 1];
const front = right.clone().negate();

/** A point around the last plot: angle 0 is straight across the road from it */
export const around = (angle: number, reach: number) =>
  plot
    .clone()
    .addScaledVector(front, Math.cos(angle) * reach)
    .addScaledVector(tangent, Math.sin(angle) * reach);

/** Where the camera is on its slow circle. It starts and turns gently, however long one stays. */
export const swing = (seconds: number) =>
  -0.36 + 0.36 * (1 - Math.cos(Math.max(0, seconds) * 0.15));

/** How far a spot is in front of the building (negative: behind it), and to the side */
export function fromBuilding(at: Vector3) {
  const away = new Vector3().subVectors(at, plot);
  return { ahead: away.dot(front), aside: Math.abs(away.dot(tangent)) };
}
