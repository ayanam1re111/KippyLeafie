import { useEffect, useState } from 'react';
import type { FragmentRecord } from '../data/fragments';

type FragmentDetailProps = {
  fragment: FragmentRecord;
  pinned: boolean;
  onClose: () => void;
  onTogglePin: (id: string) => void;
  onFollowThread: (id: string) => void;
  onHide: (id: string) => void;
};

export function FragmentDetail({ fragment, pinned, onClose, onTogglePin, onFollowThread, onHide }: FragmentDetailProps) {
  const [flipped, setFlipped] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const requestClose = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onClose, 380);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, leaving]);

  useEffect(() => {
    setFlipped(false);
    setShowSource(false);
  }, [fragment.id]);

  return (
    <div
      className={`fragment-detail-overlay ${leaving ? 'is-leaving' : ''}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="wipe-panels" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      <section className="fragment-detail" role="dialog" aria-modal="true" aria-labelledby="fragment-detail-title">
        <button className="detail-close" onClick={requestClose} aria-label="Close fragment detail">×</button>
        <div className="detail-index">
          <span>FRAGMENT DETAIL</span>
          <span>{fragment.date} / {fragment.locator}</span>
        </div>

        <div className={`detail-sheet ${flipped ? 'is-flipped' : ''}`}>
          <div className="detail-sheet-inner">
            <article className="detail-sheet-face detail-sheet-front">
              <p className="detail-eyebrow">{fragment.type.toUpperCase()} <span>/ {fragment.id.slice(-2).toUpperCase()}</span></p>
              <h2 id="fragment-detail-title">{fragment.body}</h2>
              <div className="detail-source-line">
                <strong>{fragment.book}</strong>
                <small>{fragment.author} · {fragment.locator}</small>
              </div>
              <div className="detail-tags">{fragment.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
            <article className="detail-sheet-face detail-sheet-back">
              <p className="detail-eyebrow">THE OTHER SIDE <span>/ PERSONAL CONTEXT</span></p>
              <h2>{fragment.annotation}</h2>
              <div className="detail-source-line">
                <strong>{fragment.relatedIds.length.toString().padStart(2, '0')} related fragments</strong>
                <small>Follow the thread to see them lit in the field.</small>
              </div>
              <div className="detail-tags">{fragment.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
          </div>
        </div>

        {showSource && (
          <div className="detail-source-panel" role="status">
            <span>VIEW SOURCE</span>
            <strong>{fragment.book} — {fragment.author}</strong>
            <small>{fragment.locator} · Recorded {fragment.date} · Filed under {fragment.tags.join(', ')}</small>
          </div>
        )}

        <div className="detail-actions">
          <button className="detail-primary-action" onClick={() => setFlipped((f) => !f)}>
            {flipped ? 'Return to the quote' : 'Turn the card'} <span>↗</span>
          </button>
          <button onClick={() => onTogglePin(fragment.id)}>{pinned ? 'Unpin fragment' : 'Pin fragment'}</button>
          <button onClick={() => onFollowThread(fragment.id)}>Follow the thread</button>
          <button onClick={() => setShowSource((s) => !s)}>{showSource ? 'Close source' : 'View source'}</button>
          <button className="detail-hide-action" onClick={() => onHide(fragment.id)}>Hide for now</button>
        </div>
      </section>
    </div>
  );
}
