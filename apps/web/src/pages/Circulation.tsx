import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent, type WheelEvent } from 'react';
import { useSearchParams } from 'react-router';
import ArchiveFragmentDetail from '../components/archive/ArchiveFragmentDetail';
import MarginNav from '../components/MarginNav';
import ReflectiveCard from '../components/ReflectiveCard/TypedReflectiveCard';
import { TAG_ACCENTS, TAG_PAPERS } from '../three/palette';
import { previewFragments } from '../data/fragments';
import type { FragmentRecord } from '../data/fragments';
import type { ShelfDisplayBook } from '../data/shelfDisplay';
import { deckApi, type ApiDeckScope, type ApiDeckSort } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toCaptureRecord } from '../lib/fragments';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';

const PAPER_INDEX: Record<FragmentRecord['variant'], number> = {
  hero: 0,
  fold: 1,
  strip: 2,
  index: 3,
  wide: 4,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function Circulation() {
  const { status } = useAuth();
  const { t } = useI18n();
  const { books } = useLibraryBooks();
  const [searchParams] = useSearchParams();

  const [selected, setSelected] = useState<FragmentRecord | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [zooms, setZooms] = useState<number[]>([]);
  const [deckFragments, setDeckFragments] = useState<FragmentRecord[] | null>(null);
  const [loading, setLoading] = useState(status === 'loading');
  const [error, setError] = useState<string | null>(null);
  const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);

  const focusParam = searchParams.get('focus') ?? searchParams.get('seed');
  const threadParam = searchParams.get('thread');
  const bookParam = searchParams.get('book_id') ?? searchParams.get('book');
  const scopeParam = searchParams.get('scope');
  const sortParam = searchParams.get('sort');

  const bookById = useMemo(() => {
    const map = new Map<string, ShelfDisplayBook>();
    for (const book of books) {
      if (book.id) map.set(book.id, book);
    }
    return map;
  }, [books]);

  useEffect(() => {
    document.title = `${t('circulation.title')} — MARGIN / DECK`;
  }, [t]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setDeckFragments(null);
      setLoading(status === 'loading');
      setError(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    const scope: ApiDeckScope =
      scopeParam === 'book' || scopeParam === 'focus' || scopeParam === 'thread'
        ? scopeParam
        : 'all';
    const sort: ApiDeckSort = sortParam === 'connected' ? 'connected' : 'chronological';
    deckApi
      .get({
        scope,
        sort,
        focus: focusParam ?? undefined,
        thread_id: threadParam ?? undefined,
        book_id: bookParam ?? undefined,
        limit: 60,
      })
      .then((deck) => {
        if (!active) return;
        const records = deck.fragments.map((fragment, index) =>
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
        setDeckFragments(records);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDeckFragments(null);
        setError(err instanceof Error ? err.message : t('circulation.error_load'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, focusParam, threadParam, bookParam, scopeParam, sortParam, bookById, t]);

  const records = status === 'authenticated' ? deckFragments ?? [] : previewFragments;
  const tickets = useMemo(() => records.map((fragment, index) => ({ fragment, index })), [records]);

  useEffect(() => {
    setZooms(Array.from({ length: records.length }, () => 1));
  }, [records.length]);

  const beginDrag = (event: PointerEvent<HTMLElement>) => {
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: pan.x, originY: pan.y, moved: false };
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) active.moved = true;
    setPan({ x: clamp(active.originX + dx, -420, 420), y: clamp(active.originY + dy, -120, 120) });
  };

  const endDrag = () => {
    window.setTimeout(() => { if (drag.current) drag.current.moved = false; }, 0);
  };

  const suppressDragClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (drag.current?.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  };

  const zoomTicket = (index: number, event: WheelEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setZooms((current) => current.map((zoom, i) => i === index ? clamp(zoom + (event.deltaY < 0 ? 0.12 : -0.12), 1, 1.8) : zoom));
  };

  return (
    <div className="spec-page circulation-matrix-page">
      <MarginNav />
      <main
        className="circulation-matrix-main"
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={suppressDragClick}
      >
        {(loading || error) && (
          <p className="circ-status" role="status">
            {loading ? t('common.loading') : error}
          </p>
        )}
        <section
          className="circulation-matrix"
          style={{ transform: `translate(-50%, -45%) translate3d(${pan.x}px, ${pan.y}px, 0) perspective(1300px) rotateX(31deg) rotateZ(-10deg) scale(1.12)` }}
          aria-label={t('circulation.aria')}
        >
          {tickets.map(({ fragment, index }) => {
            const paper = TAG_PAPERS[PAPER_INDEX[fragment.variant] ?? 1];
            const accent = TAG_ACCENTS[index % TAG_ACCENTS.length];
            const dark = paper.name === 'wine';
            const row = Math.floor(index / 6);
            const rowDepth = row * 7;
            const shadowY = 18 + row * 10;
            const shadowBlur = 28 + row * 9;
            const vars = {
              '--ticket-paper': paper.paper,
              '--ticket-ink': dark ? '#F7F1EA' : '#111111',
              '--ticket-accent': accent,
              '--ticket-zoom': zooms[index] ?? 1,
              '--row-depth': `${rowDepth}px`,
              '--row-shadow-y': `${shadowY}px`,
              '--row-shadow-blur': `${shadowBlur}px`,
              '--row-light': String(0.94 + row * 0.015),
            } as CSSProperties;

            const content = (
              <>
                <small>{t('circulation.receipt', { n: String(index + 1).padStart(2, '0') })}</small>
                <strong>{fragment.book}</strong>
                <em>{fragment.author}</em>
                <span className="matrix-ticket-quote">{fragment.body}</span>
                <span className="matrix-ticket-meta">
                  <b>{fragment.date}</b>
                  <b>{fragment.locator}</b>
                </span>
              </>
            );

            return (
              <button
                key={fragment.id}
                type="button"
                className={`matrix-ticket-shell ${hoverIndex === index ? 'is-reflective' : ''}`}
                style={vars}
                aria-label={t('circulation.card_aria', { book: fragment.book })}
                onClick={() => setSelected(fragment)}
                onPointerEnter={() => setHoverIndex(index)}
                onPointerLeave={() => setHoverIndex(null)}
                onWheelCapture={(event) => zoomTicket(index, event)}
              >
                {hoverIndex === index ? (
                  <ReflectiveCard
                    className="matrix-reflective-card"
                    width={180}
                    height={265}
                    radius={6}
                    theme={dark ? 'dark' : 'light'}
                    tint={paper.paper}
                    metalness={0.76}
                    roughness={0.22}
                    blurStrength={3}
                    grayscale={0.35}
                    warp={0.16}
                    shine={1.18}
                    bevel={1.5}
                    glare={0.28}
                    tiltStrength={8}
                  >
                    {content}
                  </ReflectiveCard>
                ) : (
                  <article className="matrix-ticket">
                    {content}
                  </article>
                )}
              </button>
            );
          })}
        </section>

        {selected && <ArchiveFragmentDetail fragment={selected} onClose={() => setSelected(null)} />}
      </main>
    </div>
  );
}
