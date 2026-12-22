import type { Role } from '@/data/portfolioData';

/** The main site opens on the matching pitch when the link carries ?mode=fo. */
export function hrefForRole(href: string, role: Role): string {
  if (role !== 'chief-of-staff') return href;
  if (href.startsWith('../../#')) return href.replace('../../#', '../../?mode=fo#');
  if (href.startsWith('https://adityajain1911.github.io/?')) return href.replace('?', '?mode=fo&');
  return href;
}

/** Anything that leaves this page, apart from mailto: and in-page links, opens in a new tab. */
export const newTabProps = (href: string) =>
  /^(https:|\.\.\/\.\.\/)/.test(href) ? { target: '_blank', rel: 'noopener' } : {};
