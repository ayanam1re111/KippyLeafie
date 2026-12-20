import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import MarginNav from '../components/MarginNav';
import LibraryEmpty from '../components/LibraryEmpty';
import { useAuth } from '../lib/auth';
import {
  booksApi,
  coversApi,
  type ApiBookStatus,
} from '../lib/api';
import { useI18n } from '../lib/i18n';
import { useBookArchive } from '../lib/library';
import { useTheme } from '../lib/theme';
import { virtualCover } from '../lib/virtualCover';
import '../styles/home.css';

const STATUS_OPTIONS: Array<[ApiBookStatus, string]> = [
  ['want_to_read', 'book.status_want'],
  ['reading', 'book.status_reading'],
  ['finished', 'book.status_finished'],
];

export default function BookArchive() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Arriving from "View source" on a fragment: land on that exact record.
  const targetFragmentId = searchParams.get('fragment');
  const { status } = useAuth();
  const { t } = useI18n();
  const { palette } = useTheme();
  const { book, archive, loading, error, reload } = useBookArchive(slug);
  const [coverOverride, setCoverOverride] = useState<{ url: string | null } | null>(null);
  const [coverPanel, setCoverPanel] = useState(false);
  const [coverIsbn, setCoverIsbn] = useState('');
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState('');
  const coverFileRef = useRef<HTMLInputElement>(null);
  const [statusValue, setStatusValue] = useState<ApiBookStatus | undefined>(undefined);
  const [statusBusy, setStatusBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null);

  useEffect(() => {
    setStatusValue(book?.status);
  }, [book?.id, book?.status]);

  const applyCover = async (url: string | null) => {
    const bookId = book?.id;
    if (!bookId) return;
    setCoverBusy(true);
    setCoverError('');
    try {
      await booksApi.update(bookId, { cover_url: url });
      setCoverOverride({ url });
      setCoverPanel(false);
      reload();
    } catch {
      setCoverError(t('addbook.err_submit'));
    } finally {
      setCoverBusy(false);
    }
  };

  const onCoverFetch = async () => {
    const code = (coverIsbn || book?.isbn || '').replace(/[\s-]/g, '');
    if (!code && !book?.title) {
      setCoverError(t('addbook.err_fetch'));
      return;
    }
    setCoverBusy(true);
    setCoverError('');
    try {
      const { url } = await coversApi.fetch({
        isbn: code || undefined,
        title: book?.title,
        author: book?.author ?? undefined,
      });
      await applyCover(url);
    } catch {
      setCoverError(t('addbook.err_fetch'));
      setCoverBusy(false);
    }
  };

  const onCoverFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setCoverError(t('addbook.err_file'));
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      try {
        const { url } = await coversApi.upload(result);
        await applyCover(url);
      } catch {
        setCoverError(t('addbook.err_upload'));
        setCoverBusy(false);
      }
    };
    reader.onerror = () => setCoverError(t('addbook.err_upload'));
    reader.readAsDataURL(file);
  };

  const changeStatus = async (next: ApiBookStatus) => {
    const bookId = book?.id;
    if (!bookId || statusBusy || next === statusValue) return;
    const previous = statusValue;
    setStatusValue(next);
    setStatusBusy(true);
    setStatusMessage(null);
    try {
      await booksApi.update(bookId, { status: next });
      setStatusMessage({ text: t('book.status_updated'), kind: 'ok' });
      reload();
    } catch {
      setStatusValue(previous);
      setStatusMessage({ text: t('book.status_error'), kind: 'error' });
    } finally {
      setStatusBusy(false);
    }
  };

  useEffect(() => {
    document.title = book ? `${book.title} — MARGIN / BOOK DETAIL` : 'Missing book — MARGIN';
  }, [book]);

  const archiveFragmentCount = archive?.fragments.length ?? 0;
  useEffect(() => {
    if (!targetFragmentId || archiveFragmentCount === 0) return;
    const node = document.querySelector<HTMLElement>(`[data-fragment-id="${CSS.escape(targetFragmentId)}"]`);
    if (!node) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  }, [targetFragmentId, archiveFragmentCount]);

  useEffect(() => {
    const setScale = () => {
      document.documentElement.style.setProperty('--page-scale', String(window.innerWidth / 1268));
    };
    setScale();
    window.addEventListener('resize', setScale);
    return () => window.removeEventListener('resize', setScale);
  }, []);

  const fallbackCover = useMemo(
    () =>
      book
        ? virtualCover(book.title, palette, book.author, Math.max(0, Number(book.no) - 1))
        : '',
    [book, palette],
  );

  if (!book) {
    return (
      <div className="spec-page book-detail-page">
        <MarginNav />
        <main className="book-detail-main">
          <Link className="book-detail-back" to="/archive">{t('book.back')}</Link>
          <LibraryEmpty
            kicker={
              loading
                ? t('book.loading_kicker')
                : error
                  ? t('shelf.connection_error')
                  : status === 'anonymous'
                    ? t('shelf.not_signed_in')
                    : t('book.not_in_archive')
            }
            message={
              loading
                ? t('book.opening')
                : error
                  ?? (status === 'anonymous'
                    ? t('book.signin_msg')
                    : t('book.missing_msg'))
            }
            action={!loading && !error && status === 'anonymous'
              ? { label: t('common.sign_in_create'), to: '/auth' }
              : undefined}
          />
        </main>
      </div>
    );
  }

  const paragraphs = book.description.length > 0 ? book.description : [book.summary];
  const archiveFragments = archive?.fragments ?? [];
  const stats = archive?.stats;
  const displayCover = coverOverride ? coverOverride.url ?? fallbackCover : book.cover;

  return (
    <div className="spec-page book-detail-page">
      <MarginNav />
      <main className="book-detail-main">
        <Link
          className="book-detail-back"
          to="/archive"
          onClick={(event) => {
            // Came here from a thought? Go back to exactly where the reader was.
            if (targetFragmentId && window.history.length > 1) {
              event.preventDefault();
              navigate(-1);
            }
          }}
        >
          {targetFragmentId ? t('book.back_return') : t('book.back')}
        </Link>

        <section className="book-detail-layout">
          <figure className="book-detail-cover">
            <img src={displayCover} alt={`${book.title} — ${book.author}`} />
            <figcaption className="book-detail-cover-tools">
              <button
                type="button"
                className="quiet-action"
                onClick={() => {
                  setCoverPanel((open) => !open);
                  setCoverError('');
                }}
              >
                {t('book.replace_cover')}
              </button>
              {coverPanel && (
                <div className="book-detail-cover-panel">
                  <div className="book-detail-cover-row">
                    <input
                      className="addbook-input"
                      value={coverIsbn}
                      onChange={(event) => setCoverIsbn(event.target.value)}
                      placeholder={t('addbook.isbn_ph')}
                    />
                    <button type="button" className="quiet-action" onClick={onCoverFetch} disabled={coverBusy}>
                      {coverBusy ? t('addbook.fetching') : t('addbook.fetch')}
                    </button>
                  </div>
                  <div className="book-detail-cover-row">
                    <button
                      type="button"
                      className="quiet-action"
                      onClick={() => coverFileRef.current?.click()}
                      disabled={coverBusy}
                    >
                      {t('addbook.upload')}
                    </button>
                    <button
                      type="button"
                      className="quiet-action"
                      onClick={() => applyCover(null)}
                      disabled={coverBusy}
                    >
                      {t('addbook.clear')}
                    </button>
                  </div>
                  <input
                    ref={coverFileRef}
                    className="addbook-file"
                    type="file"
                    accept="image/*"
                    onChange={(event) => {
                      onCoverFile(event.target.files?.[0]);
                      event.target.value = '';
                    }}
                  />
                  {coverError && <p className="addbook-error" role="alert">{coverError}</p>}
                </div>
              )}
            </figcaption>
          </figure>

          <article className="book-detail-content">
            <div className="book-detail-meta-line">
              <span>NO. {book.no}</span>
              <time>{t('book.read_on', { date: book.date.toUpperCase() })}</time>
            </div>
            <div className="book-detail-rule" />

            <h1>{book.title}</h1>
            <p className="book-detail-author">{book.author}</p>
            <p className="book-detail-categories">{book.category.join(' / ')}</p>

            <div className="book-detail-status-row">
              <div className="book-detail-status" role="group" aria-label={t('book.status_aria')}>
                {STATUS_OPTIONS.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={statusValue === value ? 'is-active' : ''}
                    aria-pressed={statusValue === value}
                    disabled={statusBusy}
                    onClick={() => changeStatus(value)}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              {statusMessage && (
                <p
                  className={`book-detail-status-message is-${statusMessage.kind}`}
                  role={statusMessage.kind === 'error' ? 'alert' : 'status'}
                >
                  {statusMessage.text}
                </p>
              )}
            </div>

            <div className="book-detail-rule" />

            <div className="book-detail-stats" aria-label={t('book.fragments_heading')}>
              <div>
                <strong>{stats ? stats.fragment_count : '—'}</strong>
                <span>{t('book.stat_fragments')}</span>
              </div>
              <div>
                <strong>{stats ? stats.connection_count : '—'}</strong>
                <span>{t('book.stat_connections')}</span>
              </div>
            </div>

            <div className="book-detail-description">
              {paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}
            </div>

            <section className="book-detail-section">
              <header className="book-detail-section-head">
                <h2>{t('book.fragments_heading')}</h2>
                {book.id && archiveFragments.length > 0 && (
                  <Link className="book-detail-deck-link" to={`/circulation?book_id=${encodeURIComponent(book.id)}`}>
                    {t('book.open_in_deck')}
                  </Link>
                )}
              </header>
              {archiveFragments.length === 0 ? (
                <p className="book-detail-empty">
                  {loading ? t('common.loading') : error ? t('shelf.connection_error') : t('book.no_fragments')}
                </p>
              ) : (
                <ul className="book-detail-fragments">
                  {archiveFragments.map((fragment) => {
                    const excerpt = fragment.excerpt_text?.trim();
                    const content = fragment.content_text?.trim();
                    const main = excerpt || content || fragment.title || '';
                    const annotation = excerpt && content ? content : '';
                    return (
                      <li
                        key={fragment.id}
                        data-fragment-id={fragment.id}
                        className={fragment.id === targetFragmentId ? 'is-target' : undefined}
                      >
                        <Link
                          className="book-detail-fragment"
                          to={`/circulation?focus=${encodeURIComponent(fragment.id)}`}
                        >
                          <small>
                            {t(`kind.${fragment.kind}`)}
                            {fragment.page ? ` · P. ${String(fragment.page).padStart(3, '0')}` : ''}
                          </small>
                          <span className="book-detail-fragment-text">{main}</span>
                          {annotation && (
                            <span className="book-detail-fragment-note">{annotation}</span>
                          )}
                          <span className="book-detail-fragment-arrow" aria-hidden="true">↗</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <div className="book-detail-rule book-detail-rule-final" />
          </article>
        </section>
      </main>
    </div>
  );
}
