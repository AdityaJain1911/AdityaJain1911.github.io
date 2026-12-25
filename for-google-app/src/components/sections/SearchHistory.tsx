'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { ClearData } from '@/components/history/ClearData';
import { HistorySearch } from '@/components/history/HistorySearch';
import { Accordion } from '@/components/ui/Accordion';
import { CasePart } from '@/components/ui/CasePart';
import { ProjectObject, isProject } from '@/components/ui/ProjectObject';
import { RichText } from '@/components/ui/RichText';
import { SiteLink } from '@/components/ui/SiteLink';
import { useRole } from '@/context/RoleContext';
import {
  HISTORY_HINTS,
  HISTORY_INTRO,
  LINKS,
  QUESTION_COUNT,
  historyFor,
  paaFor,
} from '@/data/portfolioData';
import type { HistoryGroup, HistoryItem } from '@/data/portfolioData';
import { scrollToTarget } from '@/lib/scroll';
import { hasWords, markWords, wordsOf } from '@/lib/searchText';
import { visited } from '@/lib/visited';
import { KnowledgePanel } from './KnowledgePanel';

const group: Variants = { shown: { transition: { staggerChildren: 0.08 } } };
const row: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.2, 0, 0, 1] } },
};
/** The sticky bar's height, and some air */
const BAR = 96;

/** His search history: the question behind each piece of work, and the person beside it. */
export function SearchHistory() {
  const { role } = useRole();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  /** Once someone has searched, entries come and go without their entrance */
  const [searched, setSearched] = useState(false);
  const stops = visited.use();

  const words = wordsOf(query);
  const found = historyFor(role)
    .map((day) => ({
      ...day,
      items: day.items.filter(({ q, did }) => hasWords(`${q} ${did} ${day.g} ${day.s}`, words)),
    }))
    .filter((day) => day.items.length);
  const count = found.reduce((sum, day) => sum + day.items.length, 0);

  const search = (next: string) => {
    setQuery(next);
    setSearched(true);
    // the bar follows down the page, so bring the results back under it
    const top = list.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) scrollToTarget(window.scrollY + top - BAR, 0.5);
  };

  return (
    <div className="border-t border-line">
      <div className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 sm:gap-6 sm:px-8">
          <h2 id="history-title" className="text-xl font-semibold tracking-tight">
            History
          </h2>
          <HistorySearch value={query} onChange={search} />
          <p className="rounded-full bg-[#e6f4ea] px-3 py-1.5 text-sm font-semibold text-[#137333] dark:bg-[#1e3a2a] dark:text-[#81c995]">
            <span aria-hidden>✓</span>
            <span className="max-sm:sr-only"> Connected</span>
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-14 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div>
          <p className="max-w-2xl text-lg text-pretty">
            <b>{HISTORY_INTRO.lead}</b> {HISTORY_INTRO.body}
          </p>
          <p className="mt-2 max-w-2xl text-sm text-pretty text-muted">{HISTORY_INTRO.note}</p>

          <p role="status" className="mt-4 min-h-5 text-sm text-muted">
            {words.length > 0 && count > 0 && `${count} of ${QUESTION_COUNT} questions match`}
          </p>
          <div ref={list} data-history className="mt-5 space-y-12">
            {found.map((day) => (
              <Day
                key={day.g}
                group={day}
                words={words}
                still={searched}
                passed={day.stop !== undefined && stops.includes(day.stop)}
              />
            ))}
            {!count && (
              <p className="rounded-2xl bg-surface p-6 text-muted">
                No questions match “{query.trim()}”. Try{' '}
                {HISTORY_HINTS.map((hint, i) => (
                  <span key={hint}>
                    {i > 0 && (i < HISTORY_HINTS.length - 1 ? ', ' : ' or ')}
                    <button
                      type="button"
                      onClick={() => search(hint)}
                      className="min-h-6 cursor-pointer font-semibold text-link"
                    >
                      {hint}
                    </button>
                  </span>
                ))}
                .
              </p>
            )}
          </div>

          <section className="mt-14">
            <h3 className="text-xl font-semibold tracking-tight">People also ask</h3>
            <Accordion
              className="mt-4"
              items={paaFor(role).map((item) => ({
                id: item.id,
                heading: item.q,
                panel: (
                  <p className="max-w-2xl text-sm leading-relaxed text-pretty">
                    <RichText html={item.answer} className="[&_a]:text-link" />{' '}
                    <SiteLink href={item.href} className="whitespace-nowrap text-link">
                      {item.label} →
                    </SiteLink>
                  </p>
                ),
              }))}
            />
          </section>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 text-sm text-muted">
            <p>
              That’s all of it.{' '}
              <SiteLink href={LINKS.portfolio} className="text-link">
                See the full portfolio
              </SiteLink>
            </p>
            <ClearData />
          </div>
        </div>
        <KnowledgePanel />
      </div>
    </div>
  );
}

function Day({ group: { g, s, items }, words, still, passed }: DayProps) {
  return (
    <motion.section
      variants={group}
      {...(still
        ? { initial: false, animate: 'shown' }
        : {
            initial: 'hidden',
            whileInView: 'shown',
            viewport: { once: true, margin: '0px 0px -12% 0px' },
          })}
    >
      <motion.div variants={row}>
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold tracking-tight">
          <RichText html={markWords(g, words)} />
          {passed && (
            <span
              data-passed
              className="rounded-full bg-cta/10 px-2.5 py-1 text-xs font-medium tracking-normal text-link"
            >
              <span aria-hidden>🚗</span> You drove past this
            </span>
          )}
        </h3>
        <p className="text-sm text-muted">
          <RichText html={markWords(s, words)} />
        </p>
      </motion.div>
      <ul className="mt-3">
        {items.map((item) => (
          <Entry key={item.q} item={item} words={words} />
        ))}
      </ul>
    </motion.section>
  );
}
interface DayProps {
  group: HistoryGroup;
  words: readonly string[];
  /** No entrance: the list is changing under someone's search */
  still: boolean;
  /** The visitor stopped here in #maps */
  passed: boolean;
}

function Entry({ item, words }: { item: HistoryItem; words: readonly string[] }) {
  return (
    <motion.li
      variants={row}
      className="group -mx-3 flex gap-4 rounded-2xl px-3 py-3 transition-colors hover:bg-surface sm:gap-5"
    >
      {isProject(item.u) ? (
        // it stands on its tile and reaches a little past the top of it
        <span className="relative size-24 shrink-0 rounded-3xl bg-surface sm:size-32">
          <ProjectObject
            id={item.u}
            className="absolute inset-x-0 bottom-0 origin-bottom scale-103 transition-transform duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-safe:group-hover:-translate-y-1 motion-safe:group-hover:scale-110"
          />
        </span>
      ) : (
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-2xl sm:size-16 sm:text-3xl"
        >
          {item.ic}
        </span>
      )}
      <div className="min-w-0">
        <p className="font-semibold text-pretty">
          <RichText html={markWords(item.q, words)} />
        </p>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-pretty text-muted">
          {/* the top answer's bold lead-in is written as its own line */}
          <RichText
            html={markWords(item.did, words)}
            className={`[&_a]:text-link [&_b]:text-fg ${item.top ? '[&>b]:block' : ''}`}
          />
        </p>
        {isProject(item.u) && <CasePart id={item.u} className="mt-2" />}
        <SiteLink
          href={item.href}
          className="mt-1 inline-flex min-h-6 items-center text-sm text-link"
        >
          {item.l} →<span className="sr-only"> {item.q}</span>
        </SiteLink>
      </div>
    </motion.li>
  );
}
