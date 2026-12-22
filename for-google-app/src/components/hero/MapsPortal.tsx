import { MapArt, MapPlate } from '@/components/maps/MapArt';

interface MapsPortalProps {
  /** #maps scrolls in below instead of taking over this exact frame */
  melt: boolean;
}

/**
 * The way into #maps: a rounded card that grows until it fills the screen. The hero's
 * timeline drives it through --p (0 card, 1 full bleed) and --route (0 to 1, drawn); only
 * clip-path and transforms change, so growing never re-lays out the page.
 */
export function MapsPortal({ melt }: MapsPortalProps) {
  return (
    <a
      href="#maps"
      data-portal
      aria-label="Live Aditya Maps: drive his career, 7 stops"
      className="maps-portal invisible absolute inset-0 z-30 block overflow-hidden bg-map-land text-fg no-underline"
    >
      <MapArt className="maps-portal-art absolute inset-0 size-full overflow-visible" />
      {melt && (
        <span className="absolute inset-x-0 bottom-0 h-1/5 bg-linear-to-t from-map-land to-transparent" />
      )}
      <MapPlate className="maps-portal-label" />
    </a>
  );
}
