'use client';

import { ForwardButton } from '@/components/history/ForwardButton';
import { RichText } from '@/components/ui/RichText';
import { useRole } from '@/context/RoleContext';
import { KNOWLEDGE_PANEL, LINKS, cvsFor } from '@/data/portfolioData';

const pill =
  'inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap';
const plain = `${pill} border border-line text-link hover:bg-fg/6 hover:no-underline`;

/** What Google shows beside the results: the person himself. */
export function KnowledgePanel() {
  const { role, copy } = useRole();

  return (
    <aside
      aria-label="About Aditya"
      // between a phone and a desktop the photo stands beside the facts, not above them
      className="h-fit overflow-hidden rounded-2xl border border-line sm:max-lg:grid sm:max-lg:grid-cols-[18rem_minmax(0,1fr)]"
    >
      <div className="h-fit p-2">
        {/* a hairline of the four colours round the photo */}
        <div className="rounded-xl bg-[linear-gradient(135deg,var(--google-blue),var(--google-red)_38%,var(--google-yellow)_66%,var(--google-green))] p-0.5">
          {/* The headshot belongs to the main site, outside this app's basePath */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={LINKS.headshot}
            alt="Aditya Jain, in a dark blazer and glasses"
            width={700}
            height={1243}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full rounded-[0.65rem] object-cover object-top"
          />
        </div>
      </div>

      <div className="p-5 pt-3 sm:max-lg:pt-5">
        <h3 className="text-2xl leading-tight font-semibold tracking-tight">
          {KNOWLEDGE_PANEL.name}
        </h3>
        <p className="mt-1 text-sm text-pretty text-muted">
          {KNOWLEDGE_PANEL.subtitle} {copy.name}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href={LINKS.book}
            target="_blank"
            rel="noopener"
            className={`${pill} bg-cta text-white hover:bg-cta-hover`}
          >
            Book 15 min
          </a>
          <a href={LINKS.email} className={plain}>
            Email
          </a>
          <a href={LINKS.linkedin} target="_blank" rel="noopener" className={plain}>
            LinkedIn
          </a>
          <ForwardButton className={plain} />
        </div>

        <dl className="mt-5 space-y-5 border-t border-line pt-5">
          {KNOWLEDGE_PANEL.facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-xs text-muted">
                <span aria-hidden>{fact.icon}</span> {fact.label}
              </dt>
              {fact.rows?.map((row) => (
                <dd key={row.title} className="mt-1.5 text-sm">
                  <RichText html={row.title} className="block font-semibold" />
                  {row.detail && <RichText html={row.detail} className="text-muted" />}
                </dd>
              ))}
              {fact.tags?.map((tag) => (
                <dd key={tag} className="mt-1.5 text-sm">
                  {tag}
                </dd>
              ))}
            </div>
          ))}
        </dl>

        <ul className="mt-5 grid gap-2 border-t border-line pt-5">
          {cvsFor(role).map((cv) => (
            <li key={cv.href}>
              <a
                href={cv.href}
                target="_blank"
                rel="noopener"
                className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 text-sm font-semibold hover:bg-fg/6"
              >
                <span aria-hidden>📄</span>
                <span>
                  <span className="block text-xs font-normal text-muted">CV</span>
                  {cv.label}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
