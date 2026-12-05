import { useEffect, useState } from 'react';
import type { FragmentRecord } from '../data/fragments';
import { useI18n } from '../lib/i18n';

type FragmentDetailProps = {
  fragment: FragmentRecord;
  pinned?: boolean;
  onClose: () => void;
  onTogglePin?: (id: string) => void;
  onFollowThread?: (id: string) => void;
  onHide?: (id: string) => void;
};

export function FragmentDetail({ fragment, pinned, onClose, onTogglePin, onFollowThread, onHide }: FragmentDetailProps) {
  const { t } = useI18n();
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
        <button className="detail-close" onClick={requestClose} aria-label={t('detail.close_aria')}>×</button>
        <div className="detail-index">
          <span>{t('detail.kicker')}</span>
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
              <p className="detail-eyebrow">
                {t('detail.other_side')} <span>/ {t('detail.personal_context')}</span>
              </p>
              <h2>{fragment.annotation || t('detail.no_annotation')}</h2>
              <div className="detail-source-line">
                <strong>{t('detail.related_count', { n: String(fragment.relatedIds.length).padStart(2, '0') })}</strong>
                <small>{t('detail.follow_hint')}</small>
              </div>
              <div className="detail-tags">{fragment.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
          </div>
        </div>

        {showSource && (
          <div className="detail-source-panel" role="status">
            <span>{t('detail.source_label')}</span>
            <strong>{fragment.book} — {fragment.author}</strong>
            <small>
              {t('detail.source_meta', {
                locator: fragment.locator,
                date: fragment.date,
                tags: fragment.tags.join(', '),
              })}
            </small>
          </div>
        )}

        <div className="detail-actions">
          <button className="detail-primary-action" onClick={() => setFlipped((f) => !f)}>
            {flipped ? t('detail.return_quote') : t('detail.turn')} <span>↗</span>
          </button>
          {onTogglePin && (
            <button onClick={() => onTogglePin(fragment.id)}>{pinned ? t('detail.unpin') : t('detail.pin')}</button>
          )}
          {onFollowThread && (
            <button onClick={() => onFollowThread(fragment.id)}>{t('detail.follow')}</button>
          )}
          <button onClick={() => setShowSource((s) => !s)}>{showSource ? t('detail.close_source') : t('detail.view_source')}</button>
          {onHide && (
            <button className="detail-hide-action" onClick={() => onHide(fragment.id)}>{t('detail.hide')}</button>
          )}
        </div>
      </section>
    </div>
  );
}
