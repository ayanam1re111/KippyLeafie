import { useEffect } from 'react';
import { Link } from 'react-router';
import MarginNav from '../components/MarginNav';
import LibraryEmpty from '../components/LibraryEmpty';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import '../styles/home.css';

const CATEGORIES = [
  'archive.cat_all',
  'archive.cat_essays',
  'archive.cat_fiction',
  'archive.cat_philosophy',
  'archive.cat_design',
  'archive.cat_other',
];

export default function Archive() {
  const { status } = useAuth();
  const { t } = useI18n();
  const { books, total, loading, error } = useLibraryBooks();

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


  return (
    <div className="spec-page archive-spec-page">
      <MarginNav />
      <main className="archive-spec-main">
        <header className="archive-heading">
          <h1>{t('archive.title')}</h1>
          <p>{t('archive.meta', { n: loading ? '—' : total })}</p>
        </header>

        <nav className="archive-categories" aria-label={t('archive.cat_aria')}>
          {CATEGORIES.map((category, index) => (
            <button key={category} className={index === 0 ? 'is-active' : ''} type="button">
              [{t(category)}]
            </button>
          ))}
        </nav>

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
            {books.slice(0, 10).map((book) => (
              <Link key={book.no} className="archive-row" to={`/book/${book.slug}`}>
                <span className="archive-no">{book.no}</span>
                <img src={book.cover} alt="" />
                <span className="archive-title-author">
                  <em>{book.title}</em>
                  <small>{book.author}</small>
                </span>
                <time>{book.date}</time>
              </Link>
            ))}
          </section>
        )}

        <span className="archive-pole archive-pole-left" />
        <span className="archive-pole archive-pole-right" />
      </main>
    </div>
  );
}
