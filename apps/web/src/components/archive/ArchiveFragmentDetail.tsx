import { useEffect, useRef, useState } from 'react';
import type { FragmentRecord } from '../../data/fragments';
import { useI18n } from '../../lib/i18n';

export default function ArchiveFragmentDetail({
  fragment,
  onClose,
}: {
  fragment: FragmentRecord;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [isLeaving, setIsLeaving] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const closeTimer = useRef<number | null>(null);

  const close = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    closeTimer.current = window.setTimeout(onClose, 360);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
    // close 只依赖 setState 与 onClose；isLeaving 用于防重复触发。
  }, []);

  return (
    <div
      className={`fragment-detail-overlay archive-detail-overlay ${isLeaving ? 'is-leaving' : ''}`}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="wipe-panels" aria-hidden="true">
        <span /><span /><span /><span />
      </div>

      <section
        className="fragment-detail archive-fragment-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="archive-detail-title"
      >
        <button className="detail-close" type="button" aria-label={t('archivedetail.close')} onClick={close}>
          ×
        </button>

        <div className="detail-index">
          <span>FRG / {fragment.id}</span>
          <span>{fragment.locator}</span>
        </div>

        <div className={`detail-sheet archive-detail-sheet ${isFlipped ? 'is-flipped' : ''}`}>
          <div className="detail-sheet-inner">
            <article className="detail-sheet-face detail-sheet-front">
              <p className="detail-eyebrow">
                {fragment.type} <span>/ {t('archivedetail.quote_source')}</span>
              </p>
              <h2 id="archive-detail-title">{fragment.body}</h2>

              <div className="detail-tags" aria-label={t('archivedetail.tag_aria')}>
                {fragment.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>

              <div className="detail-source-line">
                <strong>{fragment.book}</strong>
                <small>
                  {fragment.author} · {fragment.date} · {fragment.locator}
                </small>
              </div>
            </article>

            <article className="detail-sheet-face detail-sheet-back">
              <p className="detail-eyebrow">
                {t('archivedetail.copy')} <span>/ {t('archivedetail.later')}</span>
              </p>
              <h2>{fragment.annotation || t('archivedetail.no_annotation')}</h2>

              <div className="detail-source-line">
                <strong>{fragment.book}</strong>
                <small>{t('archivedetail.recorded', { date: fragment.date })}</small>
              </div>
            </article>
          </div>
        </div>

        <div className="archive-detail-actions">
          <button
            type="button"
            className="quiet-action"
            onClick={() => setIsFlipped((current) => !current)}
          >
            {isFlipped ? t('archivedetail.read_quote') : t('archivedetail.read_note')}
          </button>
        </div>

        <div className="detail-source-panel archive-source-panel">
          <span>{t('archivedetail.source_lock')}</span>
          <strong>{fragment.book}</strong>
          <small>{fragment.author} · {fragment.date} · {fragment.locator}</small>
        </div>
      </section>
    </div>
  );
}
