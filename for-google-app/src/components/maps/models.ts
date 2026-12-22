/**
 * Optional 3D models. Drop any of these into public/models/ and the next build uses it
 * instead of the drawn one; nothing else needs to change.
 *
 * Conventions: y up, front facing +z, any size (it is scaled to fit and set on the
 * ground). Draco compression is supported, with the decoder served from public/draco/.
 */
export const MODELS = [
  { file: 'car.glb', slot: 'car', size: 2.6 },
  { file: 'landmark-christ.glb', slot: 0, size: 8.4 },
  { file: 'landmark-mu.glb', slot: 5, size: 7.6 },
  { file: 'landmark-google.glb', slot: 6, size: 8.4 },
] as const;

export type ModelFile = (typeof MODELS)[number]['file'];

// next/link and next/image add the basePath; a loader doesn't
const BASE = '/for/google';
export const modelUrl = (file: ModelFile) => `${BASE}/models/${file}`;
export const DRACO_PATH = `${BASE}/draco/`;
