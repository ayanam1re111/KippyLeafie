import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import MarginNav from '../components/MarginNav';
import SpecularButton from '../components/SpecularButton/TypedSpecularButton';
import { RackCarousel } from '../components/RackCarousel';
import { FragmentDetail } from '../components/FragmentDetail';
import { previewFragments, type FragmentRecord } from '../data/fragments';
import type { ShelfDisplayBook } from '../data/shelfDisplay';
import { fragmentsApi, homeApi, type ApiHomeBatch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toCaptureRecord } from '../lib/fragments';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import '../styles/home.css';

const HIDE_DAYS = 30;

export default function Home() {
  const { status } = useAuth();
  const { t } = useI18n();
  const { books } = useLibraryBooks();

  const [batch, setBatch] = useState<ApiHomeBatch | null>(null);
  const [loading, setLoading] = useState(status === 'loading');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const [previewList, setPreviewList] = useState<FragmentRecord[]>(previewFragments);
  const [batchNo, setBatchNo] = useState(1);
  const [localPinnedIds, setLocalPinnedIds] = useState<string[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [threadRelated, setThreadRelated] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (status !== 'authenticated') {
      setBatch(null);
      setLoading(status === 'loading');
      setLoadError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);
    homeApi
      .current()
      .then((response) => {
        if (!active) return;
        setBatch(response);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setBatch(null);
        setLoadError(err instanceof Error ? err.message : t('home.status_load_error'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, version, t]);

  const bookById = useMemo(() => {
    const map = new Map<string, ShelfDisplayBook>();
    for (const book of books) {
      if (book.id) map.set(book.id, book);
    }
    return map;
  }, [books]);

  const records = useMemo(() => {
    if (status === 'authenticated') {
      if (!batch) return [];
      return batch.fragments.map((fragment, index) =>
        toCaptureRecord(
          fragment,
          fragment.book_id ? bookById.get(fragment.book_id) : undefined,
          {
            index,
            independentLabel: t('common.independent_thought'),
            authorLabel: t('common.your_archive'),
          },
        ),
      );
    }
    return previewList;
  }, [status, batch, bookById, previewList, t]);

  const visibleFragments = useMemo(() => {
    const base = records.filter((fragment) => !hiddenIds.includes(fragment.id));
    if (!threadId) return base;
    const focused = base.filter((fragment) => fragment.id === threadId);
    const related = base.filter(
      (fragment) => fragment.id !== threadId && threadRelated.includes(fragment.id),
    );
    const rest = base.filter(
      (fragment) => fragment.id !== threadId && !threadRelated.includes(fragment.id),
    );
    return [...focused, ...related, ...rest];
  }, [records, hiddenIds, threadId, threadRelated]);

  const selectedFragment = records.find((fragment) => fragment.id === selectedId) ?? null;
  const activeThread = records.find((fragment) => fragment.id === threadId) ?? null;
  const isPinned = selectedFragment
    ? status === 'authenticated'
      ? Boolean(batch?.fragments.find((fragment) => fragment.id === selectedFragment.id)?.is_pinned)
      : localPinnedIds.includes(selectedFragment.id)
    : false;

  const displayBatchNo = status === 'authenticated' ? batch?.batch_no ?? 1 : batchNo;

  const printBatch = useCallback(async () => {
    setThreadId(null);
    setThreadRelated([]);
    if (status === 'authenticated') {
      setLoading(true);
      try {
        const next = await homeApi.next();
        setBatch(next);
        setStatusMessage(t('home.status_rearranged'));
      } catch (err) {
        setStatusMessage(err instanceof Error ? err.message : t('home.status_load_error'));
      } finally {
        setLoading(false);
      }
      return;
    }
    setPreviewList((current) => {
      const pinned = current.filter((fragment) => localPinnedIds.includes(fragment.id));
      const loose = current.filter((fragment) => !localPinnedIds.includes(fragment.id));
      const next = [...loose].sort(() => Math.random() - 0.5);
      return [...pinned, ...next];
    });
    setBatchNo((n) => n + 1);
    setStatusMessage(t('home.status_rearranged'));
  }, [status, localPinnedIds, t]);

  const togglePin = useCallback(
    (id: string) => {
      if (status !== 'authenticated') {
        setLocalPinnedIds((current) => {
          const pinned = current.includes(id);
          setStatusMessage(pinned ? t('home.status_unpinned') : t('home.status_pinned'));
          return pinned ? current.filter((item) => item !== id) : [...current, id];
        });
        return;
      }
      const target = batch?.fragments.find((fragment) => fragment.id === id);
      if (!target) return;
      const nextPinned = !target.is_pinned;
      setBatch((current) =>
        current
          ? {
              ...current,
              fragments: current.fragments.map((fragment) =>
                fragment.id === id ? { ...fragment, is_pinned: nextPinned } : fragment,
              ),
            }
          : current,
      );
      setStatusMessage(nextPinned ? t('home.status_pinned') : t('home.status_unpinned'));
      fragmentsApi.pin(id, nextPinned).catch(() => {
        setBatch((current) =>
          current
            ? {
                ...current,
                fragments: current.fragments.map((fragment) =>
                  fragment.id === id ? { ...fragment, is_pinned: !nextPinned } : fragment,
                ),
              }
            : current,
        );
      });
    },
    [status, batch, t],
  );

  const hideFragment = useCallback(
    (id: string) => {
      setHiddenIds((current) => (current.includes(id) ? current : [...current, id]));
      setSelectedId(null);
      setShowDetail(false);
      setThreadId(null);
      setThreadRelated([]);
      setStatusMessage(t('home.status_hidden'));
      if (status === 'authenticated') {
        fragmentsApi.snooze(id, HIDE_DAYS).catch(() => {
          setHiddenIds((current) => current.filter((item) => item !== id));
        });
      }
    },
    [status, t],
  );

  const restoreHidden = useCallback(() => {
    const toRestore = [...hiddenIds];
    setHiddenIds([]);
    setStatusMessage(t('home.status_restored'));
    if (status === 'authenticated') {
      for (const id of toRestore) {
        fragmentsApi.unsnooze(id).catch(() => {
          // If unsnooze fails the fragment stays snoozed on the server; next batch reflects that.
        });
      }
    }
  }, [hiddenIds, status, t]);

  const followThread = useCallback(
    async (id: string) => {
      setThreadId(id);
      setSelectedId(null);
      setShowDetail(false);
      setStatusMessage(t('home.status_thread'));
      if (status === 'authenticated') {
        try {
          const connections = await fragmentsApi.connections(id, 'all');
          const related = connections
            .filter((connection) => connection.status !== 'dismissed')
            .map((connection) => connection.other_fragment.id);
          setThreadRelated(Array.from(new Set(related)));
        } catch {
          setThreadRelated([]);
        }
        return;
      }
      const source = previewFragments.find((fragment) => fragment.id === id);
      setThreadRelated(source?.relatedIds ?? []);
    },
    [status, t],
  );

  const clearThread = useCallback(() => {
    setThreadId(null);
    setThreadRelated([]);
  }, []);

  const openFragment = useCallback((id: string) => {
    setThreadId(null);
    setThreadRelated([]);
    setSelectedId(id);
    setShowDetail(true);
  }, []);

  const closeFragment = useCallback(() => {
    setShowDetail(false);
    setSelectedId(null);
  }, []);

  const showEmpty = !loading && !loadError && visibleFragments.length === 0;

  return (
    <div className="margin-home">
      <a className="skip-link" href="#main-content">{t('nav.skip')}</a>

      <MarginNav />

      <main id="main-content" className="home-main">
        <section className="drift-hero" aria-labelledby="home-title">
          <h1 id="home-title" className="hero-title-text">
            {t('home.hero1')}<br />{t('home.hero2')}
          </h1>
          <SpecularButton
            className="spec-print-batch"
            size="sm"
            radius={2}
            tint="#111111"
            tintOpacity={0.025}
            textColor="#111111"
            lineColor="#111111"
            baseColor="#F2F2F2"
            intensity={1.15}
            idleIntensity={0.16}
            shineSize={7}
            shineFade={28}
            thickness={1.1}
            glow={0.55}
            speed={0.55}
            onClick={printBatch}
          >
            {t('home.print_batch', { n: String(displayBatchNo).padStart(2, '0') })}
          </SpecularButton>
        </section>

        <section
          className={`drift-field ${activeThread ? 'has-thread' : ''}`}
          aria-label={t('home.field_aria')}
        >
          <RackCarousel
            fragments={visibleFragments}
            selectedId={selectedId}
            onSelect={(f) => openFragment(f.id)}
          />
          {showDetail && selectedFragment && (
            <button
              className="field-back"
              onClick={() => {
                setShowDetail(false);
              }}
            >
              {t('home.back')}
            </button>
          )}
          {activeThread && (
            <div className="thread-banner" role="status">
              <span><i /> {t('home.thread_active')}</span>
              <strong>
                {(activeThread.tags.length > 0
                  ? activeThread.tags.slice(0, 2).join(' / ')
                  : t('detail.related_count', { n: threadRelated.length })
                ).toUpperCase()}
              </strong>
              <button onClick={clearThread}>
                {t('home.clear_thread')} <span>×</span>
              </button>
            </div>
          )}
          {loading && (
            <div className="empty-field">
              <p className="hero-eyebrow">{t('home.loading')}</p>
            </div>
          )}
          {loadError && (
            <div className="empty-field">
              <p className="hero-eyebrow">{t('shelf.connection_error')}</p>
              <h2>{t('home.status_load_error')}</h2>
              <button className="quiet-action" onClick={() => setVersion((v) => v + 1)}>
                {t('common.retry')} ↗
              </button>
            </div>
          )}
          {showEmpty && (
            <div className="empty-field">
              <p className="hero-eyebrow">{t('home.quiet_kicker')}</p>
              <h2>{records.length === 0 ? t('home.empty_title') : t('home.quiet_title')}</h2>
              {records.length === 0 ? (
                <Link className="quiet-action" to="/capture">{t('home.capture_cta')}</Link>
              ) : (
                <button className="quiet-action" onClick={restoreHidden}>
                  {t('home.restore_hidden')}
                </button>
              )}
            </div>
          )}
        </section>

        {hiddenIds.length > 0 && (
          <div className="field-controls">
            <button className="quiet-action restore-action" onClick={restoreHidden}>
              {t('home.restore_count', { n: hiddenIds.length })}
            </button>
          </div>
        )}
      </main>

      <footer className="home-footer">
        <span>{t('home.footer_1')}</span>
        <span>{t('home.footer_2')}</span>
        <span>{t('home.footer_3')}</span>
      </footer>

      <div className="sr-only" aria-live="polite">{statusMessage}</div>

      {selectedFragment && showDetail && (
        <FragmentDetail
          fragment={selectedFragment}
          pinned={isPinned}
          onClose={closeFragment}
          onTogglePin={togglePin}
          onFollowThread={followThread}
          onHide={hideFragment}
        />
      )}

    </div>
  );
}
