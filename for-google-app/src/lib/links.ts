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

const mode = (role: Role) => (role === 'chief-of-staff' ? '?mode=fo' : '');
/** Between this page and its quick view. Whole page loads on purpose: neither needs the other. */
export const quickUrl = (role: Role) => `quick/${mode(role)}`;
export const tourUrl = (role: Role) => `../${mode(role)}`;

/** The main site's links are written for /for/google/. The quick view sits one folder deeper. */
export const fromQuick = (href: string) => (href.startsWith('../../') ? `../${href}` : href);
