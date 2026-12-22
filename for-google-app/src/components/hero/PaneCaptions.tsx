'use client';

import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import { PROJECTS, PROJECT_PANES, askAndTell } from '@/data/portfolioData';

interface PaneCaptionsProps {
  /** The pane in front, or -1 */
  active: number;
  onJump: (index: number) => void;
}

/** The readable half of the glass panes: what each project asked, and what he did. */
export function PaneCaptions({ active, onJump }: PaneCaptionsProps) {
  const shown = active >= 0;

  return (
    <div
      className={`absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-[#070a16]/95 via-[#070a16]/85 via-75% to-transparent px-5 pt-24 pb-[max(1rem,env(safe-area-inset-bottom))] text-white transition-[opacity,visibility] duration-300 md:right-auto md:bottom-[9vh] md:left-[5vw] md:w-[min(23rem,32vw)] md:bg-none md:p-0 ${
        shown ? 'visible opacity-100' : 'invisible opacity-0'
      }`}
    >
      <ul className="grid">
        {PROJECTS.map((p, i) => {
          const { ask, tell } = askAndTell(p);
          return (
            <li
              key={p.id}
              className={`col-start-1 row-start-1 self-end transition-[opacity,translate,visibility] duration-300 ease-out ${
                i === active ? 'visible opacity-100' : 'invisible translate-y-3 opacity-0'
              }`}
            >
              <p className="text-sm text-[#aeb9d2]">
                <b className="text-white">{p.name}</b> · {p.sub}
              </p>
              <h3 className="mt-2 text-xl leading-tight font-semibold tracking-tight lg:text-2xl">
                {ask}
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-pretty text-[#dce2f0]">
                <RichText html={tell} className="[&_a]:text-[#a8c7fa] [&_b]:text-white" />
              </p>
              <SiteLink
                href={p.href}
                data-pane-link={i}
                className="mt-4 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-[#202124] hover:bg-[#e8f0fe]"
              >
                Open the case →<span className="sr-only"> {p.name}</span>
              </SiteLink>
            </li>
          );
        })}
      </ul>
      <ol aria-label="Jump to a project" className="mt-4 -ml-2 flex">
        {PROJECTS.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              aria-label={p.name}
              aria-current={i === active || undefined}
              onClick={() => onJump(i)}
              className="group grid h-11 w-10 cursor-pointer place-items-center"
            >
              <span
                className="block h-0.75 w-5 rounded-full bg-white opacity-35 transition-opacity group-hover:opacity-75 group-aria-[current]:opacity-100"
                style={i === active ? { background: PROJECT_PANES[p.id].c2 } : undefined}
              />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
