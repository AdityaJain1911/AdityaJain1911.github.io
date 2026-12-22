import type { ReactNode } from 'react';
import { ExplodedCaseStudy } from './ExplodedCaseStudy';
import { SearchHistory } from './SearchHistory';

/** #history. `opening` comes first, right below #offline, then the results and the list. */
export function History({ opening }: { opening: ReactNode }) {
  return (
    <section id="history" tabIndex={-1} aria-labelledby="history-title" className="outline-none">
      {opening}
      <ExplodedCaseStudy />
      <SearchHistory />
    </section>
  );
}
