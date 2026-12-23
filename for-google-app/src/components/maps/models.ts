/**
 * Optional 3D models. Drop any of these into public/models/ and the next build uses it
 * instead of the drawn one; nothing else needs to change.
 *
 * The buildings stand on the same 9.4 x 9 plot as the drawn ones, so size 9.4 is life size.
 * The Google building at the last stop has no slot: it is animated, see googleTower.ts.
 * scripts/assets/models.mjs makes the car, CHRIST and Masters' Union; the rest are made in
 * Blender by scripts/assets/blender/stops.py.
 *
 * Conventions: y up, front facing +z, any size (it is scaled to fit and set on the
 * ground). Draco compression is supported, with the decoder served from public/draco/.
 */
export const MODELS = [
  { file: 'car.glb', slot: 'car', size: 2.6 },
  { file: 'landmark-christ.glb', slot: 0, size: 9.4 },
  { file: 'landmark-ataraxia.glb', slot: 1, size: 9.4 },
  { file: 'landmark-agrasar.glb', slot: 2, size: 9.4 },
  { file: 'landmark-lumax.glb', slot: 3, size: 9.4 },
  { file: 'landmark-fusion.glb', slot: 4, size: 9.4 },
  { file: 'landmark-mu.glb', slot: 5, size: 9.4 },
] as const;

export type ModelFile = (typeof MODELS)[number]['file'];

// next/link and next/image add the basePath; a loader doesn't
const BASE = '/for/google';
export const modelUrl = (file: ModelFile) => `${BASE}/models/${file}`;
export const DRACO_PATH = `${BASE}/draco/`;
