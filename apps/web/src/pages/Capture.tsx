import { useEffect, useMemo, useState } from 'react';
import MarginNav from '../components/MarginNav';
import DitherVeil from '../components/DitherVeil/TypedDitherVeil';
import { recentCaptureSeed, type RecentCapture } from '../data/recentCaptures';
import { shelfDisplayBooks } from '../data/shelfDisplay';
import '../styles/home.css';

type CaptureMode = 'note' | 'excerpt' | 'thought';


export default function Capture() {
  const [mode, setMode] = useState<CaptureMode>('note');
  const [title, setTitle] = useState('The Weight of a Quiet Day');
  const [bookSlug, setBookSlug] = useState('a-book-of-ideas');
  const [excerpt, setExcerpt] = useState('The world does not become smaller when I learn to look at it from another side.');
  const [note, setNote] = useState('This line stays with me today — a quiet reminder that attention can change the shape of a day.');
  const [page, setPage] = useState('P. 051');
  const [recent, setRecent] = useState<RecentCapture[]>(recentCaptureSeed);
  const [showImport, setShowImport] = useState(false);

  const book = useMemo(() => shelfDisplayBooks.find((item) => item.slug === bookSlug) ?? shelfDisplayBooks[0], [bookSlug]);
  const recentBooks = [shelfDisplayBooks[0], shelfDisplayBooks[4], shelfDisplayBooks[5]];

  useEffect(() => {
    document.title = 'Collect what lingers. — MARGIN / CAPTURE';
    document.documentElement.style.setProperty('--capture-scale', String(window.innerWidth / 1670));
    const setScale = () => document.documentElement.style.setProperty('--capture-scale', String(window.innerWidth / 1670));
    window.addEventListener('resize', setScale);
    return () => window.removeEventListener('resize', setScale);
  }, []);

  const saveCapture = () => {
    const nextTitle = title.trim() || 'Untitled Capture';
    setRecent((current) => [
      { date: 'TODAY', title: nextTitle, book: book.title.toUpperCase() },
      ...current,
    ].slice(0, 3));
  };

  return (
    <div className="spec-page capture-editor-page">
      <MarginNav />
      <main className="capture-editor-main">
        <span className="capture-rail capture-rail-left" />
        <span className="capture-rail capture-rail-right" />

        <section className="capture-hero" aria-label="Capture introduction">
          <h1>Collect<br />what lingers.</h1>
          <p>NOTES / EXCERPTS / THOUGHTS</p>
          <span />
          <div className="capture-portrait" aria-label="Dithered sculpture portrait">
            <DitherVeil
              src="/portraits/dither-head.png"
              fit="contain"
              pattern="floyd"
              pixelSize={2}
              levels={2}
              palette="duotone"
              inkColor="#171615"
              paperColor="#F2F2F2"
              contrast={1.2}
              revealRadius={220}
              softness={0.6}
              linger={1.2}
              rim={0}
              reverse={false}
              wander={false}
              clickBurst
            />
          </div>
        </section>

        <section className="capture-panel capture-editor-panel" aria-label="Write a note">
          <header className="capture-panel-head">
            <strong>WRITE A NOTE</strong>
            <button type="button">▱ Drafts (2)</button>
          </header>
          <div className="capture-tabs" role="tablist" aria-label="Capture modes">
            {([
              ['note', 'Note', 'Write freely'],
              ['excerpt', 'Excerpt', 'Capture a passage'],
              ['thought', 'Thought', 'Reflect on a passage'],
            ] as Array<[CaptureMode, string, string]>).map(([key, label, helper]) => (
              <button key={key} type="button" role="tab" aria-selected={mode === key} className={mode === key ? 'is-active' : ''} onClick={() => setMode(key)}>
                <span>{label}</span>
                <small>{helper}</small>
              </button>
            ))}
          </div>

          <div className="capture-title-row">
            <label>Title</label>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Untitled Capture" />
          </div>

          <div className="capture-book-row">
            <label>Linked Book</label>
            <div className="capture-book-picker">
              <img src={book.cover} alt="" />
              <span>
                <strong>{book.title}</strong>
                <small>{book.author}</small>
              </span>
              <select value={bookSlug} onChange={(event) => setBookSlug(event.target.value)} aria-label="Select linked book">
                {shelfDisplayBooks.slice(0, 10).map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
              </select>
            </div>
          </div>

          {(mode === 'excerpt' || mode === 'thought') && (
            <div className="capture-excerpt-row">
              <label>Excerpt</label>
              <div className="capture-quote-box">
                <span>“</span>
                <textarea value={excerpt} readOnly={mode === 'thought'} onChange={(event) => setExcerpt(event.target.value)} />
              </div>
            </div>
          )}

          {mode === 'excerpt' && (
            <div className="capture-page-row">
              <label>Page Number</label>
              <input value={page} onChange={(event) => setPage(event.target.value)} />
            </div>
          )}

          <div className="capture-note-row">
            <label>{mode === 'thought' ? 'Thought' : 'Note'}</label>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} />
          </div>

          <footer className="capture-toolbar">
            <div className="capture-tool-icons" aria-hidden="true">
              <span>▧</span><span>⌁</span><span>▱</span>
            </div>
            <button type="button" className="capture-weread-button" onClick={() => setShowImport((open) => !open)}>
              ▣ Import from WeRead
            </button>
            <button type="button" className="capture-clear-button" onClick={() => { setTitle(''); setNote(''); setExcerpt(''); }}>CLEAR</button>
            <button type="button" className="capture-save-button" onClick={saveCapture}>SAVE CAPTURE</button>
          </footer>

          {showImport && (
            <div className="capture-import-popover" role="dialog" aria-label="Import from WeRead">
              <strong>Import from WeRead</strong>
              <p>Select a saved highlight to attach to this book.</p>
              <button type="button" onClick={() => { setExcerpt('A city can hold several versions of the person who walks through it.'); setPage('P. 072'); setMode('thought'); setShowImport(false); }}>Use highlighted passage</button>
            </div>
          )}
        </section>

        <aside className="capture-panel capture-book-panel" aria-label="Book and import">
          <h2>Book &amp; Import.</h2>
          <label className="capture-search">
            <span>⌕</span>
            <input placeholder="Search title / author / ISBN" />
          </label>
          <div className="capture-isbn-row">
            <button type="button">▥ Enter ISBN</button>
            <span />
            <button type="button">ADD MANUALLY</button>
          </div>
          <button type="button" className="capture-side-import">▣ Import from WeRead <span>→</span></button>
          <h3>Recently Added.</h3>
          <div className="capture-recent-books">
            {recentBooks.map((item) => (
              <button key={item.slug} type="button" onClick={() => setBookSlug(item.slug)}>
                <img src={item.cover} alt={`${item.title} cover`} />
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="capture-recents" aria-label="Recent captures">
          <header>
            <strong>RECENT CAPTURES</strong>
            <span>{recent.length} ENTRIES</span>
          </header>
          <div className="capture-recent-cards">
            {recent.map((item) => (
              <button key={`${item.date}-${item.title}`} type="button" className="capture-recent-card">
                <time>{item.date}</time>
                <strong>{item.title}</strong>
                <span>{item.book}</span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
