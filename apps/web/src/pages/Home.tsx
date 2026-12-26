import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import { RackCarousel } from '../components/RackCarousel';
import { FragmentDetail } from '../components/FragmentDetail';
import { previewFragments, type FragmentRecord } from '../data/fragments';
import type { ShelfDisplayBook } from '../data/shelfDisplay';
import { fragmentsApi, homeApi, type ApiHomeBatch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toCaptureRecord } from '../lib/fragments';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import { ageOf, oldestIso } from '../lib/time';
import { useTheme } from '../lib/theme';
import '../styles/home.css';

const HIDE_DAYS = 30;

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

export default function Home() {
  const navigate = useNavigate();
  const { status } = useAuth();
  const { t } = useI18n();
  const { palette } = useTheme();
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
  const [snoozedIds, setSnoozedIds] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (status !== 'authenticated') {
      setBatch(null);
      setSnoozedIds([]);
      setLoading(status === 'loading');
      setLoadError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      homeApi.current(),
      homeApi.snoozed().catch(() => []),
    ])
      .then(([response, snoozed]) => {
        if (!active) return;
        setBatch(response);
        setSnoozedIds(snoozed.map((fragment) => fragment.id));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setBatch(null);
        setSnoozedIds([]);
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

  const visibleFragments = useMemo(
    () => records.filter((fragment) => !hiddenIds.includes(fragment.id)),
    [records, hiddenIds],
  );

  const selectedFragment = records.find((fragment) => fragment.id === selectedId) ?? null;
  const isPinned = selectedFragment
    ? status === 'authenticated'
      ? Boolean(batch?.fragments.find((fragment) => fragment.id === selectedFragment.id)?.is_pinned)
      : localPinnedIds.includes(selectedFragment.id)
    : false;

  const displayBatchNo = status === 'authenticated' ? batch?.batch_no ?? 1 : batchNo;

  const printBatch = useCallback(async () => {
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
      return [...pinned, ...shuffle(loose)];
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
    const ids = new Set([...hiddenIds, ...snoozedIds]);
    setHiddenIds([]);
    setSnoozedIds([]);
    setStatusMessage(t('home.status_restored'));
    if (status === 'authenticated' && ids.size > 0) {
      Promise.allSettled([...ids].map((id) => fragmentsApi.unsnooze(id))).then(async () => {
        try {
          const next = await homeApi.next();
          setBatch(next);
        } catch {
          setVersion((v) => v + 1);
        }
      });
    }
  }, [hiddenIds, snoozedIds, status, t]);

  const deleteFragment = useCallback(
    async (id: string) => {
      if (status === 'authenticated') {
        await fragmentsApi.remove(id);
        setBatch((current) =>
          current
            ? {
                ...current,
                fragment_ids: current.fragment_ids.filter((fragmentId) => fragmentId !== id),
                fragments: current.fragments.filter((fragment) => fragment.id !== id),
              }
            : current,
        );
      } else {
        setPreviewList((current) => current.filter((fragment) => fragment.id !== id));
      }
      setSelectedId(null);
      setShowDetail(false);
      setStatusMessage(t('home.status_deleted'));
    },
    [status, t],
  );

  const openFragment = useCallback((id: string) => {
    setSelectedId(id);
    setShowDetail(true);
  }, []);

  const closeFragment = useCallback(() => {
    setShowDetail(false);
    setSelectedId(null);
  }, []);

  // Real, derived "reunion" subtitle: how many thoughts are hanging and how old the oldest is.
  const subtitle = useMemo(() => {
    if (loading || loadError || visibleFragments.length === 0) return '';
    const parts = [t('home.sub_count', { n: String(visibleFragments.length) })];
    const oldest = ageOf(oldestIso(visibleFragments.map((fragment) => fragment.createdAt)));
    if (oldest) {
      const when = oldest.unit === 'today' || oldest.unit === 'yesterday'
        ? t(`time.ago_${oldest.unit}`)
        : t(`time.ago_${oldest.unit}`, { n: String(oldest.value) });
      parts.push(t('home.sub_oldest', { when }));
    }
    return parts.join(' · ');
  }, [loading, loadError, visibleFragments, t]);

  const hiddenCount = useMemo(
    () => new Set([...hiddenIds, ...snoozedIds]).size,
    [hiddenIds, snoozedIds],
  );
  const showEmpty = !loading && !loadError && visibleFragments.length === 0;

  return (
    <div className="margin-home">
      <a className="skip-link" href="#main-content">{t('nav.skip')}</a>

      <MarginNav />

      <main id="main-content" className="home-main">
        <section className="drift-hero" aria-labelledby="home-title">
          <div className="hero-title-block">
            <h1 id="home-title" className="hero-title-text">
              {t('home.hero1')}<br />{t('home.hero2')}
            </h1>
            {subtitle && <p className="hero-sub" aria-live="polite">{subtitle}</p>}
          </div>
          <button
            type="button"
            className="hero-shuffle"
            onClick={printBatch}
            disabled={loading}
            aria-label={t('home.reshuffle')}
          >
            {t('home.reshuffle')}
            <span className="hero-shuffle-no">N°{String(displayBatchNo).padStart(2, '0')}</span>
          </button>
        </section>

        <section
          className="drift-field"
          aria-label={t('home.field_aria')}
          aria-describedby="rack-hint"
        >
          <RackCarousel
            fragments={visibleFragments}
            selectedId={selectedId}
            palette={palette}
            placeholderText={t('home.receipt_placeholder')}
            onSelect={(f) => openFragment(f.id)}
            fallback={
              <div className="rack-fallback" role="status">
                {t('home.webgl_fallback')}
              </div>
            }
          />
          <p id="rack-hint" className="sr-only">{t('home.rack_hint')}</p>
          <div className="scene-accessible-list" role="group" aria-label={t('home.accessible_list')}>
            {visibleFragments.map((fragment) => (
              <button key={fragment.id} type="button" onClick={() => openFragment(fragment.id)}>
                {fragment.book} — {fragment.body}
              </button>
            ))}
          </div>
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
              <h2>{records.length === 0 && hiddenCount === 0 ? t('home.empty_title') : t('home.quiet_title')}</h2>
              {records.length === 0 && hiddenCount === 0 ? (
                <Link className="quiet-action" to="/capture">{t('home.capture_cta')}</Link>
              ) : (
                <button className="quiet-action" onClick={restoreHidden}>
                  {t('home.restore_hidden')}
                </button>
              )}
            </div>
          )}
        </section>

        {hiddenCount > 0 && (
          <div className="field-controls">
            <button className="quiet-action restore-action" onClick={restoreHidden}>
              {t('home.restore_count', { n: hiddenCount })}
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
          onHide={hideFragment}
          onDelete={deleteFragment}
          onFollow={(id) => {
            closeFragment();
            navigate(`/circulation?focus=${encodeURIComponent(id)}`);
          }}
        />
      )}

    </div>
  );
}
