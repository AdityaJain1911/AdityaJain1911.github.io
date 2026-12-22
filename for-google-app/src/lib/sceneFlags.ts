import { createFlag } from './flag';
import { useMediaQuery } from './useMediaQuery';

/** WebGL is missing or broke: every scene shows its flat version instead. */
export const webglFailed = createFlag();

/** The hero's map portal fills the screen, so #maps may take over. */
export const portalOpen = createFlag();

/** The film moment at the last stop: everything floating over the page steps aside. */
export const cinema = createFlag();

/** Night over the last stop, in either theme: what floats on the picture goes dark with it. */
export const nightfall = createFlag();

/** The pinned 3D drive. Phones, short screens and reduced motion get the stop viewer. */
export function useDriveMode(): boolean {
  const roomy = useMediaQuery(
    '(min-width: 768px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)',
  );
  const failed = webglFailed.use();
  return roomy && !failed;
}
