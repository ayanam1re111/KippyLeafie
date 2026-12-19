import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import { reportsApi, type ApiReport, type ApiReportSourceRef } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import '../styles/reports.css';

const KIND_KEYS: Record<string, string> = {
  highlight: 'kind.highlight',
  note: 'kind.note',
  reflection: 'kind.reflection',
  thought: 'kind.thought',
};

type Period = 'month' | 'year';

function periodKey(period: Period, offset: number): string {
  const now = new Date();
  if (period === 'year') {
    return String(now.getFullYear() + offset);
  }
  const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatGeneratedAt(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return date.toLocaleDateString(locale === 'zh-CN' ? 'zh-CN' : 'en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export default function Reports() {
  const { status } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  const [period, setPeriod] = useState<Period>('month');
  const [offset, setOffset] = useState(0);
  const [report, setReport] = useState<ApiReport | null>(null);
  const [loading, setLoading] = useState(status === 'loading');
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const key = useMemo(() => periodKey(period, offset), [period, offset]);
  const keyRef = useRef(key);
  keyRef.current = key;

  useEffect(() => {
    document.title = `${t('reports.title')} — MARGIN / REPORTS`;
  }, [t]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setReport(null);
      setLoading(status === 'loading');
      setError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    reportsApi
      .get(period, key)
      .then((response) => {
        if (!active) return;
        setReport(response);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setReport(null);
        setError(err instanceof Error ? err.message : t('reports.error'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, period, key, version, t]);

  useEffect(() => {
    setGenerateError(null);
  }, [period, offset]);

  const generate = useCallback(async () => {
    if (generating) return;
    const targetPeriod = period;
    const targetKey = key;
    setGenerating(true);
    setGenerateError(null);
    try {
      const response = await reportsApi.generate(targetPeriod, targetKey);
      if (keyRef.current === targetKey) setReport(response);
    } catch (err) {
      if (keyRef.current === targetKey) {
        setGenerateError(err instanceof Error ? err.message : t('reports.error'));
      }
    } finally {
      setGenerating(false);
    }
  }, [generating, period, key, t]);

  const openSource = (source: ApiReportSourceRef) => {
    if (source.fragment_id) {
      navigate(`/circulation?focus=${source.fragment_id}`);
    } else if (source.book_id) {
      navigate(`/book/${source.book_id}`);
    }
  };

  const metrics = report?.metrics;
  const maxTimeline = metrics
    ? Math.max(1, ...metrics.timeline.map((point) => Math.max(point.fragments, point.books_finished)))
    : 1;
  const totalActivity = metrics
    ? metrics.books_added +
      metrics.books_finished +
      metrics.reading_log_count +
      metrics.fragment_count
    : 0;

  return (
    <div className="spec-page reports-page">
      <MarginNav />
      <main className="reports-main">
        <header className="reports-heading">
          <p className="reports-kicker">{t('reports.subtitle')}</p>
          <h1>{t('reports.title')}</h1>

          <div className="reports-controls">
            <div className="reports-period-toggle" role="group" aria-label={t('reports.period_aria')}>
              <button
                type="button"
                className={period === 'month' ? 'is-active' : ''}
                aria-pressed={period === 'month'}
                onClick={() => { setPeriod('month'); setOffset(0); }}
              >
                {t('reports.month')}
              </button>
              <button
                type="button"
                className={period === 'year' ? 'is-active' : ''}
                aria-pressed={period === 'year'}
                onClick={() => { setPeriod('year'); setOffset(0); }}
              >
                {t('reports.year')}
              </button>
            </div>

            <div className="reports-period-nav">
              <button type="button" aria-label={t('reports.prev')} onClick={() => setOffset((n) => n - 1)}>
                ←
              </button>
              <strong>{report?.period_key ?? key}</strong>
              <button
                type="button"
                aria-label={t('reports.next')}
                onClick={() => setOffset((n) => Math.min(0, n + 1))}
                disabled={offset >= 0}
              >
                →
              </button>
            </div>

            {status === 'authenticated' && (
              <button
                type="button"
                className="reports-generate"
                onClick={() => void generate()}
                disabled={generating || loading}
              >
                {generating ? t('reports.generating') : t('reports.generate')}
              </button>
            )}
          </div>
          {generateError && (
            <p className="reports-generate-error" role="alert">{generateError}</p>
          )}
        </header>

        {status !== 'authenticated' && status !== 'loading' ? (
          <div className="reports-empty">
            <span>{t('reports.signin_kicker')}</span>
            <p>{t('reports.signin_msg')}</p>
            <Link to="/auth">{t('common.sign_in_create')}</Link>
          </div>
        ) : loading ? (
          <p className="reports-note">{t('reports.loading')}</p>
        ) : error ? (
          <div className="reports-empty">
            <span>{t('shelf.connection_error')}</span>
            <p>{error}</p>
            <button type="button" onClick={() => setVersion((v) => v + 1)}>{t('common.retry')}</button>
          </div>
        ) : report && metrics ? (
          <>
            <div className="reports-snapshot">
              <span>{report.period_key}</span>
              {report.snapshot && (
                <span>
                  {t('reports.snapshot', {
                    version: report.snapshot.version,
                    date: formatGeneratedAt(report.snapshot.generated_at, locale),
                  })}
                </span>
              )}
            </div>

            <section className="reports-metrics" aria-label={t('reports.title')}>
              <article>
                <span>{t('reports.books_added')}</span>
                <strong>{metrics.books_added}</strong>
              </article>
              <article>
                <span>{t('reports.books_finished')}</span>
                <strong>{metrics.books_finished}</strong>
              </article>
              <article>
                <span>{t('reports.reading_logs')}</span>
                <strong>{metrics.reading_log_count}</strong>
              </article>
              <article>
                <span>{t('reports.reading_minutes')}</span>
                <strong>{metrics.reading_minutes ?? t('reports.unrecorded')}</strong>
              </article>
              <article>
                <span>{t('reports.fragments')}</span>
                <strong>{metrics.fragment_count}</strong>
              </article>
            </section>

            {totalActivity === 0 && (
              <p className="reports-note">{t('reports.empty')}</p>
            )}

            <div className="reports-columns">
              <section className="reports-panel">
                <h2>{t('reports.timeline')}</h2>
                <ul className="reports-timeline" aria-label={t('reports.timeline')}>
                  {metrics.timeline.map((point) => (
                    <li key={point.label}>
                      <span className="reports-timeline-label">{point.label}</span>
                      <span className="reports-timeline-track">
                        <i style={{ width: `${(point.fragments / maxTimeline) * 100}%` }} />
                      </span>
                      <span className="reports-timeline-values">
                        {point.fragments} / {point.books_finished}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="reports-panel">
                <h2>{t('reports.by_kind')}</h2>
                {Object.keys(metrics.fragments_by_kind).length > 0 ? (
                  <ul className="reports-kinds">
                    {Object.entries(metrics.fragments_by_kind).map(([kind, count]) => {
                      const kindKey = KIND_KEYS[kind];
                      return (
                        <li key={kind}>
                          <span>{kindKey ? t(kindKey) : kind}</span>
                          <strong>{count}</strong>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="reports-note">{t('reports.none')}</p>
                )}
              </section>
            </div>

            <section className="reports-insights">
              <h2>{t('reports.insights')}</h2>
              {!report.ai_available && <p className="reports-note">{t('reports.ai_off')}</p>}
              {report.insights.length === 0 ? (
                <p className="reports-note">{t('reports.no_insights')}</p>
              ) : (
                <ol>
                  {report.insights.map((insight, index) => (
                    <li key={`${index}-${insight.text.slice(0, 12)}`}>
                      <p>{insight.text}</p>
                      {insight.sources.length > 0 && (
                        <div className="reports-sources">
                          <span>{t('reports.sources')}</span>
                          {insight.sources.map((source, sourceIndex) => (
                            <button
                              key={`${source.label}-${sourceIndex}`}
                              type="button"
                              onClick={() => openSource(source)}
                              disabled={!source.fragment_id && !source.book_id}
                            >
                              {source.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        ) : (
          <p className="reports-note">{t('reports.none')}</p>
        )}
      </main>
    </div>
  );
}
