import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import MarginNav from '../components/MarginNav';
import LibraryEmpty from '../components/LibraryEmpty';
import OpenBookOverlay from '../components/bookshelf/OpenBookOverlay';
import AddBookOverlay from '../components/bookshelf/AddBookOverlay';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import type { ShelfDisplayBook } from '../data/shelfDisplay';
import '../styles/home.css';

const ROW_SIZE = 6;
const MAX_VISIBLE = 18;

export default function Bookshelf() {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { t } = useI18n();
  const { books, total, loading, error, reload } = useLibraryBooks();
  const [openBook, setOpenBook] = useState<ShelfDisplayBook | null>(null);
  // `/bookshelf?add=1` opens the add-book form directly (used by Capture's "Add manually").
  const [searchParams, setSearchParams] = useSearchParams();
  const [adding, setAdding] = useState(() => searchParams.get('add') === '1');
  const closeAdding = () => {
    setAdding(false);
    if (searchParams.has('add')) {
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  };

  useEffect(() => {
    document.title = `${t('shelf.title')} — MARGIN / BOOKSHELF`;
  }, [t]);

  const visibleBooks = books.slice(0, MAX_VISIBLE);
  const rows = Array.from(
    { length: Math.ceil(visibleBooks.length / ROW_SIZE) },
    (_, index) => visibleBooks.slice(index * ROW_SIZE, (index + 1) * ROW_SIZE),
  );
  const showEmpty = !loading && visibleBooks.length === 0;

  return (
    <div className="spec-page bookshelf-spec-page">
      <MarginNav />

      <main className="bookshelf-spec-main">
        <header className="bookshelf-spec-heading">
          <h1>{t('shelf.title')}</h1>
          <div className="bookshelf-spec-tools">
            <button type="button" className="quiet-action" onClick={() => setAdding(true)}>
              {t('addbook.open')}
            </button>
            <span>{t('shelf.total', { n: loading ? '—' : total })}</span>
            <Link to="/archive">{t('shelf.view_all')}</Link>
          </div>
        </header>

        {showEmpty ? (
          <div className="library-empty-stage">
            <LibraryEmpty
              kicker={error ? t('shelf.connection_error') : status === 'anonymous' ? t('shelf.not_signed_in') : t('shelf.empty_archive')}
              message={
                error
                ?? (status === 'anonymous'
                  ? t('shelf.signin_msg')
                  : t('shelf.empty_msg'))
              }
              action={!error && status === 'anonymous'
                ? { label: t('common.sign_in_create'), to: '/auth' }
                : undefined}
            />
          </div>
        ) : (
          <section className="shelf-stage" aria-label={t('shelf.shelf_aria')}>
            <span className="shelf-pole shelf-pole-left" />
            <span className="shelf-pole shelf-pole-right" />
            <span className="shelf-board shelf-board-1" />
            <span className="shelf-board shelf-board-2" />
            <span className="shelf-board shelf-board-3" />

            {rows.map((row, rowIndex) => (
              <div className={`shelf-row shelf-row-${rowIndex + 1}`} key={rowIndex}>
                {row.map((book) => (
                  <button
                    key={book.id ?? book.no}
                    className="shelf-book"
                    type="button"
                    onClick={() => setOpenBook(book)}
                    aria-label={t('shelf.open_aria', { title: book.title })}
                  >
                    <img src={book.cover} alt={`${book.title} — ${book.author}`} />
                  </button>
                ))}
              </div>
            ))}
          </section>
        )}

        {openBook && (
          <OpenBookOverlay
            key={openBook.slug}
            book={openBook}
            totalBooks={total}
            onClose={() => setOpenBook(null)}
            onOpenCapture={(fragmentId) => navigate(`/circulation?seed=${fragmentId}`)}
            onDeleted={() => {
              setOpenBook(null);
              reload();
            }}
          />
        )}

        {adding && (
          <AddBookOverlay
            onClose={closeAdding}
            onCreated={() => {
              closeAdding();
              reload();
            }}
          />
        )}
      </main>
    </div>
  );
}
