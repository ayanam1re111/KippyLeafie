import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import MarginNav from '../components/MarginNav';
import LibraryEmpty from '../components/LibraryEmpty';
import type { ApiBookStatus } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import '../styles/home.css';

type ArchiveSort = 'updated' | 'created' | 'title';

export default function Archive() {
  const { status } = useAuth();
  const { t } = useI18n();
  const { books, total, loading, error } = useLibraryBooks();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApiBookStatus>('all');
  const [sort, setSort] = useState<ArchiveSort>('updated');

  useEffect(() => {
    document.title = `${t('archive.title')} — MARGIN / BOOKSHELF`;
  }, [t]);

  useEffect(() => {
    const setScale = () => {
      document.documentElement.style.setProperty('--page-scale', String(window.innerWidth / 1268));
    };
    setScale();
    window.addEventListener('resize', setScale);
    return () => window.removeEventListener('resize', setScale);
  }, []);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = books.filter((book) => {
      if (statusFilter !== 'all' && book.status !== statusFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)
      );
    });
    if (sort === 'title') return [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'created') {
      return [...filtered].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
    }
    return [...filtered].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
  }, [books, query, statusFilter, sort]);

  return (
    <div className="spec-page archive-spec-page">
      <MarginNav />
      <main className="archive-spec-main">
        <Link className="archive-back" to="/bookshelf">{t('archive.back_shelf')}</Link>
        <header className="archive-heading">
          <h1>{t('archive.title')}</h1>
          <p>{t('archive.meta', { n: loading ? '—' : total })}</p>
        </header>

        {books.length > 0 && (
          <div className="archive-toolbar" role="search">
            <input
              className="archive-toolbar-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('archive.search_ph')}
              aria-label={t('archive.search_ph')}
            />
            <select
              className="archive-toolbar-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | ApiBookStatus)}
              aria-label={t('archive.filter_aria')}
            >
              <option value="all">{t('archive.filter_all')}</option>
              <option value="want_to_read">{t('book.status_want')}</option>
              <option value="reading">{t('book.status_reading')}</option>
              <option value="finished">{t('book.status_finished')}</option>
            </select>
            <select
              className="archive-toolbar-select"
              value={sort}
              onChange={(event) => setSort(event.target.value as ArchiveSort)}
              aria-label={t('archive.sort_aria')}
            >
              <option value="updated">{t('archive.sort_updated')}</option>
              <option value="created">{t('archive.sort_created')}</option>
              <option value="title">{t('archive.sort_title')}</option>
            </select>
            <span className="archive-toolbar-count">
              {t('archive.showing', { shown: filteredBooks.length, total: books.length })}
            </span>
          </div>
        )}

        {!loading && books.length === 0 ? (
          <LibraryEmpty
            kicker={error ? t('shelf.connection_error') : status === 'anonymous' ? t('shelf.not_signed_in') : t('shelf.empty_archive')}
            message={
              error
              ?? (status === 'anonymous'
                ? t('archive.signin_msg')
                : t('shelf.empty_msg'))
            }
            action={!error && status === 'anonymous'
              ? { label: t('common.sign_in_create'), to: '/auth' }
              : undefined}
          />
        ) : (
          <section className="archive-list" aria-label={t('archive.list_aria')}>
            {loading ? (
              <p className="archive-no-match">{t('common.loading')}</p>
            ) : filteredBooks.length === 0 ? (
              <p className="archive-no-match">{t('archive.no_match')}</p>
            ) : (
              filteredBooks.map((book) => (
                <Link
                  key={book.id ?? book.no}
                  className="archive-row"
                  to={`/book/${book.id ?? book.slug}`}
                >
                  <span className="archive-no">{book.no}</span>
                  <img src={book.cover} alt="" />
                  <span className="archive-title-author">
                    <em>{book.title}</em>
                    <small>{book.author}</small>
                  </span>
                  <time>{book.date}</time>
                </Link>
              ))
            )}
          </section>
        )}

        <span className="archive-pole archive-pole-left" />
        <span className="archive-pole archive-pole-right" />
      </main>
    </div>
  );
}
