/**
 * The stack in numbers. CSS draws the cards; the same sums say where each card's corner ends up
 * on screen, so the leader lines can follow without measuring anything while the page scrolls.
 */
export const PERSPECTIVE = 1400;
/** Where there is room for the stack; everywhere else gets the accordion */
export const STACK_QUERY =
  '(min-width: 768px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)';
export const CARD = { width: 380, height: 236 } as const;
/** How far each card rises once the stack is open, bottom card first */
export const LIFT = [0, 85, 170, 255] as const;
/** The scroll at which each card's line is drawn */
export const CROSSINGS = [0.15, 0.38, 0.6, 0.8] as const;
/** The stack is fully open here, then rests */
const OPEN_AT = 0.85;
/** Between closed cards: just enough to see that there are four */
const CLOSED_GAP = 5;

const RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Pose {
  tilt: number;
  turn: number;
  lift: readonly number[];
}

export function poseAt(progress: number): Pose {
  const t = Math.min(1, Math.max(0, progress / OPEN_AT));
  const open = t * t * (3 - 2 * t);
  return {
    // it leans back towards the reader as it opens, so the lower cards stay readable
    tilt: mix(52, 47, open),
    turn: mix(-28, -19, open),
    lift: LIFT.map((z, i) => mix(i * CLOSED_GAP, z, open)),
  };
}

/** Moves the stack down as it grows upwards, so it stays in the middle */
export const dropOf = ({ tilt, lift }: Pose) => (lift[3] * Math.sin(tilt * RAD)) / 2;

export const rigTransform = (pose: Pose, scale: number) =>
  `translateY(${dropOf(pose) * scale}px) scale3d(${scale}, ${scale}, ${scale}) rotateX(${pose.tilt}deg) rotateZ(${pose.turn}deg)`;

/** A point on card `i`, from the card's middle, to px from the middle of the scene */
export function project(pose: Pose, scale: number, i: number, x: number, y: number) {
  const [tilt, turn] = [pose.tilt * RAD, pose.turn * RAD];
  const flat = x * Math.sin(turn) + y * Math.cos(turn);
  const across = (x * Math.cos(turn) - y * Math.sin(turn)) * scale;
  const down = (flat * Math.cos(tilt) - pose.lift[i] * Math.sin(tilt) + dropOf(pose)) * scale;
  const near = (flat * Math.sin(tilt) + pose.lift[i] * Math.cos(tilt)) * scale;
  const zoom = PERSPECTIVE / (PERSPECTIVE - near);
  return { x: across * zoom, y: down * zoom };
}

/** The largest scale at which the stack fits a box at every point of the scroll */
export function fitScale(width: number, height: number): number {
  const [hw, hh] = [CARD.width / 2, CARD.height / 2];
  let [across, down] = [0, 0];
  for (const progress of [0, 0.4, 1]) {
    const pose = poseAt(progress);
    for (const i of [0, 3]) {
      for (const [x, y] of [
        [-hw, -hh],
        [hw, -hh],
        [hw, hh],
        [-hw, hh],
      ]) {
        const at = project(pose, 1, i, x, y);
        across = Math.max(across, Math.abs(at.x));
        down = Math.max(down, Math.abs(at.y));
      }
    }
  }
  return Math.min(1.35, width / (2 * across), height / (2 * down));
}
