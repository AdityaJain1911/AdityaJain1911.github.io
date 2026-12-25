'use client';

import type { ReactNode } from 'react';
import { ProjectObject } from '@/components/ui/ProjectObject';
import { RichText } from '@/components/ui/RichText';
import { RoleToggle } from '@/components/ui/RoleToggle';
import { SiteLink } from '@/components/ui/SiteLink';
import { StatusChip } from '@/components/ui/StatusChip';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useRole } from '@/context/RoleContext';
import { CASE_PROOF, HERO, LINKS, PROJECTS, winsFor } from '@/data/portfolioData';
import type { Project } from '@/data/portfolioData';
import { fromQuick, tourUrl } from '@/lib/links';

const pill =
  'inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-semibold hover:bg-fg/6';

/** The whole pitch on one plain page: no 3D and nothing that moves, so it opens fast anywhere. */
export function QuickView() {
  const { role, copy, cv } = useRole();

  return (
    <main className="mx-auto max-w-4xl px-5 pt-3 pb-16 sm:px-8">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <p className="text-xs leading-snug text-muted">{HERO.disclaimer}</p>
        <ThemeToggle />
      </div>

      <header className="pt-10 sm:pt-14">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Aditya Jain</h1>
        <p className="mt-3 text-lg text-pretty sm:text-xl">
          Looking for <b>{copy.lookingFor}</b> in Gurugram.
        </p>
        <p className="mt-1 text-pretty text-muted">
          PGP in HR &amp; Organisation Strategy, Masters’ Union, class of 2027. BA in Psychology
          &amp; English, CHRIST University.
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <SiteLink
            href={LINKS.book}
            className="inline-flex min-h-11 items-center rounded-full bg-cta px-5 text-sm font-semibold text-white hover:bg-cta-hover"
          >
            Book 15 min
          </SiteLink>
          <a href={fromQuick(cv.href)} download className={pill}>
            {cv.shortLabel}
          </a>
          <SiteLink href={LINKS.email} className={pill}>
            Email
          </SiteLink>
          <SiteLink href={LINKS.linkedin} className={pill}>
            LinkedIn
          </SiteLink>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
          {HERO.offeredIn}
          <RoleToggle compact />
        </div>
      </header>

      <Block id="results" title="Top results">
        <ol className="mt-5 divide-y divide-line border-y border-line">
          {winsFor(role).map((win) => (
            <li key={win.id} className="grid gap-x-10 gap-y-4 py-6 sm:grid-cols-[1fr_auto]">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-pretty">{win.result}</h3>
                <p className="text-sm text-muted">{win.where}</p>
                <Facts>
                  <Fact name="His part">{win.part}</Fact>
                </Facts>
              </div>
              <dl className="flex gap-8 sm:row-span-2 sm:w-60 sm:justify-end sm:text-right">
                {win.stats.map(([value, label]) => (
                  <div key={label} className="flex flex-col-reverse justify-end">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="text-2xl font-semibold tracking-tight whitespace-nowrap">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <SiteLink quick href={win.source} className={`${source} -mt-2 justify-self-start`}>
                Case log<span className="sr-only">: {win.where}</span>
              </SiteLink>
            </li>
          ))}
        </ol>
      </Block>

      <Block id="projects" title="Projects: what was made, what was proposed">
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {PROJECTS.map((project) => (
            <Case key={project.id} project={project} />
          ))}
        </ul>
      </Block>

      <aside className="mt-14 rounded-3xl bg-surface p-6 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Have a few more minutes?</h2>
          <p className="mt-1 text-pretty text-muted">
            The same story as a 3D tour: a Doodle, a drive through his career and a small game.
          </p>
        </div>
        <a
          href={tourUrl(role)}
          className={`${pill} mt-4 shrink-0 border-fg/25 whitespace-nowrap sm:mt-0`}
        >
          Take the 3D tour
        </a>
      </aside>
      <p className="mt-8 text-sm text-muted">
        Every figure about his work is from his CV and case files.
      </p>
    </main>
  );
}

const source =
  'mr-5 inline-flex min-h-6 items-center text-sm text-link underline-offset-4 hover:underline';

function Case({ project: { id, name } }: { project: Project }) {
  const { status, part, made, proposed, result, note, sources } = CASE_PROOF[id];
  return (
    <li className="flex gap-4 py-6 sm:gap-6">
      <span className="size-16 shrink-0 rounded-2xl bg-surface sm:size-24 sm:rounded-3xl">
        <ProjectObject id={id} className="size-full" />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-lg font-semibold tracking-tight">
          {name} <StatusChip status={status} />
        </h3>
        <Facts>
          <Fact name="His part">{part}</Fact>
          <Fact name={status === 'live' ? 'Shipped' : 'Made'}>
            <RichText html={made} />
          </Fact>
          {proposed && <Fact name="Proposed">{proposed}</Fact>}
          {result && (
            <Fact name="Result">
              <RichText html={result} />
            </Fact>
          )}
        </Facts>
        {note && <p className="mt-2 text-sm text-pretty text-muted">{note}</p>}
        <p className="mt-2">
          {sources.map(([label, href]) => (
            <SiteLink key={label} quick href={href} className={source}>
              {label}
              <span className="sr-only">: {name}</span>
            </SiteLink>
          ))}
        </p>
      </div>
    </li>
  );
}

const Facts = ({ children }: { children: ReactNode }) => (
  <dl className="mt-3 space-y-1.5 text-[0.95rem] leading-relaxed">{children}</dl>
);

const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="sm:grid sm:grid-cols-[5.5rem_1fr]">
    <dt className="text-sm leading-relaxed text-muted sm:pt-px">{name}</dt>
    <dd className="text-pretty">{children}</dd>
  </div>
);

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-14">
      <h2 id={id} className="text-2xl font-semibold tracking-tight text-pretty">
        {title}
      </h2>
      {children}
    </section>
  );
}
