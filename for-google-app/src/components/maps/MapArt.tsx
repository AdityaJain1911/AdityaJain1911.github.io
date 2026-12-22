import { useId } from 'react';
import { STOPS } from '@/data/portfolioData';
import {
  BLOCK,
  KERB,
  MAIN_ROADS_PATH,
  MAIN_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
  PARKS,
  PARK_RADIUS,
  RIVER_PATH,
  RIVER_WIDTH,
  ROAD_WIDTH,
  ROUTE_PATH,
  ROUTE_WIDTH,
  STOP_POINTS,
} from './mapLayout';

interface MapArtProps {
  className?: string;
  viewBox?: string;
  /** Names one stop and enlarges its pin, for the small still map. Otherwise all are named. */
  active?: number;
}

/** The flat map of his career. Decorative: the stops are also real text on the page. */
export function MapArt({
  className,
  viewBox = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
  active,
}: MapArtProps) {
  const blocks = useId();
  const { width, height, street, turn } = BLOCK;

  return (
    <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      <defs>
        <pattern
          id={blocks}
          width={width}
          height={height}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${turn})`}
        >
          <path
            d={`M0 ${street / 2}H${width}M${street / 2} 0V${height}`}
            className="stroke-map-road"
            strokeWidth={street}
          />
        </pattern>
      </defs>
      <rect x="-1000" y="-700" width="3600" height="2400" fill={`url(#${blocks})`} />
      <g transform={`rotate(${turn} ${MAP_WIDTH / 2} ${MAP_HEIGHT / 2})`} className="fill-map-park">
        {PARKS.map(([x, y, w, h]) => (
          <rect key={x} x={x} y={y} width={w} height={h} rx={PARK_RADIUS} />
        ))}
      </g>
      <g fill="none">
        <path d={RIVER_PATH} className="stroke-map-water" strokeWidth={RIVER_WIDTH} />
        <path d={MAIN_ROADS_PATH} className="stroke-map-kerb" strokeWidth={MAIN_WIDTH + 2 * KERB} />
        <path
          d={ROUTE_PATH}
          className="stroke-map-kerb"
          strokeWidth={ROAD_WIDTH + 2 * KERB}
          strokeLinecap="round"
        />
        <path d={MAIN_ROADS_PATH} className="stroke-map-road" strokeWidth={MAIN_WIDTH} />
        <path
          d={ROUTE_PATH}
          className="stroke-map-road"
          strokeWidth={ROAD_WIDTH}
          strokeLinecap="round"
        />
        <path
          className="map-route"
          d={ROUTE_PATH}
          pathLength={1}
          strokeDasharray="1"
          stroke="#1A73E8"
          strokeWidth={ROUTE_WIDTH}
          strokeLinecap="round"
        />
      </g>
      {STOPS.map((stop, i) => {
        const [x, y] = STOP_POINTS[i];
        const zoom = active === i ? 1.7 : 1;
        return (
          <g key={stop.key} transform={`translate(${x} ${y})`}>
            <circle r={21 * zoom} fill="#fff" />
            <circle r={14 * zoom} fill={stop.c} />
            {(active === undefined || active === i) && (
              <text
                y={active === undefined ? 54 : 72}
                textAnchor="middle"
                className={`map-name fill-fg stroke-map-land font-semibold ${
                  active === undefined ? 'text-[25px]' : 'text-[30px]'
                }`}
                strokeWidth={active === undefined ? 7 : 8}
                paintOrder="stroke"
              >
                {stop.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The plate in the middle of the map, on the hero's portal and on the drive's opening. */
export function MapPlate({ className }: { className?: string }) {
  return (
    <span
      className={`absolute top-1/2 left-1/2 block rounded-2xl bg-bg px-6 py-4 text-center whitespace-nowrap shadow-lg ${className ?? ''}`}
    >
      <span className="flex items-center justify-center gap-2 text-lg font-semibold tracking-tight">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d93025] px-2 py-0.5 text-xs tracking-normal text-white">
          <i className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" />
          Live
        </span>
        Aditya Maps
      </span>
      <span className="mt-1 block text-sm text-muted">Drive his career · 7 stops</span>
    </span>
  );
}
