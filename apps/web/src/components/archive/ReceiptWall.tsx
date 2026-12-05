import { useState, type CSSProperties } from 'react';
import { TAG_ACCENTS, TAG_PAPERS, PALETTE } from '../../three/palette';
import { locatorToProgress, type BookRecord } from '../../data/books';
import type { FragmentRecord } from '../../data/fragments';

const PAPER_INDEX_BY_VARIANT: Record<FragmentRecord['variant'], number> = {
  hero: 0,
  fold: 1,
  strip: 2,
  index: 3,
  wide: 4,
};

export default function ReceiptWall({
  book,
  fragments,
  onSelect,
}: {
  book: BookRecord;
  fragments: FragmentRecord[];
  onSelect: (fragment: FragmentRecord) => void;
}) {
  const [flippedIds, setFlippedIds] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setFlippedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <aside className="archive-receipt-wall" aria-label="Pinned fragment receipts">
      <header>
        <span>PINBOARD</span>
        <strong>{fragments.length} MARGINS</strong>
      </header>

      {fragments.length === 0 ? (
        <p className="archive-wall-empty">
          This book is waiting for its first margin.
        </p>
      ) : (
        <div className="archive-receipt-grid">
          {fragments.map((fragment, index) => {
            const paperIndex = PAPER_INDEX_BY_VARIANT[fragment.variant];
            const paper = TAG_PAPERS[paperIndex];
            const accent = TAG_ACCENTS[index % TAG_ACCENTS.length];
            const progress = locatorToProgress(fragment.locator, book.totalPages);
            const flipped = flippedIds.has(fragment.id);

            const styleVars = {
              '--receipt-paper': paper.paper,
              '--receipt-ink': paper.name === 'wine' ? PALETTE.bg : PALETTE.ink,
              '--receipt-accent': accent,
            } as CSSProperties;

            return (
              <article className="archive-receipt-shell" key={fragment.id} style={styleVars}>
                <button
                  type="button"
                  className={`archive-receipt ${flipped ? 'is-flipped' : ''}`}
                  aria-pressed={flipped}
                  aria-label={`${flipped ? 'Show quote' : 'Show margin note'} for ${fragment.locator}`}
                  onClick={() => toggle(fragment.id)}
                >
                  <span className="archive-receipt-face archive-receipt-front">
                    <small>*** READING RECEIPT — {fragment.id} ***</small>
                    <strong>{fragment.book}</strong>
                    <em>{fragment.author}</em>
                    <span className="archive-receipt-divider" />
                    <span className="archive-receipt-body">{fragment.body}</span>
                    <span className="archive-receipt-meta">
                      <b>{fragment.date}</b>
                      <b>{fragment.locator}</b>
                    </span>
                    <i>{Math.round(progress * 100)}%</i>
                  </span>

                  <span className="archive-receipt-face archive-receipt-back">
                    <small>*** CARBON COPY / ANNOTATION ***</small>
                    <strong>MY MARGIN NOTE</strong>
                    <span className="archive-receipt-divider" />
                    <span className="archive-receipt-body">
                      {fragment.annotation || 'No margin note was added on this side yet.'}
                    </span>
                    <span className="archive-receipt-tags">
                      {fragment.tags.slice(0, 2).map((tag) => (
                        <b key={tag}>{tag}</b>
                      ))}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  className="archive-open-fragment"
                  onClick={() => onSelect(fragment)}
                >
                  OPEN FRG-{String(index + 1).padStart(2, '0')}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </aside>
  );
}
