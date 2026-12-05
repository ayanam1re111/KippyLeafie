import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router';
import MarginNav from '../components/MarginNav';
import { shelfDisplayBooks } from '../data/shelfDisplay';
import '../styles/home.css';

export default function BookArchive() {
  const { slug } = useParams();
  const book = useMemo(() => shelfDisplayBooks.find((item) => item.slug === slug), [slug]);

  useEffect(() => {
    document.title = book ? `${book.title} — MARGIN / BOOK DETAIL` : 'Missing book — MARGIN';
  }, [book]);

  useEffect(() => {
    const setScale = () => {
      document.documentElement.style.setProperty('--page-scale', String(window.innerWidth / 1268));
    };
    setScale();
    window.addEventListener('resize', setScale);
    return () => window.removeEventListener('resize', setScale);
  }, []);


  if (!book) {
    return (
      <div className="spec-page book-detail-page">
        <MarginNav />
        <main className="book-detail-main">
          <Link className="book-detail-back" to="/archive">← BACK TO ARCHIVE</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="spec-page book-detail-page">
      <MarginNav />
      <main className="book-detail-main">
        <Link className="book-detail-back" to="/archive">← BACK TO ARCHIVE</Link>

        <section className="book-detail-layout">
          <figure className="book-detail-cover">
            <img src={book.cover} alt={`${book.title} — ${book.author}`} />
          </figure>

          <article className="book-detail-content">
            <div className="book-detail-meta-line">
              <span>NO. {book.no}</span>
              <time>READ ON {book.date.toUpperCase()}</time>
            </div>
            <div className="book-detail-rule" />

            <h1>{book.title}</h1>
            <p className="book-detail-author">{book.author}</p>
            <p className="book-detail-categories">{book.category.join(' / ')}</p>
            <div className="book-detail-rule" />

            <div className="book-detail-description">
              {book.description.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>

            <h2>MY NOTES</h2>
            <ul className="book-detail-notes">
              {book.notes.map((note) => <li key={note}>[ ] {note}</li>)}
            </ul>
            <div className="book-detail-rule book-detail-rule-final" />
          </article>
        </section>
      </main>
    </div>
  );
}
