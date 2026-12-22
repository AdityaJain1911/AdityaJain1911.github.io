import { gsap } from '@/lib/gsap';
import { STOP_COUNT, driveState } from './driveState';

const DIVE = 0.45;
const REST = 0.21;
const TRAVEL = 0.4;
/** The last stop holds longer, for the dream. Scrolling on past it loses the signal */
const LAST_REST = 0.8;
/** The stretch without a signal. Short: the page takes over there, see lib/takeover.ts */
const LOST = 0.3;

/** One unit of timeline is one screen of scrolling. */
export const DRIVE_SCREENS = DIVE + (STOP_COUNT - 1) * (REST + TRAVEL) + LAST_REST + LOST;

/** How close to a stop, in stops, its card shows */
const RANGE = 0.3;

/** When the car is parked at a stop. */
export const timeOfStop = (index: number) => DIVE + index * (REST + TRAVEL) + REST / 2;

/** The drive: down from the map, then stop by stop with a rest at each, then out of coverage. */
export function createDriveTimeline(onStop: (index: number, lost: boolean) => void) {
  driveState.dive = 0;
  driveState.stop = 0;

  const report = () => {
    const nearest = Math.round(driveState.stop);
    const parked = driveState.dive > 0.8 && Math.abs(driveState.stop - nearest) < RANGE;
    onStop(parked ? nearest : -1, tl.time() > DRIVE_SCREENS - LOST);
  };

  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' }, onUpdate: report });
  tl.to(driveState, { dive: 1, duration: DIVE }, 0);
  for (let i = 1; i < STOP_COUNT; i++) {
    tl.to(driveState, { stop: i, duration: TRAVEL }, DIVE + i * REST + (i - 1) * TRAVEL);
  }
  tl.set({}, {}, DRIVE_SCREENS);
  return tl;
}
