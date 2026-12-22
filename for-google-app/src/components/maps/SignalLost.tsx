import { SIGNAL_LOST } from '@/data/portfolioData';

function Notice() {
  return (
    <p className="flex items-center gap-3 rounded-2xl bg-[#202124] px-5 py-3.5 text-white shadow-xl">
      <span aria-hidden>📶</span>
      <span>
        <b>{SIGNAL_LOST[0]}</b> {SIGNAL_LOST[1]}
      </span>
    </p>
  );
}

/** Frost over the pinned map while the road runs out, on the way to #offline. */
export function SignalLost({ on }: { on: boolean }) {
  return (
    <div
      aria-hidden={!on}
      data-signal={on ? 'lost' : 'ok'}
      className={`pointer-events-none absolute inset-0 z-10 grid place-items-center bg-bg/40 backdrop-blur-[3px] backdrop-contrast-90 backdrop-grayscale transition-[opacity,visibility] duration-500 motion-reduce:duration-0 ${
        on ? 'visible opacity-100' : 'invisible opacity-0'
      }`}
    >
      <Notice />
    </div>
  );
}

/** The same news under the stop viewer, which has no pinned map to frost. */
export function SignalLostStrip() {
  return (
    <div className="mt-8 grid place-items-center bg-linear-to-b from-transparent to-surface px-5 py-8">
      <Notice />
    </div>
  );
}
