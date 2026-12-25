import { useEffect, useImperativeHandle, useRef } from 'react';
import type { ReactNode, Ref } from 'react';
import { WASH } from '@/data/portfolioData';
import type { Shot } from './renderer';
import { cardsUrl } from './sequences';
import type { CardPlaces, SequenceId } from './sequences';

export interface WashResultsHandle {
  /** Moves the writing to where the cards are in this frame. No shot, no writing. */
  follow: (shot: Shot | null) => void;
}

interface WashResultsProps {
  footage: SequenceId;
  ref: Ref<WashResultsHandle>;
}

/** CSS px for each unit of the film. Larger than it is ever shown, so it stays sharp. */
const UNIT = 200;
/** The size of a card in each film, in its units: the same as in blender/wash.py */
const TILES = { desktop: [5.05, 2.62], mobile: [4.3, 1.5] } as const;

/**
 * What is written on the four glass cards. The film leaves them blank; this is page text,
 * bent to the corners of each card, so it is as sharp as the rest of the page. The header
 * tells the same story to screen readers.
 */
export function WashResults({ footage, ref }: WashResultsProps) {
  const layer = useRef<HTMLDivElement>(null);
  const places = useRef<CardPlaces | null>(null);
  const last = useRef<Shot | null>(null);

  useImperativeHandle(ref, () => ({
    follow: (shot) => {
      last.current = shot;
      write(layer.current, places.current, shot);
    },
  }));

  useEffect(() => {
    const leaving = new AbortController();
    fetch(cardsUrl(footage), { signal: leaving.signal })
      .then((response) => (response.ok ? (response.json() as Promise<CardPlaces>) : null))
      .then((found) => {
        places.current = found;
        write(layer.current, found, last.current);
      })
      // without it the cards stay blank; the header still has every number
      .catch(() => {});
    return () => leaving.abort();
  }, [footage]);

  const [width, height] = TILES[footage].map((side) => side * UNIT);
  const Result = footage === 'desktop' ? WideResult : TallResult;
  return (
    <div
      ref={layer}
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden text-[#202124]"
    >
      {RESULTS.map((result) => (
        <Holes key={result.id} count={RESULTS.length - 1}>
          <div
            className="invisible absolute top-0 left-0 origin-top-left"
            style={{ width, height }}
          >
            <Result {...result} />
          </div>
        </Holes>
      ))}
    </div>
  );
}

/** One sheet inside another, each with room for one hole: any number of holes may overlap */
function Holes({ count, children }: { count: number; children: ReactNode }): ReactNode {
  if (!count) return children;
  return (
    <div className="absolute inset-0">
      <Holes count={count - 1}>{children}</Holes>
    </div>
  );
}

function write(layer: HTMLDivElement | null, places: CardPlaces | null, shot: Shot | null) {
  if (!layer) return;
  layer.style.clipPath = shot ? `inset(0 calc(100% - ${shot.cut}px) 0 0)` : '';
  const cards = (shot && places?.frames[shot.index])?.map((place) => {
    if (!place) return null;
    const [shown, depth, ...corners] = place;
    const spots = corners.map((share, at) =>
      at % 2 ? shot.y + share * shot.height : shot.x + share * shot.width,
    );
    return { shown, depth, spots };
  });
  Array.from(layer.children as HTMLCollectionOf<HTMLElement>).forEach((outer, i) => {
    const card = cards?.[i];
    // a card further forward covers this one, so its shape is cut out of the writing
    const covers = cards?.filter((other) => other && card && other.depth < card.depth) ?? [];
    let sheet = outer;
    for (let at = 0; at < RESULTS.length - 1; at++) {
      const cover = covers[at];
      sheet.style.clipPath = cover ? around(cover.spots) : '';
      sheet = sheet.firstElementChild as HTMLElement;
    }
    sheet.style.visibility = card?.shown ? 'visible' : 'hidden';
    if (!places || !card?.shown) return;
    sheet.style.opacity = String(card.shown);
    sheet.style.transform = onto(card.spots, places.tile[0] * UNIT, places.tile[1] * UNIT);
  });
}

/** Everything but this four-sided shape */
function around([x0, y0, x1, y1, x2, y2, x3, y3]: readonly number[]) {
  return `path(evenodd, "M-9999 -9999H9999V9999H-9999ZM${x0} ${y0}L${x1} ${y1}L${x2} ${y2}L${x3} ${y3}Z")`;
}

/** The transform that puts a flat w by h box on four corners, clockwise from the top left */
function onto([x0, y0, x1, y1, x2, y2, x3, y3]: readonly number[], w: number, h: number) {
  const [ax, ay, bx, by] = [x1 - x2, y1 - y2, x3 - x2, y3 - y2];
  const [cx, cy] = [x0 - x1 + x2 - x3, y0 - y1 + y2 - y3];
  const det = ax * by - bx * ay;
  const g = (cx * by - bx * cy) / det;
  const k = (ax * cy - cx * ay) / det;
  const across = [x1 - x0 + g * x1, y1 - y0 + g * y1, 0, g].map((n) => n / w);
  const down = [x3 - x0 + k * x3, y3 - y0 + k * y3, 0, k].map((n) => n / h);
  return `matrix3d(${[...across, ...down, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => n.toFixed(8))})`;
}

/* ---------- what each card says ---------- */

interface ResultText {
  id: string;
  stat: readonly [value: string, label: string];
  wide: ReactNode;
  tall: ReactNode;
}

function WideResult({ stat: [value, label], wide }: ResultText) {
  return (
    <div className="flex h-full flex-col px-17 pt-9 pb-11">
      <p className="text-[100px] leading-[1.08] font-bold tracking-tight">{value}</p>
      <p className="text-[35px] leading-tight font-medium text-[#4d5156]">{label}</p>
      <div className="mt-8 min-h-0 flex-1 text-[30px] leading-none">{wide}</div>
    </div>
  );
}

function TallResult({ stat: [value, label], tall }: ResultText) {
  return (
    <div className="flex h-full items-center justify-between gap-6 py-10 pr-12 pl-15">
      <div className="whitespace-nowrap">
        <p className="text-[92px] leading-[1.08] font-bold tracking-tight">{value}</p>
        <p className="text-[38px] leading-tight font-medium text-[#4d5156]">{label}</p>
      </div>
      <div className="h-full w-54 shrink-0">{tall}</div>
    </div>
  );
}

// dark enough to show on a dimmed card, when the page is dark
const GREY = '#939eae';
const FOUR = [
  'var(--google-blue)',
  'var(--google-red)',
  'var(--google-yellow)',
  'var(--google-green)',
];

/** Dots on a grid of one-unit cells, as one shape */
const dots = (cells: readonly (readonly [x: number, y: number])[], r = 0.33) =>
  cells
    .map(
      ([x, y]) =>
        `M${x + 0.5 - r} ${y + 0.5}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`,
    )
    .join('');
const grid = (count: number, columns: number) =>
  Array.from({ length: count }, (_, i) => [i % columns, Math.floor(i / columns)] as const);

/** One dot for everyone asked. The ones who answered are lit, scattered over the field. */
function Answers({ count, columns, answered }: AnswersProps) {
  const cells = grid(count, columns);
  const noise = (i: number) => (Math.sin(i * 12.9898) * 43758.5453 + 99999) % 1;
  const order = cells.map((_, i) => i).sort((a, b) => noise(a) - noise(b));
  const chosen = new Set(order.slice(0, answered));
  const lit = (_: unknown, i: number) => chosen.has(i);
  return (
    <svg
      viewBox={`0 0 ${columns} ${count / columns}`}
      className="size-full"
      preserveAspectRatio="xMinYMid"
    >
      <path d={dots(cells.filter(lit))} fill="var(--google-blue)" />
      <path d={dots(cells.filter((cell, i) => !lit(cell, i)))} fill={GREY} />
    </svg>
  );
}

interface AnswersProps {
  count: number;
  columns: number;
  answered: number;
}

/** The exit forms, in four groups */
function Groups({ columns }: { columns: number }) {
  const rows = 4 / columns;
  const step = 5.9;
  return (
    <svg
      viewBox={`0 0 ${columns * step - 0.9} ${rows * step - 0.9}`}
      className="size-full"
      preserveAspectRatio="xMinYMid"
    >
      {FOUR.map((color, i) => (
        <path
          key={color}
          d={dots(grid(25, 5), 0.36)}
          transform={`translate(${(i % columns) * step} ${Math.floor(i / columns) * step})`}
          fill={color}
        />
      ))}
    </svg>
  );
}

/** One year, with a mark at each review */
function Year({ reviews, now }: { reviews: number; now: boolean }) {
  const color = now ? 'var(--google-green)' : '#77818f';
  return (
    <span className="relative block h-2 rounded-full" style={{ background: now ? color : GREY }}>
      {Array.from({ length: reviews }, (_, i) => (
        <span
          key={i}
          className="absolute top-1/2 size-8 -translate-1/2 rounded-full border-9 bg-white"
          style={{
            left: `calc(${((i + 1) / reviews) * 100}% - ${i + 1 === reviews ? 16 : 0}px)`,
            borderColor: color,
          }}
        />
      ))}
    </span>
  );
}

/** Four timed phases round a clock. Filled shapes: Chrome gets the width of lines wrong at a tilt. */
function Clock() {
  return (
    <svg viewBox="-50 -50 100 100" className="h-full">
      {FOUR.map((color, i) => (
        <path
          key={color}
          d="M3 -47.9A48 48 0 0 1 47.9 -3L38.9 -3A39 39 0 0 0 3 -38.9Z"
          fill={color}
          transform={`rotate(${i * 90})`}
        />
      ))}
      <rect x="-2.5" y="-26" width="5" height="28.5" rx="2.5" fill="currentColor" />
      <rect
        x="-2.5"
        y="-20"
        width="5"
        height="22.5"
        rx="2.5"
        fill="currentColor"
        transform="rotate(118)"
      />
    </svg>
  );
}

const { figures, board } = WASH;
const RESULTS: readonly ResultText[] = [
  {
    id: 'survey',
    stat: figures.responded,
    wide: (
      <div className="flex h-full flex-col gap-4">
        <div className="min-h-0 flex-1">
          {/* 600 answers were about 70% of the people asked */}
          <Answers count={858} columns={66} answered={600} />
        </div>
        <p className="font-bold text-[#1967d2]">{figures.rate.join(' ')}</p>
      </div>
    ),
    tall: <Answers count={200} columns={20} answered={140} />,
  },
  {
    id: 'exits',
    stat: figures.exits,
    wide: (
      <div className="flex h-full flex-col gap-4">
        <div className="min-h-0 flex-1">
          <Groups columns={4} />
        </div>
        <p className="font-medium text-[#4d5156]">{board.exits}</p>
      </div>
    ),
    tall: (
      <div className="ml-auto h-full w-fit">
        <Groups columns={2} />
      </div>
    ),
  },
  {
    id: 'policy',
    stat: figures.reviews,
    wide: (
      <div className="flex h-full flex-col justify-around pb-3">
        {board.policy.map((label, i) => (
          <div key={label}>
            <p className={`mb-6 ${i ? 'font-semibold' : 'font-medium text-[#4d5156]'}`}>{label}</p>
            <Year reviews={i + 1} now={i === 1} />
          </div>
        ))}
      </div>
    ),
    tall: (
      <div className="flex h-full flex-col justify-evenly">
        <Year reviews={1} now={false} />
        <Year reviews={2} now />
      </div>
    ),
  },
  {
    id: 'product',
    stat: figures.product,
    wide: (
      <div className="flex h-full items-center gap-12">
        <Clock />
        <div className="space-y-7 text-[34px] font-semibold">
          {board.product.map((label) => (
            <p key={label}>{label}</p>
          ))}
        </div>
      </div>
    ),
    tall: (
      <div className="flex h-full items-center justify-end">
        <Clock />
      </div>
    ),
  },
];
