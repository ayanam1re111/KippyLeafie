import { useEffect, useRef, useState } from 'react';
import type { FragmentRecord } from '../../data/fragments';
import { useI18n } from '../../lib/i18n';
import { useDialog } from '../../lib/useDialog';

export default function ArchiveFragmentDetail({
  fragment,
  onClose,
  onDelete,
}: {
  fragment: FragmentRecord;
  onClose: () => void;
  onDelete?: () => Promise<void> | void;
}) {
  const { t } = useI18n();
  const [isLeaving, setIsLeaving] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const closeTimer = useRef<number | null>(null);

  const origin = fragment.origin ?? 'excerpt';
  const canFlip = origin === 'excerpt';
  const originLabel =
    origin === 'thought'
      ? t('detail.origin_thought')
      : fragment.annotation.trim()
        ? t('detail.origin_excerpt_thought')
        : t('detail.origin_excerpt');

  useEffect(() => {
    setIsFlipped(false);
    setConfirmDelete(false);
    setDeleting(false);
    setDeleteError('');
  }, [fragment.id]);

  const requestDelete = async () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete();
    } catch {
      setDeleteError(t('detail.delete_error'));
      setDeleting(false);
    }
  };

  const close = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    closeTimer.current = window.setTimeout(onClose, 360);
  };
  const dialogRef = useDialog<HTMLElement>(close);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    },
    [],
  );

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
        ref={dialogRef}
        tabIndex={-1}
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

        <div className={`detail-sheet archive-detail-sheet ${isFlipped && canFlip ? 'is-flipped' : ''}`}>
          <div className="detail-sheet-inner">
            <article className="detail-sheet-face detail-sheet-front">
              <p className="detail-eyebrow">
                {originLabel}
                {canFlip && <span> / {t('archivedetail.quote_source')}</span>}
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
              {fragment.annotation.trim() ? (
                <h2>{fragment.annotation}</h2>
              ) : (
                <p className="detail-empty-annotation">{t('detail.no_annotation')}</p>
              )}

              <div className="detail-source-line">
                <strong>{fragment.book}</strong>
                <small>{t('archivedetail.recorded', { date: fragment.date })}</small>
              </div>
            </article>
          </div>
        </div>

        {(canFlip || onDelete) && (
          <div className="archive-detail-actions">
            {canFlip && (
              <button
                type="button"
                className="quiet-action"
                onClick={() => setIsFlipped((current) => !current)}
              >
                {isFlipped ? t('archivedetail.read_quote') : t('archivedetail.read_note')}
              </button>
            )}
            {onDelete && (confirmDelete ? (
              <span className="archive-delete-confirm">
                <em>{t('detail.delete_confirm')}</em>
                <button
                  type="button"
                  className="quiet-action archive-delete-yes"
                  onClick={requestDelete}
                  disabled={deleting}
                >
                  {deleting ? t('detail.deleting') : t('detail.delete_yes')}
                </button>
                <button
                  type="button"
                  className="quiet-action"
                  onClick={() => setConfirmDelete(false)}
                  disabled={deleting}
                >
                  {t('detail.delete_cancel')}
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="quiet-action archive-delete-action"
                onClick={() => {
                  setConfirmDelete(true);
                  setDeleteError('');
                }}
              >
                {t('detail.delete')}
              </button>
            ))}
          </div>
        )}
        {deleteError && <p className="archive-delete-error" role="alert">{deleteError}</p>}

        <div className="detail-source-panel archive-source-panel">
          <span>{t('archivedetail.source_lock')}</span>
          <strong>{fragment.book}</strong>
          <small>{fragment.author} · {fragment.date} · {fragment.locator}</small>
        </div>
      </section>
    </div>
  );
}
