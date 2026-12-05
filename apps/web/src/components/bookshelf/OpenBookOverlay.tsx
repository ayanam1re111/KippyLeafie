import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { bookByTitle, fragmentsByBook } from '../../data/books';
import type { ShelfDisplayBook } from '../../data/shelfDisplay';
import type { FragmentRecord } from '../../data/fragments';

const MONTHS: Record<string, number> = {
  JAN: 0, FEB: 1, MAR: 2, APR: 3, MAY: 4, JUN: 5,
  JUL: 6, AUG: 7, SEP: 8, OCT: 9, NOV: 10, DEC: 11,
};

function dateValue(date: string): number {
  const match = /^(\d{1,2})\s+([A-Z]{3})\s+(\d{4})$/i.exec(date);
  if (!match) return 0;
  return Date.UTC(Number(match[3]), MONTHS[match[2].toUpperCase()] ?? 0, Number(match[1]));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = parseInt(hex.replace('#', ''), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function mix(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const target = amount > 0 ? 255 : 0;
  const p = Math.abs(amount);
  const channel = (v: number) => Math.round(v + (target - v) * p).toString(16).padStart(2, '0');
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

export default function OpenBookOverlay({
  book,
  onClose,
  onOpenCapture,
}: {
  book: ShelfDisplayBook;
  onClose: () => void;
  onOpenCapture: (fragmentId: string) => void;
}) {
  const record = bookByTitle(book.title);
  const [coverColor, setCoverColor] = useState('#A99BB8');
  const [activeThoughtId, setActiveThoughtId] = useState<string | null>(null);

  const fragments = useMemo(() => {
    return [...fragmentsByBook(book.title)]
      .sort((a, b) => dateValue(a.date) - dateValue(b.date))
      .slice(0, 5);
  }, [book.title]);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = book.cover;
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 72;
      canvas.height = 72;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.drawImage(image, 0, 0, 72, 72);
      const data = context.getImageData(0, 0, 72, 72).data;
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const rr = data[i];
        const gg = data[i + 1];
        const bb = data[i + 2];
        const max = Math.max(rr, gg, bb);
        const min = Math.min(rr, gg, bb);
        const saturation = max === 0 ? 0 : (max - min) / max;
        const brightness = (rr + gg + bb) / 3;
        if (saturation > 0.12 && brightness > 42 && brightness < 235) {
          r += rr;
          g += gg;
          b += bb;
          count += 1;
        }
      }
      if (count > 0) {
        const channel = (value: number) => Math.round(value / count).toString(16).padStart(2, '0');
        setCoverColor(`#${channel(r)}${channel(g)}${channel(b)}`);
      }
    };
  }, [book.cover]);

  const openThought = (fragment: FragmentRecord) => {
    setActiveThoughtId(fragment.id);
    window.setTimeout(() => onOpenCapture(fragment.id), 220);
  };

  return (
    <div
      className="ob-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title} open archive book`}
      style={{ '--book-cover-color': coverColor, '--book-cover-soft': mix(coverColor, 0.58) } as CSSProperties}
    >
      <button className="open-book-close ob-close" type="button" aria-label="Close book" onClick={onClose}>×</button>

      <div className="ob-table-shadow" aria-hidden="true" />
      <img className="ob-fly-cover" src={book.cover} alt="" aria-hidden="true" />

      <div className="ob-book">
        <div className="ob-cover-edge ob-cover-left" aria-hidden="true" />
        <div className="ob-cover-edge ob-cover-right" aria-hidden="true" />
        <div className="ob-ribbon" aria-hidden="true" />

        <section className="ob-page ob-left">
          <div className="ob-paper-grain" aria-hidden="true" />
          <header className="ob-title-block">
            <p className="ob-kicker">ARCHIVE OPEN BOOK / {book.no}</p>
            <h2>{book.title.replace(' ', ' / ')}</h2>
            <p className="ob-author">{book.author}</p>
          </header>

          <div className="ob-meta-plate" aria-label="Book metadata">
            <div>
              <span>READING DATES</span>
              <b>{book.date.toUpperCase()}</b>
            </div>
            <div>
              <span>PAGES</span>
              <b>{record?.totalPages ?? '—'}</b>
            </div>
            <div>
              <span>FRAGMENTS</span>
              <b>{fragments.length}</b>
            </div>
          </div>

          <figure className="ob-cover-plate">
            <img src={book.cover} alt={`${book.title} cover`} />
            <figcaption>COVER PLATE / {book.no}</figcaption>
          </figure>

          <div className="ob-description">
            {[book.summary].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>

          <footer className="ob-page-foot">
            <span>{book.title.toUpperCase()}</span>
            <span>{book.no} / 018</span>
          </footer>
        </section>

        <div className="ob-gutter" aria-hidden="true" />

        <section className="ob-page ob-right">
          <div className="ob-paper-grain" aria-hidden="true" />
          <header className="ob-chronology-head">
            <span>CHRONOLOGY</span>
            <em>of thoughts</em>
          </header>

          <div className="ob-thoughts">
            {fragments.length === 0 ? (
              <div className="ob-empty">
                <span>NO FRAGMENTS YET</span>
                <p>This page is still waiting for its first margin.</p>
              </div>
            ) : fragments.map((fragment, index) => (
              <button
                key={fragment.id}
                type="button"
                className={`ob-thought ${activeThoughtId === fragment.id ? 'is-active' : ''}`}
                onClick={() => openThought(fragment)}
              >
                <span className="ob-thought-no">{String(index + 1).padStart(2, '0')}</span>
                <span className="ob-thought-main">
                  <small>{fragment.locator || fragment.date}</small>
                  <strong>{fragment.type.toUpperCase()}</strong>
                  <p>{fragment.body}</p>
                </span>
                <span className="ob-thought-open">Open</span>
              </button>
            ))}
          </div>

          <footer className="ob-page-foot ob-right-foot">
            <span>SOURCE LOCK</span>
            <span>{fragments.length ? `${fragments.length} MARGINS` : 'WAITING'}</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
