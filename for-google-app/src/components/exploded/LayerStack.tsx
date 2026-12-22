'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { EXPLODED } from '@/data/portfolioData';
import type { Result } from '@/data/portfolioData';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import {
  CARD,
  CROSSINGS,
  PERSPECTIVE,
  STACK_QUERY,
  fitScale,
  poseAt,
  project,
  rigTransform,
} from './geometry';
import type { Pose } from './geometry';
import { LAYER_COLORS, LayerBadge } from './LayerBadge';
import { Metrics } from './Metrics';
import { ResultHeader } from './ResultHeader';
import type { ResultHeaderProps } from './ResultHeader';

/** The pin lasts 200vh. */
const SCREENS = 2;

/** Where things are, measured when the layout changes and never while scrolling */
interface Layout {
  scale: number;
  /** The middle of the scene */
  x: number;
  y: number;
  calloutX: number;
  calloutY: number[];
}

/** The pinned stage: four cards in a stack that comes apart as the page scrolls. */
export default function LayerStack({ result, ...header }: ResultHeaderProps) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(0);

  useLayoutEffect(() => {
    const [sectionEl, stageEl] = [section.current, stage.current];
    if (!sectionEl || !stageEl) return;
    const find = (name: string) => [...stageEl.querySelectorAll<HTMLElement>(`[data-${name}]`)];
    const [[board], [scene], [rig], cards, callouts] = [
      find('board'),
      find('scene'),
      find('rig'),
      find('card'),
      find('callout'),
    ];
    const lines = [...stageEl.querySelectorAll('[data-line]')];
    const dots = [...stageEl.querySelectorAll('[data-dot]')];
    const scroll = { progress: 0 };
    let layout: Layout | null = null;

    const place = (pose: Pose, { scale, x, y, calloutX, calloutY }: Layout) => {
      rig.style.transform = rigTransform(pose, scale);
      cards.forEach((card, i) => {
        card.style.transform = `translateZ(${pose.lift[i]}px)`;
        // the corner nearest the callouts, which no card above ever covers
        const at = project(pose, scale, i, CARD.width / 2 - 10, CARD.height / 2 - 10);
        const [fromX, fromY] = [x + at.x, y + at.y];
        const elbow = calloutX - 28;
        lines[i].setAttribute(
          'd',
          `M${fromX.toFixed(1)} ${fromY.toFixed(1)}L${elbow} ${calloutY[i]}H${calloutX}`,
        );
        dots[i].setAttribute('cx', fromX.toFixed(1));
        dots[i].setAttribute('cy', fromY.toFixed(1));
      });
    };
    const draw = () => {
      if (layout) place(poseAt(scroll.progress), layout);
      setDrawn(CROSSINGS.filter((at) => scroll.progress >= at).length);
    };
    const measure = () => {
      const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = scene;
      layout = {
        scale: fitScale(offsetWidth, offsetHeight) * 0.98,
        x: offsetLeft + offsetWidth / 2,
        y: offsetTop + offsetHeight / 2,
        calloutX: callouts[0].offsetLeft,
        calloutY: callouts.map((el) => el.offsetTop + el.offsetHeight / 2),
      };
      draw();
    };
    const resizer = new ResizeObserver(measure);
    resizer.observe(board);
    measure();

    const mm = gsap.matchMedia();
    mm.add(STACK_QUERY, () => {
      const timeline = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: draw });
      timeline.to(scroll, { progress: 1, duration: 1 });
      ScrollTrigger.create({
        trigger: sectionEl,
        pin: stageEl,
        start: 'top top',
        end: () => `+=${window.innerHeight * SCREENS}`,
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        // measured after #maps and #carwash, whose pins push this section down
        refreshPriority: -2,
        animation: timeline,
      });
    });
    return () => {
      mm.revert();
      resizer.disconnect();
    };
  }, []);

  return (
    <section ref={section} id="exploded" aria-labelledby="exploded-title">
      <div
        ref={stage}
        data-drawn={drawn}
        className="flex h-svh flex-col overflow-hidden bg-surface pb-24 text-fg"
      >
        <ResultHeader {...header} result={result} />
        <div
          data-board
          className="relative mx-auto grid min-h-0 w-full max-w-7xl flex-1 grid-cols-[minmax(0,1fr)_clamp(16.5rem,30vw,23rem)] gap-x-14 px-6 pt-4"
        >
          {/* perspective only reaches direct children, so the rig has to be one */}
          <div data-scene className="grid place-items-center" style={{ perspective: PERSPECTIVE }}>
            <div
              data-rig
              className="relative transform-3d"
              style={{ width: CARD.width, height: CARD.height }}
            >
              {EXPLODED.layers.map(({ id }, i) => (
                <LayerCard key={id} result={result} index={i} />
              ))}
            </div>
          </div>

          {/* read from the bottom up, like the stack, so no two lines cross */}
          <ol className="grid grid-rows-4 *:min-h-0">
            {EXPLODED.layers.map(({ id }, i) => (
              <li
                key={id}
                data-callout
                className={`flex flex-col justify-center pl-4 transition-[opacity,translate] duration-500 ${
                  drawn > i ? 'opacity-100 delay-200' : 'translate-x-3 opacity-0'
                }`}
                style={{ gridRow: 4 - i, gridColumn: 1 }}
              >
                <span>
                  <LayerBadge index={i} />
                </span>
                <h3 className="mt-1.5 text-[0.95rem] leading-snug font-semibold tracking-tight lg:text-lg">
                  {result.layers[id].title}
                </h3>
                <p className="mt-0.5 text-xs leading-snug text-pretty text-muted lg:text-sm [@media(max-height:680px)]:max-lg:hidden">
                  {result.layers[id].body}
                </p>
              </li>
            ))}
          </ol>

          <p
            aria-hidden
            className={`pointer-events-none absolute top-1/2 right-6 w-[clamp(16.5rem,30vw,23rem)] -translate-y-1/2 pl-4 text-muted transition-opacity duration-300 ${
              drawn ? 'opacity-0' : ''
            }`}
          >
            Scroll to take it apart ↓
          </p>

          <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
            {LAYER_COLORS.map((color, i) => (
              <g key={color} style={{ color }}>
                <path
                  data-line
                  pathLength={1}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeDasharray="1 1"
                  strokeDashoffset={drawn > i ? 0 : 1}
                  className="transition-[stroke-dashoffset] duration-500 ease-out"
                />
                <circle
                  data-dot
                  r={drawn > i ? 4.5 : 0}
                  fill="currentColor"
                  stroke="var(--bg)"
                  strokeWidth={2}
                  className={`transition-[r,opacity] duration-300 ${drawn > i ? '' : 'opacity-0'}`}
                />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}

/** Its numbers sit along the front edge, the part the card above never covers. */
function LayerCard({ result, index }: { result: Result; index: number }) {
  const { id, name } = EXPLODED.layers[index];
  const { title, metrics } = result.layers[id];
  const color = LAYER_COLORS[index];
  return (
    <div
      data-card
      className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-fg/15 px-4 pt-4 pb-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45),inset_0_1px_0_rgb(255_255_255/0.5)] dark:shadow-[0_18px_40px_-14px_rgb(0_0_0/0.8),inset_0_1px_0_rgb(255_255_255/0.12)]"
      style={{
        background: `linear-gradient(135deg, color-mix(in srgb, ${color} 16%, transparent), transparent 60%), color-mix(in srgb, var(--raised) 86%, transparent)`,
      }}
    >
      {/* only the top card: on the others it would sit under the glass of the next one */}
      {index === EXPLODED.layers.length - 1 && (
        <div>
          <p className="text-xs text-muted">{result.name}</p>
          <p className="mt-1 text-2xl leading-tight font-semibold tracking-tight text-balance">
            {title}
          </p>
        </div>
      )}
      <div className="mt-auto">
        <p className="mb-1 flex items-center gap-2 text-xs leading-4 font-semibold">
          <i aria-hidden className="size-2 rounded-full" style={{ background: color }} />
          {name}
        </p>
        <Metrics metrics={metrics} color={color} />
      </div>
    </div>
  );
}
