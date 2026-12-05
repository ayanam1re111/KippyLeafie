import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import MarginNav from '../components/MarginNav';
import LibraryEmpty from '../components/LibraryEmpty';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { useBookArchive } from '../lib/library';
import '../styles/home.css';

export default function BookArchive() {
  const { slug } = useParams();
  const { status } = useAuth();
  const { t } = useI18n();
  const { book, archive, loading, error } = useBookArchive(slug);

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
  const notes = (archive?.fragments ?? [])
    .map((fragment) => fragment.content_text ?? fragment.excerpt_text ?? fragment.title)
    .filter((note): note is string => Boolean(note));

  return (
    <div className="spec-page book-detail-page">
      <MarginNav />
      <main className="book-detail-main">
        <Link className="book-detail-back" to="/archive">{t('book.back')}</Link>

        <section className="book-detail-layout">
          <figure className="book-detail-cover">
            <img src={book.cover} alt={`${book.title} — ${book.author}`} />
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
            <div className="book-detail-rule" />

            <div className="book-detail-description">
              {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>

            <h2>{t('book.my_notes')}</h2>
            <ul className="book-detail-notes">
              {notes.length > 0
                ? notes.map((note) => <li key={note}>[ ] {note}</li>)
                : <li>{t('book.no_notes')}</li>}
            </ul>
            <div className="book-detail-rule book-detail-rule-final" />
          </article>
        </section>
      </main>
    </div>
  );
}
