'use client';

import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CasePart } from '@/components/ui/CasePart';
import { Dialog } from '@/components/ui/Dialog';
import { RichText } from '@/components/ui/RichText';
import { RoleToggle } from '@/components/ui/RoleToggle';
import { SiteLink } from '@/components/ui/SiteLink';
import { useRole } from '@/context/RoleContext';
import {
  LETTERS,
  LETTER_COLORS,
  LINKS,
  PROJECTS,
  REASONS,
  askAndTell,
  stopsFor,
} from '@/data/portfolioData';
import type { ProjectId, Role } from '@/data/portfolioData';
import { WORD } from './wordmark';

/** What is open over the hero. */
export type HeroCard =
  | { kind: 'overview' }
  | { kind: 'letter'; letter: number }
  | { kind: 'stop'; stop: number; proj?: ProjectId };

const TITLE_ID = 'hero-card-title';
const pill =
  'inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold hover:bg-fg/6';
const pillBlue =
  'inline-flex min-h-11 items-center rounded-full bg-cta px-5 text-sm font-semibold text-white hover:bg-cta-hover';

/** A project or a career stop, in one shape. */
function caseFor(stopIndex: number, proj: ProjectId | undefined, role: Role) {
  const project = PROJECTS.find((p) => p.id === proj);
  if (project) {
    const { ask, tell } = askAndTell(project);
    return {
      mark: project.em,
      title: project.name,
      sub: `${project.sub} · Masters' Union`,
      q: project.q ?? ask,
      did: project.body ?? tell,
      stats: project.stats,
      proof: [project.href, 'Open the case'] as const,
    };
  }
  const stop = stopsFor(role)[stopIndex];
  return {
    mark: stop.em,
    title: stop.team ? 'The stop he hopes for' : stop.name,
    sub: stop.team ? 'Google, Gurugram · not on his CV yet' : `${stop.role} · ${stop.when}`,
    q: stop.q,
    did: stop.did,
    stats: stop.stats,
    proof: stop.proof,
  };
}

function Header({ mark, title, sub, color, onClose }: HeaderProps) {
  return (
    <div className="flex items-start gap-4">
      <span
        aria-hidden
        className="grid size-16 shrink-0 place-items-center rounded-2xl text-3xl font-bold text-white"
        style={{ background: color }}
      >
        {mark}
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={TITLE_ID} className="text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <p className="text-sm text-muted">{sub}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="-mt-2 -mr-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted hover:bg-fg/8 hover:text-fg"
      >
        ✕
      </button>
    </div>
  );
}
interface HeaderProps {
  mark: ReactNode;
  title: string;
  sub: string;
  color: string;
  onClose: () => void;
}

function CaseCard({ card, onOpen, onClose, onMap }: CaseCardProps) {
  const { role } = useRole();
  const letter = card.kind === 'letter' ? card.letter : -1;
  const { stop, proj } = card.kind === 'letter' ? LETTERS[card.letter] : card;
  const item = caseFor(stop, proj, role);
  const at = (step: number) => (letter + step + LETTERS.length) % LETTERS.length;

  return (
    <>
      <Header
        mark={letter < 0 ? item.mark : WORD[letter]}
        title={item.title}
        sub={item.sub}
        color={
          letter < 0 ? 'color-mix(in srgb, var(--fg) 10%, transparent)' : LETTER_COLORS[letter]
        }
        onClose={onClose}
      />
      {/* a new letter slides its story in; the frame stays */}
      <motion.div
        key={`${letter}-${stop}-${proj}`}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <p className="mt-6 text-muted">“{item.q}”</p>
        <p className="mt-3 text-pretty">
          <RichText html={item.did} className="[&_a]:text-link" />
        </p>
        {proj && <CasePart id={proj} className="mt-4" />}
        {item.stats && (
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            {item.stats.map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-2xl font-semibold tracking-tight">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-7 flex flex-wrap gap-2">
          {item.proof ? (
            <SiteLink href={item.proof[0]} className={pillBlue}>
              {item.proof[1]}
            </SiteLink>
          ) : (
            <>
              <SiteLink href={LINKS.book} className={pillBlue}>
                Book 15 min
              </SiteLink>
              <SiteLink href={LINKS.email} className={pill}>
                Email
              </SiteLink>
            </>
          )}
          <button type="button" onClick={onMap} className={`${pill} cursor-pointer`}>
            See it on the map
          </button>
        </div>
      </motion.div>
      {letter >= 0 && (
        <nav aria-label="Letters" className="mt-7 flex items-center justify-between">
          <LetterStep label="Previous letter" onClick={() => onOpen(at(-1))}>
            ←
          </LetterStep>
          <span className="flex">
            {[...WORD].map((ch, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Letter ${ch}`}
                aria-current={i === letter || undefined}
                onClick={() => onOpen(i)}
                style={{ color: LETTER_COLORS[i] }}
                className="grid h-11 w-9 cursor-pointer place-items-center rounded-lg text-lg font-bold opacity-45 hover:opacity-100 aria-[current]:bg-fg/6 aria-[current]:opacity-100"
              >
                {ch}
              </button>
            ))}
          </span>
          <LetterStep label="Next letter" onClick={() => onOpen(at(1))}>
            →
          </LetterStep>
        </nav>
      )}
    </>
  );
}
interface CaseCardProps {
  card: Exclude<HeroCard, { kind: 'overview' }>;
  onOpen: (letter: number) => void;
  onClose: () => void;
  onMap: () => void;
}

function LetterStep({ label, onClick, children }: LetterStepProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-fg/8 hover:text-fg"
    >
      {children}
    </button>
  );
}
interface LetterStepProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
}

function Overview({ onClose, onMap }: { onClose: () => void; onMap: () => void }) {
  const { role, copy, cv } = useRole();

  return (
    <>
      <Header
        mark="A"
        title="should google hire aditya jain?"
        sub="The 30-second answer"
        color="var(--cta)"
        onClose={onClose}
      />
      <div className="mt-5">
        <RoleToggle compact />
      </div>
      <motion.div
        key={role}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <p className="mt-5">
          <b>Yes, for {copy.yesFor}.</b> Three reasons, each with its proof:
        </p>
        <ol className="mt-4 space-y-4">
          {REASONS[role].map((reason, i) => (
            <li key={reason.title} className="flex gap-3">
              <span aria-hidden className="font-mono text-sm leading-6 text-muted">
                {i + 1}
              </span>
              <div>
                <p className="text-sm leading-6 text-pretty">
                  <b>{reason.title}.</b> <RichText html={reason.body} />
                </p>
                <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm">
                  {reason.sources.map(([label, href]) => (
                    <SiteLink key={label} href={href} className="py-1 text-link">
                      {label}
                    </SiteLink>
                  ))}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </motion.div>
      <div className="mt-6 flex flex-wrap gap-2">
        <SiteLink href={LINKS.book} className={pillBlue}>
          Book 15 min
        </SiteLink>
        <a href={cv.href} download className={pill}>
          {cv.shortLabel}
        </a>
        <SiteLink href={LINKS.email} className={pill}>
          Email
        </SiteLink>
      </div>
      <p className="mt-5 text-sm text-muted">
        The last stop on his map, Google, Gurugram, is a hope, not a claim.{' '}
        <button type="button" onClick={onMap} className="cursor-pointer text-link">
          See it on the map →
        </button>
      </p>
    </>
  );
}

interface HeroCardsProps {
  card: HeroCard | null;
  onOpen: (letter: number) => void;
  onClose: () => void;
  onMap: () => void;
}

export function HeroCards({ card, onOpen, onClose, onMap }: HeroCardsProps) {
  return (
    <AnimatePresence>
      {card && (
        <Dialog key="card" labelledBy={TITLE_ID} onClose={onClose}>
          {card.kind === 'overview' ? (
            <Overview onClose={onClose} onMap={onMap} />
          ) : (
            <CaseCard card={card} onOpen={onOpen} onClose={onClose} onMap={onMap} />
          )}
        </Dialog>
      )}
    </AnimatePresence>
  );
}
