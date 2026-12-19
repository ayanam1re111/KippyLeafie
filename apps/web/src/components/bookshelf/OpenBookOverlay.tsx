import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { booksApi, type FragmentSummary } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { useDialog } from '../../lib/useDialog';
import type { ShelfDisplayBook } from '../../data/shelfDisplay';

const KIND_KEYS: Record<string, string> = {
  highlight: 'kind.highlight',
  note: 'kind.note',
  reflection: 'kind.reflection',
  thought: 'kind.thought',
};

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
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
  totalBooks,
  onClose,
  onOpenCapture,
  onDeleted,
}: {
  book: ShelfDisplayBook;
  totalBooks: number;
  onClose: () => void;
  onOpenCapture: (fragmentId: string) => void;
  onDeleted: () => void;
}) {
  const { t } = useI18n();
  const dialogRef = useDialog<HTMLDivElement>(onClose);
  const openTimer = useRef<number | null>(null);
  const [coverColor, setCoverColor] = useState('#A99BB8');
  const [activeThoughtId, setActiveThoughtId] = useState<string | null>(null);
  const [fragments, setFragments] = useState<FragmentSummary[]>([]);
  const [fragmentsLoading, setFragmentsLoading] = useState(false);
  const [fragmentsError, setFragmentsError] = useState(false);
  const [fragmentsVersion, setFragmentsVersion] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(
    () => () => {
      if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!book.id) {
      setFragments([]);
      setFragmentsLoading(false);
      setFragmentsError(false);
      return;
    }
    let active = true;
    setFragmentsLoading(true);
    setFragmentsError(false);
    booksApi
      .archive(book.id)
      .then((response) => {
        if (!active) return;
        setFragments([...response.fragments].reverse());
        setFragmentsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFragments([]);
        setFragmentsError(true);
        setFragmentsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [book, fragmentsVersion]);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = book.cover;
    image.onload = () => {
      try {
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
      } catch {
        // 数据 URI / 跨源画布不可读时保留默认配色
      }
    };
  }, [book.cover]);

  const openThought = (fragment: FragmentSummary) => {
    setActiveThoughtId(fragment.id);
    if (openTimer.current !== null) window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => onOpenCapture(fragment.id), 220);
  };

  const deleteBook = async () => {
    if (!book.id) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await booksApi.remove(book.id);
      onDeleted();
    } catch {
      setDeleteError(t('book.delete_error'));
      setDeleting(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="ob-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={t('openbook.aria', { title: book.title })}
      style={{ '--book-cover-color': coverColor, '--book-cover-soft': mix(coverColor, 0.58) } as CSSProperties}
    >
      <button className="open-book-close ob-close" type="button" aria-label={t('openbook.close')} onClick={onClose}>×</button>

      <div className="ob-table-shadow" aria-hidden="true" />
      <img className="ob-fly-cover" src={book.cover} alt="" aria-hidden="true" />

      <div className="ob-book">
        <div className="ob-cover-edge ob-cover-left" aria-hidden="true" />
        <div className="ob-cover-edge ob-cover-right" aria-hidden="true" />
        <div className="ob-ribbon" aria-hidden="true" />

        <section className="ob-page ob-left">
          <div className="ob-paper-grain" aria-hidden="true" />
          <header className="ob-title-block">
            <p className="ob-kicker">{t('openbook.kicker', { no: book.no })}</p>
            <h2>{book.title.replace(' ', ' / ')}</h2>
            <p className="ob-author">{book.author}</p>
          </header>

          <div className="ob-meta-plate" aria-label={t('openbook.meta_aria')}>
            <div>
              <span>{t('openbook.added_dates')}</span>
              <b>{book.date.toUpperCase()}</b>
            </div>
            <div>
              <span>{t('openbook.fragments')}</span>
              <b>{fragments.length}</b>
            </div>
          </div>

          <figure className="ob-cover-plate">
            <img src={book.cover} alt={t('openbook.cover_alt', { title: book.title })} />
          </figure>

          <div className="ob-description">
            {[book.summary].map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>

          <footer className="ob-page-foot">
            <span>{book.title.toUpperCase()}</span>
            <span className="ob-page-foot-right">
              {book.id && (confirmDelete ? (
                <span className="ob-delete-confirm">
                  <em>{t('book.delete_confirm')}</em>
                  <button type="button" className="ob-delete-yes" onClick={deleteBook} disabled={deleting}>
                    {deleting ? t('book.deleting') : t('book.delete_yes')}
                  </button>
                  <button type="button" className="ob-delete-cancel" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                    {t('book.delete_cancel')}
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  className="ob-delete"
                  onClick={() => {
                    setConfirmDelete(true);
                    setDeleteError('');
                  }}
                >
                  {t('book.delete')}
                </button>
              ))}
              <span>{book.no} / {String(totalBooks).padStart(3, '0')}</span>
            </span>
          </footer>
          {deleteError && <p className="ob-delete-error" role="alert">{deleteError}</p>}
        </section>

        <div className="ob-gutter" aria-hidden="true" />

        <section className="ob-page ob-right">
          <div className="ob-paper-grain" aria-hidden="true" />
          <header className="ob-chronology-head">
            <span>{t('openbook.chronology')}</span>
            <em>{t('openbook.of_thoughts')}</em>
          </header>

          <div className="ob-thoughts">
            {fragmentsLoading ? (
              <div className="ob-empty">
                <span>{t('openbook.loading')}</span>
              </div>
            ) : fragmentsError ? (
              <div className="ob-empty" role="alert">
                <span>{t('openbook.error')}</span>
                <button
                  type="button"
                  className="quiet-action"
                  onClick={() => setFragmentsVersion((v) => v + 1)}
                >
                  {t('common.retry')}
                </button>
              </div>
            ) : fragments.length === 0 ? (
              <div className="ob-empty">
                <span>{t('openbook.no_fragments')}</span>
                <p>{t('openbook.empty_msg')}</p>
              </div>
            ) : fragments.map((fragment, index) => {
              const excerpt = fragment.excerpt_text?.trim();
              const thought = fragment.content_text?.trim();
              const kindKey = KIND_KEYS[fragment.kind];
              const kind = kindKey ? t(kindKey) : fragment.kind;
              return (
                <button
                  key={fragment.id}
                  type="button"
                  className={`ob-thought ${activeThoughtId === fragment.id ? 'is-active' : ''}`}
                  onClick={() => openThought(fragment)}
                >
                  <span className="ob-thought-no">{String(index + 1).padStart(2, '0')}</span>
                  <span className="ob-thought-main">
                    <small>
                      {fragment.page ? `P. ${String(fragment.page).padStart(3, '0')}` : formatDate(fragment.created_at)}
                      {kind ? ` · ${kind}` : ''}
                    </small>
                    {excerpt && (
                      <>
                        <span className="ob-thought-tag">{t('openbook.excerpt')}</span>
                        <p className="ob-thought-excerpt">“{excerpt}”</p>
                      </>
                    )}
                    {thought && (
                      <>
                        <span className="ob-thought-tag">{t('openbook.thought')}</span>
                        <p className="ob-thought-body">{thought}</p>
                      </>
                    )}
                    {!excerpt && !thought && fragment.title && (
                      <p className="ob-thought-body">{fragment.title}</p>
                    )}
                  </span>
                  <span className="ob-thought-open">{t('openbook.open')}</span>
                </button>
              );
            })}
          </div>

          <footer className="ob-page-foot ob-right-foot">
            <span>{t('openbook.source_lock')}</span>
            <span>{fragments.length ? t('openbook.margins', { n: fragments.length }) : t('openbook.waiting')}</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
