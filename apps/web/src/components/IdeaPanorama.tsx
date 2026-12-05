import type { CSSProperties } from 'react';
import { TAG_ACCENTS, TAG_PAPERS, PALETTE } from '../three/palette';
import { previewFragments } from '../data/fragments';
import type { FragmentRecord } from '../data/fragments';

const PAPER_INDEX: Record<FragmentRecord['variant'], number> = {
  hero: 0,
  fold: 1,
  strip: 2,
  index: 3,
  wide: 4,
};

export default function IdeaPanorama({
  seed,
  onClose,
  onSelect,
}: {
  seed: FragmentRecord;
  onClose: () => void;
  onSelect: (fragment: FragmentRecord) => void;
}) {
  return (
    <div className="idea-panorama" role="dialog" aria-modal="true" aria-label="All margin ideas panorama">
      <header className="idea-panorama-header">
        <span>ALL MARGINS</span>
        <strong>{String(previewFragments.length).padStart(2, '0')}</strong>
        <button type="button" aria-label="Close panorama" onClick={onClose}>×</button>
      </header>

      <div className="idea-panorama-grid">
        {previewFragments.map((fragment, index) => {
          const paper = TAG_PAPERS[PAPER_INDEX[fragment.variant]];
          const accent = TAG_ACCENTS[index % TAG_ACCENTS.length];
          const vars = {
            '--idea-paper': paper.paper,
            '--idea-ink': paper.name === 'wine' ? PALETTE.bg : PALETTE.ink,
            '--idea-accent': accent,
          } as CSSProperties;

          return (
            <button
              key={fragment.id}
              type="button"
              className={`idea-panorama-receipt ${fragment.id === seed.id ? 'is-seed' : ''}`}
              style={vars}
              onClick={() => onSelect(fragment)}
            >
              <small>*** READING RECEIPT — {String(index + 1).padStart(2, '0')} ***</small>
              <strong>{fragment.book}</strong>
              <em>{fragment.author}</em>
              <span className="idea-receipt-divider" />
              <span className="idea-receipt-body">{fragment.body}</span>
              <span className="idea-receipt-meta">
                <b>{fragment.date}</b>
                <b>{fragment.locator}</b>
              </span>
              <i>TOTAL $ STILL READING</i>
            </button>
          );
        })}
      </div>
    </div>
  );
}
