import type { Html } from '@/data/portfolioData';

/** Renders trusted inline markup from portfolioData.ts. Never pass it user input. */
export function RichText({ html, className }: { html: Html; className?: string }) {
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
