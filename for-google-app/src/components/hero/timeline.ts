import { gsap } from '@/lib/gsap';
import { portalOpen } from '@/lib/sceneFlags';
import { PANE_COUNT, clamp, heroState, smooth } from './heroState';

/** One unit of timeline is one screen of scrolling. */
export const HERO_SCREENS = 4.35;

/** The name takes two screens to wind into the spiral, so there is time to watch it */
const FIRST_PANE = 2.09;
const REST = 0.1;
const TRAVEL = 0.17;
const LAST_PANE_ENDS = FIRST_PANE + PANE_COUNT * REST + (PANE_COUNT - 1) * TRAVEL;

/** Close to a steady pace, so the beads use the whole two screens and not just the middle */
const unhurried = (t: number) => 0.65 * t + 0.35 * smooth(t);

/** When a pane is at rest in front. */
export const timeOfPane = (index: number) => FIRST_PANE + index * (REST + TRAVEL) + REST / 2;

export interface SceneFacts {
  pane: number;
  deep: boolean;
  covered: boolean;
}

/**
 * The hero's scroll story: name, spiral, six panes, map portal. Call it inside a
 * gsap.context/matchMedia scoped to the stage, which the [data-*] selectors rely on.
 */
export function createHeroTimeline(lift: number, onScene: (facts: SceneFacts) => void) {
  heroState.c = -1;
  heroState.dark = 0;

  const report = () => {
    const { c, dark } = heroState;
    const covered = tl.time() >= HERO_SCREENS - 0.08;
    portalOpen.set(covered);
    onScene({
      pane: c > -0.32 && c < PANE_COUNT - 0.72 ? clamp(Math.round(c), 0, PANE_COUNT - 1) : -1,
      deep: dark > 0.5,
      covered,
    });
  };

  const tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: report });

  // the name lets go, the lights go down, the beads wind into the spiral
  tl.to('[data-ui]', { autoAlpha: 0, y: -lift, duration: 0.45, ease: 'power1.in' }, 0.08);
  tl.to(heroState, { dark: 1, duration: 0.42, ease: 'sine.inOut' }, 0.5);
  tl.to(heroState, { c: 0, duration: FIRST_PANE - 0.1, ease: unhurried }, 0.1);
  tl.fromTo('[data-title]', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.16 }, 0.64);
  tl.to('[data-title]', { autoAlpha: 0, y: -24, duration: 0.12 }, 1);

  // the panes glide past, each with a short rest in front
  for (let k = 1; k < PANE_COUNT; k++) {
    tl.to(
      heroState,
      { c: k, duration: TRAVEL, ease: 'sine.inOut' },
      FIRST_PANE + k * REST + (k - 1) * TRAVEL,
    );
  }

  // the beads run out into a road, the lights come up, and the map opens over them
  tl.to(heroState, { c: PANE_COUNT, duration: 0.42, ease: 'sine.inOut' }, LAST_PANE_ENDS);
  tl.to(heroState, { dark: 0, duration: 0.3, ease: 'sine.inOut' }, LAST_PANE_ENDS + 0.06);
  tl.set('[data-portal]', { visibility: 'visible' }, LAST_PANE_ENDS + 0.08);
  tl.fromTo(
    '[data-portal]',
    { yPercent: 78 },
    { yPercent: 0, duration: 0.24, ease: 'power2.out' },
    LAST_PANE_ENDS + 0.08,
  );
  tl.fromTo(
    '[data-portal]',
    { '--route': 0 },
    { '--route': 1, duration: 0.5 },
    HERO_SCREENS - 0.58,
  );
  tl.fromTo(
    '[data-portal]',
    { '--p': 0 },
    { '--p': 1, duration: 0.4, ease: 'power2.inOut' },
    HERO_SCREENS - 0.5,
  );
  tl.set({}, {}, HERO_SCREENS);

  return tl;
}
