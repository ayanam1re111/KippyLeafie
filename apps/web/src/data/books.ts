import { TAG_ACCENTS } from '../three/palette';
import { previewFragments, type FragmentRecord } from './fragments';

export type BookStatus = 'want' | 'reading' | 'finished';

export type BookRecord = {
  slug: string;
  title: string;
  author: string;
  status: BookStatus;
  totalPages: number;
  startedAt: string;
  finishedAt: string | null;
  accent: string;
  favorite: boolean;
  chapters: Array<[number, number]>;
};

export function titleToSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untitled';
}

export function chaptersFor(totalPages: number): Array<[number, number]> {
  return Array.from({ length: 12 }, (_, index) => [
    Math.max(1, Math.floor((totalPages * index) / 12) + 1),
    Math.max(1, Math.floor((totalPages * (index + 1)) / 12)),
  ] as [number, number]);
}

function makeBook(
  title: string,
  author: string,
  status: BookStatus,
  totalPages: number,
  startedAt: string,
  finishedAt: string | null,
  accentIndex: number,
): BookRecord {
  return {
    slug: titleToSlug(title),
    title,
    author,
    status,
    totalPages,
    startedAt,
    finishedAt,
    accent: TAG_ACCENTS[accentIndex % TAG_ACCENTS.length],
    favorite: false,
    chapters: chaptersFor(totalPages),
  };
}

const baseBooks: BookRecord[] = [
  makeBook('The Creative Act', 'Rick Rubin', 'reading', 288, '12 SEP 2026', null, 0),
  makeBook('Invisible Cities', 'Italo Calvino', 'reading', 176, '27 SEP 2026', null, 1),
  makeBook('Ways of Seeing', 'John Berger', 'finished', 176, '18 MAY 2026', '02 AUG 2026', 2),
  makeBook('Bluets', 'Maggie Nelson', 'finished', 112, '08 AUG 2026', '24 AUG 2026', 3),
  makeBook('The Book of Disquiet', 'Fernando Pessoa', 'reading', 384, '20 JUN 2026', null, 4),
  makeBook('The Left Hand of Darkness', 'Ursula K. Le Guin', 'finished', 304, '10 JUN 2026', '30 JUL 2026', 5),
  makeBook('On Writing', 'Ursula K. Le Guin', 'reading', 176, '28 JUL 2026', null, 6),
  makeBook('The Rings of Saturn', 'W. G. Sebald', 'finished', 296, '01 JUL 2026', '19 JUL 2026', 7),

  // Books without fragments in the current mock archive.
  makeBook('The Writing Life', 'Annie Dillard', 'want', 128, '02 NOV 2026', null, 8),
  makeBook('A Pattern Language', 'Christopher Alexander', 'want', 352, '06 NOV 2026', null, 9),
  makeBook('The Poetics of Space', 'Gaston Bachelard', 'want', 288, '10 NOV 2026', null, 10),
  makeBook('The Faraway Nearby', 'Rebecca Solnit', 'reading', 256, '16 NOV 2026', null, 11),
  makeBook('The Peregrine', 'J. A. Baker', 'finished', 256, '11 APR 2026', '29 MAY 2026', 12),
  makeBook('On Love', 'Alain de Botton', 'finished', 208, '10 NOV 2024', '20 DEC 2024', 13),
  makeBook('Notes on Camp', 'Susan Sontag', 'finished', 128, '02 SEP 2024', '18 SEP 2024', 14),
  makeBook('Wabi-Sabi for Artists, Designers, Poets & Philosophers', 'Leonard Koren', 'want', 96, '08 AUG 2024', null, 15),
  makeBook('The Garden Against Time', 'Olivia Laing', 'want', 320, '04 AUG 2024', null, 16),
  makeBook('On Photography', 'Susan Sontag', 'finished', 176, '12 MAR 2024', '02 APR 2024', 17),

];


const favoriteTitles = new Set([
  'The Creative Act',
  'Invisible Cities',
  'Ways of Seeing',
  'Bluets',
]);

const baseBooksWithFavorites = baseBooks.map((book) => ({
  ...book,
  favorite: favoriteTitles.has(book.title),
}));

const baseTitles = new Set(baseBooksWithFavorites.map((book) => book.title));

/*
 * 数据契约 fallback：
 * fragments.ts 是只读基线；若未来新增了尚未登记的 book，现场生成
 * status='reading'、totalPages=300 的 BookRecord，并用注释标明。
 */
const fallbackBooks: BookRecord[] = previewFragments
  .filter((fragment) => !baseTitles.has(fragment.book))
  .map((fragment, index) => makeBook(
    fragment.book,
    fragment.author || 'Archive author',
    'reading',
    300,
    '18 OCT 2026',
    null,
    index,
  ));

const uniqueFallbackBooks = Array.from(
  new Map(fallbackBooks.map((book) => [book.title, book])).values(),
);

export const previewBooks: BookRecord[] = [...baseBooksWithFavorites, ...uniqueFallbackBooks];

export function bookBySlug(slug: string): BookRecord | undefined {
  return previewBooks.find((book) => book.slug === slug);
}

export function bookByTitle(title: string): BookRecord | undefined {
  return previewBooks.find((book) => book.title === title);
}

export function fragmentsByBook(title: string): FragmentRecord[] {
  return previewFragments.filter((fragment) => fragment.book === title);
}

export function locatorToProgress(locator: string, totalPages: number): number {
  const pageMatch = /(?:^|[\s·])P\.\s*(\d+)/i.exec(locator);

  if (pageMatch) {
    const page = Number(pageMatch[1]);
    return Math.min(1, Math.max(0, page / Math.max(1, totalPages)));
  }

  const chapterMatch = /(?:^|[\s·])CH\.\s*(\d+)/i.exec(locator);

  if (chapterMatch) {
    const chapterNumber = Number(chapterMatch[1]);
    const chapters = chaptersFor(totalPages);
    const chapter = chapters[chapterNumber - 1];

    if (chapter) {
      const [start, end] = chapter;
      return Math.min(1, Math.max(0, (start + Math.max(1, end - start) * 0.25) / totalPages));
    }

    return Math.min(1, Math.max(0, chapterNumber * 0.1));
  }

  return 0.5;
}

const MONTH_INDEX: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

function archiveDateValue(date: string): number {
  const match = /^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/i.exec(date);
  if (!match) return 0;

  const month = MONTH_INDEX[match[2].toUpperCase()];
  if (month === undefined) return 0;

  return Date.UTC(Number(match[3]), month, Number(match[1]));
}

export function bookProgress(book: BookRecord): number {
  if (book.status === 'finished') return 1;
  if (book.status === 'want') return 0;

  const fragments = fragmentsByBook(book.title);
  if (fragments.length === 0) return 0.04;

  const latest = [...fragments].sort(
    (a, b) => archiveDateValue(b.date) - archiveDateValue(a.date),
  )[0];

  return locatorToProgress(latest.locator, book.totalPages);
}
