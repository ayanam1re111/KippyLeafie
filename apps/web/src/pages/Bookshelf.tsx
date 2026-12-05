import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import OpenBookOverlay from '../components/bookshelf/OpenBookOverlay';
import { archiveStats } from '../data/archiveStats';
import { shelfDisplayBooks, type ShelfDisplayBook } from '../data/shelfDisplay';
import '../styles/home.css';

export default function Bookshelf() {
  const navigate = useNavigate();
  const [openBook, setOpenBook] = useState<ShelfDisplayBook | null>(null);

  useEffect(() => {
    document.title = 'The books that stayed. — MARGIN / BOOKSHELF';
  }, []);

  const rows = [
    shelfDisplayBooks.slice(0, 6),
    shelfDisplayBooks.slice(6, 12),
    shelfDisplayBooks.slice(12, 18),
  ];

  return (
    <div className="spec-page bookshelf-spec-page">
      <MarginNav />

      <main className="bookshelf-spec-main">
        <header className="bookshelf-spec-heading">
          <h1>The books that stayed.</h1>
          <div className="bookshelf-spec-tools">
            <span>TOTAL {archiveStats.totalBooks} BOOKS</span>
            <Link to="/archive">VIEW ALL →</Link>
          </div>
        </header>

        <section className="shelf-stage" aria-label="Three tier archive shelf">
          <span className="shelf-pole shelf-pole-left" />
          <span className="shelf-pole shelf-pole-right" />
          <span className="shelf-board shelf-board-1" />
          <span className="shelf-board shelf-board-2" />
          <span className="shelf-board shelf-board-3" />

          {rows.map((row, rowIndex) => (
            <div className={`shelf-row shelf-row-${rowIndex + 1}`} key={rowIndex}>
              {row.map((book) => (
                <button
                  key={book.no}
                  className="shelf-book"
                  type="button"
                  onClick={() => setOpenBook(book)}
                  aria-label={`Open ${book.title}`}
                >
                  <img src={book.cover} alt={`${book.title} — ${book.author}`} />
                </button>
              ))}
            </div>
          ))}
        </section>

        {openBook && (
          <OpenBookOverlay
            key={openBook.slug}
            book={openBook}
            onClose={() => setOpenBook(null)}
            onOpenCapture={(fragmentId) => navigate(`/circulation?seed=${fragmentId}`)}
          />
        )}
      </main>
    </div>
  );
}
