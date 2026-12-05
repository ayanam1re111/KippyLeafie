import { useEffect } from 'react';
import { Link } from 'react-router';
import MarginNav from '../components/MarginNav';
import { archiveStats } from '../data/archiveStats';
import { shelfDisplayBooks } from '../data/shelfDisplay';
import '../styles/home.css';

const CATEGORIES = ['ALL BOOKS', 'ESSAYS', 'FICTION', 'PHILOSOPHY', 'DESIGN', 'OTHER'];

export default function Archive() {
  useEffect(() => {
    document.title = 'Archive — MARGIN / BOOKSHELF';
  }, []);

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
          <h1>The books that stayed.</h1>
          <p>AN ARCHIVE OF {archiveStats.totalReadings} READINGS · 2024 — 2026</p>
        </header>

        <nav className="archive-categories" aria-label="Archive categories">
          {CATEGORIES.map((category, index) => (
            <button key={category} className={index === 0 ? 'is-active' : ''} type="button">
              [{category}]
            </button>
          ))}
        </nav>

        <section className="archive-list" aria-label="Book archive list">
          {shelfDisplayBooks.slice(0, 10).map((book) => (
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

        <span className="archive-pole archive-pole-left" />
        <span className="archive-pole archive-pole-right" />
      </main>
    </div>
  );
}
