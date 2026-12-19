import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import MarginNav from '../components/MarginNav';
import { searchApi, type ApiSearchResponse } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import '../styles/tool-pages.css';

const KIND_KEYS: Record<string, string> = {
  highlight: 'kind.highlight',
  note: 'kind.note',
  reflection: 'kind.reflection',
  thought: 'kind.thought',
};

export default function Search() {
  const { status } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const qParam = searchParams.get('q') ?? '';
  const [input, setInput] = useState(qParam);
  const [results, setResults] = useState<ApiSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    document.title = `${t('search.title')} — MARGIN / SEARCH`;
  }, [t]);

  // URL 变化（前进/后退、外部链接）时同步输入框，但不打断正在输入的相同查询。
  useEffect(() => {
    setInput((current) => (current.trim() === qParam ? current : qParam));
  }, [qParam]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setResults(null);
      setLoading(false);
      return;
    }
    const trimmed = input.trim();
    if (!trimmed) {
      setResults(null);
      setError(null);
      setLoading(false);
      setSearchParams({}, { replace: true });
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearchParams({ q: trimmed }, { replace: true });
      setLoading(true);
      setError(null);
      searchApi
        .query(trimmed, 20)
        .then((response) => {
          if (cancelled) return;
          setResults(response);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setResults(null);
          setError(err instanceof Error ? err.message : t('search.error'));
          setLoading(false);
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [input, status, setSearchParams, t, version]);

  const clearInput = useCallback(() => {
    setInput('');
    setResults(null);
    setSearchParams({}, { replace: true });
  }, [setSearchParams]);

  const total = results ? results.books.length + results.fragments.length : 0;

  return (
    <div className="spec-page tool-page search-page">
      <MarginNav />
      <main className="tool-main search-main">
        <header className="tool-heading">
          <p className="tool-kicker">{t('search.kicker')}</p>
          <h1>{t('search.title')}</h1>
          <label className="search-box">
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <circle cx="7.5" cy="7.5" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.15" />
              <path d="M11.5 11.5 16 16" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
            </svg>
            <input
              autoFocus
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t('search.placeholder')}
              disabled={status !== 'authenticated'}
            />
            {input && (
              <button type="button" onClick={clearInput} aria-label={t('search.clear')}>×</button>
            )}
          </label>
        </header>

        {status !== 'authenticated' && status !== 'loading' ? (
          <div className="tool-empty">
            <span>{t('search.signin_kicker')}</span>
            <p>{t('search.signin_msg')}</p>
            <Link to="/auth">{t('common.sign_in_create')}</Link>
          </div>
        ) : loading ? (
          <p className="tool-note">{t('common.loading')}</p>
        ) : error ? (
          <div className="tool-note search-error" role="alert">
            <span>{error}</span>
            <button type="button" className="tool-retry" onClick={() => setVersion((v) => v + 1)}>
              {t('common.retry')}
            </button>
          </div>
        ) : results ? (
          <>
            <p className="tool-meta">{t('search.result_count', { n: total })}</p>

            {results.books.length > 0 && (
              <section className="search-group">
                <h2>{t('search.books')}</h2>
                {results.books.map((book) => (
                  <Link key={book.id} className="search-book" to={`/book/${book.id}`}>
                    {book.cover_url ? (
                      <img src={book.cover_url} alt="" />
                    ) : (
                      <span className="search-book-mark">{book.title.slice(0, 1).toUpperCase()}</span>
                    )}
                    <span>
                      <em>{book.title}</em>
                      <small>{book.author ?? t('common.unknown_author')}</small>
                    </span>
                  </Link>
                ))}
              </section>
            )}

            {results.fragments.length > 0 && (
              <section className="search-group">
                <h2>{t('search.fragments')}</h2>
                {results.fragments.map((fragment) => {
                  const kindKey = KIND_KEYS[fragment.kind];
                  const text =
                    fragment.excerpt_text?.trim() ||
                    fragment.content_text?.trim() ||
                    fragment.title ||
                    '';
                  return (
                  <button
                    key={fragment.id}
                    type="button"
                    className="search-fragment"
                    onClick={() => navigate(`/circulation?focus=${fragment.id}`)}
                  >
                    <span className="search-fragment-kind">
                      {kindKey ? t(kindKey) : fragment.kind}
                    </span>
                    <p>{text}</p>
                    <small>
                      {fragment.book_title ?? t('common.independent_thought')}
                      {fragment.page ? ` · ${t('ai.fragment_page', { page: fragment.page })}` : ''}
                    </small>
                  </button>
                  );
                })}
              </section>
            )}

            {total === 0 && <p className="tool-note">{t('search.no_results')}</p>}
          </>
        ) : (
          <p className="tool-note">{t('search.hint')}</p>
        )}
      </main>
    </div>
  );
}
