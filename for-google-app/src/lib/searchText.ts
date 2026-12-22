/** Tags and entities, which a search must neither match nor break */
const MARKUP = /(<[^>]+>|&[a-z0-9#]+;)/i;

const strip = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
/** Curly quotes and long dashes are hard to type, so they don't count */
const simple = (text: string) => text.toLowerCase().replace(/['’‘]/g, '').replace(/[–—]/g, '-');

/** The words of a search, ready to compare */
export const wordsOf = (query: string): string[] => simple(query).split(/\s+/).filter(Boolean);

/** Every word is somewhere in the text, in any order */
export function hasWords(html: string, words: readonly string[]): boolean {
  const text = simple(strip(html));
  return words.every((word) => text.includes(word));
}

const pattern = (word: string) =>
  [...word]
    .map((ch) => (ch === '-' ? '[-–—]' : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join("['’‘]?");

/** Wraps each match in <mark>. Only the page's own text ends up in the result. */
export function markWords(html: string, words: readonly string[]): string {
  if (!words.length) return html;
  const longestFirst = [...words].sort((a, b) => b.length - a.length);
  const match = new RegExp(`(${longestFirst.map(pattern).join('|')})`, 'gi');
  return html
    .split(MARKUP)
    .map((part, i) => (i % 2 ? part : part.replace(match, '<mark>$1</mark>')))
    .join('');
}
