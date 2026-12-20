import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { FragmentRecord } from '../data/fragments';
import { fragmentsApi, type ApiFragment } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useDialog } from '../lib/useDialog';
import { ageOf } from '../lib/time';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type FragmentDetailProps = {
  fragment: FragmentRecord;
  pinned?: boolean;
  onClose: () => void;
  onTogglePin?: (id: string) => void;
  onHide?: (id: string) => void;
  onDelete?: (id: string) => Promise<void> | void;
  onFollow?: (id: string) => void;
};

function relatedText(item: ApiFragment): string {
  return item.excerpt_text?.trim() || item.content_text?.trim() || item.title?.trim() || '';
}

export function FragmentDetail({ fragment, pinned, onClose, onTogglePin, onHide, onDelete, onFollow }: FragmentDetailProps) {
  const { t } = useI18n();
  const { status } = useAuth();
  const [flipped, setFlipped] = useState(false);
  const navigate = useNavigate();
  const [showSource, setShowSource] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [related, setRelated] = useState<ApiFragment[]>([]);
  const [relatedStatus, setRelatedStatus] = useState<'loading' | 'loaded' | 'error'>('loaded');
  const closeTimer = useRef<number | null>(null);

  const origin = fragment.origin ?? 'excerpt';
  const canFlip = origin === 'excerpt';
  const originLabel =
    origin === 'thought'
      ? t('detail.origin_thought')
      : fragment.annotation.trim()
        ? t('detail.origin_excerpt_thought')
        : t('detail.origin_excerpt');

  const requestClose = () => {
    if (leaving) return;
    setLeaving(true);
    closeTimer.current = window.setTimeout(onClose, 380);
  };
  const dialogRef = useDialog<HTMLElement>(requestClose);

  useEffect(
    () => () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    setFlipped(false);
    setShowSource(false);
    setShowMore(false);
    setConfirmDelete(false);
    setDeleting(false);
    setDeleteError('');
  }, [fragment.id]);

  useEffect(() => {
    if (status !== 'authenticated' || !UUID.test(fragment.id)) {
      setRelated([]);
      setRelatedStatus('loaded');
      return;
    }
    let active = true;
    setRelated([]);
    setRelatedStatus('loading');
    fragmentsApi
      .connections(fragment.id, 'confirmed')
      .then((connections) => {
        if (!active) return;
        const seen = new Set<string>();
        const others: ApiFragment[] = [];
        for (const connection of connections) {
          const other = connection.other_fragment;
          if (!other || seen.has(other.id)) continue;
          seen.add(other.id);
          others.push(other);
        }
        setRelated(others);
        setRelatedStatus('loaded');
      })
      .catch(() => {
        if (!active) return;
        setRelatedStatus('error');
      });
    return () => {
      active = false;
    };
  }, [fragment.id, status]);

  const requestDelete = async () => {
    if (!onDelete || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await onDelete(fragment.id);
    } catch {
      setDeleteError(t('detail.delete_error'));
      setDeleting(false);
    }
  };

  const age = ageOf(fragment.createdAt);
  const ageLine = age
    ? age.unit === 'today' || age.unit === 'yesterday'
      ? t(`detail.age_${age.unit}`)
      : t(`detail.age_${age.unit}`, { n: String(age.value) })
    : '';

  // PRD 3.1: "View source" opens the real Book Archive and lands on this fragment.
  // Independent thoughts have no book, so they just reveal their own source note.
  const viewSource = () => {
    if (fragment.bookId) {
      navigate(`/book/${encodeURIComponent(fragment.bookId)}?fragment=${encodeURIComponent(fragment.id)}`);
      return;
    }
    setShowSource((current) => !current);
  };

  const relatedCount = relatedStatus === 'loaded' ? related.length : fragment.relatedIds.length;
  const hasAnnotation = Boolean(fragment.annotation.trim());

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
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="fragment-detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fragment-detail-title"
      >
        <button className="detail-close" onClick={requestClose} aria-label={t('detail.close_aria')}>×</button>
        <div className="detail-index">
          <span>{t('detail.kicker')}</span>
          <span>{[fragment.date, fragment.locator].filter(Boolean).join(' / ')}</span>
        </div>
        {ageLine && <p className="detail-age">{ageLine}</p>}

        <div className={`detail-sheet ${flipped && canFlip ? 'is-flipped' : ''}`}>
          <div className="detail-sheet-inner">
            <article className="detail-sheet-face detail-sheet-front">
              <p className="detail-eyebrow">{originLabel} <span>/ {fragment.id.slice(-2).toUpperCase()}</span></p>
              <h2 id="fragment-detail-title">{fragment.body}</h2>
              <div className="detail-source-line">
                <strong>{fragment.book}</strong>
                <small>{[fragment.author, fragment.locator].filter(Boolean).join(' · ')}</small>
              </div>
              <div className="detail-tags">{fragment.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
            <article className="detail-sheet-face detail-sheet-back">
              <p className="detail-eyebrow">
                {t('detail.other_side')} <span>/ {t('detail.personal_context')}</span>
              </p>
              {hasAnnotation ? (
                <h2>{fragment.annotation}</h2>
              ) : (
                <p className="detail-empty-annotation">{t('detail.no_annotation')}</p>
              )}
              <div className="detail-source-line">
                <strong>{t('detail.related_count', { n: String(relatedCount).padStart(2, '0') })}</strong>
                <small>{t('detail.follow_hint')}</small>
              </div>
              <div className="detail-tags">{fragment.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
            </article>
          </div>
        </div>

        {showSource && (
          <div className="detail-source-panel" role="status">
            <span>{t('detail.source_label')}</span>
            <strong>{fragment.bookId ? `${fragment.book} — ${fragment.author}` : t('detail.source_independent')}</strong>
            <small>
              {t('detail.source_meta', {
                locator: fragment.locator,
                date: fragment.date,
                tags: fragment.tags.join(', '),
              })}
            </small>
          </div>
        )}

        {onFollow && (
          <div className="detail-related-panel" role="region" aria-label={t('detail.related_kicker')}>
            <span className="detail-related-kicker">{t('detail.related_kicker')}</span>
            {relatedStatus === 'loading' ? (
              <p className="detail-related-empty">{t('detail.related_loading')}</p>
            ) : related.length === 0 ? (
              <p className="detail-related-empty">{t('detail.related_empty')}</p>
            ) : (
              <ul className="detail-related-list">
                {related.slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <button type="button" onClick={() => onFollow(item.id)}>
                      <span className="detail-related-kind">{t(`kind.${item.kind}`)}</span>
                      <span className="detail-related-text">{relatedText(item)}</span>
                      <span aria-hidden="true">↗</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="detail-actions">
          {canFlip && (
            <button className="detail-primary-action" onClick={() => setFlipped((f) => !f)}>
              {flipped ? t('detail.return_quote') : t('detail.turn')} <span>↗</span>
            </button>
          )}
          <button type="button" onClick={viewSource}>
            {!fragment.bookId && showSource ? t('detail.close_source') : t('detail.view_source')} <span>↗</span>
          </button>
          {onFollow && (
            <button type="button" onClick={() => onFollow(fragment.id)}>
              {t('detail.follow')} <span>↗</span>
            </button>
          )}
          {(onTogglePin || onHide || onDelete) && (
            <button
              type="button"
              className="detail-more-toggle"
              aria-expanded={showMore}
              aria-controls="detail-more-row"
              onClick={() => setShowMore((open) => !open)}
            >
              {t('detail.more')} <span aria-hidden="true">{showMore ? '−' : '+'}</span>
            </button>
          )}
        </div>
        {showMore && (
          <div className="detail-actions detail-more-row" id="detail-more-row">
            {onTogglePin && (
              <button onClick={() => onTogglePin(fragment.id)} aria-pressed={Boolean(pinned)}>
                {pinned ? t('detail.unpin') : t('detail.pin')}
              </button>
            )}
            {onHide && (
              <button className="detail-hide-action" onClick={() => onHide(fragment.id)}>{t('detail.hide')}</button>
            )}
            {onDelete && (confirmDelete ? (
              <span className="detail-delete-confirm">
                <em>{t('detail.delete_confirm')}</em>
                <button type="button" className="detail-delete-yes" onClick={requestDelete} disabled={deleting}>
                  {deleting ? t('detail.deleting') : t('detail.delete_yes')}
                </button>
                <button type="button" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                  {t('detail.delete_cancel')}
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="detail-delete-action"
                onClick={() => {
                  setConfirmDelete(true);
                  setDeleteError('');
                }}
              >
                {t('detail.delete')}
              </button>
            ))}
            {deleteError && <p className="detail-delete-error" role="alert">{deleteError}</p>}
          </div>
        )}
      </section>
    </div>
  );
}
