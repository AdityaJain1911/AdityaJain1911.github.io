'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { SEARCH_SUGGESTIONS, TYPED_QUERIES } from '@/data/portfolioData';
import type { Action, SearchSuggestion } from '@/data/portfolioData';

const LIMIT = 6;

/** Every typed word has to appear; matches in the question itself come first. */
function search(query: string): readonly SearchSuggestion[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = SEARCH_SUGGESTIONS.filter((s) =>
    terms.every((t) => s.q.includes(t) || s.words.includes(t)),
  );
  const score = (s: SearchSuggestion) => terms.filter((t) => s.q.includes(t)).length;
  return [...hits].sort((a, b) => score(b) - score(a)).slice(0, LIMIT);
}

/** Types the example questions into the empty box, until someone uses it. */
function useTypedPlaceholder(active: boolean): string {
  const [text, setText] = useState('');
  useEffect(() => {
    if (!active) return;
    let query = 0;
    let length = 0;
    let deleting = false;
    let timer = 0;
    const tick = () => {
      const full = TYPED_QUERIES[query];
      length = deleting ? Math.max(0, length - 3) : length + 1;
      setText(full.slice(0, length));
      let wait = deleting ? 18 : 60;
      if (!deleting && length >= full.length) {
        deleting = true;
        wait = 2200;
      } else if (deleting && length === 0) {
        deleting = false;
        query = (query + 1) % TYPED_QUERIES.length;
        wait = 450;
      }
      timer = window.setTimeout(tick, wait);
    };
    timer = window.setTimeout(tick, 2400);
    return () => window.clearTimeout(timer);
  }, [active]);
  return text || `Try: ${TYPED_QUERIES[0]}`;
}

interface HeroSearchProps {
  animate: boolean;
  onAction: (action: Action) => void;
}

export function HeroSearch({ animate, onAction }: HeroSearchProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const placeholder = useTypedPlaceholder(animate && !open && !query);

  const results = search(query);
  const nothing = results.length === 0;

  const run = (action: Action) => {
    setOpen(false);
    setActive(-1);
    setQuery('');
    onAction(action);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setOpen(true);
      if (nothing) return;
      const next = active + (e.key === 'ArrowDown' ? 1 : -1);
      setActive((next + results.length) % results.length);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <form
      role="search"
      className="relative w-full max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        const picked = active >= 0 ? results[active] : query.trim() ? results[0] : null;
        if (picked) run(picked.action);
        else if (!query.trim()) run({ overview: true });
        else setOpen(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="pointer-events-none absolute top-3.5 left-4 size-5 text-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m15.5 15.5 5 5" />
      </svg>
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search Aditya's career"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        enterKeyHint="search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-12 w-full rounded-full border border-line bg-bg pr-5 pl-12 text-base text-fg shadow-sm transition-shadow placeholder:text-muted hover:shadow-md focus-visible:shadow-md focus-visible:outline-offset-0"
      />
      <div
        hidden={!open}
        className="absolute inset-x-0 bottom-full z-20 mb-2 overflow-hidden rounded-3xl border border-line bg-bg py-2 text-left shadow-xl dark:bg-raised"
      >
        <ul id={`${id}-list`} role="listbox" aria-label="Suggestions">
          {results.map((s, i) => (
            <li
              key={s.q}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // keep focus in the box, so the click lands before blur closes the list
              onPointerDown={(e) => e.preventDefault()}
              onPointerEnter={() => setActive(i)}
              onClick={() => run(s.action)}
              className="flex min-h-11 cursor-pointer items-center px-5 text-[0.95rem] aria-selected:bg-fg/8"
            >
              {s.q}
            </li>
          ))}
        </ul>
        <p role="status" className={nothing ? 'px-5 py-2 text-sm text-muted' : 'sr-only'}>
          {nothing
            ? 'Nothing matches that. Try survey, brokers or rain.'
            : open && query
              ? `${results.length} suggestions`
              : ''}
        </p>
      </div>
    </form>
  );
}
