import { gsap } from '@/lib/gsap';

/** The pin lasts 200vh. */
export const WASH_SCREENS = 2;

/** Where one stage ends and the next begins, as a share of the scroll */
const EDGES = [0, 0.34, 0.68, 1];

interface WashTimelineOptions {
  bars: readonly Element[];
  onProgress: (progress: number) => void;
  /** The stage the beam is in: 0, 1 or 2 */
  onStage: (stage: number) => void;
}

export function createWashTimeline({ bars, onProgress, onStage }: WashTimelineOptions) {
  const wash = { progress: 0 };
  const report = () => {
    onProgress(wash.progress);
    onStage(wash.progress < EDGES[1] ? 0 : wash.progress < EDGES[2] ? 1 : 2);
  };

  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: report });
  tl.to(wash, { progress: 1, duration: 1 }, 0);
  bars.forEach((bar, i) => {
    tl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: EDGES[i + 1] - EDGES[i] }, EDGES[i]);
  });
  return tl;
}
