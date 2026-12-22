import { CatmullRomCurve3, Vector3 } from 'three';
import { STOP_COUNT } from './driveState';
import { MAP_HEIGHT, MAP_WIDTH, STOP_POINTS } from './mapLayout';
import type { Point } from './mapLayout';

/** One 3D unit is ten map units; the middle of the map is the origin, south is +z. */
export const UNIT = 10;
export const toWorld = ([x, y]: Point, height = 0) =>
  new Vector3((x - MAP_WIDTH / 2) / UNIT, height, (y - MAP_HEIGHT / 2) / UNIT);

const PER_LEG = 100;

export const curve = new CatmullRomCurve3(
  STOP_POINTS.map((p) => toWorld(p)),
  false,
  'catmullrom',
);
curve.arcLengthDivisions = PER_LEG * (STOP_COUNT - 1);

/** How far along the road each stop is, as the u of getPointAt() */
const STOP_U = (() => {
  const lengths = curve.getLengths();
  return STOP_POINTS.map((_, i) => lengths[i * PER_LEG] / lengths[lengths.length - 1]);
})();

/** From a position counted in stops (2.5) to the u of getPointAt() */
export function toU(stop: number): number {
  const i = Math.min(Math.floor(stop), STOP_COUNT - 2);
  return STOP_U[i] + (STOP_U[i + 1] - STOP_U[i]) * (stop - i);
}

/** To the right of someone driving that way */
export const rightOf = (tangent: Vector3) => new Vector3(-tangent.z, 0, tangent.x);

/** How far from the road the landmarks stand */
const SETBACK = 7.6;

/** Each stop: its place on the road, the direction of travel, and its landmark's plot. */
export const STOPS_3D = STOP_POINTS.map((_, i) => {
  const at = curve.getPointAt(STOP_U[i]);
  const tangent = curve.getTangentAt(STOP_U[i]);
  const right = rightOf(tangent);
  return {
    at,
    tangent,
    right,
    plot: at.clone().addScaledVector(right, SETBACK),
    /** Turns a landmark's front (+z) to the road */
    facing: Math.atan2(-right.x, -right.z),
  };
});
